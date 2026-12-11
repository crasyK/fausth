"""0.7.8: deferred calls and their resume (§5.4, §8, §13.3), the launch family (§3.2, §13.1), `end` with a `result`,
`tool_order: activation` (§9). The fixtures `v078-*` show the runs; these are the failures a fixture can't show."""
from fausth.engine import run
from fausth.harness import harness_errors
from fausth.launch import final_answer, launcher
from fausth.render import conversation

S = "harness/0.7.8"


class _Host:
    def __init__(self, answers=(), replies=None, session=None, launch=None, user=("Go.",)):
        self.answers = list(answers)
        self.replies = list(replies or [{"text": "Done."}])
        self.users = list(user)
        self.requests = []
        self.launches = []
        if session is not None:
            self.session = lambda: session
        if launch is not None:
            def launched(request):
                self.launches.append(request)
                return launch(request)
            self.launch = launched

    def user(self):
        return self.users.pop(0) if self.users else None

    def model(self, request):
        self.requests.append(request)
        return self.replies.pop(0)

    def call(self, id, input):
        return self.answers.pop(0)

    def interrupts(self, step):
        return []


TOOLS = {"send": {"description": "Send.", "input": {"type": "object"}}, "read": {"description": "Read.", "input": {"type": "object"}}}


def harness(**extra):
    return {"spec": S, "name": "h", "prompt": "p", "tools": dict(TOOLS), **extra}


def reply(*calls):
    return {"tool_calls": [{"tool": t, "args": {}, "call_id": f"call_{i}"} for i, t in enumerate(calls)]}


def end(log):
    return log.entries[-1]


def test_a_deferring_run_hands_its_conversation_to_the_resumed_run():
    h = harness(hooks=[{"id": "ask", "on": "pre_tool", "match": "send", "run": "core_defer"}])
    log = run(h, _Host([{"ok": True, "result": "inbox"}], [reply("read", "send")]))
    assert end(log) == {"seq": 7, "type": "run_end", "reason": "deferred", "deferred": ["call_1"]}
    conv = conversation(h, log.entries)
    assert [m["role"] for m in conv] == ["user", "assistant", "tool"]
    resumed = _Host(replies=[{"text": "Sent."}], user=(),
                    session={"id": "s", "position": 2, "resume": {"conversation": conv,
                                                                  "answers": [{"call_id": "call_1", "ok": True, "result": "ok"}]}})
    log2 = run(h, resumed)
    assert [e["type"] for e in log2.entries] == ["run_start", "system", "resume", "tool_result", "assistant", "run_end"]
    assert resumed.requests[0]["messages"][-1] == {"role": "tool", "call_id": "call_1", "tool": "send", "text": "ok"}


def test_every_deferred_call_needs_one_answer():
    conv = [{"role": "user", "text": "Go."},
            {"role": "assistant", "text": "", "tool_calls": [{"call_id": "a", "tool": "send", "args": {}},
                                                           {"call_id": "b", "tool": "send", "args": {}}]}]
    for answers in ([{"call_id": "a", "expired": True}],
                    [{"call_id": "a", "expired": True}, {"call_id": "a", "expired": True}],
                    [{"call_id": "a", "expired": True}, {"call_id": "b", "expired": True}, {"call_id": "c", "expired": True}]):
        log = run(harness(), _Host(session={"id": "s", "position": 2, "resume": {"conversation": conv, "answers": answers}}))
        assert end(log)["reason"] == "infra_failure"
    # a malformed answer or conversation is a malformed session: no run
    for resume in ({"conversation": conv, "answers": [{"call_id": "a", "ok": True}]},
                   {"conversation": [{"role": "nobody"}], "answers": []}, {"conversation": conv}):
        log = run(harness(), _Host(session={"id": "s", "position": 2, "resume": resume}))
        assert [e["type"] for e in log.entries] == ["run_start", "run_end"] and end(log)["reason"] == "infra_failure"


def test_a_conversation_without_an_open_call_is_no_resume():
    conv = [{"role": "user", "text": "Go."}, {"role": "assistant", "text": "Done.", "tool_calls": []}]
    log = run(harness(), _Host(session={"id": "s", "position": 2, "resume": {"conversation": conv, "answers": []}}))
    assert end(log)["reason"] == "infra_failure"


def test_a_child_run_does_not_defer():
    child = {"spec": S, "name": "c", "prompt": "c", "tools": {"send": TOOLS["send"]}}
    spawn = {"tool": "core_spawn", "args": {"harness": child, "task": "t"}, "call_id": "s"}
    # an inherited core_defer fails in the child: on_failure end, the whole run ends
    h = harness(tools={**TOOLS, "core_spawn": {}}, hooks=[{"id": "ask", "on": "pre_tool", "match": "send", "run": "core_defer"}])
    log = run(h, _Host([], [{"tool_calls": [spawn]}, reply("send")]))
    assert any(e.get("decision") == "failed" for e in log.entries) and end(log)["reason"] == "infra_failure"
    # a binding that defers a child's call is an infrastructure failure
    log = run(harness(tools={**TOOLS, "core_spawn": {}}), _Host([{"deferred": True}], [{"tool_calls": [spawn]}, reply("send")]))
    assert end(log)["reason"] == "infra_failure"


def test_a_handler_does_not_answer_deferred_and_a_host_run_call_is_not_deferred():
    h = harness(handlers={"g": {}}, hooks=[{"id": "g", "on": "pre_tool", "match": "send", "run": "g"}])
    log = run(h, _Host([{"deferred": True}], [reply("send")]))
    assert end(log)["reason"] == "infra_failure"
    h = harness(handlers={"g": {}}, hooks=[{"id": "g", "on": "post_response", "run": "g"}])
    log = run(h, _Host([{"ok": True, "result": {"decision": "allow", "call": {"tool": "read", "input": {}}}}, {"deferred": True}]))
    assert end(log)["reason"] == "infra_failure"


def test_defer_only_on_pre_tool():
    h = harness(handlers={"g": {}}, hooks=[{"id": "g", "on": "post_tool", "match": "send", "run": "g"}])
    log = run(h, _Host([{"ok": True, "result": "x"}, {"ok": True, "result": {"decision": "defer"}}], [reply("send")]))
    assert end(log)["reason"] == "infra_failure"


def test_a_launch_needs_a_host_that_launches():
    h = harness(tools={"r": {"description": "R.", "input": {"type": "object"}, "launch": {"spec": S, "name": "x", "prompt": "x"}}})
    log = run(h, _Host([], [reply("r")]))
    assert end(log)["reason"] == "infra_failure"


def test_a_task_path_that_leads_nowhere_and_each_that_is_no_list():
    sub = {"spec": S, "name": "x", "prompt": "x"}
    for decl in ({"task": "topic"}, {"each": "items", "join": "collect"}):
        h = harness(tools={"r": {"description": "R.", "input": {"type": "object"}, "launch": sub, **decl}})
        log = run(h, _Host([], [{"tool_calls": [{"tool": "r", "args": {"items": "no"}, "call_id": "c"}]}], launch=lambda r: ["x"]))
        assert end(log)["reason"] == "infra_failure"


def test_a_launch_answer_of_the_wrong_length_fails_a_handler_hook():
    sub = {"spec": S, "name": "x", "prompt": "x"}
    h = harness(handlers={"v": {"launch": sub, "each": "call.args.to", "join": "all_allow"}},
                hooks=[{"id": "v", "on": "pre_tool", "match": "send", "run": "v", "on_failure": "skip"}])
    host = _Host([{"ok": True, "result": "sent"}], [{"tool_calls": [{"tool": "send", "args": {"to": [1, 2]}, "call_id": "c"}]},
                                                    {"text": "Done."}], launch=lambda r: ["only one"])
    log = run(h, host)
    assert [e.get("decision") for e in log.entries if e["type"] == "hook"] == ["failed"]
    assert any(e["type"] == "tool_result" and e["ok"] for e in log.entries)


def test_votes_over_no_items_allow_and_tasks_are_strings_or_canonical_json():
    sub = {"spec": S, "name": "x", "prompt": "x"}
    h = harness(handlers={"v": {"launch": sub, "each": "call.args.to", "join": "majority"}},
                hooks=[{"id": "v", "on": "pre_tool", "match": "send", "run": "v"}])
    host = _Host([{"ok": True, "result": "sent"}], [{"tool_calls": [{"tool": "send", "args": {"to": []}, "call_id": "c"}]},
                                                    {"text": "Done."}], launch=lambda r: [])
    log = run(h, host)
    assert host.launches == [] and [e.get("decision") for e in log.entries if e["type"] == "hook"] == ["allow"]
    host = _Host([{"ok": True, "result": "sent"}],
                 [{"tool_calls": [{"tool": "send", "args": {"to": ["a", {"z": 1, "a": [2]}]}, "call_id": "c"}]}, {"text": "Done."}],
                 launch=lambda r: ["ok"] * len(r["tasks"]))
    run(h, host)
    assert host.launches[0]["tasks"] == ["a", '{"a":[2],"z":1}']


def test_a_judge_decides_a_hook():
    sub = {"spec": S, "name": "x", "prompt": "x"}
    judge = {"spec": S, "name": "j", "prompt": "j"}
    h = harness(handlers={"v": {"launch": sub, "each": "call.args.to", "join": {"launch": judge}}},
                hooks=[{"id": "v", "on": "pre_tool", "match": "send", "run": "v"}])
    answers = [["yes", {"decision": "allow"}], [{"decision": "deny", "text": "judged no"}]]
    host = _Host([], [{"tool_calls": [{"tool": "send", "args": {"to": ["a", "b"]}, "call_id": "c"}]}, {"text": "Done."}],
                 launch=lambda r: answers.pop(0))
    log = run(h, host)
    assert host.launches[1]["tasks"] == ['["yes",{"decision":"allow"}]'] and host.launches[1]["harness"] == judge
    assert [e.get("text") for e in log.entries if e["type"] == "hook"] == ["judged no"]


def test_end_with_a_result_is_the_answer_of_a_launched_run():
    sub = {"spec": S, "name": "x", "prompt": "x", "handlers": {"f": {}}, "hooks": [{"id": "f", "on": "stop", "run": "f"}]}
    host = _Host([{"ok": True, "result": {"decision": "end", "result": {"n": 1}}}], [{"text": "last words"}])
    launch = launcher(host)
    assert launch({"id": "r", "harness": sub, "tasks": ["t"]}) == [{"n": 1}]
    # without a result, the last text
    host = _Host([{"ok": True, "result": {"decision": "end"}}], [{"text": "last words"}])
    log = run(sub, host)
    assert final_answer(log) == "last words" and "result" not in end(log)


def test_a_result_is_logged_only_when_the_end_ends_the_run():
    h = harness(handlers={"f": {}}, hooks=[{"id": "f", "on": "stop", "run": "f"}])
    log = run(h, _Host([{"ok": True, "result": {"decision": "end", "text": "why", "result": "answer"}}]))
    assert end(log) == {"seq": 6, "type": "run_end", "reason": "harness_end", "result": "answer"}
    for bad in ({"decision": "end", "result": float("nan")}, {"decision": "end", "result": 1, "other": 2}):
        log = run(h, _Host([{"ok": True, "result": bad}]))
        assert end(log)["reason"] == "infra_failure"


def test_tool_order_activation_after_a_reload_starts_again():
    h = harness(tool_order="activation", host_values=[{"name": "ON", "refresh": "request"}],
                tools={"a": {"description": "A.", "input": {"type": "object"}, "offered": "${ON}"},
                       "b": {"description": "B.", "input": {"type": "object"}}})
    values = [{"ON": ""}, {"ON": "1"}]

    class H(_Host):
        def host_values(self):
            return values[min(len(self.requests), len(values) - 1)]

        def harness(self, step):
            return dict(h, name="again") if step == 2 else None

    host = H([{"ok": True, "result": "x"}, {"ok": True, "result": "x"}], [reply("b"), reply("b"), {"text": "Done."}])
    run(h, host)
    assert [[t["name"] for t in r["tools"]] for r in host.requests] == [["b"], ["b", "a"], ["a", "b"]]


def test_the_v078_harness_files_check():
    sub = {"spec": S, "name": "x", "prompt": "x"}
    assert harness_errors(harness(handlers={"h": {"launch": sub, "history": {"last": 1}}},
                                  hooks=[{"id": "h", "on": "user_prompt", "run": "h"}]))  # no context for the history
    assert not harness_errors(harness(hooks=[{"id": "e", "on": "stop", "run": "core_end"}]))


# The inbox example (examples/inbox/): three curators that must all allow a send, then the owner's approval.
from pathlib import Path  # noqa: E402

from fausth.harness import read_harness_file  # noqa: E402

INBOX = Path(__file__).resolve().parents[3] / "examples" / "inbox"


class _Curators(_Host):
    """The curators' host: a curator looks the address up and its verdict ends the run with a decision."""

    def __init__(self, contacts):
        super().__init__()
        self.contacts = contacts
        self.task = None

    def model(self, request):
        last = request["messages"][-1]
        if last["role"] == "user":
            self.task = last["text"]
            return {"tool_calls": [{"tool": "contacts_lookup", "args": {"address": self.task}}]}
        return {"text": "ALLOW" if self.task in self.contacts else f"DENY {self.task} is not a contact"}

    def call(self, id, input):
        if id == "contacts_lookup":
            return {"ok": True, "result": input["address"] in self.contacts}
        line = input["message"]
        verdict = {"decision": "allow"} if line == "ALLOW" else {"decision": "deny", "text": line[5:]}
        return {"ok": True, "result": {"decision": "end", "result": verdict}}


def test_the_inbox_example():
    inbox = read_harness_file(INBOX / "harness.yaml")
    assert not harness_errors(inbox)
    to = ["ann@example.org", "bo@example.org", "cy@example.org"]
    send = {"tool": "send", "args": {"to": to, "subject": "Lunch", "body": "Yes, Friday."}, "call_id": "call_1"}
    curators = _Curators(set(to))
    host = _Host([{"ok": True, "result": "Ann: lunch on Friday?"}],
                 [{"tool_calls": [{"tool": "inbox_read", "args": {}, "call_id": "call_0"}]}, {"tool_calls": [send]}],
                 launch=launcher(curators))
    log = run(inbox, host)
    assert [r["tasks"] for r in host.launches] == [to] and host.launches[0]["max_concurrent"] == 3
    assert [(e["hook"], e["decision"]) for e in log.entries if e["type"] == "hook"] == [("curators", "allow"),
                                                                                       ("ask-owner", "defer")]
    assert end(log)["deferred"] == ["call_1"]
    # the owner approves; the host sent it and hands the result to the session's next run
    resumed = _Host(replies=[{"text": "I answered Ann."}], user=(), session={"id": "inbox", "position": 2, "resume": {
        "conversation": conversation(inbox, log.entries), "answers": [{"call_id": "call_1", "ok": True, "result": "sent"}]}})
    log2 = run(inbox, resumed)
    assert [e["type"] for e in log2.entries] == ["run_start", "system", "resume", "tool_result", "assistant", "run_end"]
    assert end(log2)["reason"] == "stop"
    # a stranger among the recipients: that curator's deny is the decision, and nothing waits
    curators = _Curators({"ann@example.org"})
    host = _Host([], [{"tool_calls": [send]}, {"text": "I won't write to strangers."}], launch=launcher(curators))
    log = run(inbox, host)
    deny = next(e for e in log.entries if e["type"] == "hook")
    assert (deny["decision"], deny["text"]) == ("deny", "bo@example.org is not a contact")
    assert end(log)["reason"] == "stop"
