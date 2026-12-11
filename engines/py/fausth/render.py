"""Rendering (spec §9): the provider-neutral request, a function of the harness and the log."""
from __future__ import annotations

from typing import Any, Callable

from .harness import fill, fill_from, is_live, resolve_tool, shown_tool, tool_ids
from .log import Scope, in_scope
from .values import canonical


def hook_wrapper(event: str, id: str, decision: str, text: str) -> str:
    """The wrapper of a hook decision (§9.2)."""
    return f'<hook event="{event}" id="{id}" decision="{decision}">{text.replace("</hook>", "&lt;/hook>")}</hook>'


def interrupt_wrapper(source: str, text: str) -> str:
    """The wrapper of a delivered interrupt (§9.2)."""
    return f'<interrupt source="{source}">{text.replace("</interrupt>", "&lt;/interrupt>")}</interrupt>'


def result_text(ok: bool, value: Any, tool_error: str | None = None) -> str:
    """What the model sees of a tool result (§9.3); a failed one through the harness's `tool_error` text, if any (§8.2)."""
    if not ok:
        return canonical({"error": value}) if tool_error is None else fill(tool_error, {"error": value})
    return value if isinstance(value, str) else canonical(value)


def args_text(call: dict[str, Any]) -> str:
    """The argument text of a call (§9.4): its `args_text`, else the canonical form of its `args`."""
    return call["args_text"] if "args_text" in call else canonical(call["args"])


def _joined(parts: list[str]) -> str:
    return "".join("\n\n" + p for p in parts)


_USER_ROLES = ("user", "system", "developer")
# What an item may carry besides its message (§5.4, §9.3): `kept` (a message a `replace_context` kept, which stays as
# it was), `alone` (a message of its own, which merges with neither neighbour), `join` ("parts" or a separator: it
# joins the message before it), `lead` (it leads the message after it), `transient` (it leaves the conversation after
# the next request, or once a call of a declared tool has run), and for the renderer's own use `hooks` and
# `transient_calls`.
_FLAGS = ("kept", "alone", "join", "lead", "before", "transient", "transient_calls", "hooks")


def _append(m: dict[str, Any], text: str, join: str) -> None:
    """A text added to a message: a new part, or after a separator (into its last part)."""
    if join == "parts":
        m["parts"] = [*m.get("parts", [m["text"]]), text]
        m["text"] = "\n\n".join(m["parts"])
    elif "parts" in m:
        m["parts"] = [*m["parts"][:-1], m["parts"][-1] + join + text]
        m["text"] = "\n\n".join(m["parts"])
    else:
        m["text"] += join + text


def _prepend(m: dict[str, Any], leading: list[dict[str, Any]]) -> None:
    """Texts that lead a message: its first parts (each part of a leading message one of them), or before it with a
    separator."""
    for lead in reversed(leading):
        join = lead.get("join", "parts")
        if join == "parts":
            m["parts"] = [*lead.get("parts", [lead["text"]]), *m.get("parts", [m["text"]])]
            m["text"] = "\n\n".join(m["parts"])
        elif "parts" in m:
            m["parts"] = [lead["text"] + join + m["parts"][0], *m["parts"][1:]]
            m["text"] = "\n\n".join(m["parts"])
        else:
            m["text"] = lead["text"] + join + m["text"]


def _messages(items: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """The messages the items make (§9.3): tool messages built, user contributions in a row merged, joined and leading
    texts placed."""
    messages: list[dict[str, Any]] = []
    leading: list[dict[str, Any]] = []
    for item in items:
        if "slot" in item:
            s = item["slot"]
            body = s.get("denied", s.get("replaced", s.get("result")))
            if body is None:
                continue  # the call never finished
            message = {"role": "tool", "call_id": s["call_id"], "tool": s["tool"],
                       "text": "".join(m + "\n" for m in s["modifies"]) + body + _joined(s["contexts"])}
            if not s["ok"]:
                message["ok"] = False
            if "transient" in item:
                message["transient"] = item["transient"]
        else:
            message = dict(item)
            if "parts" in message:
                message["parts"] = list(message["parts"])
            if message["role"] == "assistant":
                message["tool_calls"] = [dict(c) for c in message["tool_calls"]]
        if message.get("lead"):
            leading.append(message)
            continue
        if leading:
            if message["role"] in _USER_ROLES and all(lead["role"] == message["role"] for lead in leading):
                _prepend(message, leading)
            else:
                messages.extend({k: v for k, v in lead.items() if k != "lead"} for lead in leading)
            leading = []
        last = messages[-1] if messages else None
        if "join" in message and last is not None and message["role"] in _USER_ROLES and last["role"] == message["role"]:
            _append(last, message["text"], message["join"])
            continue
        if (message["role"] == "user" and last is not None and last["role"] == "user" and not message.get("kept")
                and not message.get("alone") and not last.get("alone") and "join" not in message):
            _append(last, message["text"], "\n\n")
        else:
            messages.append(message)
    messages.extend({k: v for k, v in lead.items() if k != "lead"} for lead in leading)
    return messages


def _replaced(items: list[dict[str, Any]], text: str, keep: int,
              base: list[dict[str, Any]] | None = None) -> list[dict[str, Any]]:
    """The items after a `replace_context`: one user message, then the newest `keep` messages as they were (§9.3)."""
    kept = [{**m, "kept": True} for m in (base if base is not None else _messages(items))[-keep:]] if keep > 0 else []
    return [{"role": "user", "text": text}, *kept]


def _context_item(m: dict[str, Any]) -> dict[str, Any]:
    """A context message (§9) as an item."""
    item = {"role": m["role"], "text": m["text"], "hooks": list(m["hooks"])}
    if m["role"] == "assistant":
        item["tool_calls"] = []  # an assistant context message has no calls (§5.4)
    if "parts" in m:
        item["parts"] = list(m["parts"])
    item.update({"lead": True} if m.get("lead") else {"alone": True})
    return item


def values_of(entries: list[dict[str, Any]], scope: Scope) -> dict[str, str]:
    """The values the run's `values` entries have given so far (§2.1, §7): the latest of each name."""
    values: dict[str, str] = {}
    for e in entries:
        if e["type"] == "values" and in_scope(e, scope):
            values.update(e["values"])
    return values


def _live(harness: dict[str, Any], text: str, values: dict[str, str]) -> str:
    """A live text filled with the run's values (§2.1); a text that isn't live stays as it is."""
    if not is_live(harness, text):
        return text
    return _fill_or(text, values, text)


def _fill_or(text: str, values: dict[str, str], logged: str) -> str:
    try:
        return fill_from(text, values)
    except ValueError:
        return logged


def render(harness: dict[str, Any], entries: list[dict[str, Any]], scope: Scope) -> dict[str, Any]:
    return render_parts(harness, entries, scope)[0]


def render_parts(harness: dict[str, Any], entries: list[dict[str, Any]],
                 scope: Scope) -> tuple[dict[str, Any], int, list[str]]:
    """The request (§9), how many of its first messages are the context messages (§9.3), and their groups."""
    tool_error = harness.get("texts", {}).get("tool_error")
    values = values_of(entries, scope)
    system = ""
    from_entry = False  # whether `system` is the `system` entry's, whose prompt is filled with the run's values (§2.1)
    items: list[dict[str, Any]] = []
    # The context messages (§9.3): those of the latest `session_start` chain; `pending` collects the next chain's.
    head: list[dict[str, Any]] = []
    pending: list[dict[str, Any]] = []
    groups: dict[tuple[str, str], dict[str, Any]] = {}
    slots: dict[str, dict[str, Any]] = {}  # a call's tool message while its log entries are read (§9.3)
    calls: dict[str, tuple[dict[str, Any], dict[str, Any]]] = {}  # a call as the request shows it, and as logged
    reply: dict[str, Any] | None = None  # the last assistant item and its tool items, for `post_response` (§5.4)
    user_contexts: list[dict[str, Any]] = []
    interrupt_contexts: list[str] = []
    rewritten: dict[str, str] = {}  # rewritten tool messages by call id (§5.4 `rewrite`)
    rewritten_once: dict[str, str] = {}  # those for the next request only
    sticky: dict[str, Any] = {}  # request parameters (§9.5): the sticky ones, those for the next request only
    once: dict[str, Any] = {}

    def front() -> tuple[list[dict[str, Any]], list[dict[str, Any]], bool]:
        """The context messages in front now (§9.3): those without `lead`, then the leading ones unless the
        conversation's first message takes them as its first parts."""
        kept = [_context_item(m) for m in head]
        leading = [m for m in kept if m.get("lead")]
        conversation = _messages(items)
        first = conversation[0] if conversation else None
        taken = bool(leading) and first is not None and first["role"] in _USER_ROLES and all(
            lead["role"] == first["role"] for lead in leading)
        own = [] if taken else [{**{k: v for k, v in lead.items() if k != "lead"}, "alone": True} for lead in leading]
        return _messages([m for m in kept if not m.get("lead")] + own), leading, taken

    def listed(listing: list[dict[str, Any]], base: list[dict[str, Any]] | None = None) -> list[dict[str, Any]]:
        nonlocal head
        n = len(front()[0])
        conversation = base if base is not None else _messages(items)
        out: list[dict[str, Any]] = []
        for m in listing:
            if "keep" in m:
                out.append({**conversation[m["keep"] - n], "kept": True})
            elif "context" in m:
                # The group's context messages leave the front and stand here (§5.4).
                out += [{**_context_item(c), "kept": True} for c in head if c.get("group") == m["context"]]
                head = [c for c in head if c.get("group") != m["context"]]
            else:
                flags = {k: m[k] for k in ("join", "transient") if k in m}
                if m.get("lead"):
                    flags["lead"] = True
                if m["role"] == "assistant":
                    out.append({"role": "assistant", "text": m["text"], "tool_calls": [], **flags})
                else:
                    out.append({"role": m["role"], "text": m["text"], "alone": True, **flags})
        return out

    # The conversation a reply answered, when messages left it at the reply's `assistant` entry (`transient`): a
    # `retry`'s `replace_context` indexes that request's context (§5.4).
    answered: list[dict[str, Any]] | None = None

    def apply(rc: dict[str, Any], wrapper: Callable[[], str], base: list[dict[str, Any]] | None = None) -> None:
        nonlocal items, system, from_entry
        if "messages" in rc:
            items = listed(rc["messages"], base)
        else:
            items = _replaced(items, rc["text"] if rc.get("wrap") is False else wrapper(), rc.get("keep", 0), base)
        if "system" in rc:
            system = rc["system"]
            from_entry = False

    def own(e: dict[str, Any], text: str) -> dict[str, Any]:
        """An unwrapped text's item with its placement (§5.4)."""
        item = {"role": e.get("role", "user"), "text": text, "alone": True}
        item.update({k: e[k] for k in ("join", "transient") if k in e})
        if e.get("lead") is True:
            item["lead"] = True
        if e.get("before") is True:
            item["before"] = True
        return item

    def leave(kind: str) -> None:
        """Transient messages and calls leave (§5.4): `request` ones after the next request, `until_tool` ones once a
        call of a declared tool has run."""
        nonlocal items
        items = [it for it in items if it.get("transient") != kind]
        for it in items:
            tc = it.get("transient_calls")
            if it["role"] != "assistant" or not tc:
                continue
            gone = {cid for cid, k in tc.items() if k == kind}
            if not gone:
                continue
            it["tool_calls"] = [c for c in it["tool_calls"] if c["call_id"] not in gone]
            for cid in gone:
                del tc[cid]

    def finished(slot: dict[str, Any]) -> None:
        """A finished call's tool message moves behind those of its reply that finished before it (§9.3: log order)."""
        if slot["finished"]:
            return
        slot["finished"] = True
        at = next((i for i, it in enumerate(items) if it.get("slot") is slot), -1)
        start = next((i for i, it in enumerate(items) if it is slot["reply"]), -1)
        if at < 0 or start < 0:
            return
        item = items.pop(at)
        to = start + 1
        while to < len(items) and "slot" in items[to] and items[to]["slot"]["finished"]:
            to += 1
        items.insert(to, item)

    for e in entries:
        if not in_scope(e, scope):
            continue
        t = e["type"]
        if t == "system":
            system = e["text"]
            from_entry = True
            head, pending = pending, []
            groups.clear()
        elif t == "user":
            # The user's message with its contexts in hook order: those `before` it, those that lead it, the message, the
            # rest after it, where wrapped ones merge into it (§5.4, §9.3).
            items.extend(it for it in user_contexts if it.get("before"))
            items.extend(it for it in user_contexts if it.get("lead") and not it.get("before"))
            items.append({"role": "user", "text": e["text"]})
            items.extend(it for it in user_contexts if not it.get("lead") and not it.get("before"))
            user_contexts = []
        elif t == "history":
            # A launched run's first messages (§13.1), each a message of its own.
            for m in e["messages"]:
                items.append({**m, "alone": True})
        elif t == "resume":
            # A resumed conversation (§13.3): its messages as they are; the last reply's calls without a tool message
            # get one each when their answers are logged, after the reply's other tool messages, in call order.
            messages = [dict(m) for m in e["messages"]]
            for m in messages:
                if m["role"] == "assistant":
                    m["tool_calls"] = [dict(c) for c in m["tool_calls"]]
                items.append({**m, "alone": True})
            last = next((m for m in reversed(messages) if m["role"] == "assistant"), None)
            if last is not None:
                after = messages[messages.index(last) + 1:]
                answered = {m["call_id"] for m in after if m["role"] == "tool"}
                for c in last["tool_calls"]:
                    if c["call_id"] in answered:
                        continue
                    slot = {"call_id": c["call_id"], "tool": c["tool"], "modifies": [], "contexts": [], "ok": True,
                            "reply": None, "finished": True}
                    slots[c["call_id"]] = slot
                    items.append({"role": "tool", "slot": slot})
        elif t == "interrupt":
            items.append({"role": "user", "text": interrupt_wrapper(e["source"], e["text"]) + _joined(interrupt_contexts)})
            interrupt_contexts = []
        elif t == "assistant":
            answered = _messages(items) if any(it.get("transient") == "request" for it in items) else None
            leave("request")
            rewritten_once = {}
            once = {}
            # A call's `malformed` text is the log's record; the request carries what goes back (§9.4).
            shown = [{k: v for k, v in c.items() if k != "malformed"} for c in e["tool_calls"]]
            item = {"role": "assistant", "text": e["text"], "tool_calls": shown}
            item.update((k, e[k]) for k in ("reasoning", "reasoning_opaque") if k in e)  # the adapter decides (§9)
            tool_items = []
            for c in shown:
                slot = {"call_id": c["call_id"], "tool": c["tool"], "modifies": [], "contexts": [], "ok": True,
                        "reply": item, "finished": False}
                slots[c["call_id"]] = slot
                calls[c["call_id"]] = (c, {k: v for k, v in c.items() if k in ("args", "args_text")})
                tool_items.append({"role": "tool", "slot": slot})
            items.append(item)
            items.extend(tool_items)
            reply = {"item": item, "tools": tool_items}
        elif t == "tool_result":
            slot = slots.get(e["call_id"])
            if slot is not None:
                slot["result"] = result_text(True, e["result"]) if e["ok"] else result_text(False, e["error"], tool_error)
                slot["ok"] = e["ok"] is True
                finished(slot)
                # A call of a declared tool that isn't itself transient ends the `until_tool` messages (§5.4).
                transient_call = slot["call_id"] in (slot["reply"] or {}).get("transient_calls", {})
                if e["tool"] in harness.get("tools", {}) and not transient_call:
                    leave("until_tool")
        elif t == "hook":
            event, decision = e["event"], e["decision"]
            text = e.get("text", "args changed") if decision == "modify" else e.get("text")
            if text is None:
                wrapper = ""
            else:
                wrapper = text if e.get("wrap") is False else hook_wrapper(event, e["hook"], decision, text)
            if "request" in e:
                if e.get("sticky") is True:
                    sticky = {**sticky, **e["request"]}
                else:
                    once = dict(e["request"])
            if event == "session_start":
                # A context message (§5.4): the texts of one role and group are the parts of one message.
                message = e.get("message")
                if decision != "add_context" or message is None:
                    continue
                lead = {"lead": True} if message.get("lead") else {}
                if "group" not in message:
                    pending.append({"role": message["role"], "text": text, "hooks": [e["hook"]], **lead})
                else:
                    key = (message["role"], message["group"])
                    if key in groups:
                        groups[key]["parts"].append(text)
                        groups[key]["hooks"].append(e["hook"])
                        groups[key]["text"] = "\n\n".join(groups[key]["parts"])
                    else:
                        groups[key] = {"role": message["role"], "text": text, "parts": [text], "group": message["group"],
                                       "hooks": [e["hook"]], **lead}
                        pending.append(groups[key])
                continue
            if event == "pre_check":
                if decision == "modify" and e["call_id"] in calls:
                    # `shown: modified` puts the modified arguments and their text in later requests; `model` keeps
                    # (or puts back) the model's (§5.4).
                    c, model = calls[e["call_id"]]
                    c.pop("args_text", None)
                    if e["shown"] == "modified":
                        c["args"] = e["args"]
                        if "args_text" in e:
                            c["args_text"] = e["args_text"]
                    else:
                        c.update(model)
                continue
            if event == "post_response":
                if reply is not None and e.get("render") is True:
                    # The host's calls join the reply as calls of it, their tool messages after its own (§5.4, §9.3).
                    item, tool_items = reply["item"], reply["tools"]
                    at = next(i for i, x in enumerate(items) if x is item) + 1 + len(tool_items)
                    added = []
                    for c in e["call"]:
                        shown_call = {k: v for k, v in c.items()}
                        item["tool_calls"].append(shown_call)
                        slot = {"call_id": c["call_id"], "tool": c["tool"], "modifies": [], "contexts": [], "ok": True,
                                "reply": item, "finished": False}
                        slots[c["call_id"]] = slot
                        added.append({"role": "tool", "slot": slot})
                    items[at:at] = added
                    reply["tools"] = tool_items + added
                if reply is not None and decision == "modify":
                    # The listed calls, in that order, under their names; their tool messages likewise (§9.3).
                    item, tool_items = reply["item"], reply["tools"]
                    by_id = {c["call_id"]: (c, ti) for c, ti in zip(item["tool_calls"], tool_items)}
                    start = next(i for i, x in enumerate(items) if x is item)
                    new_calls, new_tools = [], []
                    for m in e["calls"]:
                        c, ti = by_id[m["call_id"]]
                        c["tool"] = m["tool"]
                        ti["slot"]["tool"] = m["tool"]
                        new_calls.append(c)
                        new_tools.append(ti)
                        if "transient" in m:
                            item.setdefault("transient_calls", {})[m["call_id"]] = m["transient"]
                            ti["transient"] = m["transient"]
                    item["tool_calls"] = new_calls
                    # A reply all of whose calls leave, leaves with them, when it has no text of its own.
                    kinds = {m.get("transient") for m in e["calls"]}
                    if e["calls"] and len(kinds) == 1 and None not in kinds and item["text"] == "":
                        item["transient"] = next(iter(kinds))
                    items[start + 1:start + 1 + len(tool_items)] = new_tools
                    reply["tools"] = new_tools
                elif reply is not None and decision == "retry":
                    item, tool_items = reply["item"], reply["tools"]
                    start = next(i for i, x in enumerate(items) if x is item)
                    del items[start:start + 1 + len(tool_items)]
                    if "replace_context" in e:
                        rc = e["replace_context"]
                        apply(rc, lambda: hook_wrapper(event, e["hook"], "replace_context", rc["text"]), answered)
                    if e.get("keep_reply") is True:
                        if "transient" in e:
                            item["transient"] = e["transient"]
                            for ti in tool_items:
                                ti["transient"] = e["transient"]
                        items.extend([item, *tool_items])
                    if "text" in e:
                        items.append(own(e, wrapper) if e.get("wrap") is False else {"role": "user", "text": wrapper})
                    reply = None
                continue
            slot = slots.get(e["call_id"]) if "call_id" in e else None
            if slot is not None:
                if decision == "modify":
                    slot["modifies"].append(wrapper)
                elif decision == "deny":
                    slot["denied"] = wrapper
                    slot["ok"] = False
                    finished(slot)
                elif decision == "replace":
                    slot["replaced"] = wrapper
                elif decision == "add_context":
                    slot["contexts"].append(wrapper)
            elif event == "user_prompt":
                # A `replace` is in the `user` entry already.
                if decision == "add_context":
                    user_contexts.append(own(e, wrapper) if e.get("wrap") is False else {"role": "user", "text": wrapper})
                if decision == "deny":
                    user_contexts = []
            elif event == "interrupt":
                if decision == "add_context":
                    interrupt_contexts.append(wrapper)
                if decision == "deny":
                    interrupt_contexts = []
            elif event == "pre_request" and decision == "replace_context":
                # The newest `keep` messages stay as they were and the text replaces the ones before them; or the list.
                apply(e, lambda: wrapper)
            elif event == "pre_request" and decision == "rewrite":
                target = rewritten_once if e.get("transient") is True else rewritten
                for r in e["results"]:
                    target[r["call_id"]] = r["text"]
                    if e.get("transient") is not True:
                        rewritten_once.pop(r["call_id"], None)
            elif event in ("pre_request", "stop") and decision in ("add_context", "continue"):
                items.append(own(e, wrapper) if e.get("wrap") is False else {"role": "user", "text": wrapper})

    # The context messages in front, a refreshed one filled again (§2.1); then the conversation.
    hooks = {h["id"]: h for h in harness.get("hooks", [])}
    for m in head:
        texts = []
        for i, text in enumerate(m.get("parts", [m["text"]])):
            hook = hooks.get(m["hooks"][i])
            refreshed = hook is not None and hook.get("refresh") == "request" and isinstance(hook.get("with", {}).get("text"), str)
            texts.append(_fill_or(hook["with"]["text"], values, text) if refreshed else text)
        if "parts" in m:
            m["parts"] = texts
            m["text"] = "\n\n".join(texts)
        else:
            m["text"] = texts[0]
    in_front, leading, taken = front()
    conversation = _messages((leading if taken else []) + items)

    def name(n: str) -> str:
        return n if harness.get("name_shown") == "model" else resolve_tool(harness, n) or n

    messages = []
    for m in in_front + conversation:
        out = {k: v for k, v in m.items() if k not in _FLAGS}
        if out["role"] == "assistant":
            out["tool_calls"] = [{**c, "tool": name(c["tool"])} for c in out["tool_calls"]]
        elif out["role"] == "tool":
            out["tool"] = name(out["tool"])
            out["text"] = rewritten_once.get(out["call_id"], rewritten.get(out["call_id"], out["text"]))
        messages.append(out)
    prompt = harness.get("prompt", "")
    if from_entry and is_live(harness, prompt) and system.startswith(prompt):
        system = _live(harness, prompt, values) + system[len(prompt):]
    params = {**harness.get("request", {}), **sticky, **once}
    declared = harness.get("tools", {})
    tools = []
    order = activation_order(harness, entries, scope) if harness.get("tool_order") == "activation" else tool_ids(harness)
    for tid in order:
        offered = declared[tid].get("offered", True)
        if offered is False or (isinstance(offered, str) and _live(harness, offered, values) == ""):
            continue
        if "tools" in params and tid not in params["tools"]:
            continue
        t = shown_tool(tid, declared[tid])
        tools.append({"name": tid, **t, "description": _live(harness, t["description"], values)})
    request: dict[str, Any] = {"system": system, "tools": tools, "messages": messages}
    rest = {k: v for k, v in params.items() if k not in ("tools", "reply_check")}  # neither is sent (§9.5)
    if rest:
        request["params"] = rest
    front_groups = list(dict.fromkeys(m["group"] for m in head if "group" in m))
    return request, len(in_front), front_groups


def _offered(harness: dict[str, Any], tid: str, values: dict[str, str]) -> bool:
    """Whether a tool is offered with these values (§9): not `offered: false`, and an `offered` string not "" filled."""
    offered = harness["tools"][tid].get("offered", True)
    return not (offered is False or (isinstance(offered, str) and _live(harness, offered, values) == ""))


def _activation_key(harness: dict[str, Any], tid: str, values: dict[str, str]) -> tuple[int, str]:
    """How tools offered at the same `values` entry are ordered (§9): by their filled `offered` text, shorter first."""
    offered = harness["tools"][tid].get("offered", True)
    text = _live(harness, offered, values) if isinstance(offered, str) else ""
    return len(text), text


def activation_order(harness: dict[str, Any], entries: list[dict[str, Any]], scope: Scope) -> list[str]:
    """The order of the tools under `tool_order: activation` (§9, 0.7.8): those offered when the run starts, a turn
    starts (a `user` entry) or the harness is replaced, in member order; then each tool whose `offered` turns non-empty
    at a `values` entry after those already offered (several at once by their filled `offered` texts, a shorter one
    first, then by code points, else in member order: a host's counter gives the order it loaded them in); one that
    stops being offered leaves the order. The tools never offered follow in member order (the request leaves them
    out)."""
    ids = tool_ids(harness)
    values: dict[str, str] = {}
    order: list[str] = []
    for e in entries:
        if not in_scope(e, scope):
            continue
        if e["type"] == "values":
            values.update(e["values"])
            now = [t for t in ids if _offered(harness, t, values)]
            new = sorted((t for t in now if t not in order), key=lambda t: _activation_key(harness, t, values))
            order = [t for t in order if t in now] + new
        elif e["type"] in ("run_start", "user", "harness_changed"):
            order = [t for t in ids if _offered(harness, t, values)]
    return order + [t for t in ids if t not in order]


def conversation(harness: dict[str, Any], entries: list[dict[str, Any]], scope: Scope | None = None) -> list[dict[str, Any]]:
    """A run's conversation as its next request would show it (§9.3): the messages after the context messages. What a
    host hands a resumed run of a run that ended `deferred` (§13.3)."""
    request, head, _ = render_parts(harness, entries, scope if scope is not None else Scope())
    return request["messages"][head:]


def reply_check(harness: dict[str, Any], entries: list[dict[str, Any]], scope: Scope) -> dict[str, Any] | None:
    """The next request's `reply_check` (§9.5, §14): the request's parameters as `params` are made (the file's
    `request`, the sticky ones, the latest decision's after the last `assistant` entry), which adapters don't send."""
    sticky: dict[str, Any] = {}
    once: dict[str, Any] = {}
    for e in entries:
        if not in_scope(e, scope):
            continue
        if e["type"] == "assistant":
            once = {}
        elif e["type"] == "hook" and "request" in e:
            if e.get("sticky") is True:
                sticky = {**sticky, **e["request"]}
            else:
                once = dict(e["request"])
    return {**harness.get("request", {}), **sticky, **once}.get("reply_check")
