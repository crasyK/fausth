"""The run loop (spec §8), hooks (§5, §6) and child runs (§10)."""
from __future__ import annotations

import re
from typing import Any, Callable, Protocol

from . import conditions as cond
from .harness import (SPAWN_INPUT, TEXTS, TURN, VOTES, fill, fill_with, harness_errors, harness_hash, live_names,
                      refresh_names, resolve_tool, with_has_placeholders)
from .log import TOP, Log, Scope, call_id, in_scope, view
from .render import args_text, hook_wrapper, render, render_parts, reply_check, values_of
from .schema import argument_reasons, compile_schema, required_reasons
from .values import (REPAIRS, argument_text, canonical, excerpt, lenient_read, parse_json, python_dumps_text,
                     sorted_ascii_text)


class InfraFailure(Exception):
    pass


class HostEnd(Exception):
    """Raised by a host to end the run (its user left, `timeout_ms` passed): `host_end` (§12.2)."""


class Host(Protocol):
    """What the engine needs from a host (§13). Methods raise InfraFailure when they can't answer, and
    HostEnd when the host ends the run (§8, §12.2)."""

    def user(self) -> str | None:
        """The next user message, or None when the conversation is over."""

    def model(self, request: dict[str, Any]) -> Any: ...

    def call(self, id: str, input: Any) -> Any:
        """Call the binding of a tool or handler; the answer is checked by the engine (§3.3)."""

    # Optional: call_tool(id, input, call_id) -> call the binding of a tool for the model's call `call_id`, its id in
    # the log (§7), which a host that runs the model's calls itself (a hosted run, §15) matches its own to. A host
    # without it is asked `call(id, input)`.
    # Optional: entry(entry) -> hears every log entry as it is appended, children's included (a hosted run reads the
    # log as it grows).

    def interrupts(self, step: int) -> list[dict[str, str]]:
        """Interrupts queued for delivery at this step boundary, in arrival order (§11)."""

    # Optional: harness(step) -> a replacement harness to take at this step boundary, or None (§12.3).
    # Optional: reasons(tool, args) -> the reasons text for arguments that failed a tool's input schema, from the
    # host's own validator, or None for the engine's (§8.1). After a pre_check `modify`, `args` are the modified ones.
    # Optional: host_values() -> the host's values at this moment, for the strings of a hook's `with` when the hook
    # fires and for the refreshed names before every request (§2.1). A host without it has none.
    # Optional: host_text(name, tool, args) -> the host's part of an engine text, `{host}` (§8.2): for `unknown_tool`,
    # from the name the model called and its argument text; None for "".
    # Optional: detached(step) -> results of detached runs (§13.2) that finished since the last call, `{id, text}` in
    # the order they finished; asked at every top-level step boundary and before the next user message.
    # Optional: wait_detached() -> asked when the conversation has no user message left: wait for the detached runs
    # still running whose results go to the next turn, and return their results ([] when none runs).
    # Optional: tokens(input) -> `{tokens}` or `{tokens, messages}`: the host's count of a hook's request (§5.5), for a
    # hook whose `when` or `cut` counts tokens; `input` is the hook input without `view`.
    # Optional: history() -> the messages a launched run starts from (§13.1), or None; asked once, at the run's start.
    # Optional: session() -> the session a top-level run belongs to (§13.3), `{id, position, runs?, carry?}`, or None;
    # asked once, before `run_start`.
    # Optional: call_parallel(calls) -> run a reply's calls together (`tool_concurrency: parallel`, §8): `calls` are
    # `{id, input}`, or `{id, launch}` for a tool the file binds to launched runs (§13.1); the answers `{index, answer}`
    # in the order they finished, a launch's answer the list `launch` would give. A host without it calls them in turn.
    # Optional: launch(request) -> run the launched runs of a tool or handler with `launch` (§3.2, §13.1): `request` is
    # `{id, harness, tasks, history?, max_concurrent?}`; the answers, one per task in task order, each the run's answer
    # (its `end`'s `result`, else its last assistant text). A run without an answer raises InfraFailure.


LIMITS = ("max_steps", "max_tool_calls", "max_depth", "max_continues", "max_hook_text", "max_context_text")
DEFAULTS = {"max_steps": 1000, "max_tool_calls": 1000, "max_depth": 1, "max_continues": 3, "max_hook_text": 4000}

# Decisions each event allows besides `allow` (§4), and what a failed built-in check becomes (§6).
ALLOWED = {
    "session_start": ("add_context",),
    "user_prompt": ("deny", "replace", "add_context"),
    "pre_request": ("replace_context", "add_context", "rewrite", "end"),
    "post_response": ("modify", "retry", "end"),
    "pre_check": ("modify", "reject"),
    "pre_tool": ("deny", "modify", "add_context", "defer"),
    "post_tool": ("replace", "add_context", "end"),
    "stop": ("continue", "add_context", "end"),
    "interrupt": ("deny", "add_context"),
}
PUSH_BACK = {"pre_tool": "deny", "user_prompt": "deny", "interrupt": "deny", "stop": "continue", "post_tool": "add_context"}
ENDS_CHAIN = ("deny", "continue", "retry", "end", "reject", "defer")
# The members a `hook` entry logs when its decision has them (§7).
LOGGED = ("text", "args", "shown", "args_text", "calls", "keep", "wrap", "message", "messages", "system", "keep_reply",
          "replace_context", "role", "join", "lead", "before", "transient", "request", "sticky", "results", "call",
          "render", "carry", "result")
# The placement members of an unwrapped text (§5.4): its role, how it joins a neighbour, how long it stays.
PLACEMENT = ("role", "join", "lead", "transient")
# The events whose `add_context` takes `wrap` (§5.4); `continue` takes it too.
WRAPS = ("user_prompt", "pre_request", "stop")
# What the response says beyond its text and calls, logged in the `assistant` entry as given (§7, §14).
RESPONSE_EXTRAS = ("reasoning", "reasoning_opaque", "usage", "finish", "failure", "cached")
# The decisions that take `wrap: false` beside their `text` on one event (§5.4, 0.7.6): the text is the tool message.
WRAPPED_RESULTS = (("pre_tool", "deny"), ("post_tool", "replace"))
_INDEX = re.compile(r"(?:0|[1-9][0-9]*)\Z")
_SOURCE = re.compile(r"[a-zA-Z0-9_-]{1,64}\Z")
_ENGINE_ID = re.compile(r"c[0-9]+-[0-9]+\Z")  # the form of the engine's own call ids (§7)
_NOWHERE = object()


class _Ended(Exception):
    def __init__(self, reason: str) -> None:
        super().__init__(reason)
        self.reason = reason


def run(harness: dict[str, Any], host: Host) -> Log:
    """Run a validated harness to its end and return the log."""
    log = Log(getattr(host, "entry", None))
    _Run(harness, host, log, TOP, _top_limits(harness), {"step": 0}, None, []).run(None)
    return log


def _top_limits(harness: dict[str, Any]) -> dict[str, int]:
    limits = {n: harness.get("limits", {}).get(n, DEFAULTS.get(n)) for n in LIMITS}
    limits["max_context_text"] = harness.get("limits", {}).get("max_context_text", limits["max_hook_text"])
    return limits


class _Run:
    def __init__(self, harness: dict[str, Any], host: Host, log: Log, scope: Scope, limits: dict[str, int],
                 counter: dict[str, int], parent: _Run | None, inherited: list[tuple[dict[str, Any], _Run]]) -> None:
        self.harness, self.host, self.log, self.scope, self.limits = harness, host, log, scope, limits
        self.counter = counter  # the current step (§8), shared by every run in the log
        self.parent, self.inherited = parent, inherited
        self.steps_used = 0  # requests and tool calls of this run and its children (§8, §10)
        self.tool_calls_used = 0
        self.last_text = ""
        self.turn = 0  # the step at which this run's latest user message was admitted (§5.3)
        self.held: list[dict[str, str]] = []  # detached results for the next user messages (§13.2)
        self.reply: dict[str, Any] | None = None  # the current reply as logged and modified, for `post_tool` (§5.3)
        self.fired: dict[str, tuple[int, dict[str, Any]]] = {}  # each hook's latest firing: its seq and filled `with`
        self.over: set[str] = set()  # the reply's calls beyond their tool's `max_per_reply` (§8)
        self.formats: dict[str, Callable[[Any], bool]] = {}  # compiled response formats' schemas, by canonical form
        self.session: dict[str, Any] | None = None  # the session the top-level run belongs to (§13.3)
        self.carry = parent.carry if parent is not None else ""  # `${CARRY}`: what the session's previous run handed on
        self.carried: str | None = None  # the latest `carry` of this run's `stop` hooks, for its `run_end` (§13.3)
        self.result: tuple[Any] | None = None  # the `result` of the `end` that ended the run, for its `run_end` (§13.1)
        self.deferred: list[str] = []  # the reply's deferred calls (§8), in the order the reply's calls run
        self._compile()

    def _compile(self) -> None:
        self.schemas: dict[str, Callable[[Any], bool]] = {}
        for tid, t in self.harness.get("tools", {}).items():
            if tid == "core_spawn":
                self.schemas["tools.core_spawn.input"] = compile_schema(SPAWN_INPUT)
            for k in ("input", "output"):
                if k in t:
                    self.schemas[f"tools.{tid}.{k}"] = compile_schema(t[k])
        for hid, h in self.harness.get("handlers", {}).items():
            if "input" in h:
                self.schemas[f"handlers.{hid}.input"] = compile_schema(h["input"])

    @property
    def step(self) -> int:
        return self.counter["step"]

    def argument_text(self, call: dict[str, Any], indented: bool = False) -> str:
        """A call's argument text in this run's harness's form (§9.4), compact or indented."""
        form = self.harness.get("argument_text", "model_order")
        ascii = True
        if isinstance(form, dict):  # `{form: python_dumps, ascii}` (§9.4)
            form, ascii = form["form"], form["ascii"]
        raw = call.get("raw") or None  # an empty `raw` reads as {} (§14): only `as_sent` keeps it
        if form == "sorted_ascii":
            return sorted_ascii_text(raw if raw is not None else argument_text(call["args"]), indented)
        if form == "python_dumps":
            return python_dumps_text(raw if raw is not None else argument_text(call["args"]), indented, ascii)
        if form == "as_sent" and not indented and "raw" in call:
            return call["raw"]
        return argument_text(call["args"], indented)

    def modified_text(self, args: Any, given: str | None, indented: bool = False) -> str:
        """The argument text of arguments a `pre_check` hook modified (§5.4, §9.4): the hook's `args_text`, else the
        arguments written as for a call without `raw`."""
        if given is None:
            return self.argument_text({"args": args}, indented)
        return given if not indented else self.argument_text({"args": args, "raw": given}, True)

    def text(self, name: str, values: dict[str, str]) -> str:
        """One of the engine's texts (§8.2): the harness's wording, else the default."""
        return fill(self.harness.get("texts", {}).get(name, TEXTS[name][1]), values)

    def shown_name(self, name: str) -> str:
        """The name a call shows (§8.3): the model's, or with `name_shown: resolved` the tool it resolves to."""
        if self.harness.get("name_shown") == "model":
            return name
        return resolve_tool(self.harness, name) or name

    def view(self) -> list[dict[str, Any]]:
        """The view of this run (§5.3), its calls under the tools they resolve to (§8.3)."""
        return view(self.log.entries, self.scope, lambda n: resolve_tool(self.harness, n) or n)

    @property
    def hooks(self) -> list[tuple[dict[str, Any], _Run]]:
        """Each hook with the run whose harness declared it (inherited hooks keep their harness, §10)."""
        return self.inherited + [(hook, self) for hook in self.harness.get("hooks", [])]

    def _ancestry(self) -> list[_Run]:
        runs, r = [], self
        while r is not None:
            runs.append(r)
            r = r.parent
        return runs

    def append(self, type: str, members: dict[str, Any]) -> dict[str, Any]:
        return self.log.append(self.scope, type, members)

    def run(self, task: str | None) -> str:
        """Run to the end. A child's only user message is its task; the top level asks the host."""
        start: dict[str, Any] = {"harness_hash": harness_hash(self.harness), "depth": self.scope.depth}
        failed = False
        if self.parent is None:
            try:
                self.session = _check_session(self._ask_none("session"))
            except InfraFailure:
                failed = True
            if self.session is not None:
                self.carry = self.session.get("carry", "")
                start["session"] = {k: self.session[k] for k in ("id", "position")}
                if self.carry != "":
                    start["session"]["carry"] = self.carry
        self.append("run_start", start)
        try:
            if failed:
                raise InfraFailure("malformed session")
            if self.parent is None:
                self._refresh(True)
            self._start()
            resume = self.session.get("resume") if self.session is not None else None
            if resume is not None:
                self._resume(resume)
            elif self.parent is None:
                self._history()
            pending = task
            if resume is not None or (self.parent is None and self.harness.get("start") == "request"):
                self._turn()  # the first turn has no user message (§8 step 2, §13.3)
            while True:
                source = None
                if self.parent is not None:
                    text = pending
                else:
                    # Detached results for the next turn come first (§13.2); then the user; then the runs still running.
                    text = None
                    self._take_detached(self._ask("detached", self.step))
                    if not self.held:
                        text = self.host.user()
                        if text is None:
                            self._take_detached(self._ask("wait_detached"))
                    if self.held and text is None:
                        nxt = self.held.pop(0)
                        text, source = nxt["text"], nxt["id"]
                pending = None
                if text is None:
                    raise _Ended("stop")
                if not isinstance(text, str) or not _is_json(text):
                    raise InfraFailure("malformed user message")
                decisions = self._chain("user_prompt", {"message": text})
                if any(d["decision"] == "deny" for d in decisions):
                    continue
                replaced = [d["text"] for d in decisions if d["decision"] == "replace"]
                self.append("user", {"text": replaced[-1] if replaced else text,
                                     **({"detached": source} if source is not None else {})})
                self.turn = self.step
                self._turn()
        except _Ended as e:
            reason = e.reason
        except InfraFailure:
            reason = "infra_failure"
        except HostEnd:
            reason = "host_end"
        end: dict[str, Any] = {"reason": reason}
        if reason == "deferred":
            end["deferred"] = list(self.deferred)
        if self.carried is not None:
            end["carry"] = self.carried
        if reason == "harness_end" and self.result is not None:
            end["result"] = self.result[0]
        self.append("run_end", end)
        return reason

    def _start(self) -> None:
        """Run the `session_start` hooks and log the assembled system prompt (§9.1)."""
        contexts = self._chain("session_start", {})
        # Contexts with `message` are context messages, not part of the system prompt (§9.1).
        system = self.harness["prompt"] + "".join(
            "\n\n" + hook_wrapper("session_start", d["hook"]["id"], d["decision"], d["text"])
            for d in contexts if "message" not in d)
        self.append("system", {"text": system})

    def _history(self) -> None:
        """A run's first messages: the session's earlier runs as the file's `session.history` selects them (§13.3),
        then a launched run's caller's history its binding hands over (§13.1); logged once, after the `system` entry,
        when there are any."""
        earlier: list[dict[str, Any]] = []
        decl = self.harness.get("session", {}).get("history")
        if decl is not None and self.session is not None:
            earlier = cond.session_history(self.session.get("runs", []), decl)
        f = getattr(self.host, "history", None)
        messages = f() if f is not None else None
        if messages is not None and not (isinstance(messages, list) and _is_json(messages)
                                         and all(cond.is_message(m) for m in messages)):
            raise InfraFailure("malformed history")
        messages = earlier + (messages or [])
        if messages:
            self.append("history", {"messages": messages})

    def _resume(self, resume: dict[str, Any]) -> None:
        """A run that resumes a deferring run's conversation (§13.3): the `resume` entry, then each deferred call's answer
        as its `tool_result`, in the order of the calls; no hooks run for them, and they are no calls of this run."""
        conversation, answers = resume["conversation"], resume["answers"]
        last = next((i for i in range(len(conversation) - 1, -1, -1) if conversation[i]["role"] == "assistant"), -1)
        answered = {m["call_id"] for m in conversation[last + 1:] if m["role"] == "tool"}
        open_calls = [c for c in conversation[last]["tool_calls"] if c["call_id"] not in answered] if last >= 0 else []
        by_id = {a["call_id"]: a for a in answers}
        if not open_calls or len(by_id) != len(answers) or set(by_id) != {c["call_id"] for c in open_calls}:
            raise InfraFailure("the resume's answers don't answer the deferred calls")
        self.append("resume", {"messages": conversation})
        for c in open_calls:
            a = by_id[c["call_id"]]
            tid = resolve_tool(self.harness, c["tool"])
            if a.get("expired") is True:
                answer = {"ok": False, "error": self.text("deferred_expired", {"tool": self.shown_name(c["tool"])})}
            elif a["ok"] is True:
                answer = _check_answer({"ok": True, "result": a["result"]},
                                       self.schemas.get(f"tools.{tid}.output") if tid is not None else None)
            else:
                answer = {"ok": False, "error": a["text"]}
            self._result(c, tid if tid is not None else c["tool"], answer)

    def _boundary(self) -> None:
        """The top-level step boundary (§8 step 3.1): a replacement harness, then queued interrupts."""
        take = getattr(self.host, "harness", None)
        new = take(self.step) if take is not None else None
        if new is not None:
            if harness_errors(new):
                raise InfraFailure("the host's replacement harness is not valid")
            self.harness = new
            self.limits = _top_limits(new)
            self._compile()
            self.append("harness_changed", {"harness_hash": harness_hash(new)})
            self._refresh(True)
            self._start()
            if self.steps_used >= self.limits["max_steps"]:
                raise _Ended("limit")
        for interrupt in self.host.interrupts(self.step):
            if not (isinstance(interrupt, dict) and isinstance(interrupt.get("source"), str)
                    and _SOURCE.match(interrupt["source"]) and isinstance(interrupt.get("text"), str)
                    and _is_json(interrupt["text"])):
                raise InfraFailure("malformed interrupt")
            source, text = interrupt["source"], interrupt["text"]
            if any(d["decision"] == "deny" for d in self._chain("interrupt", {"interrupt": {"source": source, "text": text}})):
                continue
            self.append("interrupt", {"source": source, "text": text, "step": self.step})
        self._take_detached(self._ask("detached", self.step))

    def _ask_none(self, method: str) -> Any:
        """An optional host method's answer, or None for a host without it."""
        f = getattr(self.host, method, None)
        return f() if f is not None else None

    def _ask(self, method: str, *args: Any) -> Any:
        """An optional host method's answer, or [] for a host without it."""
        f = getattr(self.host, method, None)
        return f(*args) if f is not None else []

    def _take_detached(self, results: Any) -> None:
        """Results of detached runs (§13.2): a `pending` one is logged now (and in the view from then on), a `next_turn`
        one waits for the next user message. Anything else than `{id, text}` of a detached tool or handler of this
        harness is an infrastructure failure."""
        if not isinstance(results, list):
            raise InfraFailure("malformed detached results")
        for r in results:
            rid = r.get("id") if isinstance(r, dict) else None
            tools, handlers = self.harness.get("tools", {}), self.harness.get("handlers", {})
            declared = (tools.get(rid) if rid in tools else handlers.get(rid)) if isinstance(rid, str) else None
            if not (isinstance(r, dict) and len(r) == 2 and isinstance(r.get("text"), str) and _is_json(r["text"])
                    and declared is not None and declared.get("detach") is True):
                raise InfraFailure("malformed detached result")
            if declared.get("deliver") == "pending":
                self.append("detached", {"id": rid, "text": r["text"], "step": self.step})
            else:
                self.held.append({"id": rid, "text": r["text"]})

    def _refresh(self, start: bool) -> None:
        """The values of the refreshed names (§2.1): at the start, every name the live texts use; before each request,
        the refreshed ones whose values changed, each logged in a `values` entry."""
        names = live_names(self.harness) if start else sorted(refresh_names(self.harness))
        if not names:
            return
        get = getattr(self.host, "host_values", None)
        now = (get() if get is not None else None) or {}
        known = values_of(self.log.entries, self.scope)
        changed = {}
        for name in names:
            v = now.get(name)
            if not isinstance(v, str) or not _is_json(v):
                raise InfraFailure(f"no value for ${{{name}}}")
            if known.get(name) != v:
                changed[name] = v
        if changed:
            self.append("values", {"values": changed})

    def _turn(self) -> None:
        continued = 0
        while True:
            if self.steps_used >= self.limits["max_steps"]:
                raise _Ended("limit")
            if self.parent is None:
                self._boundary()
                self._refresh(False)
            if any(d["decision"] == "end" for d in self._chain("pre_request", {})):
                raise _Ended("harness_end")
            request, head, groups = render_parts(self.harness, self.log.entries, self.scope)
            check = reply_check(self.harness, self.log.entries, self.scope)
            response = _check_response(self.host.model(request))
            response_format = request.get("params", {}).get("response_format")
            self.counter["step"] += 1
            for r in self._ancestry():
                r.steps_used += 1
            for text in response.get("attempts", []):
                self.append("attempt", {"step": self.step, "text": text})
            given = response.get("tool_calls", [])
            calls = self._logged_calls(given)
            self.last_text = response.get("text", "")
            members = {"step": self.step, "text": self.last_text, "tool_calls": calls}
            members.update((k, response[k]) for k in RESPONSE_EXTRAS if k in response)
            self.append("assistant", members)
            # The reply as logged, each call with the model's `raw` text (§5.3); the request it answers.
            reply = {"text": self.last_text,
                     "tool_calls": [{**call, **({"raw": c["raw"]} if "raw" in c else {})} for call, c in zip(calls, given)]}
            reply.update((k, response[k]) for k in RESPONSE_EXTRAS if k in response and k != "usage")
            if check is not None and "failure" not in response:
                schema = check.get("schema", (response_format or {}).get("schema"))
                reply.update(self._read_output({"schema": schema} if schema is not None else {}, self.last_text,
                                               check.get("lenient", False)))
            elif response_format is not None and "failure" not in response:
                reply.update(self._read_output(response_format, self.last_text))
            decisions = self._chain("post_response", {"reply": reply, "context": request["messages"], "head": head,
                                                      "groups": groups})
            if any(d["decision"] == "end" for d in decisions):
                raise _Ended("harness_end")
            if any(d["decision"] == "retry" for d in decisions):
                continue
            if "failure" in response:
                raise InfraFailure("the model response failed and no post_response hook answered it")
            pairs = list(zip(calls, given))
            modified = [d["calls"] for d in decisions if d["decision"] == "modify"]
            self.reply = reply
            if modified:
                # Only the listed calls run, in that order, under their names (§5.4).
                by_id = {call["call_id"]: (call, c) for call, c in pairs}
                pairs = [({**by_id[m["call_id"]][0], "tool": m["tool"]}, by_id[m["call_id"]][1]) for m in modified[-1]]
                originals = {c["call_id"]: c for c in reply["tool_calls"]}
                self.reply = {**reply, "tool_calls": [{**originals[m["call_id"]], "tool": m["tool"]} for m in modified[-1]]}
            self.over = self._over_limit(pairs)
            if self.harness.get("tool_concurrency") == "parallel":
                self._parallel(pairs)
            else:
                for call, c in pairs:
                    self._tool_call(call, c)
            if self.deferred:
                order = [call["call_id"] for call, _ in pairs]
                self.deferred.sort(key=order.index)
                raise _Ended("deferred")  # the run waits for the deferred calls' answers (§8, §13.3)
            if pairs:
                continue
            if continued < self.limits["max_continues"]:
                stop = self._chain("stop", {"message": self.last_text, "continued": continued})
                if any(d["decision"] == "end" for d in stop):
                    raise _Ended("harness_end")
                if any(d["decision"] == "continue" for d in stop):
                    continued += 1
                    continue
            return

    def _read_output(self, response_format: dict[str, Any], text: str, lenient: Any = False) -> dict[str, Any]:
        """The engine's reading of a structured reply (§5.3, §14): `output`, the text read as JSON (with a lenient check,
        after its repairs, and `output_text`, the value written back) when it is valid against the schema, else
        `invalid_output: true`."""
        raw: str | None = text
        if lenient is not False:
            raw = lenient_read(text, REPAIRS if lenient is True else lenient)
        try:
            if raw is None:
                raise ValueError("no reading")
            value = parse_json(raw)
            canonical(value)
        except (ValueError, RecursionError):
            return {"invalid_output": True}
        if "schema" in response_format:
            key = canonical(response_format["schema"])
            if key not in self.formats:
                self.formats[key] = compile_schema(response_format["schema"])
            if not self.formats[key](value):
                return {"invalid_output": True}
        out: dict[str, Any] = {"output": value}
        if lenient is not False:
            out["output_text"] = python_dumps_text(raw)
        return out

    def _over_limit(self, pairs: list[tuple[dict[str, Any], dict[str, Any]]]) -> set[str]:
        """The calls of a reply beyond their tool's `max_per_reply` (§3.2, §8): each tool's later calls, in run order."""
        seen: dict[str, int] = {}
        over: set[str] = set()
        tools = self.harness.get("tools", {})
        for call, _ in pairs:
            tid = resolve_tool(self.harness, call["tool"])
            if tid is None or "max_per_reply" not in tools[tid]:
                continue
            seen[tid] = seen.get(tid, 0) + 1
            if seen[tid] > tools[tid]["max_per_reply"]:
                over.add(call["call_id"])
        return over

    def _logged_calls(self, calls: list[dict[str, Any]]) -> list[dict[str, Any]]:
        """The response's calls as the log holds them (§7): ids, argument texts, malformed texts."""
        seq = len(self.log.entries) + 1
        used = {c["call_id"] for e in self.log.entries if e["type"] == "assistant" for c in e["tool_calls"]}
        out = []
        for i, c in enumerate(calls):
            # The provider's id, unless it is empty, taken, or of the engine's form (§7).
            given = c.get("call_id")
            cid = given if given and given not in used and not _ENGINE_ID.match(given) else call_id(seq, i)
            used.add(cid)
            if "malformed" in c:
                # Its arguments go back as {} (§9.4), or with `as_sent` as the model wrote them.
                call = {"call_id": cid, "tool": c["tool"], "args": {}, "malformed": c["malformed"]}
                if self.harness.get("argument_text") == "as_sent":
                    call["args_text"] = c["malformed"]
                out.append(call)
                continue
            call = {"call_id": cid, "tool": c["tool"], "args": c["args"]}
            text = self.argument_text(c)  # written now, in the form of the harness that runs the call (§9.4)
            if text != canonical(c["args"]):
                call["args_text"] = text
            out.append(call)
        return out

    def _tool_call(self, call: dict[str, Any], response_call: dict[str, Any]) -> None:
        ready = self._prepare(call, response_call)
        if ready is None:
            return
        if "spawn" in ready:
            answer = ready["spawn"]
        elif "launch" in self.harness["tools"][ready["id"]]:
            answer = self._tool_launch(ready["id"], ready["args"])
        else:
            answer = self._call_tool(ready["id"], ready["args"], ready["call"]["call_id"])
        self._answered(ready, answer)

    def _call_tool(self, id: str, args: Any, call_id: str) -> Any:
        f = getattr(self.host, "call_tool", None)
        return self.host.call(id, args) if f is None else f(id, args, call_id)

    def _answered(self, p: dict[str, Any], answer: Any) -> None:
        """A call's binding answered: deferred (§3.3, 0.7.8), or its result checked, logged and its `post_tool` hooks."""
        if answer == {"deferred": True}:
            if self.parent is not None:
                raise InfraFailure("a binding deferred a call of a child run")
            self.deferred.append(p["call"]["call_id"])
            return
        self._finish(p, _check_answer(answer, self.schemas.get(f"tools.{p['id']}.output")))

    def _tool_launch(self, tid: str, args: Any, answers: Any = None) -> dict[str, Any]:
        """A tool bound to launched runs (§13.1): the run's answer, a fan-out's list (`collect`), or its judge's answer
        as the result."""
        decl = self.harness["tools"][tid]
        if answers is None:
            answers = self._launched(tid, decl, self._launch_request(tid, decl, args))
        if isinstance(decl.get("join"), dict):
            answers = self._launched(tid, decl, {"id": tid, "harness": decl["join"]["launch"], "tasks": [canonical(answers)]})
        return {"ok": True, "result": answers if decl.get("join") == "collect" else answers[0]}

    def _launch_request(self, id: str, decl: dict[str, Any], input: Any, context: Any = None) -> dict[str, Any]:
        """What the host launches for a tool or handler with `launch` (§13.1): a task for the input or for each item of
        the list at `each`, and the caller's history for a handler that takes it."""
        if "each" in decl:
            items = _at(input, decl["each"])
            if not isinstance(items, list):
                raise InfraFailure(f"{id}: each does not give a list")
        else:
            items = [input]
        tasks = []
        for item in items:
            v = _at(item, decl["task"]) if "task" in decl else item
            if v is _NOWHERE:
                raise InfraFailure(f"{id}: the task's path leads nowhere")
            tasks.append(v if isinstance(v, str) else canonical(v))
        request: dict[str, Any] = {"id": id, "harness": decl["launch"], "tasks": tasks}
        if "history" in decl:
            if not isinstance(context, list):
                raise InfraFailure(f"{id}: no context for the history")
            request["history"] = cond.select_history(context, decl["history"])
        if "max_concurrent" in decl:
            request["max_concurrent"] = decl["max_concurrent"]
        return request

    def _launched(self, id: str, decl: dict[str, Any], request: dict[str, Any]) -> list[Any]:
        """The host's answers to a launch request: one JSON value per task, in task order (§13.1)."""
        if not request["tasks"]:
            return []
        f = getattr(self.host, "launch", None)
        if f is None:
            raise InfraFailure(f"{id}: the host launches no runs")
        answers = f(request)
        if not (isinstance(answers, list) and len(answers) == len(request["tasks"]) and _is_json(answers)):
            raise InfraFailure(f"{id}: malformed launch answers")
        return answers

    def _handler_answer(self, hid: str, inp: dict[str, Any]) -> Any:
        """A handler's answer (§3.3): its binding's, or for a handler with `launch` the decision its runs give (§13.1):
        a run's answer that is an object with `decision` is that decision, any other answer `allow`; a vote holds or
        gives the first answer in item order that isn't `allow`; a judge's answer is the decision."""
        decl = self.harness.get("handlers", {}).get(hid)
        if decl is None or "launch" not in decl:
            return self.host.call(hid, inp)
        answers = self._launched(hid, decl, self._launch_request(hid, decl, inp, inp.get("context")))
        join = decl.get("join")
        as_decision = [a if isinstance(a, dict) and "decision" in a else {"decision": "allow"} for a in answers]
        if isinstance(join, dict) and "launch" in join:
            judged = self._launched(hid, decl, {"id": hid, "harness": join["launch"], "tasks": [canonical(answers)]})
            return {"ok": True, "result": judged[0] if isinstance(judged[0], dict) and "decision" in judged[0]
                    else {"decision": "allow"}}
        if join is None:
            return {"ok": True, "result": as_decision[0]}
        allows = sum(1 for a in as_decision if a["decision"] == "allow")
        n = len(as_decision)
        holds = (n == 0 or (join == "all_allow" and allows == n) or (join == "any_allow" and allows > 0)
                 or (join == "majority" and 2 * allows > n)
                 or (isinstance(join, dict) and allows >= min(join["quorum"], n)))
        if holds:
            return {"ok": True, "result": {"decision": "allow"}}
        return {"ok": True, "result": next(a for a in as_decision if a["decision"] != "allow")}

    def _parallel(self, pairs: list[tuple[dict[str, Any], dict[str, Any]]]) -> None:
        """A reply's calls run together (`tool_concurrency: parallel`, §8): each call up to its execution in order,
        then the bindings together, their results logged in the order they finished, each followed by its `post_tool`
        hooks."""
        ready = []
        for call, c in pairs:
            p = self._prepare(call, c)
            if p is None:
                continue
            if "spawn" in p:
                self._finish(p, p["spawn"])
                continue
            ready.append(p)
        if not ready:
            return
        tools = self.harness["tools"]
        inputs = []
        call_ids = []
        for p in list(ready):
            if "launch" not in tools[p["id"]]:
                inputs.append({"id": p["id"], "input": p["args"]})
                call_ids.append(p["call"]["call_id"])
                continue
            request = self._launch_request(p["id"], tools[p["id"]], p["args"])
            if not request["tasks"]:
                ready.remove(p)  # a fan-out over no items launches nothing: its answer is there now
                self._answered(p, self._tool_launch(p["id"], p["args"], []))
                continue
            inputs.append({"id": p["id"], "launch": request})
            call_ids.append(p["call"]["call_id"])
        if not ready:
            return
        together = getattr(self.host, "call_parallel", None)
        if together is not None:
            answers = together(inputs)
        else:
            answers = [{"index": i, "answer": self._launched(c["id"], tools[c["id"]], c["launch"]) if "launch" in c
                        else self._call_tool(c["id"], c["input"], call_ids[i])} for i, c in enumerate(inputs)]
        if not isinstance(answers, list) or len(answers) != len(ready):
            raise InfraFailure("malformed parallel answers")
        seen: set[int] = set()
        for a in answers:
            i = a.get("index") if isinstance(a, dict) else None
            if not (isinstance(i, int) and not isinstance(i, bool) and 0 <= i < len(ready) and i not in seen):
                raise InfraFailure("malformed parallel answers")
            seen.add(i)
            p = ready[i]
            answer = a.get("answer")
            if "launch" in inputs[i]:
                runs = answer
                if not (isinstance(runs, list) and len(runs) == len(inputs[i]["launch"]["tasks"]) and _is_json(runs)):
                    raise InfraFailure(f"{p['id']}: malformed launch answers")
                answer = self._tool_launch(p["id"], p["args"], runs)
            self._answered(p, answer)

    def _prepare(self, call: dict[str, Any], response_call: dict[str, Any]) -> dict[str, Any] | None:
        """A call up to its execution (§8 step 5): the limit, the tool it resolves to, `pre_check`, the argument check,
        `pre_tool`. None when the call is over (its result or deny is logged); a `core_spawn` call has run."""
        if self.tool_calls_used >= self.limits["max_tool_calls"]:
            raise _Ended("limit")
        for r in self._ancestry():
            r.tool_calls_used += 1
        name = self.shown_name(call["tool"])  # as the model named it (or a modify renamed it), shown as §8.3 says

        def shown() -> dict[str, str]:
            given = {"args": call["args"]} if "malformed" in response_call else response_call
            return {"tool": name, "args": args_text(call), "args_indented": self.argument_text(given, True)}

        tid = resolve_tool(self.harness, call["tool"])
        if tid is None:
            values = {**shown(), "host": self._host_text("unknown_tool", call["tool"], args_text(call))}
            self._result(call, call["tool"], {"ok": False, "error": self.text("unknown_tool", values)})
            return None
        if call["call_id"] in self.over:
            # Beyond the tool's `max_per_reply`: answered without running, no hooks (§8).
            values = {"tool": name, "max": canonical(self.harness["tools"][tid]["max_per_reply"])}
            self._result(call, tid, {"ok": False, "error": self.text("over_reply_limit", values)})
            return None
        # Repair before the check (§5.4): the hooks see the model's text; the last `modify` gives the arguments.
        before: dict[str, Any] = {"tool": tid, "args": call["args"]}
        if "raw" in response_call:
            before["raw"] = response_call["raw"]
        if "malformed" in call:
            before["malformed"] = call["malformed"]
        checks = self._chain("pre_check", {"call": before}, call, tid)
        rejected = [d for d in checks if d["decision"] == "reject"]
        if rejected:
            self._result(call, tid, {"ok": False, "error": rejected[0]["text"]})
            return None
        repairs = [d for d in checks if d["decision"] == "modify"]
        args = repairs[-1]["args"] if repairs else call["args"]
        if repairs:
            # The texts show the checked arguments, as `shown: modified` would (§8.2).
            given_text = repairs[-1].get("given")
            values = {"tool": name, "args": self.modified_text(args, given_text),
                      "args_indented": self.modified_text(args, given_text, True)}
            shown = lambda: values  # noqa: E731
        elif "malformed" in call:
            values = {"tool": name, "text": call["malformed"], "parse_error": response_call.get("parse_error", "")}
            self._result(call, tid, {"ok": False, "error": self.text("malformed_arguments", values)})
            return None
        tools = self.harness["tools"]
        level = "schema" if tid == "core_spawn" else tools[tid].get("check_arguments", self.harness.get("check_arguments", "schema"))
        schema = SPAWN_INPUT if tid == "core_spawn" else tools[tid].get("input")
        if level == "schema":
            fails = not self.schemas[f"tools.{tid}.input"](args)
        else:
            fails = level == "required" and bool(required_reasons(schema, args))
        if fails:
            own_reasons = getattr(self.host, "reasons", None)
            own = own_reasons(tid, args) if own_reasons is not None else None
            if own is not None and (not isinstance(own, str) or not _is_json(own)):
                raise InfraFailure("malformed reasons from the host")
            if own is not None:
                reasons = own
            else:
                reasons = argument_reasons(schema, args) if level == "schema" else "; ".join(required_reasons(schema, args))
            self._result(call, tid, {"ok": False, "error": self.text("invalid_arguments", {**shown(), "reasons": reasons})})
            return None
        pre = self._chain("pre_tool", {"call": {"tool": tid, "args": args}}, call, tid)
        if any(d["decision"] == "deny" for d in pre):
            return None
        if any(d["decision"] == "defer" for d in pre):
            self.deferred.append(call["call_id"])  # it waits for the host's answer in a later run (§8, §13.3)
            return None
        modified = [d["args"] for d in pre if d["decision"] == "modify"]
        args = modified[-1] if modified else args
        if tid == "core_spawn":
            spawn = self._spawn(call, args)
            return None if spawn is None else {"call": call, "id": tid, "args": args, "spawn": spawn}
        return {"call": call, "id": tid, "args": args}

    def _finish(self, p: dict[str, Any], answer: dict[str, Any]) -> None:
        """A call's answer logged, then its `post_tool` hooks (§8 step 5)."""
        self._result(p["call"], p["id"], answer)
        post = self._chain("post_tool", {"call": {"tool": p["id"], "args": p["args"]}, "result": answer}, p["call"], p["id"])
        if any(d["decision"] == "end" for d in post):
            raise _Ended("harness_end")  # the reply's later calls don't run (§5.4)

    def _host_text(self, name: str, tool: str, args: str) -> str:
        """The host's part of an engine text (§8.2): a string, or "" when the host has none."""
        f = getattr(self.host, "host_text", None)
        own = f(name, tool, args) if f is not None else None
        if own is None:
            return ""
        if not isinstance(own, str) or not _is_json(own):
            raise InfraFailure("malformed host text")
        return own

    def _result(self, call: dict[str, Any], tool: str, answer: dict[str, Any]) -> None:
        self.append("tool_result", {"call_id": call["call_id"], "tool": tool, **answer})

    def _spawn(self, call: dict[str, Any], args: dict[str, Any]) -> dict[str, Any] | None:
        """`core_spawn` (§10): the narrowing check, then the child run. None if the check denied it."""
        child = args["harness"]
        denial = self._narrowing(child)
        if denial is not None:
            text = excerpt(denial, self.limits["max_hook_text"])
            self.append("hook", {"hook": "core_spawn", "event": "pre_tool", "decision": "deny", "text": text,
                                 "call_id": call["call_id"]})
            return None
        limits = {n: child.get("limits", {}).get(n, self._allowance(n)) for n in LIMITS}
        scope = Scope(self.scope.depth + 1, call["call_id"])
        child_run = _Run(child, self.host, self.log, scope, limits, self.counter, self, self.hooks)
        reason = child_run.run(args["task"])
        if reason == "infra_failure":
            raise InfraFailure("the child run failed")
        if reason == "host_end":
            raise HostEnd("the host ended the run in a child")
        return {"ok": True, "result": {"text": child_run.last_text, "steps": child_run.steps_used,
                                       "tool_calls": child_run.tool_calls_used}}

    def _allowance(self, name: str) -> int:
        """How much of a limit a child may have: what is left of a budget, else the limit itself."""
        if name == "max_steps":
            return self.limits["max_steps"] - self.steps_used
        if name == "max_tool_calls":
            return self.limits["max_tool_calls"] - self.tool_calls_used
        return self.limits[name]

    def _narrowing(self, child: dict[str, Any]) -> str | None:
        """The first failed narrowing check's text (§10), or None if the child may run."""
        if harness_errors(child):
            return "child harness is not valid"
        tools, child_tools = self.harness.get("tools", {}), child.get("tools", {})
        for tid in sorted(child_tools):
            if tid not in tools:
                return f"child tool {tid} is not a parent tool"
            if canonical(child_tools[tid].get("input")) != canonical(tools[tid].get("input")):
                return f"child tool {tid} has a different input schema"
        for hid in sorted(child.get("handlers", {})):
            if hid not in self.harness.get("handlers", {}):
                return f"child handler {hid} is not a parent handler"
        for name in LIMITS:
            declared = child.get("limits", {}).get(name)
            if declared is not None and declared > self._allowance(name):
                return f"child limit {name} exceeds the parent's {canonical(self._allowance(name))}"
        if "core_spawn" in child_tools and not self.scope.depth + 1 < self.limits["max_depth"]:
            return f"child at depth {self.scope.depth + 1} may not spawn"
        return None

    def _chain(self, event: str, members: dict[str, Any], call: dict[str, Any] | None = None,
               tool: str | None = None) -> list[dict[str, Any]]:
        """Run the hooks of an event in order (§5.2), log each decision, and return the ones that act."""
        acting: list[dict[str, Any]] = []
        current = members.get("call")
        replaced = None
        message = members.get("message")
        reply = members.get("reply")
        key = tool if tool is not None else call["tool"] if call else members.get("interrupt", {}).get("source")
        for hook, owner in self.hooks:
            if hook["on"] != event or not _matches(hook.get("match", "*"), key):
                continue
            # The hook's conditions (§5.5): first those that read only the log.
            when = cond.conditions(hook.get("when"))
            if when and not self._holds([c for c in when if cond.stage(c) == 0], hook, event, call, current, reply):
                continue
            # The strings of `with`, filled with the host's values now (§2.1).
            w = hook.get("with", {})
            if with_has_placeholders(w):
                values = getattr(self.host, "host_values", None)
                try:
                    # `${CARRY}` is the session's (§13.3), whatever the host's values say.
                    w = fill_with(owner.harness, w, {**(values() if values is not None else {}), "CARRY": self.carry})
                except ValueError as e:
                    raise InfraFailure(f"hook {hook['id']}: {e}") from None
            # `changed` (§5.5): the filled member against its text at the latest firing of this hook or those `of` names.
            if not all(self._changed(c, hook, w) for c in when if cond.stage(c) == 3):
                continue
            inp: dict[str, Any] = {"event": event, "hook": hook["id"], "with": w, "step": self.step,
                                   "turn": self.turn, "view": self.view()}
            if current is not None:
                inp["call"] = current
            if "result" in members:
                inp["result"] = members["result"]
            if replaced is not None:
                inp["replaced"] = replaced
            if message is not None:
                inp["message"] = message
            if "continued" in members:
                inp["continued"] = members["continued"]
            if "interrupt" in members:
                inp["interrupt"] = dict(members["interrupt"])
            if reply is not None:
                inp["reply"] = reply
            if event == "post_tool" and self.reply is not None:
                inp["reply"] = self.reply
            head = members.get("head", 0)
            groups = members.get("groups", [])
            if event in ("pre_request", "stop", "post_tool"):
                # The request's messages as they would be rendered now (§5.3), on pre_request with its system prompt and
                # tools.
                request, head, groups = render_parts(self.harness, self.log.entries, self.scope)
                inp["context"] = request["messages"]
                if event == "pre_request":
                    inp["system"] = request["system"]
                    inp["tools"] = request["tools"]
            if event == "post_response":
                inp["context"] = members["context"]  # the request this response answers
            if event in ("pre_request", "stop", "post_response"):
                # The usage the run's last response reported (§5.3).
                last = next((e for e in reversed(self.log.entries)
                             if e["type"] == "assistant" and in_scope(e, self.scope)), None)
                if last is not None and "usage" in last:
                    inp["usage"] = last["usage"]

            # Then `messages` and the host's token count (§5.5), and the cut (§5.6).
            if when or "cut" in hook:
                conversation = len(inp["context"]) - head if "context" in inp else 0
                if not all(cond.in_range(conversation, c) for c in when if cond.stage(c) == 1):
                    continue
                counted = self._tokens(inp, conversation, "tokens" in hook.get("cut", {})) if cond.needs_tokens(hook) else None
                if not all(cond.tokens_in_range(counted, c) for c in when if cond.stage(c) == 2):
                    continue
                if counted is not None:
                    inp["tokens"] = counted["tokens"]
                if "cut" in hook:
                    inp["cut"] = cond.cut(hook["cut"], inp["context"], head, counted.get("messages") if counted else None)
            ids = [c["call_id"] for c in members["reply"]["tool_calls"]] if event == "post_response" else None
            d = self._decide(hook, owner, event, inp, w, head, groups, current["tool"] if current else None, ids)
            where = {"call_id": call["call_id"]} if call else {}
            if d is None:
                self.append("hook", {"hook": hook["id"], "event": event, "decision": "failed", **where})
                if hook.get("on_failure", "end") == "end":
                    raise InfraFailure(f"hook {hook['id']} failed")
                continue
            if "call" in d:
                # The host's calls get ids of the engine's form, from this entry's `seq` (§5.4, §7).
                seq = len(self.log.entries) + 1
                d["call"] = [self._host_call_entry(call_id(seq, i), c) for i, c in enumerate(d["call"])]
            entry = {"hook": hook["id"], "event": event, "decision": d["decision"]}
            entry.update((k, d[k]) for k in LOGGED if k in d)
            logged = self.append("hook", {**entry, **where})
            if "carry" in d:
                self.carried = d["carry"]
            if "result" in d:
                self.result = (d["result"],)
            if "call" in d:
                self._host_calls(d["call"])
            if d["decision"] == "allow":
                continue
            self.fired[hook["id"]] = (logged["seq"], w)
            acting.append(d)
            if d["decision"] == "modify" and event == "post_response":
                originals = {c["call_id"]: c for c in members["reply"]["tool_calls"]}
                reply = {**reply, "tool_calls": [{**originals[c["call_id"]], "tool": c["tool"]} for c in d["calls"]]}
            elif d["decision"] == "modify" and event == "pre_check":
                current = {"tool": current["tool"], "args": d["args"], **({"raw": current["raw"]} if "raw" in current else {})}
            elif d["decision"] == "modify":
                current = {"tool": current["tool"], "args": d["args"]}
            if d["decision"] == "replace" and event == "user_prompt":
                message = d["text"]
            elif d["decision"] == "replace":
                replaced = d["text"]
            if d["decision"] in ENDS_CHAIN:
                break
        return acting

    def _host_call_entry(self, cid: str, c: dict[str, Any]) -> dict[str, Any]:
        """A host-run call as its `hook` entry logs it (§5.4, §7): its id, tool, arguments and their text in the
        harness's form when it differs from the canonical one."""
        entry = {"call_id": cid, "tool": c["tool"], "args": c["args"]}
        text = self.argument_text({"args": c["args"]})
        if text != canonical(c["args"]):
            entry["args_text"] = text
        return entry

    def _host_calls(self, calls: list[dict[str, Any]]) -> None:
        """A `post_response` decision's calls (§5.4): each counted as a call, run by its tool's binding, its answer
        logged as its `tool_result`; no hooks run for them."""
        for c in calls:
            if self.tool_calls_used >= self.limits["max_tool_calls"]:
                raise _Ended("limit")
            for r in self._ancestry():
                r.tool_calls_used += 1
            answer = _check_answer(self.host.call(c["tool"], c["args"]), self.schemas.get(f"tools.{c['tool']}.output"))
            self._result(c, c["tool"], answer)

    def _changed(self, c: dict[str, Any], hook: dict[str, Any], w: dict[str, Any]) -> bool:
        """A `changed` condition (§5.5): whether the member's filled text differs from its text at the latest firing of
        this hook or of a hook `of` names, in this run; true when none of them has fired."""
        of = c.get("of", [])
        ids = [hook["id"], *(of if isinstance(of, list) else [of])]
        latest = max((self.fired[i] for i in ids if i in self.fired), key=lambda f: f[0], default=None)
        return latest is None or latest[1].get(c["changed"]) != w[c["changed"]]

    def _holds(self, when: list[dict[str, Any]], hook: dict[str, Any], event: str, call: dict[str, Any] | None,
               current: dict[str, Any] | None, reply: dict[str, Any] | None) -> bool:
        """Whether the conditions that read only the log hold (§5.5), in order."""
        if not when:
            return True
        resolve = lambda n: resolve_tool(self.harness, n) or n  # noqa: E731
        calls = cond.finished_calls(self.log.entries, self.scope, resolve)
        pending: list[dict[str, Any]] = []
        if event == "post_response" and reply is not None:
            pending = [{"tool": resolve(c["tool"]), "args": c["args"], "malformed": "malformed" in c, "finished": False}
                       for c in reply["tool_calls"]]
        elif event in ("pre_check", "pre_tool") and current is not None and call is not None:
            pending = [{"tool": current["tool"], "args": current["args"], "malformed": "malformed" in call,
                        "finished": False}]
        current_step = self.step if event in ("pre_check", "pre_tool", "post_tool") else None
        for c in when:
            if "count" in c:
                n = cond.count(c, self.log.entries, self.scope, hook["id"], calls)
                if not cond.in_range(n, c):
                    return False
            elif cond.streak(c, self.log.entries, self.scope, hook["id"], calls, pending, current_step) < c["min"]:
                return False
        return True

    def _tokens(self, inp: dict[str, Any], conversation: int, per_message: bool) -> dict[str, Any]:
        """The host's token count for a hook's request (§5.5): `{tokens}`, with a cut that counts tokens also
        `messages`, one count for each message of the conversation."""
        f = getattr(self.host, "tokens", None)
        if f is None:
            raise InfraFailure("the host counts no tokens")
        answer = f({k: v for k, v in inp.items() if k != "view"})
        if not (isinstance(answer, dict) and _is_count(answer.get("tokens")) and set(answer) <= {"tokens", "messages", "window"}
                and _is_count(answer.get("window", 0))):
            raise InfraFailure("malformed token count")
        if "messages" in answer and not (isinstance(answer["messages"], list) and all(_is_count(n) for n in answer["messages"])):
            raise InfraFailure("malformed token count")
        if per_message and len(answer.get("messages", [])) != conversation or (per_message and "messages" not in answer):
            raise InfraFailure("the token count has no count for each message")
        return {"tokens": int(answer["tokens"]), "window": int(answer.get("window", 0)),
                **({"messages": [int(n) for n in answer["messages"]]} if "messages" in answer else {})}

    def _decide(self, hook: dict[str, Any], owner: _Run, event: str, inp: dict[str, Any], w: dict[str, Any],
                head: int, groups: list[str], tool: str | None, ids: list[str] | None = None) -> dict[str, Any] | None:
        """One hook's decision (§5.4), or None if the hook failed."""
        def cap(text: str) -> str:
            return excerpt(text, self.limits["max_hook_text"])

        def cap_context(text: str) -> str:
            return excerpt(text, self.limits["max_context_text"])

        if hook["run"].startswith("core_"):
            if hook["run"] == "core_defer":
                if self.parent is not None:
                    return None  # a child run doesn't defer (§8)
                return {"hook": hook, "decision": "defer", **({"text": cap(w["text"])} if "text" in w else {})}
            if hook["run"] == "core_end":
                return {"hook": hook, "decision": "end", **({"text": cap(w["text"])} if "text" in w else {})}
            if hook["run"] == "core_context":
                # An unwrapped text or a context message is whole (§5.4).
                whole = w.get("wrap") is False or "message" in w
                d = {"hook": hook, "decision": "add_context", "text": w["text"] if whole else cap_context(w["text"])}
                d.update((k, w[k]) for k in ("wrap", "message", *PLACEMENT, "before") if k in w)
                return d
            if hook["run"] == "core_replace":
                return {"hook": hook, "decision": "replace", "text": w["text"]}  # the admitted message, whole (§5.4)
            failure = _check(hook["run"], w, self.step, self.turn, inp["view"])
            if failure is None:
                return {"hook": hook, "decision": "allow"}
            return {"hook": hook, "decision": PUSH_BACK[event], "text": cap(failure)}
        schema = owner.schemas.get(f"handlers.{hook['run']}.input")
        if schema is not None and not schema(inp):
            return None
        try:
            answer = self._handler_answer(hook["run"], inp)
        except InfraFailure:
            return None
        if not (isinstance(answer, dict) and answer.get("ok") is True and len(answer) == 2
                and isinstance(answer.get("result"), dict)):
            return None
        out = answer["result"]
        decision = out.get("decision")
        if not isinstance(decision, str) or (decision != "allow" and decision not in ALLOWED[event]):
            return None
        members = sorted(k for k in out if k != "decision")
        # A `post_response` decision's host-run calls (§5.4), a `stop` decision's carry (§13.3).
        extra: dict[str, Any] = {}
        if event == "post_response" and ("call" in out or "render" in out):
            if decision not in ("allow", "retry", "end"):
                return None
            calls = self._calls_of(out)
            if calls is None:
                return None
            extra = {"call": calls, **({"render": out["render"]} if "render" in out else {})}
            members = [k for k in members if k not in ("call", "render")]
            out = {k: v for k, v in out.items() if k not in ("call", "render")}
        if event == "stop" and "carry" in out:
            if not (isinstance(out["carry"], str) and _is_json(out["carry"])):
                return None
            extra = {"carry": out["carry"]}
            members = [k for k in members if k != "carry"]
            out = {k: v for k, v in out.items() if k != "carry"}
        d = self._decision(hook, owner, event, inp, out, decision, members, head, groups, tool, ids, cap, cap_context)
        return None if d is None else {**d, **extra}

    def _calls_of(self, out: dict[str, Any]) -> list[dict[str, Any]] | None:
        """A decision's `call`: one `{tool, input}` or a non-empty list of them, each `tool` a declared tool and its
        `input` passing the tool's check (§8); `render` a boolean. None if they are wrong."""
        given = out.get("call")
        if "render" in out and not isinstance(out["render"], bool):
            return None
        items = given if isinstance(given, list) else [given]
        if not items or not _is_json(items):
            return None
        tools = self.harness.get("tools", {})
        calls = []
        for c in items:
            if not (isinstance(c, dict) and set(c) == {"tool", "input"} and isinstance(c["tool"], str)
                    and c["tool"] in tools and c["tool"] != "core_spawn"):
                return None
            level = tools[c["tool"]].get("check_arguments", self.harness.get("check_arguments", "schema"))
            if level == "schema" and not self.schemas[f"tools.{c['tool']}.input"](c["input"]):
                return None
            if level == "required" and required_reasons(tools[c["tool"]].get("input"), c["input"]):
                return None
            calls.append({"tool": c["tool"], "args": c["input"]})
        return calls

    def _decision(self, hook: dict[str, Any], owner: _Run, event: str, inp: dict[str, Any], out: dict[str, Any],
                  decision: str, members: list[str], head: int, groups: list[str], tool: str | None,
                  ids: list[str] | None, cap: Callable[[str], str], cap_context: Callable[[str], str]) -> dict[str, Any] | None:
        if decision == "allow":
            return {"hook": hook, "decision": decision} if not members else None
        if decision == "modify" and event == "pre_check":
            return self._repair(hook, out, members)
        if decision == "modify" and event == "post_response":
            return _calls(hook, out, members, ids or [])
        if decision == "retry":
            return self._retry(hook, out, members, len(inp["context"]), head, groups, cap)
        if decision == "end":
            if not set(members) <= {"text", "result"} or ("text" in out and not (isinstance(out["text"], str) and _is_json(out["text"]))):
                return None
            if "result" in out and not _is_json(out["result"]):
                return None
            return {"hook": hook, "decision": decision, **({"text": cap(out["text"])} if "text" in out else {}),
                    **({"result": out["result"]} if "result" in out else {})}
        if decision == "defer":
            # A call that waits for the host (§5.4, 0.7.8); its `text` is the host's, not the model's.
            if self.parent is not None or members not in ([], ["text"]) \
                    or ("text" in out and not (isinstance(out["text"], str) and _is_json(out["text"]))):
                return None
            return {"hook": hook, "decision": decision, **({"text": cap(out["text"])} if "text" in out else {})}
        if decision == "reject":
            # The call's result, whole (§5.4).
            if members != ["text"] or not isinstance(out["text"], str) or not _is_json(out["text"]):
                return None
            return {"hook": hook, "decision": decision, "text": out["text"]}
        if decision == "rewrite":
            return _rewrite(hook, out, members, inp["context"])
        if decision == "replace" and event == "user_prompt":
            # The admitted message, whole (§5.4).
            if members != ["text"] or not isinstance(out["text"], str) or not _is_json(out["text"]):
                return None
            return {"hook": hook, "decision": decision, "text": out["text"]}
        if decision == "modify":
            if members not in (["args"], ["args", "text"]):
                return None
            if "text" in out and not isinstance(out["text"], str):
                return None
            if not _is_json(out["args"]) or not self.schemas[f"tools.{tool}.input"](out["args"]):
                return None
            d = {"hook": hook, "decision": decision, "args": out["args"]}
            if "text" in out:
                d["text"] = cap(out["text"])
            return d
        if decision == "replace_context":
            rc = self._replacement(out, len(inp["context"]), head, groups, cap)
            return None if rc is None else {"hook": hook, "decision": decision, **rc}
        if decision in ("add_context", "continue"):
            # Optional `wrap` where the event takes it, `message` on session_start (§5.4); those texts are whole. An
            # unwrapped text takes its placement (`role`, `join`, `lead`, `transient`), a `continue` request parameters.
            allowed = {"text", "wrap", "message", *PLACEMENT, *(("request", "sticky") if decision == "continue" else ()),
                       *(("before",) if decision == "add_context" and event == "user_prompt" else ())}
            if "text" not in members or not set(members) <= allowed:
                return None
            if not isinstance(out["text"], str) or not _is_json(out["text"]):
                return None
            if "wrap" in out and (not isinstance(out["wrap"], bool) or not (decision == "continue" or event in WRAPS)):
                return None
            if "message" in out and (event != "session_start" or not _is_context_message(out["message"])):
                return None
            placement = _placement(out, out.get("wrap") is False)
            params = self._params(out)
            if placement is None or params is None:
                return None
            if "before" in out:
                # A message of its own in front of the user's (§5.4): unwrapped, neither joining nor leading.
                if not isinstance(out["before"], bool) or out.get("wrap") is not False or "join" in out or "lead" in out:
                    return None
                placement["before"] = out["before"]
            whole = out.get("wrap") is False or "message" in out
            text = out["text"] if whole else cap_context(out["text"]) if decision == "add_context" else cap(out["text"])
            d = {"hook": hook, "decision": decision, "text": text}
            d.update((k, out[k]) for k in ("wrap", "message") if k in out)
            return {**d, **placement, **params}
        if (event, decision) in WRAPPED_RESULTS and members == ["text", "wrap"]:
            # The tool message is the text itself (§5.4, 0.7.6), logged whole.
            if not isinstance(out["text"], str) or not _is_json(out["text"]) or not isinstance(out["wrap"], bool):
                return None
            text = out["text"] if out["wrap"] is False else cap(out["text"])
            return {"hook": hook, "decision": decision, "text": text, "wrap": out["wrap"]}
        if members != ["text"] or not isinstance(out["text"], str) or not _is_json(out["text"]):
            return None
        return {"hook": hook, "decision": decision, "text": cap(out["text"])}

    def _params(self, out: dict[str, Any]) -> dict[str, Any] | None:
        """A decision's request parameters (§9.5): `request` and `sticky`. None if they are wrong."""
        if "request" not in out:
            return {} if "sticky" not in out else None
        request = request_params(out["request"], self.harness)
        if request is None or ("sticky" in out and not isinstance(out["sticky"], bool)):
            return None
        return {"request": request, **({"sticky": out["sticky"]} if "sticky" in out else {})}

    def _retry(self, hook: dict[str, Any], out: dict[str, Any], members: list[str], context: int, head: int,
               groups: list[str], cap: Callable[[str], str]) -> dict[str, Any] | None:
        """A `retry` (§5.4): optional `text`, `wrap`, `keep_reply`, a `replace_context` in that decision's shape, the
        placement of its text (its `transient` also for the kept reply) and request parameters."""
        if not set(members) <= {"text", "wrap", "keep_reply", "replace_context", *PLACEMENT, "request", "sticky"}:
            return None
        if any(k in out and not isinstance(out[k], bool) for k in ("wrap", "keep_reply")):
            return None
        if "text" in out and not (isinstance(out["text"], str) and _is_json(out["text"])):
            return None
        # Without a text, only `transient` applies (to the kept reply); with one, the text must be unwrapped.
        if "text" not in out:
            unwrapped = all(k == "transient" or k not in out for k in PLACEMENT)
        else:
            unwrapped = out.get("wrap") is False
        placement = _placement(out, unwrapped)
        params = self._params(out)
        if placement is None or params is None:
            return None
        d: dict[str, Any] = {"hook": hook, "decision": "retry", **placement, **params}
        if "text" in out:
            d["text"] = out["text"] if out.get("wrap") is False else cap(out["text"])
        d.update((k, out[k]) for k in ("wrap", "keep_reply") if k in out)
        if "replace_context" in out:
            if not isinstance(out["replace_context"], dict):
                return None
            rc = self._replacement(out["replace_context"], context, head, groups, cap)
            if rc is None:
                return None
            d["replace_context"] = rc
        return d

    def _replacement(self, out: dict[str, Any], context: int, head: int, groups: list[str],
                     cap: Callable[[str], str]) -> dict[str, Any] | None:
        """A `replace_context`'s members (§5.4), on `pre_request` or inside a `retry`: `text` with optional `keep` (at
        most the conversation's messages) and `wrap`, or a `messages` list; either with an optional `system`. `context`
        is the number of the hook input's context messages, `head` how many of them are context messages and `groups`
        their groups. Unwrapped texts, the list's and `system` are whole."""
        names = {k for k in out if k != "decision"}
        if not names <= {"text", "keep", "wrap", "messages", "system"}:
            return None
        if "system" in out and not (isinstance(out["system"], str) and _is_json(out["system"])):
            return None
        system = {"system": out["system"]} if "system" in out else {}
        if "messages" in out:
            if names & {"text", "keep", "wrap"} or not isinstance(out["messages"], list):
                return None
            seen: set[int] = set()
            named: set[str] = set()
            listing: list[dict[str, Any]] = []
            for m in out["messages"]:
                if not isinstance(m, dict):
                    return None
                if set(m) == {"keep"}:
                    i = m["keep"]
                    if not _is_count(i) or i < head or i >= context or int(i) in seen:
                        return None
                    seen.add(int(i))
                    listing.append({"keep": int(i)})
                elif set(m) == {"context"}:
                    # A group of context messages moves here (§5.4).
                    if not isinstance(m["context"], str) or m["context"] not in groups or m["context"] in named:
                        return None
                    named.add(m["context"])
                    listing.append({"context": m["context"]})
                else:
                    if not {"role", "text"} <= set(m) or not set(m) <= {"role", "text", *PLACEMENT} - {"role"} | {"role"}:
                        return None
                    if m["role"] not in ("user", "assistant", "developer", "system") or not isinstance(m["text"], str) \
                            or not _is_json(m["text"]):
                        return None
                    placement = _placement({k: v for k, v in m.items() if k != "role"}, True)
                    if placement is None or (m["role"] == "assistant" and ("join" in m or "lead" in m)):
                        return None
                    listing.append({"role": m["role"], "text": m["text"], **placement})
            return {"messages": listing, **system}
        if not isinstance(out.get("text"), str) or not _is_json(out["text"]):
            return None
        if "keep" in out and not (_is_count(out["keep"]) and out["keep"] <= context - head):
            return None
        if "wrap" in out and not isinstance(out["wrap"], bool):
            return None
        return {"text": out["text"] if out.get("wrap") is False else cap(out["text"]),
                **({"keep": int(out["keep"])} if "keep" in out else {}),
                **({"wrap": out["wrap"]} if "wrap" in out else {}), **system}

    def _repair(self, hook: dict[str, Any], out: dict[str, Any], members: list[str]) -> dict[str, Any] | None:
        """A `pre_check` `modify` (§5.4): `args`, `shown` and, with `shown: modified`, an optional `args_text` that reads
        as `args`. The arguments are checked against the schema afterwards, as any call's."""
        if members not in (["args", "shown"], ["args", "args_text", "shown"]) or out["shown"] not in ("model", "modified"):
            return None
        if not _is_json(out["args"]):
            return None
        given = out.get("args_text")
        if given is not None and (out["shown"] != "modified" or not isinstance(given, str) or not _is_json(given)
                                  or not _reads(given, out["args"])):
            return None
        d = {"hook": hook, "decision": "modify", "args": out["args"], "shown": out["shown"], "given": given}
        if out["shown"] == "modified":
            text = self.modified_text(out["args"], given)
            if text != canonical(out["args"]):
                d["args_text"] = text
        return d


def _calls(hook: dict[str, Any], out: dict[str, Any], members: list[str], ids: list[str]) -> dict[str, Any] | None:
    """A `post_response` `modify` (§5.4): `calls`, a list of `{call_id, tool}` naming the reply's calls, none twice."""
    calls = out.get("calls")
    if members != ["calls"] or not isinstance(calls, list) or not _is_json(calls):
        return None
    seen: set[str] = set()
    for c in calls:
        if not (isinstance(c, dict) and set(c) in ({"call_id", "tool"}, {"call_id", "tool", "transient"})
                and isinstance(c["tool"], str) and c["call_id"] in ids and c["call_id"] not in seen):
            return None
        if "transient" in c and c["transient"] not in ("request", "until_tool"):
            return None
        seen.add(c["call_id"])
    return {"hook": hook, "decision": "modify",
            "calls": [{"call_id": c["call_id"], "tool": c["tool"], **({"transient": c["transient"]} if "transient" in c else {})}
                      for c in calls]}


def _placement(out: dict[str, Any], unwrapped: bool) -> dict[str, Any] | None:
    """The placement members of a decision's text (§5.4): `role` (user, developer, system), `join` ("parts" or a
    separator), `lead` and `transient` (request, until_tool), only on an unwrapped text; `transient` neither with
    `join` nor with `lead`. None if they are wrong."""
    d: dict[str, Any] = {}
    if all(k not in out for k in PLACEMENT):
        return d
    if not unwrapped:
        return None
    if "role" in out:
        if out["role"] not in ("user", "developer", "system"):
            return None
        d["role"] = out["role"]
    if "join" in out:
        if not isinstance(out["join"], str) or not _is_json(out["join"]):
            return None
        d["join"] = out["join"]
    if "lead" in out:
        if not isinstance(out["lead"], bool):
            return None
        d["lead"] = out["lead"]
    if "transient" in out:
        if out["transient"] not in ("request", "until_tool") or "join" in out or "lead" in out:
            return None
        d["transient"] = out["transient"]
    return d


def _rewrite(hook: dict[str, Any], out: dict[str, Any], members: list[str], context: list[Any]) -> dict[str, Any] | None:
    """A `rewrite` (§5.4, `pre_request`): `results`, a non-empty list of `{call_id, text}` naming tool messages of the
    hook input's `context`, none twice; optional `transient: true`."""
    if "results" not in members or not set(members) <= {"results", "transient"}:
        return None
    if "transient" in out and not isinstance(out["transient"], bool):
        return None
    results = out["results"]
    if not isinstance(results, list) or not results:
        return None
    tools = {m["call_id"] for m in context if isinstance(m, dict) and m.get("role") == "tool"}
    seen: set[str] = set()
    for r in results:
        if not (isinstance(r, dict) and set(r) == {"call_id", "text"} and isinstance(r["call_id"], str)
                and isinstance(r["text"], str) and _is_json(r["text"]) and r["call_id"] in tools and r["call_id"] not in seen):
            return None
        seen.add(r["call_id"])
    d = {"hook": hook, "decision": "rewrite", "results": [{"call_id": r["call_id"], "text": r["text"]} for r in results]}
    if "transient" in out:
        d["transient"] = out["transient"]
    return d


def request_params(v: Any, harness: dict[str, Any]) -> dict[str, Any] | None:
    """Request parameters (§9.5): `max_tokens` (a non-negative integer), `reasoning_effort` (a string), `tool_choice`
    (`auto`, `none`, `required`) and `tools` (distinct declared tool ids). None if they are wrong."""
    if not isinstance(v, dict) or not _is_json(v):
        return None
    for k, x in v.items():
        if k == "max_tokens" and _is_count(x):
            continue
        if k == "reasoning_effort" and isinstance(x, str):
            continue
        if k == "tool_choice" and x in ("auto", "none", "required"):
            continue
        if k == "tools" and isinstance(x, list) and len(set(map(str, x))) == len(x) \
                and all(isinstance(t, str) and t in harness.get("tools", {}) for t in x):
            continue
        if k in ("temperature", "top_p") and isinstance(x, (int, float)) and not isinstance(x, bool) and x >= 0:
            continue
        if k == "n" and _is_count(x) and x >= 1:
            continue
        if k == "response_format" and _is_response_format(x):
            continue
        if k == "reply_check" and _is_reply_check(x):
            continue
        return None
    return v


def _is_reply_check(v: Any) -> bool:
    """A `reply_check` (§9.5, §14, 0.7.7): an optional JSON Schema object `schema` that compiles, and `lenient`, a
    boolean or a non-empty list of distinct repairs."""
    if not (isinstance(v, dict) and set(v) <= {"schema", "lenient"}):
        return False
    lenient = v.get("lenient", False)
    if not (isinstance(lenient, bool) or (isinstance(lenient, list) and lenient and len(set(map(str, lenient))) == len(lenient)
                                          and all(isinstance(r, str) and r in REPAIRS for r in lenient))):
        return False
    if "schema" not in v:
        return True
    if not isinstance(v["schema"], dict):
        return False
    try:
        compile_schema(v["schema"])
        return True
    except ValueError:
        return False


def _check_session(v: Any) -> dict[str, Any] | None:
    """The host's session (§13.3): None, or `{id, position}` with optional `runs` (each `{task, answer}`, strings) and
    `carry` (a string). Anything else is an infrastructure failure."""
    if v is None:
        return None
    ok = (isinstance(v, dict) and {"id", "position"} <= set(v) <= {"id", "position", "runs", "carry", "resume"}
          and ("resume" not in v or _is_resume(v["resume"]))
          and isinstance(v["id"], str) and v["id"] != "" and _is_count(v["position"]) and v["position"] >= 1
          and isinstance(v.get("carry", ""), str)
          and isinstance(v.get("runs", []), list)
          and all(isinstance(r, dict) and set(r) == {"task", "answer"} and isinstance(r["task"], str)
                  and isinstance(r["answer"], str) for r in v.get("runs", []))
          and _is_json(v))
    if not ok:
        raise InfraFailure("malformed session")
    return {**v, "position": int(v["position"])}


def _is_resume(v: Any) -> bool:
    """A session's `resume` (§13.3, 0.7.8): `conversation`, a list of neutral messages, and `answers`, each `{call_id,
    ok: true, result}`, `{call_id, ok: false, text}` or `{call_id, expired: true}`."""
    if not (isinstance(v, dict) and set(v) == {"conversation", "answers"} and isinstance(v["conversation"], list)
            and all(cond.is_message(m) for m in v["conversation"]) and isinstance(v["answers"], list)):
        return False
    for a in v["answers"]:
        if not (isinstance(a, dict) and isinstance(a.get("call_id"), str)):
            return False
        keys = set(a) - {"call_id"}
        if not (keys == {"expired"} and a["expired"] is True or keys == {"ok", "result"} and a["ok"] is True
                or keys == {"ok", "text"} and a["ok"] is False and isinstance(a["text"], str)):
            return False
    return True


_FORMAT_NAME = re.compile(r"[a-zA-Z0-9_-]{1,64}\Z")


def _is_response_format(v: Any) -> bool:
    """A `response_format` (§9.5): `name`, a JSON Schema object `schema` that compiles, an optional boolean `strict`."""
    if not (isinstance(v, dict) and {"name", "schema"} <= set(v) <= {"name", "schema", "strict"}
            and isinstance(v["name"], str) and _FORMAT_NAME.match(v["name"]) and isinstance(v["schema"], dict)
            and isinstance(v.get("strict", True), bool)):
        return False
    try:
        compile_schema(v["schema"])
        return True
    except ValueError:
        return False


def _is_context_message(m: Any) -> bool:
    """A context message's `message` (§5.4): `role` system, developer, user or assistant (without `group` and `lead`),
    an optional string `group` and an optional boolean `lead`."""
    if not isinstance(m, dict) or m.get("role") not in ("system", "developer", "user", "assistant"):
        return False
    if m["role"] == "assistant" and set(m) != {"role"}:
        return False
    return all(k == "role" or (k == "group" and isinstance(m["group"], str) and _is_json(m["group"]))
               or (k == "lead" and isinstance(m["lead"], bool)) for k in m)


def _matches(match: Any, key: str | None) -> bool:
    if match == "*":
        return True
    return key is not None and (key in match if isinstance(match, list) else match == key)


def _check(run: str, w: dict[str, Any], step: int, turn: int, entries: list[dict[str, Any]]) -> str | None:
    """A built-in check (§6): None if it passes, else the failure text."""
    calls = [e for e in entries if "tool" in e]

    def successful(tool: Any) -> Callable[[dict[str, Any]], bool]:
        return lambda e: e["tool"] == tool and e["ok"]

    def seen(e: dict[str, Any]) -> bool:
        return e["step"] < step

    if run == "core_called_since":
        tools = w["tool"] if isinstance(w["tool"], list) else [w["tool"]]
        named = " or ".join(tools)
        if w.get("since") == TURN:
            if any(successful(t)(e) and seen(e) and e["step"] > turn for e in calls for t in tools):
                return None
            return f"{named} not called this turn"
        since = -1
        if "since" in w:
            since = max((i for i, e in enumerate(calls) if successful(w["since"])(e)), default=-1)
        if any(successful(t)(e) and seen(e) for e in calls[since + 1:] for t in tools):
            return None
        return f"{named} not called since the last {w['since']}" if since >= 0 else f"{named} not called yet"
    if run == "core_last_result":
        last = [e for e in calls if successful(w["tool"])(e) and seen(e)]
        if not last:
            return f"{w['tool']} has no successful call yet"
        value = _at(last[-1]["result"], w["path"])
        if value is not _NOWHERE and canonical(value) == canonical(w["eq"]):
            return None
        return f"last {w['tool']} result {w['path']} is not {canonical(w['eq'])}"
    if run == "core_count":
        if sum(1 for e in calls if successful(w["tool"])(e)) < w["max"]:
            return None
        return f"{w['tool']} limit reached ({canonical(w['max'])})"
    return w["text"]  # core_deny


def _at(value: Any, path: str) -> Any:
    """The value at a `.`-separated path of member names and array indexes (§6); _NOWHERE if none."""
    if path == "":
        return value
    v = value
    for segment in path.split("."):
        if isinstance(v, list) and _INDEX.match(segment) and int(segment) < len(v):
            v = v[int(segment)]
        elif isinstance(v, dict) and segment in v:
            v = v[segment]
        else:
            return _NOWHERE
    return v


def _is_count(v: Any) -> bool:
    """A non-negative integer (a JSON number without a fractional part)."""
    return isinstance(v, (int, float)) and not isinstance(v, bool) and v >= 0 and float(v).is_integer()


def _is_response_call(c: Any) -> bool:
    """A tool call of a model response (§14): `args` with an optional `raw`, or `malformed` text with an optional
    `parse_error`; an optional id."""
    if not isinstance(c, dict) or not isinstance(c.get("tool"), str) or ("args" in c) == ("malformed" in c):
        return False
    if not isinstance(c.get("call_id", ""), str):
        return False
    if "malformed" in c:
        return isinstance(c["malformed"], str) and isinstance(c.get("parse_error", ""), str) and "raw" not in c
    # An empty `raw` is an argument text a provider reads as no arguments: `args` is {} (§14).
    empty = c.get("raw") == "" and c["args"] == {}
    return "parse_error" not in c and ("raw" not in c or empty or (isinstance(c["raw"], str) and _reads(c["raw"], c["args"])))


def _reads(raw: str, args: Any) -> bool:
    """`raw` is JSON text whose value (read as §1 reads numbers) is `args`."""
    try:
        return canonical(parse_json(raw)) == canonical(args)
    except (ValueError, RecursionError):
        return False


def _check_response(v: Any) -> dict[str, Any]:
    """A model response as the transport delivered it; anything else breaks the interface."""
    ok = (isinstance(v, dict)
          and isinstance(v.get("text", ""), str)
          and isinstance(v.get("reasoning", ""), str)
          and ("reasoning_opaque" not in v or (isinstance(v["reasoning_opaque"], dict) and len(v["reasoning_opaque"]) == 2
                                               and isinstance(v["reasoning_opaque"].get("provider"), str)
                                               and "data" in v["reasoning_opaque"]))
          and isinstance(v.get("usage", {}), dict)
          and isinstance(v.get("finish", ""), str)
          and isinstance(v.get("failure", ""), str)
          and isinstance(v.get("cached", False), bool)
          and isinstance(v.get("tool_calls", []), list)
          and isinstance(v.get("attempts", []), list) and all(isinstance(a, str) for a in v.get("attempts", []))
          and all(_is_response_call(c) for c in v.get("tool_calls", [])))
    if not ok or not _is_json(v):
        raise InfraFailure("malformed model response")
    return v


def _check_answer(v: Any, output: Callable[[Any], bool] | None) -> dict[str, Any]:
    """A binding's answer (§3.3): `{ok: true, result}` or `{ok: false, error}`, nothing else."""
    if isinstance(v, dict) and v.get("ok") is True and set(v) == {"ok", "result"} and _is_json(v["result"]):
        if output is not None and not output(v["result"]):
            raise InfraFailure("result fails the output schema")
        return {"ok": True, "result": v["result"]}
    if isinstance(v, dict) and v.get("ok") is False and set(v) == {"ok", "error"} and isinstance(v["error"], str) \
            and _is_json(v["error"]):
        return {"ok": False, "error": v["error"]}
    raise InfraFailure("malformed binding answer")


def _is_json(v: Any) -> bool:
    try:
        canonical(v)
        return True
    except ValueError:
        return False
