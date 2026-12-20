"""The log (spec §7) and the view that hooks see (§5.3)."""
from __future__ import annotations

from dataclasses import dataclass
from typing import Any, Callable

from .values import canonical


@dataclass(frozen=True)
class Scope:
    """Where a run writes: the top level (depth 0), or a child of the `core_spawn` call `parent_call`."""

    depth: int = 0
    parent_call: str | None = None


TOP = Scope()


class Log:
    """One log for a whole run, child runs included: `seq` counts from 1 across all of it."""

    def __init__(self, on_entry: Callable[[dict[str, Any]], None] | None = None) -> None:
        """`on_entry` hears each entry as it is appended: a host that drives the run from outside (a hosted run)
        reads the log as it grows."""
        self.entries: list[dict[str, Any]] = []
        self._on_entry = on_entry

    def append(self, scope: Scope, type: str, members: dict[str, Any]) -> dict[str, Any]:
        """Append an entry written by the run in `scope`. Absent members are left out by the caller
        (None is JSON null, a valid `result`)."""
        entry: dict[str, Any] = {"seq": len(self.entries) + 1, "type": type, **members}
        if scope.depth > 0:
            entry["depth"] = scope.depth
            entry["parent_call"] = scope.parent_call
        self.entries.append(entry)
        if self._on_entry is not None:
            self._on_entry(entry)
        return entry

    def text(self) -> str:
        """JSON Lines: one canonical object per line, each line ending with "\\n"."""
        return "".join(canonical(e) + "\n" for e in self.entries)


def call_id(assistant_seq: int, index: int) -> str:
    return f"c{assistant_seq}-{index}"


def in_scope(e: dict[str, Any], scope: Scope) -> bool:
    return e.get("depth", 0) == scope.depth and e.get("parent_call") == scope.parent_call


def view(entries: list[dict[str, Any]], scope: Scope, resolve: Callable[[str], str] = lambda n: n) -> list[dict[str, Any]]:
    """The view of the run in `scope` (§5.3): its finished tool calls, delivered interrupts and the results of detached
    runs it was handed (§13.2). `resolve` gives the tool a call's name resolves to (§8.3)."""
    calls: dict[str, dict[str, Any]] = {}
    out: list[dict[str, Any]] = []
    step = 0
    for e in entries:
        if not in_scope(e, scope):
            continue
        if e["type"] == "assistant":
            step = e["step"]
            for c in e["tool_calls"]:
                calls[c["call_id"]] = {"step": e["step"], "tool": resolve(c["tool"]), "args": c["args"]}
        elif e["type"] == "hook" and "call" in e:
            for c in e["call"]:  # a `post_response` decision's host-run calls (§5.4), of the reply's step
                calls[c["call_id"]] = {"step": step, "tool": resolve(c["tool"]), "args": c["args"]}
        elif e["type"] == "hook" and e["event"] == "post_response" and e["decision"] == "modify":
            for c in e["calls"]:  # a renamed call runs under its new name (§5.4)
                if c["call_id"] in calls:
                    calls[c["call_id"]]["tool"] = resolve(c["tool"])
        elif e["type"] == "hook" and "call_id" in e:
            call = calls.get(e["call_id"])
            if call is not None and e["decision"] == "modify":
                call["args"] = e["args"]  # pre_check and pre_tool: the arguments the call ran with
            if call is not None and e["decision"] == "deny":
                out.append({**call, "ok": False, "error": e["text"]})
        elif e["type"] == "tool_result":
            call = calls.get(e["call_id"])
            if call is None:
                continue
            out.append({**call, "ok": True, "result": e["result"]} if e["ok"] else {**call, "ok": False, "error": e["error"]})
        elif e["type"] == "interrupt":
            out.append({"step": e["step"], "interrupt": {"source": e["source"], "text": e["text"]}})
        elif e["type"] == "detached":
            out.append({"step": e["step"], "detached": {"id": e["id"], "text": e["text"]}})
    return out
