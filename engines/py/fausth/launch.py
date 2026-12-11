"""A binding that launches another Fausth run (spec §13.1): the harness it is handed, with its own log and limits.

A handler bound this way takes the harness from its hook's `with` (`with.harness`: the calling file names its
sub-agent, so all of a system's harnesses are in one resolved document); a tool takes it from its arguments
(`harness`: an orchestrator's model writes a sub-agent at runtime). The launched run inherits none of the
caller's hooks and is not narrowed against the caller's harness (unlike `core_spawn`, §10). It is a top-level run
of its own: one user message, the task the binding makes from its input, and its log is not the caller's.
"""
from __future__ import annotations

from typing import Any, Callable

from .conditions import select_history
from .engine import Host, InfraFailure, run
from .harness import fill_host_values, harness_errors
from .log import Log

Binding = Callable[[Any], dict[str, Any]]
INVALID = {"ok": False, "error": "child harness is not valid"}  # core_spawn's words (§10)


def handed_harness(input: Any) -> Any:
    """The harness a binding is handed (§13.1): a hook input's `with.harness`, else a tool's `harness` argument."""
    if isinstance(input, dict) and "event" in input and isinstance(input.get("with"), dict):
        return input["with"].get("harness")
    return input.get("harness") if isinstance(input, dict) else None


def final_text(log: Log) -> str:
    """The text of the run's last top-level assistant entry, "" if none (as `core_spawn` returns it, §10)."""
    return next((e["text"] for e in reversed(log.entries) if e["type"] == "assistant" and "depth" not in e), "")


def final_answer(log: Log) -> Any:
    """A launched run's answer (§13.1, 0.7.8): the `result` of the `end` that ended it, else its final text."""
    end = log.entries[-1] if log.entries else {}
    return end["result"] if end.get("type") == "run_end" and "result" in end else final_text(log)


def launcher(host: Host, *, values: dict[str, str] | None = None, on_log: Callable[[Log], None] | None = None
             ) -> Callable[[dict[str, Any]], list[Any]]:
    """A host's `launch` (§3.2, §13.1, 0.7.8) for a file's tools and handlers with `launch`: each task of the request a
    run of its harness on `host` (its host values filled first with `values`, when given), starting from the request's
    `history`; the answers in task order. The runs go one after another (`max_concurrent` is a host's to honour).
    A run that ends with `infra_failure` or `host_end`, or a harness whose values can't be filled, leaves the launch
    without an answer: InfraFailure."""
    def launch(request: dict[str, Any]) -> list[Any]:
        harness = request["harness"]
        if values is not None:
            try:
                harness = fill_host_values(harness, values)
            except ValueError as e:
                raise InfraFailure(f"{request['id']}: {e}") from None
        answers = []
        for task in request["tasks"]:
            log = run(harness, _OneTask(host, task, values, request.get("history")))
            if on_log is not None:
                on_log(log)
            reason = log.entries[-1]["reason"]
            if reason in ("infra_failure", "host_end", "deferred"):
                raise InfraFailure(f"{request['id']}: the launched run ended with {reason}")
            answers.append(final_answer(log))
        return answers
    return launch


def harness_binding(host: Host, task: Callable[[Any], Any], *, harness: Callable[[Any], Any] = handed_harness,
                    answer: Callable[[Log], Any] | None = None, binds: Callable[[str], bool] | None = None,
                    on_log: Callable[[Log], None] | None = None, values: dict[str, str] | None = None,
                    history: dict[str, Any] | None = None) -> Binding:
    """A binding (input → answer, §3.3) that runs the harness it is handed on `host`, `task(input)` its only user
    message.

    `harness(input)` picks the handed harness (default `handed_harness`); with `values`, its host values are filled
    first (§2.1). If they can't be, if it isn't valid (§2, §3, §5.1), or if it
    declares an id that `binds` says the launched run's deployment doesn't bind, the answer is `ok: false`,
    `child harness is not valid`: world feedback for a tool, a failed hook for a handler (§5.4). `host` serves the
    launched run (its model transport and its own bindings); its `user()` is never asked. A task that isn't a
    string is an infrastructure failure. `answer(log)` makes the answer from the log of a run that ended with
    `stop`, `limit` or `harness_end`; by default `{ok: true, result: <its answer>}`, the `result` of the `end` that ended
    it, else its final text. `on_log(log)` receives every launched
    run's log, however it ended, for the host to keep. A run that ends with `infra_failure` or `host_end` leaves the
    binding without an answer: InfraFailure, the caller's infrastructure failure (§3.3). `history`, the bound handler's
    `history` declaration, starts the launched run from the hook input's `context`, selected as §13.1 says.
    """
    def call(input: Any) -> dict[str, Any]:
        handed = harness(input)
        if values is not None and isinstance(handed, dict):
            try:
                handed = fill_host_values(handed, values)
            except ValueError:
                return dict(INVALID)
        if harness_errors(handed) or (binds is not None and not all(binds(i) for i in _declared(handed))):
            return dict(INVALID)
        text = task(input)
        if not isinstance(text, str):
            raise InfraFailure("the binding's task is not a string")
        messages = None
        if history is not None:
            if not (isinstance(input, dict) and isinstance(input.get("context"), list)):
                raise InfraFailure("the binding's input has no context for the history")
            messages = select_history(input["context"], history)
        log = run(handed, _OneTask(host, text, values, messages))
        if on_log is not None:
            on_log(log)
        reason = log.entries[-1]["reason"]
        if reason in ("infra_failure", "host_end", "deferred"):
            raise InfraFailure(f"the launched run ended with {reason}")
        return answer(log) if answer is not None else {"ok": True, "result": final_answer(log)}
    return call


def _declared(harness: dict[str, Any]) -> list[str]:
    """The ids a deployment binds for a harness (§13): its tools and handlers, built-ins aside."""
    return [i for i in (*harness.get("tools", {}), *harness.get("handlers", {})) if i != "core_spawn"]


class _OneTask:
    """The launched run's host: the task is its only user message; everything else is the given host's (its values
    when a hook fires, §2.1, else the launching host's values given at launch)."""

    def __init__(self, host: Host, task: str, values: dict[str, str] | None = None,
                 history: list[dict[str, Any]] | None = None) -> None:
        self._host, self._task, self._history = host, [task], history
        if not hasattr(host, "host_values") and values is not None:
            self.host_values = lambda: values

    def user(self) -> str | None:
        return self._task.pop() if self._task else None

    def history(self) -> list[dict[str, Any]] | None:
        return self._history

    def session(self) -> None:
        return None  # a launched run belongs to no session (§13.3)

    def __getattr__(self, name: str) -> Any:
        return getattr(self._host, name)  # model, call, interrupts, and the optional harness and reasons
