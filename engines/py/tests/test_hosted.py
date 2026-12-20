"""A hosted run must log what the engine's own run logs (spec §15): each fixture that a hosted run can carry is driven
the way a host drives one (the host asks the model, runs the calls the engine lets through, gives the user's
messages) and its log must equal the fixture's expected log byte for byte."""
import json
from pathlib import Path

import pytest

from fausth.harness import harness_errors, read_harness
from fausth.hosted import HostedRun
from fausth.replay import replay_files
from fausth.values import canonical, parse_json

ROOT = Path(__file__).resolve().parents[3] / "conformance" / "fixtures"
# Fixtures whose run a host that runs the reply's calls in the model's order can't carry: their `post_response`
# `modify` reorders the calls (§15).
REORDERS = ["v07-post-response-modify"]
# Files a hosted run has no counterpart of yet: interrupts, reloads, detached runs, token counts, histories, sessions.
UNHOSTED = ["interrupts.jsonl", "reloads.jsonl", "detached.jsonl", "tokens.jsonl", "history.json", "session.json",
            "host_values.jsonl", "host_text.jsonl"]


def lines(path: Path) -> list:
    return [parse_json(l) for l in path.read_text("utf-8").split("\n") if l.strip()] if path.exists() else []


def hostable(d: Path, h: dict) -> bool:
    if any((d / f).exists() for f in UNHOSTED):
        return False
    if d.name.startswith("infra-") or d.name in REORDERS:  # infrastructure failures are the host's own
        return False
    text = canonical(h)
    if '"core_spawn"' in text or '"launch"' in text or h.get("tool_concurrency") == "parallel":
        return False
    # a run that ends with an infrastructure failure or a host's end is the host's own business
    if any(l.get("end") is True or "error" in l for l in lines(d / "model.jsonl")):
        return False
    if any(l.get("end") is True for l in lines(d / "user.jsonl")):
        return False
    return (d / "expected.log.jsonl").exists()


def drive(d: Path, harness: dict) -> tuple[str, HostedRun]:
    model, tools, user = lines(d / "model.jsonl"), lines(d / "tools.jsonl"), lines(d / "user.jsonl")
    values_file = d / "host_values.json"
    values = json.loads(values_file.read_text("utf-8")) if values_file.exists() else None

    def answer(id: str) -> dict:
        line = tools.pop(0) if tools else None
        if line is None or line.get("id") != id:
            raise AssertionError(f"tools.jsonl has no answer for {id}")
        return {k: v for k, v in line.items() if k != "id"}

    run = HostedRun(harness, values=(lambda: values) if values is not None else None,
                    handler=lambda id, _input: answer(id))
    while True:
        action = run.next()
        if action["kind"] == "ended":
            break
        if action["kind"] == "user":
            if not user:
                run.close()
            else:
                run.submit(str(user.pop(0)["text"]))
            continue
        assert model, "model.jsonl has no more responses"
        reaction = run.respond(model.pop(0))
        if reaction["kind"] != "go":
            continue
        # the reply's calls, as the host holds them: the ids of the logged reply
        reply = next(e for e in reversed(run.entries) if e["type"] == "assistant" and "depth" not in e)
        for call in reply["tool_calls"]:
            verdict = run.verdict(call["call_id"])
            if not verdict["run"]:
                continue
            run.ran(call["call_id"], answer(verdict["tool"]))
            run.shown(call["call_id"])
    return run.done(10).text(), run


def _cases() -> list[str]:
    out = []
    for d in sorted(ROOT.iterdir()):
        h = read_harness((d / "harness.json").read_text("utf-8"))
        if not harness_errors(h) and hostable(d, h):
            out.append(d.name)
    return out


@pytest.mark.parametrize("name", _cases())
def test_hosted(name):
    d = ROOT / name
    expected = (d / "expected.log.jsonl").read_text("utf-8")
    log, run = drive(d, read_harness((d / "harness.json").read_text("utf-8")))
    assert log == expected
    # what the run recorded replays to the same log
    assert replay_files(run.fixture())[0] == expected


def test_hostable_count():
    # the TypeScript engine's hosted test drives the same fixtures
    assert len(_cases()) == 82


def test_reordering_modify_fails_the_run():
    d = ROOT / REORDERS[0]
    log, _ = drive(d, read_harness((d / "harness.json").read_text("utf-8")))
    assert json.loads(log.strip().split("\n")[-1])["reason"] == "infra_failure"


BRIEF = '{"spec": "harness/0.7.8", "name": "brief", "prompt": "Be brief."}'


def test_unsendable_request_fails_the_run_and_replays():
    run = HostedRun(read_harness(BRIEF))
    assert run.next()["kind"] == "user"
    assert run.submit("Hi.")["kind"] == "request"
    run.fail("hosted: the host can't send this request")
    assert run.next() == {"kind": "ended", "reason": "infra_failure"}
    log = run.done(10).text()
    assert replay_files(run.fixture())[0] == log


def test_abort_while_waiting_for_the_user_ends_as_the_hosts_and_replays():
    run = HostedRun(read_harness(BRIEF))
    assert run.next()["kind"] == "user"
    run.abort()
    assert run.next() == {"kind": "ended", "reason": "host_end"}
    log = run.done(10).text()
    assert replay_files(run.fixture())[0] == log
