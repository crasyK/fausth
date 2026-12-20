"""A hosted run (spec §15): another harness (Claude Code, pi) owns the loop and the model call; the engine runs the
harness file beside it and decides at the host's events. The engine's run is unchanged: this module is a Host whose
answers come from the host's events, and a set of methods that tell the host what the engine decided.

The engine runs in a thread of its own and waits whenever it asks the host something. The host's side (the methods of
HostedRun) reads the engine's events only while the engine waits or has ended, so what it sees doesn't depend on
timing; a question the engine can't answer without the host raises instead of waiting for ever.
"""
from __future__ import annotations

import copy
import threading
from typing import Any, Callable

from .engine import HostEnd, InfraFailure, run
from .log import TOP, Log
from .render import render
from .values import argument_text

# The text the host shows for a call the engine dropped (a `post_response` `modify` left it out): the model reads that
# it did not run.
NOT_RUN = "This call was not run."

class _Slot:
    """An answer the engine waits for."""

    def __init__(self) -> None:
        self.done = False
        self.value: Any = None
        self.error: BaseException | None = None


class HostedRun:
    """The engine's run of `harness`, driven by a host.

    `values()` gives the host's values (§2.1); `on_entry(entry)` hears every log entry as it is appended;
    `host_text(text, tool, args)` gives the host's part of an engine text (§8.2); `handler(id, input)` answers a
    handler's binding (§3.2) and raises InfraFailure when it can't.

    Actions are dicts: `{kind: "request", request}`, `{kind: "user"}`, `{kind: "ended", reason}`. A verdict is
    `{run: True, tool, args}` or `{run: False, text}`; a reaction `{kind: "go"}`, `{kind: "retry", request}` or
    `{kind: "ended", reason}`; what the host ran gives `{ok: True, result}` or `{ok: False, error}`.
    """

    def __init__(self, harness: dict[str, Any], *, values: Callable[[], dict[str, Any]] | None = None,
                 on_entry: Callable[[dict[str, Any]], None] | None = None,
                 host_text: Callable[[str, str, str], str | None] | None = None,
                 handler: Callable[[str, Any], Any] | None = None) -> None:
        self.harness = harness
        self.events: list[dict[str, Any]] = []
        self.entries: list[dict[str, Any]] = []
        self._cv = threading.Condition()
        self._busy = True  # the engine is running (not waiting for the host)
        self._closed = False
        self._aborted = False
        self._reason: str | None = None
        self._log: Log | None = None
        self._error: BaseException | None = None
        self._user: tuple[dict[str, Any], _Slot] | None = None
        # What the host gave the engine, as a fixture's files record it (§14): the run replays from `fixture()`.
        self._recorded: dict[str, Any] = {"model": [], "tools": [], "user": [], "host_text": [], "values": None}
        self._options = {"values": values, "on_entry": on_entry, "host_text": host_text, "handler": handler}
        self._thread = threading.Thread(target=self._main, name="fausth-hosted", daemon=True)
        self._thread.start()

    # --- the engine's side: a Host whose answers wait for the host's events ---

    def _main(self) -> None:
        try:
            log = run(self.harness, _Host(self))
            reason = str(log.entries[-1].get("reason", "stop")) if log.entries else "stop"
            with self._cv:
                self._log = log
                self._end(reason)
        except BaseException as err:  # noqa: BLE001 (handed to the host by `done`)
            with self._cv:
                self._error = err
                self._end("infra_failure")

    def _end(self, reason: str) -> None:
        if self._reason is None:
            self._reason = reason
            self._push({"t": "ended", "reason": reason})
        self._busy = False
        self._cv.notify_all()

    def _push(self, e: dict[str, Any]) -> None:
        self.events.append(e)
        self._cv.notify_all()

    def _wait(self, event: dict[str, Any], slot: _Slot) -> Any:
        """Called by the engine's thread: push `event` and wait for its answer."""
        with self._cv:
            event["slot"] = slot
            self._push(event)
            self._busy = False
            self._cv.notify_all()
            while not slot.done:
                self._cv.wait()
        if slot.error is not None:
            raise slot.error
        return slot.value

    def _answer(self, slot: _Slot, value: Any = None, error: BaseException | None = None) -> None:
        """Called with the lock held: the engine runs again."""
        slot.value, slot.error, slot.done = value, error, True
        self._busy = True
        self._cv.notify_all()

    # --- the host's side ---

    def _find(self, start: int, pick: Callable[[dict[str, Any]], bool]) -> int:
        """The first event at or after `start` that `pick` takes, once the engine waits for the host or has ended."""
        with self._cv:
            self._settle()
            for i in range(start, len(self.events)):
                if pick(self.events[i]):
                    return i
        raise RuntimeError("hosted: the engine waits for the host, and nothing the host was asked about happened")

    def _settle(self) -> None:
        """With the lock held: wait until the engine waits for the host or has ended."""
        while self._busy:
            self._cv.wait()

    def _open(self, e: dict[str, Any]) -> bool:
        return "slot" in e and not e.get("answered")

    def next(self) -> dict[str, Any]:
        """The engine's next action that the host has not answered: a request to send, a user message to give, or the
        run's end."""
        e = self.events[self._find(0, lambda x: (x["t"] in ("request", "user") and self._open(x)) or x["t"] == "ended")]
        if e["t"] == "request":
            return {"kind": "request", "request": e["request"]}
        if e["t"] == "user":
            return {"kind": "user"}
        return {"kind": "ended", "reason": e["reason"]}

    def submit(self, text: str) -> dict[str, Any]:
        """The user's message: the engine's next action once its `user_prompt` and `session_start` hooks ran. A `user`
        action means the message was denied (its text is `denial()`)."""
        pending = self.next()
        if pending["kind"] != "user":
            raise RuntimeError(f"the engine waits for no user message ({pending['kind']})")
        self._answer_user(text)
        return self.next()

    def _answer_user(self, text: str | None) -> None:
        with self._cv:
            self._settle()
            e = next((x for x in reversed(self.events) if x["t"] == "user" and self._open(x)), None)
            if e is None:
                return
            e["answered"] = True
            if text is not None:
                self._recorded["user"].append({"text": text})
            self._answer(e["slot"], text)

    def denial(self) -> str:
        """The text of the latest denial of a user message (`user_prompt` `deny`), for a host that drops the prompt."""
        deny = next((e for e in reversed(self.entries) if e.get("type") == "hook" and e.get("event") == "user_prompt"
                     and e.get("decision") == "deny"), None)
        return deny["text"] if deny is not None and isinstance(deny.get("text"), str) else ""

    def respond(self, response: Any) -> dict[str, Any]:
        """The host's model answered the pending request; returns once the reply's `post_response` hooks ran."""
        with self._cv:
            self._settle()
            i = next((n for n, x in enumerate(self.events) if x["t"] == "request" and self._open(x)), -1)
            if i < 0:
                raise RuntimeError("no request is waiting for a response")
            e = self.events[i]
            e["answered"] = True
            self._recorded["model"].append(copy.deepcopy(response))
            self._answer(e["slot"], response)
        # The reply's assistant entry, then its post_response hooks; the first event past them ends the chain.
        a = self._find(i + 1, lambda x: (x["t"] == "entry" and x["e"]["type"] == "assistant" and "depth" not in x["e"])
                       or x["t"] == "ended")
        if self.events[a]["t"] == "ended":
            return {"kind": "ended", "reason": self._reason}
        past = self._find(a + 1, lambda x: not (x["t"] == "entry" and x["e"]["type"] == "hook"
                                                and x["e"].get("event") == "post_response"))
        decisions = [x["e"].get("decision") for x in self.events[a + 1:past]]
        if "end" in decisions:
            self._find(past, lambda x: x["t"] == "ended")
            return {"kind": "ended", "reason": self._reason}
        if "retry" in decisions:
            nxt = self.next()
            if nxt["kind"] == "request":
                return {"kind": "retry", "request": nxt["request"]}
            return {"kind": "ended", "reason": self._reason or "stop"}
        return {"kind": "go"}

    def verdict(self, call_id: str) -> dict[str, Any]:
        """Whether the engine runs the reply's call `call_id`, and with what arguments; or the text the model reads in
        its place (a deny, an unknown tool, failed arguments, a call a `post_response` `modify` dropped)."""
        def about(x: dict[str, Any]) -> bool:
            return (x["t"] == "call" and x["call_id"] == call_id) or (x["t"] == "entry" and x["e"].get("call_id") == call_id)

        def past(x: dict[str, Any]) -> bool:
            return x["t"] in ("request", "user", "ended")

        start = self._reply_start(call_id)
        if self.events[start]["t"] == "ended":
            return {"run": False, "text": NOT_RUN}
        order = [c["call_id"] for c in self.events[start]["e"]["tool_calls"]]

        # The engine asks for a later call of the reply first: a `post_response` `modify` reordered the calls, and a
        # host that runs them in the model's order would wait for ever. The run fails (§15: the host's order holds).
        def reordered(x: dict[str, Any]) -> bool:
            return (x["t"] == "call" and self._open(x) and x["call_id"] in order and call_id in order
                    and order.index(x["call_id"]) > order.index(call_id))

        first = self._find(start + 1, lambda x: about(x) or past(x) or reordered(x))
        e0 = self.events[first]
        if e0["t"] == "call" and e0["call_id"] != call_id:
            with self._cv:
                e0["answered"] = True
                self._answer(e0["slot"], error=InfraFailure(
                    f"hosted: the harness reordered the reply's calls ({e0['call_id']} before {call_id})"))
            return {"run": False, "text": NOT_RUN}
        if past(e0):
            return {"run": False, "text": NOT_RUN}
        decided = self._find(first, lambda x: (x["t"] == "call" and x["call_id"] == call_id) or not about(x))
        e = self.events[decided]
        if e["t"] == "call" and e["call_id"] == call_id:
            if e.get("answered"):
                return {"run": False, "text": NOT_RUN}
            return {"run": True, "tool": e["tool"], "args": e["args"]}
        return {"run": False, "text": self._shown_text(call_id)}

    def ran(self, call_id: str, answer: dict[str, Any]) -> None:
        """The host ran the call: its answer (`{ok: True, result}` or `{ok: False, error}`) goes to the engine."""
        with self._cv:
            self._settle()
            e = next((x for x in self.events if x["t"] == "call" and x["call_id"] == call_id and self._open(x)), None)
            if e is None:
                raise RuntimeError(f"no call {call_id} is waiting for its answer")
            e["answered"] = True
            self._recorded["tools"].append({"id": e["tool"], **answer})
            self._answer(e["slot"], answer)

    def shown(self, call_id: str) -> str:
        """What the model reads of call `call_id`, once the engine is done with it (its result checked, its `post_tool`
        hooks run)."""
        at = self._find(0, lambda x: (x["t"] == "call" and x["call_id"] == call_id) or x["t"] == "ended")
        if self.events[at]["t"] == "call":
            self._find(at + 1, lambda x: not (x["t"] == "entry" and x["e"].get("call_id") == call_id))
        return self._shown_text(call_id)

    @staticmethod
    def contexts(request: dict[str, Any]) -> list[str]:
        """The texts a request carries after its latest assistant message besides tool results: the contexts the
        engine added after the calls (`post_tool`, `pre_request`, `stop` `add_context` and `continue`), for a host that
        can only attach text to its own next request."""
        roles = [m["role"] for m in request["messages"]]
        last = len(roles) - 1 - roles[::-1].index("assistant") if "assistant" in roles else -1
        return [m["text"] for m in request["messages"][last + 1:] if m["role"] != "tool"]

    def fixture(self) -> dict[str, str]:
        """The run as a fixture's input files (§14), by the keys `replay_files` takes: replaying them with the engine's
        own run gives this run's log. A run the host aborted records the model's end."""
        # in their own member order: an argument text follows the model's (§9.4), the tool order is part of the run
        # (§2 `harness_hash`)
        def jsonl(xs: list[Any]) -> str:
            return "".join(argument_text(x) + "\n" for x in xs)

        with self._cv:
            r = self._recorded
            files = {"harness": argument_text(self.harness), "model": jsonl(r["model"]), "tools": jsonl(r["tools"]),
                     "user": jsonl(r["user"])}
            if r["values"] is not None:
                files["host_values"] = argument_text(r["values"])
            if r["host_text"]:
                files["host_text"] = jsonl(r["host_text"])
        return files

    def close(self) -> None:
        """The host's conversation is over: the engine's next `user()` gets None and the run ends."""
        with self._cv:
            self._closed = True
        self._answer_user(None)

    def fail(self, message: str) -> None:
        """The host can't send the pending request as the engine rendered it (§15: what a host can't carry fails the
        run): the run ends as an infrastructure failure."""
        with self._cv:
            self._settle()
            e = next((x for x in self.events if x["t"] == "request" and self._open(x)), None)
            if e is None:
                raise RuntimeError("no request is waiting for a response")
            e["answered"] = True
            self._recorded["model"].append({"error": message})
            self._answer(e["slot"], error=InfraFailure(message))

    def abort(self) -> None:
        """Stop the run from the host's side (`host_end`)."""
        with self._cv:
            self._settle()
            self._closed = self._aborted = True
            if any(x["t"] == "request" and self._open(x) for x in self.events):
                self._recorded["model"].append({"end": True})
            for x in self.events:
                if x["t"] in ("request", "call") and self._open(x):
                    x["answered"] = True
                    self._answer(x["slot"], error=HostEnd("the host ended the run"))
            for x in reversed(self.events):
                if x["t"] == "user" and self._open(x):
                    x["answered"] = True
                    self._recorded["user"].append({"end": True})
                    self._answer(x["slot"], error=HostEnd("the host ended the run"))
                    break

    def done(self, timeout: float | None = None) -> Log:
        """The run's log once it ended; raises what ended the engine's thread if it failed."""
        self._thread.join(timeout)
        if self._thread.is_alive():
            raise TimeoutError("the run has not ended")
        if self._error is not None:
            raise self._error
        assert self._log is not None
        return self._log

    def _reply_start(self, call_id: str) -> int:
        """Index of the assistant entry whose reply holds `call_id`, or of the run's end."""
        return self._find(0, lambda x: x["t"] == "ended" or (
            x["t"] == "entry" and x["e"]["type"] == "assistant"
            and any(c["call_id"] == call_id for c in x["e"]["tool_calls"])))

    def _shown_text(self, call_id: str) -> str:
        with self._cv:
            entries = list(self.entries)
        request = render(self.harness, entries, TOP)
        m = next((x for x in request["messages"] if x["role"] == "tool" and x["call_id"] == call_id), None)
        return m["text"] if m is not None else NOT_RUN


class _Host:
    """The engine's host in a hosted run: every answer waits for the host's events."""

    def __init__(self, run: HostedRun) -> None:
        self._run = run
        o = run._options
        if o["values"] is not None:
            def host_values() -> dict[str, Any]:
                if run._recorded["values"] is None:
                    run._recorded["values"] = o["values"]()
                return run._recorded["values"]
            self.host_values = host_values
        if o["host_text"] is not None:
            def host_text(text: str, tool: str, args: str) -> str | None:
                t = o["host_text"](text, tool, args)
                run._recorded["host_text"].append({"text": t})
                return t
            self.host_text = host_text

    def user(self) -> str | None:
        r = self._run
        with r._cv:
            if r._aborted:
                raise HostEnd("the host ended the run")
            if r._closed:
                return None
        return r._wait({"t": "user"}, _Slot())

    def model(self, request: dict[str, Any]) -> Any:
        return self._run._wait({"t": "request", "request": request}, _Slot())

    def call(self, id: str, input: Any) -> Any:
        """A handler's binding (a tool's call comes through `call_tool`)."""
        r = self._run
        handler = r._options["handler"]
        if handler is None:
            raise InfraFailure(f"{id}: the host binds no handlers")
        try:
            a = handler(id, input)
        except BaseException:
            r._recorded["tools"].append({"id": id, "unreachable": True})
            raise
        r._recorded["tools"].append({"id": id, **a} if isinstance(a, dict) else {"id": id})
        return a

    def call_tool(self, id: str, input: Any, call_id: str) -> Any:
        return self._run._wait({"t": "call", "call_id": call_id, "tool": id, "args": input}, _Slot())

    def interrupts(self, step: int) -> list[dict[str, str]]:
        return []

    def entry(self, e: dict[str, Any]) -> None:
        r = self._run
        with r._cv:
            r.entries.append(e)
            r._push({"t": "entry", "e": e})
        f = r._options["on_entry"]
        if f is not None:
            f(e)
