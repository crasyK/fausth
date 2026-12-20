"""The replay host (spec §14): answers a run from a fixture's recorded files."""
from __future__ import annotations

import json
from pathlib import Path
from typing import Any

from .engine import HostEnd, InfraFailure, run
from .harness import harness_errors, read_harness
from .values import canonical, parse_json


# A fixture's files (§14) by the key `replay_files` takes them under; the recorded ones are optional.
FILES = {"harness": "harness.json", "model": "model.jsonl", "tools": "tools.jsonl", "user": "user.jsonl",
         "interrupts": "interrupts.jsonl", "reloads": "reloads.jsonl", "host_values": "host_values.json",
         "host_values_steps": "host_values.jsonl", "detached": "detached.jsonl", "host_text": "host_text.jsonl",
         "tokens": "tokens.jsonl", "history": "history.json", "session": "session.json"}


def _lines(text: str | None) -> list[Any]:
    return [parse_json(line) for line in (text or "").split("\n") if line.strip()]


def read_fixture(directory: str | Path) -> dict[str, str]:
    """A fixture directory's files as texts, by their keys in FILES."""
    d = Path(directory)
    return {k: (d / name).read_text("utf-8") for k, name in FILES.items() if (d / name).exists()}


def replay(directory: str | Path) -> tuple[str, str]:
    """Replay a fixture directory; returns the log and the rendered requests as JSON Lines."""
    try:
        return replay_files(read_fixture(directory))
    except _InvalidHarness as err:
        raise ValueError(f"{directory}: invalid harness: {err}") from None


class _InvalidHarness(ValueError):
    pass


def replay_files(files: dict[str, str]) -> tuple[str, str]:
    """Replay a fixture from its files' texts (keys as in FILES); returns the log and the rendered requests as JSON
    Lines."""
    harness = read_harness(files["harness"])
    errors = harness_errors(harness)
    if errors:
        raise _InvalidHarness("; ".join(errors))
    model, tools, user, pending, reloads = (
        _lines(files.get(n)) for n in ("model", "tools", "user", "interrupts", "reloads"))
    requests: list[str] = []
    # the host's values when a hook fires (§2.1, §14)
    values = json.loads(files["host_values"]) if "host_values" in files else {}
    value_steps = _lines(files.get("host_values_steps"))  # `{step, values}`: values that hold from that step on
    detached = _lines(files.get("detached"))  # `{step, id, text}`: results of detached runs (§13.2)
    host_texts = _lines(files.get("host_text"))  # `{text}`: the host's part of each engine text that asks (§8.2)
    counts = _lines(files.get("tokens"))  # `{tokens, messages?}`: the host's token counts, in order (§5.5)
    # the messages a launched run starts from (§13.1); the session the run belongs to (§13.3)
    history = parse_json(files["history"]) if "history" in files else None
    session = parse_json(files["session"]) if "session" in files else None

    def answer(id: str) -> Any:
        line = tools.pop(0) if tools else None
        if line is None or line.get("id") != id or line.get("unreachable") is True:
            raise InfraFailure(f"tools.jsonl has no answer for {id}")
        return {k: v for k, v in line.items() if k != "id"}

    def run_answer(id: str) -> Any:
        line = answer(id)
        if line.get("ok") is not True or set(line) != {"ok", "result"}:
            raise InfraFailure(f"the launched run of {id} has no answer")
        return line["result"]

    class _Host:
        def user(self) -> str | None:
            if not user:
                return None
            line = user.pop(0)
            if line.get("end") is True:
                raise HostEnd("user.jsonl ends the run")
            if not isinstance(line.get("text"), str):
                raise InfraFailure("a user.jsonl line has no text")
            return line["text"]

        def model(self, request: dict[str, Any]) -> Any:
            requests.append(canonical(request) + "\n")
            if not model:
                raise InfraFailure("model.jsonl has no more responses")
            line = model.pop(0)
            if line.get("end") is True:
                raise HostEnd("model.jsonl ends the run")
            if "error" in line:
                raise InfraFailure(str(line["error"]))
            return line

        def call(self, id: str, input: Any) -> Any:
            return answer(id)

        def launch(self, request: dict[str, Any]) -> list[Any]:
            # One line per launched run, in task order: `{id, ok: true, result}`, the run's answer (§13.1, §14).
            return [run_answer(request["id"]) for _ in request["tasks"]]

        def call_parallel(self, calls: list[dict[str, Any]]) -> list[dict[str, Any]]:
            # The calls finish in the order of their lines: each line answers the first call of its id not answered; a
            # launch takes one line per run and finishes at its last.
            out = []
            open_calls = [{**c, "index": i, "runs": []} for i, c in enumerate(calls)]
            while open_calls:
                at = next((i for i, c in enumerate(open_calls) if tools and c["id"] == tools[0].get("id")), -1)
                if at < 0:
                    raise InfraFailure("tools.jsonl has no answer for the parallel calls")
                c = open_calls[at]
                if "launch" not in c:
                    open_calls.pop(at)
                    out.append({"index": c["index"], "answer": answer(c["id"])})
                    continue
                c["runs"].append(run_answer(c["id"]))
                if len(c["runs"]) == len(c["launch"]["tasks"]):
                    open_calls.pop(at)
                    out.append({"index": c["index"], "answer": c["runs"]})
            return out

        def detached(self, step: int) -> list[dict[str, Any]]:
            due = [line for line in detached if line["step"] <= step]
            detached[:] = [line for line in detached if line["step"] > step]
            return [{k: v for k, v in line.items() if k != "step"} for line in due]

        def wait_detached(self) -> list[dict[str, Any]]:
            due = list(detached)
            detached.clear()
            return [{k: v for k, v in line.items() if k != "step"} for line in due]

        def host_text(self, name: str, tool: str, args: str) -> str | None:
            # The next line's text; none when the file has no more lines (the engine writes "").
            if not host_texts:
                return None
            line = host_texts.pop(0)
            if not isinstance(line.get("text"), str):
                raise InfraFailure("a host_text.jsonl line has no text")
            return line["text"]

        def tokens(self, input: Any) -> Any:
            if not counts:
                raise InfraFailure("tokens.jsonl has no more counts")
            return counts.pop(0)

        def history(self) -> Any:
            return history

        def session(self) -> Any:
            return session

        def interrupts(self, step: int) -> list[dict[str, str]]:
            due = [line for line in pending if line["step"] <= step]
            pending[:] = [line for line in pending if line["step"] > step]
            return [{"source": line.get("source"), "text": line.get("text")} for line in due]

        def host_values(self) -> dict[str, Any]:
            # The values from host_values.json, then those of every host_values.jsonl line whose step has come.
            now = dict(values)
            for line in value_steps:
                if line["step"] <= len(requests):
                    now.update(line["values"])
            return now

        def harness(self, step: int) -> Any:
            if not reloads or reloads[0]["step"] > step:
                return None
            return reloads.pop(0)["harness"]

    log = run(harness, _Host())
    return log.text(), "".join(requests)
