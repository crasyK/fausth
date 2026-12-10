"""0.7.7: sessions of runs (§13.3), a `post_response` decision's host-run calls (§5.4), the lenient reply check (§14).
The fixtures `v077-*` show the runs; these are the vectors and the failures a fixture can't show."""
import json
from pathlib import Path

import pytest

from fausth.conditions import session_history
from fausth.engine import run
from fausth.values import lenient_read, python_dumps_text

CONFORMANCE = Path(__file__).resolve().parents[3] / "conformance"


@pytest.mark.parametrize("case", json.loads((CONFORMANCE / "lenient.json").read_text("utf-8"))["cases"],
                         ids=lambda c: c["name"])
def test_lenient_vectors(case):
    raw = lenient_read(case["text"], case["repairs"])
    assert raw == case["read"]
    if raw is not None:
        assert python_dumps_text(raw) == case["output_text"]


@pytest.mark.parametrize("case", json.loads((CONFORMANCE / "session.json").read_text("utf-8"))["cases"],
                         ids=lambda c: c["name"])
def test_session_vectors(case):
    assert session_history(case["runs"], case["history"]) == case["messages"]


class _Host:
    def __init__(self, answers, replies=None, session=None, values=None):
        self.answers = list(answers)
        self.replies = list(replies or [{"text": "Done."}])
        self.asked = False
        self.inputs = []
        if session is not None:
            self.session = lambda: session
        if values is not None:
            self.host_values = lambda: values

    def user(self):
        if self.asked:
            return None
        self.asked = True
        return "Go."

    def model(self, request):
        return self.replies.pop(0)

    def call(self, id, input):
        self.inputs.append((id, input))
        return self.answers.pop(0)

    def interrupts(self, step):
        return []


def harness(**extra):
    return {"spec": "harness/0.7.7", "name": "h", "prompt": "p",
            "tools": {"act": {"description": "Act.", "offered": False,
                              "input": {"type": "object", "required": ["a"], "properties": {"a": {"type": "string"}}}}},
            "handlers": {"reply": {}}, "hooks": [{"id": "reply", "on": "post_response", "run": "reply"}], **extra}


def decided(result, **kw):
    host = _Host([{"ok": True, "result": result}, {"ok": True, "result": "acted"}], **kw)
    log = run(harness(), host)
    hook = next(e for e in log.entries if e["type"] == "hook")
    return hook, log.entries[-1], host


@pytest.mark.parametrize("result", [
    {"decision": "allow", "call": {"tool": "nope", "input": {"a": "x"}}},          # not a declared tool
    {"decision": "allow", "call": {"tool": "act", "input": {"a": 1}}},             # fails the tool's schema
    {"decision": "allow", "call": []},                                              # an empty list
    {"decision": "allow", "call": {"tool": "act", "input": {"a": "x"}, "x": 1}},   # a member too many
    {"decision": "allow", "call": {"tool": "act", "input": {"a": "x"}}, "render": "yes"},
    {"decision": "allow", "render": True},                                          # render without call
    {"decision": "modify", "calls": [], "call": {"tool": "act", "input": {"a": "x"}}},
    {"decision": "allow", "carry": "notes"},                                        # carry is a stop decision's
])
def test_a_wrong_call_or_carry_fails_the_hook(result):
    hook, end, host = decided(result)
    assert hook["decision"] == "failed" and end["reason"] == "infra_failure"
    assert [i for i, _ in host.inputs] == ["reply"]


def test_host_calls_count_toward_max_tool_calls_and_are_in_the_view():
    h = harness(limits={"max_tool_calls": 1})
    h["handlers"]["look"] = {}
    h["hooks"].append({"id": "look", "on": "stop", "run": "look"})
    host = _Host([{"ok": True, "result": {"decision": "allow", "call": {"tool": "act", "input": {"a": "x"}}}},
                  {"ok": True, "result": "acted"}, {"ok": True, "result": {"decision": "allow"}}])
    log = run(h, host)
    assert host.inputs[-1][1]["view"] == [{"step": 1, "tool": "act", "args": {"a": "x"}, "ok": True, "result": "acted"}]
    assert log.entries[-1]["reason"] == "stop"
    host = _Host([{"ok": True, "result": {"decision": "allow", "call": [{"tool": "act", "input": {"a": "x"}}] * 2}},
                  {"ok": True, "result": "acted"}])
    assert run(h, host).entries[-1]["reason"] == "limit"


def test_a_malformed_session_is_an_infrastructure_failure():
    for bad in ({"id": "", "position": 1}, {"id": "s", "position": 0}, {"id": "s", "position": 1, "runs": [{"task": "t"}]},
                {"id": "s", "position": 1, "carry": 3}, {"id": "s", "position": 1, "x": 1}, "s"):
        log = run(harness(), _Host([], session=bad))
        assert [e["type"] for e in log.entries] == ["run_start", "run_end"]
        assert "session" not in log.entries[0] and log.entries[-1]["reason"] == "infra_failure"


def test_carry_fills_carry_over_the_hosts_values_and_a_bad_carry_fails():
    h = {"spec": "harness/0.7.7", "name": "h", "prompt": "p", "handlers": {"notes": {}},
         "hooks": [{"id": "in", "on": "user_prompt", "run": "core_context", "with": {"text": "[${CARRY}]"}},
                   {"id": "notes", "on": "stop", "run": "notes"}]}
    host = _Host([{"ok": True, "result": {"decision": "allow", "carry": ""}}], session={"id": "s", "position": 1},
                 values={"CARRY": "the host's"})
    log = run(h, host)
    assert log.entries[0]["session"] == {"id": "s", "position": 1}  # an empty carry isn't logged
    assert next(e for e in log.entries if e.get("hook") == "in")["text"] == "[]"
    assert log.entries[-1] == {"seq": log.entries[-1]["seq"], "type": "run_end", "reason": "stop", "carry": ""}
    host = _Host([{"ok": True, "result": {"decision": "allow", "carry": ["x"]}}])
    assert run(h, host).entries[-1]["reason"] == "infra_failure"


def test_a_session_without_history_in_the_file_logs_no_history():
    runs = [{"task": "t", "answer": "a"}]
    log = run({"spec": "harness/0.7.7", "name": "h", "prompt": "p"}, _Host([], session={"id": "s", "position": 2, "runs": runs}))
    assert "history" not in [e["type"] for e in log.entries]
    log = run({"spec": "harness/0.7.7", "name": "h", "prompt": "p", "session": {"history": {}}},
              _Host([], session={"id": "s", "position": 2, "runs": runs}))
    assert next(e for e in log.entries if e["type"] == "history")["messages"] == [
        {"role": "user", "text": "t"}, {"role": "assistant", "text": "a", "tool_calls": []}]


def test_reply_check_without_lenient_reads_strictly_and_lenient_gives_output_text():
    h = {"spec": "harness/0.7.7", "name": "h", "prompt": "p", "handlers": {"check": {}},
         "hooks": [{"id": "check", "on": "post_response", "run": "check"}], "request": {"reply_check": {}}}
    seen = []

    class H(_Host):
        def call(self, id, input):
            seen.append({k: v for k, v in input["reply"].items() if k in ("output", "invalid_output", "output_text")})
            return {"ok": True, "result": {"decision": "allow"}}
    run(h, H([], replies=[{"text": '```json\n{"a": 1}\n```'}]))
    run({**h, "request": {"reply_check": {"lenient": True}}}, H([], replies=[{"text": '```json\n{"a": 1}\n```'}]))
    run(h, H([], replies=[{"text": '{"b": 2}'}]))
    assert seen == [{"invalid_output": True}, {"output": {"a": 1}, "output_text": '{"a": 1}'}, {"output": {"b": 2}}]
