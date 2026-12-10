"""Conditions on hooks (spec §5.5), the cut of a compaction (§5.6) and a launched run's history (§13.1)."""
from __future__ import annotations

import re
from typing import Any, Callable

from .log import Scope, in_scope
from .schema import _JS_SPACE, js_regex
from .values import canonical

MARKS = ("@turn", "@reply", "@fired", "@compaction")
# The units that count in the log after a mark; `messages` and `tokens` count the hook's request.
LOG_UNITS = ("steps", "replies", "calls", "failed_calls", "fired")
# The events whose hook input has `context` (§5.3), and those on which the host counts tokens (§5.5).
CONTEXT_EVENTS = ("pre_request", "post_response", "stop", "post_tool")
TOKEN_EVENTS = ("pre_request", "post_response", "stop")
_TRIM = re.compile(f"^[{_JS_SPACE}]+|[{_JS_SPACE}]+$")


def conditions(when: Any) -> list[dict[str, Any]]:
    """A hook's `when` as a list (§5.5): one condition or a list of them."""
    if when is None:
        return []
    return when if isinstance(when, list) else [when]


def stage(c: dict[str, Any]) -> int:
    """When a condition is checked (§5.5): 0 the log's, 1 `messages`, 2 `tokens`, 3 `changed` (checked between the
    log's and `messages`, once the hook's `with` is filled)."""
    if "changed" in c:
        return 3
    return {"messages": 1, "tokens": 2}.get(c.get("count"), 0)


def needs_tokens(hook: dict[str, Any]) -> bool:
    return any(c.get("count") == "tokens" for c in conditions(hook.get("when"))) or "tokens" in hook.get("cut", {})


def finished_calls(entries: list[dict[str, Any]], scope: Scope, resolve: Callable[[str], str]) -> list[dict[str, Any]]:
    """The run's finished calls in the order they finished (§5.3), each with the `seq` of the entry that finished it,
    its step, the tool it ran as, the arguments it ran with, how it finished and whether its text was malformed."""
    calls: dict[str, dict[str, Any]] = {}
    out: list[dict[str, Any]] = []
    step = 0
    for e in entries:
        if not in_scope(e, scope):
            continue
        if e["type"] == "assistant":
            step = e["step"]
            for c in e["tool_calls"]:
                calls[c["call_id"]] = {"step": e["step"], "tool": resolve(c["tool"]), "args": c["args"],
                                       "malformed": "malformed" in c}
        elif e["type"] == "hook" and "call" in e:
            for c in e["call"]:  # a `post_response` decision's host-run calls (§5.4), of the reply's step
                calls[c["call_id"]] = {"step": step, "tool": resolve(c["tool"]), "args": c["args"], "malformed": False}
        elif e["type"] == "hook" and e["event"] == "post_response" and e["decision"] == "modify":
            for c in e["calls"]:
                if c["call_id"] in calls:
                    calls[c["call_id"]]["tool"] = resolve(c["tool"])
        elif e["type"] == "hook" and "call_id" in e:
            call = calls.get(e["call_id"])
            if call is not None and e["decision"] == "modify":
                call["args"] = e["args"]
            if call is not None and e["decision"] == "deny":
                out.append({**call, "seq": e["seq"], "finished": True, "ok": False, "error": e["text"]})
        elif e["type"] == "tool_result":
            call = calls.get(e["call_id"])
            if call is None:
                continue
            done = {"ok": True, "result": e["result"]} if e["ok"] else {"ok": False, "error": e["error"]}
            out.append({**call, "seq": e["seq"], "finished": True, **done})
    return out


def mark_seq(entries: list[dict[str, Any]], scope: Scope, hook_id: str, since: Any) -> int:
    """The `seq` after which a count or a streak counts (§5.5): the latest of the marks the log has, else 0."""
    if since is None:
        return 0
    marks = since if isinstance(since, list) else [since]
    best = 0
    for e in entries:
        if not in_scope(e, scope):
            continue
        t = e["type"]
        for m in marks:
            if m == "@turn":
                hit = t == "user"
            elif m == "@reply":
                hit = t == "assistant"
            elif m == "@fired":
                hit = t == "hook" and e["hook"] == hook_id and e["decision"] not in ("allow", "failed")
            elif m == "@compaction":
                hit = t == "hook" and (e["decision"] == "replace_context"
                                       or (e["decision"] == "retry" and "replace_context" in e))
            else:
                hit = t == "tool_result" and e["tool"] == m and e["ok"] is True
            if hit:
                best = max(best, e["seq"])
    return best


def count(c: dict[str, Any], entries: list[dict[str, Any]], scope: Scope, hook_id: str,
          calls: list[dict[str, Any]]) -> int:
    """A log unit's count after the mark (§5.5)."""
    after = mark_seq(entries, scope, hook_id, c.get("since"))
    unit = c["count"]
    if unit in ("calls", "failed_calls"):
        return sum(1 for x in calls if x["seq"] > after and (unit == "calls" or not x["ok"]))
    n = 0
    for e in entries:
        if e["seq"] <= after or not in_scope(e, scope):
            continue
        if unit == "steps" and e["type"] == "assistant":
            n += 1
        elif unit == "replies" and e["type"] == "assistant" and (e["text"] != "" or e["tool_calls"]):
            n += 1
        elif unit == "fired" and e["type"] == "hook" and e["hook"] == hook_id and e["decision"] not in ("allow", "failed"):
            n += 1
    return n


def in_range(n: int, c: dict[str, Any]) -> bool:
    return ("min" not in c or n >= c["min"]) and ("max" not in c or n <= c["max"])


def tokens_in_range(counted: dict[str, Any], c: dict[str, Any]) -> bool:
    """A `tokens` count's bounds (§5.5): numbers, `{window, less}` relative to the host's window, or a non-empty list
    of them; `min` holds at the list's smallest bound, `max` at its largest. A window bound without a positive window
    drops out of its list, and a bound (or list) left with none doesn't hold."""
    window = counted.get("window", 0)

    def bound(b: Any) -> float | None:
        if not isinstance(b, dict):
            return b
        return b["window"] * window - b.get("less", 0) if window > 0 else None
    for k in ("min", "max"):
        if k not in c:
            continue
        bounds = [x for x in map(bound, c[k] if isinstance(c[k], list) else [c[k]]) if x is not None]
        if not bounds:
            return False
        if k == "min" and counted["tokens"] < min(bounds) or k == "max" and counted["tokens"] > max(bounds):
            return False
    return True


def _result_text(item: dict[str, Any]) -> str:
    if not item["ok"]:
        return item["error"]
    return item["result"] if isinstance(item["result"], str) else canonical(item["result"])


def _satisfies(item: dict[str, Any], where: dict[str, Any]) -> bool:
    """A call predicate (§5.5); a call that hasn't run satisfies neither `ok` nor `matches`."""
    if "tool" in where:
        tools = where["tool"] if isinstance(where["tool"], list) else [where["tool"]]
        if item["tool"] not in tools:
            return False
    if "ok" in where and not (item["finished"] and item["ok"] is where["ok"]):
        return False
    if "malformed" in where and item["malformed"] is not where["malformed"]:
        return False
    if "matches" in where and not (item["finished"] and re.search(js_regex(where["matches"]), _result_text(item))):
        return False
    return True


def _key(item: dict[str, Any], same: str) -> Any:
    k: list[Any] = [item["tool"], canonical(item["args"])]
    if same == "result":
        if not item["finished"]:
            return None  # never the same by result
        k += [item["ok"], canonical(item["result"] if item["ok"] else item["error"])]
    return k


def streak(c: dict[str, Any], entries: list[dict[str, Any]], scope: Scope, hook_id: str, calls: list[dict[str, Any]],
           pending: list[dict[str, Any]], current_step: int | None) -> int:
    """The length of the streak that ends with the newest item (§5.5). `pending` are the calls that haven't run (the
    reply's on `post_response`, the call being checked on `pre_check` and `pre_tool`); `current_step` the step that
    is no item yet (on tool events)."""
    after = mark_seq(entries, scope, hook_id, c.get("since"))
    done = [x for x in calls if x["seq"] > after]
    where, same = c.get("where"), c.get("same")
    if c["streak"] == "calls":
        items: list[list[dict[str, Any]]] = [[x] for x in done] + [[p] for p in pending]
    else:
        steps: dict[int, list[dict[str, Any]]] = {}
        for x in done:
            if x["step"] != current_step:
                steps.setdefault(x["step"], []).append(x)
        items = [steps[s] for s in sorted(steps)]
        if pending:
            items.append(pending)
    if not items:
        return 0
    newest = [_key(x, same) for x in items[-1]] if same else None
    n = 0
    for it in reversed(items):
        if where is not None and not all(_satisfies(x, where) for x in it):
            break
        if same and (any(k is None for k in newest) or [_key(x, same) for x in it] != newest):
            break
        n += 1
    return n


def cut(cut_decl: dict[str, Any], context: list[dict[str, Any]], head: int, sizes: list[int] | None) -> dict[str, Any]:
    """The hook input's `cut` (§5.6): the first kept message's index in `context`, how many are kept, and where its
    turn starts when the cut splits one."""
    at = cut_decl.get("at", "turn")
    n = len(context)

    def point(i: int) -> bool:
        role = context[i]["role"]
        return role != "tool" if at == "turn" else role == "user" if at == "user" else True

    points = [i for i in range(head, n) if point(i)]
    budget = cut_decl["tokens"] if "tokens" in cut_decl else cut_decl["messages"]
    if not points:
        index = head
    else:
        index = points[0]
        acc = 0
        for i in range(n - 1, head - 1, -1):
            acc += sizes[i - head] if sizes is not None else 1
            if acc >= budget:
                index = next((p for p in points if p >= i), points[-1])
                break
    out: dict[str, Any] = {"index": index, "keep": n - index}
    if index < n and context[index]["role"] != "user":
        start = next((j for j in range(index - 1, head - 1, -1) if context[j]["role"] == "user"), None)
        if start is not None:
            out["turn_start"] = start
    return out


def _trim(text: str) -> str:
    return _TRIM.sub("", text)


def select_history(context: list[dict[str, Any]], decl: dict[str, Any]) -> list[dict[str, Any]]:
    """The messages a launched run starts from (§13.1): the caller's `context` selected by the handler's `history`."""
    msgs = [dict(m) for m in context]
    if "last" in decl:
        i, k = len(msgs), 0
        while i > 0 and k < decl["last"]:
            if msgs[i - 1]["role"] == "tool":
                while i > 0 and msgs[i - 1]["role"] == "tool":
                    i -= 1
            else:
                i -= 1
            k += 1
        msgs = msgs[i:]
    if decl.get("reasoning") is False:
        msgs = [{k: v for k, v in m.items() if k not in ("reasoning", "reasoning_opaque")} if m["role"] == "assistant"
                else m for m in msgs]
    if "strip" in decl:
        pattern = re.compile(js_regex(decl["strip"]))
        kept = []
        for m in msgs:
            if m["role"] == "tool":
                kept.append(m)
                continue
            m = dict(m)
            if "parts" in m:
                parts = [p for p in (_trim(pattern.sub("", p)) for p in m["parts"]) if p != ""]
                if parts:
                    m["parts"] = parts
                    m["text"] = "\n\n".join(parts)
                else:
                    del m["parts"]
                    m["text"] = ""
            else:
                m["text"] = _trim(pattern.sub("", m["text"]))
            if m["text"] == "" and not m.get("tool_calls"):
                continue
            kept.append(m)
        msgs = kept
    if not msgs:
        return msgs
    last = msgs[-1]
    if "open_result" in decl and last["role"] == "assistant" and last.get("tool_calls"):
        msgs += [{"role": "tool", "call_id": c["call_id"], "tool": c["tool"], "text": decl["open_result"]}
                 for c in last["tool_calls"]]
    if "ack" in decl and msgs[-1]["role"] != "assistant":
        msgs.append({"role": "assistant", "text": decl["ack"], "tool_calls": []})
    return msgs


def session_history(runs: list[dict[str, Any]], decl: dict[str, Any]) -> list[dict[str, Any]]:
    """The messages a run starts from, its session's earlier runs (§13.3): the newest `last` runs, each its task as a
    user message and its answer as an assistant message (those `each` names), with `strip` applied as §13.1's step 3."""
    chosen = runs[-decl["last"]:] if "last" in decl else runs
    each = decl.get("each", ["task", "answer"])
    msgs: list[dict[str, Any]] = []
    for r in chosen:
        if "task" in each:
            msgs.append({"role": "user", "text": r["task"]})
        if "answer" in each:
            msgs.append({"role": "assistant", "text": r["answer"], "tool_calls": []})
    if "strip" in decl:
        # Each match removed and the text trimmed, as §13.1's step 3, but no message is dropped: an earlier run's
        # empty answer is a message too.
        pattern = re.compile(js_regex(decl["strip"]))
        msgs = [{**m, "text": _trim(pattern.sub("", m["text"]))} for m in msgs]
    return msgs


def is_message(m: Any) -> bool:
    """A message of the neutral request (§9), as a launched run's history may hold it."""
    if not isinstance(m, dict) or not isinstance(m.get("text"), str):
        return False
    role = m.get("role")
    if "parts" in m and not (isinstance(m["parts"], list) and m["parts"] and all(isinstance(p, str) for p in m["parts"])):
        return False
    if role in ("user", "developer", "system"):
        return set(m) <= {"role", "text", "parts"}
    if role == "assistant":
        calls = m.get("tool_calls")
        return (set(m) <= {"role", "text", "tool_calls", "reasoning", "reasoning_opaque"} and isinstance(calls, list)
                and all(isinstance(c, dict) and isinstance(c.get("call_id"), str) and isinstance(c.get("tool"), str)
                        and "args" in c and set(c) <= {"call_id", "tool", "args", "args_text"} for c in calls)
                and isinstance(m.get("reasoning", ""), str))
    if role == "tool":
        return (set(m) <= {"role", "text", "call_id", "tool", "ok"} and isinstance(m.get("call_id"), str)
                and isinstance(m.get("tool"), str) and m.get("ok", False) is False)
    return False
