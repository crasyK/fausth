"""The harness file (spec §2, §2.1, §3, §5.1, §6, §8.2): reading it, filling its host values, checking it."""
from __future__ import annotations

import json
import math
import re
from importlib.resources import files
from pathlib import Path
from typing import Any, Callable

from yaml.composer import Composer
from yaml.constructor import ConstructorError, SafeConstructor
from yaml.error import YAMLError
from yaml.nodes import ScalarNode
from yaml.parser import Parser
from yaml.reader import Reader
from yaml.resolver import BaseResolver
from yaml.scanner import Scanner

from .schema import compile_schema, js_regex, structure_validator
from .values import canonical, hash, json_escaped, member_names, number

SPEC = "harness/0.7.8"  # the only spec value this engine runs (spec, Versions)

# The engine's texts (§8.2): each one's placeholders and its default (`tool_error` has none: §9.3).
TEXTS = {
    "unknown_tool": (("tool", "args", "args_indented", "host"), "invalid arguments: unknown tool"),
    "invalid_arguments": (("tool", "args", "args_indented", "reasons"), "invalid arguments: {reasons}"),
    "malformed_arguments": (("tool", "text", "parse_error"), "invalid arguments: the arguments must be a JSON object"),
    "tool_error": (("error",), None),
    "over_reply_limit": (("tool", "max"), "{tool} was not run: at most {max} calls of it per reply"),
    "deferred_expired": (("tool",), "{tool} was not run: no answer came in time"),
}
_PLACEHOLDER = re.compile(r"\{([a-z_]+)(:json)?\}")


def fill(template: str, values: dict[str, str]) -> str:
    """A text of `texts` (or its default) with its placeholders filled in (§8.2); values are not escaped, except in
    the form `{name:json}`, which writes the value as inside a JSON string."""
    def one(m: re.Match[str]) -> str:
        if m.group(1) not in values:
            return m.group(0)
        return json_escaped(values[m.group(1)]) if m.group(2) else values[m.group(1)]
    return _PLACEHOLDER.sub(one, template)


def normalized_name(name: str) -> str:
    """A name for comparison under `name_match: normalized` (§8.3): ASCII letters in lower case, `_` left out."""
    return re.sub(r"[A-Z]", lambda m: m.group(0).lower(), name).replace("_", "")


def resolve_tool(harness: dict[str, Any], name: str) -> str | None:
    """The declared tool a call's name resolves to (§8.3): the id itself, else a tool with that alias, else (with
    `name_match: normalized`) the first tool in member order whose id or an alias normalizes alike; None if none."""
    tools = harness.get("tools", {})
    if name in tools:
        return name
    for tid in member_names(tools):
        if name in tools[tid].get("aliases", []):
            return tid
    if harness.get("name_match") == "normalized":
        n = normalized_name(name)
        for tid in member_names(tools):
            if any(normalized_name(x) == n for x in [tid, *tools[tid].get("aliases", [])]):
                return tid
    return None


def tool_ids(harness: dict[str, Any]) -> list[str]:
    """The ids of `tools` in the order the model is offered them (§9): member order (§1)."""
    return member_names(harness.get("tools", {}))


def harness_hash(harness: dict[str, Any]) -> str:
    """`harness_hash` (§2): the hash of the resolved harness with its tool order."""
    return hash([harness, tool_ids(harness)])


# The standard host values (§2.1); a file declares any other name it uses in `host_values`.
STANDARD_VALUES = ("CWD", "HOME", "DATE", "YEAR", "TIMEZONE", "OS", "MODEL", "PROVIDER", "CARRY")
_BLOCK = re.compile(r"\n\n\$\{if (!?)([A-Z][A-Z0-9_]*)\}\n(.*?)\n\$\{end\}(?=\n\n|\Z)", re.S)
_SLOT = re.compile(r"\n\n\$\{([A-Z][A-Z0-9_]*)\}(?=\n\n|\Z)")
_TOKEN = re.compile(r"\$\$\{|\$\{([A-Z][A-Z0-9_]*)(:json|:keep)?\}|\$\{(?:if |end\}|else\})")
_NAMES = re.compile(r"\$\{(?:if !?)?([A-Z][A-Z0-9_]*)(?::json|:keep)?\}")
_ELSE = "${else}"


_LINE_IF = re.compile(r"\$\{if (!?)([A-Z][A-Z0-9_]*)\}\Z")


def _holds(negated: str, value: str) -> bool:
    """Whether a block's condition holds: the value isn't "" (`${if NAME}`), or is (`${if !NAME}`)."""
    return (value != "") != (negated == "!")


def _else_line(lines: list[str]) -> int:
    """The index of a block's `${else}` line, skipping the line blocks inside it, or -1."""
    i = 0
    while i < len(lines):
        if lines[i] == _ELSE:
            return i
        if _LINE_IF.match(lines[i]) and "${end}" in lines[i + 1:]:
            i = lines.index("${end}", i + 1)
        i += 1
    return -1


def _line_blocks(text: str, value: Callable[[str], str]) -> str:
    """Line blocks (§2.1 step 2): a line `${if NAME}` (or `${if !NAME}`), the lines after it up to the next line
    `${end}`, and that line; an `${else}` line among them splits them in two. The marker lines go; the lines before
    `${else}` stay when the condition holds, the lines after it when it doesn't."""
    lines = text.split("\n")
    out: list[str] = []
    i = 0
    while i < len(lines):
        m = _LINE_IF.match(lines[i])
        end = lines.index("${end}", i + 1) if m and "${end}" in lines[i + 1:] else -1
        if not m or end < 0:
            out.append(lines[i])
            i += 1
            continue
        body = lines[i + 1:end]
        e = body.index(_ELSE) if _ELSE in body else -1
        yes, no = (body, []) if e < 0 else (body[:e], body[e + 1:])
        out.extend(yes if _holds(m.group(1), value(m.group(2))) else no)
        i = end + 1
    return "\n".join(out)


def fill_text(text: str, value: Callable[[str], str]) -> str:
    """One text filled by the four steps of §2.1. `value` gives a name's value or raises ValueError."""
    def token(m: re.Match[str]) -> str:
        if m.group(0) == "$${":
            return "${"
        if m.group(1) is None:
            raise ValueError("${if …}, ${else} or ${end} outside a block")
        return json_escaped(value(m.group(1))) if m.group(2) == ":json" else value(m.group(1))

    def block(m: re.Match[str]) -> str:
        lines = m.group(3).split("\n")
        e = _else_line(lines)
        yes, no = (m.group(3), None) if e < 0 else ("\n".join(lines[:e]), "\n".join(lines[e + 1:]))
        kept = yes if _holds(m.group(1), value(m.group(2))) else no
        return "" if kept is None else "\n\n" + kept

    text = _BLOCK.sub(block, text)
    text = _line_blocks(text, value)
    text = _SLOT.sub(lambda m: m.group(0) if value(m.group(1)) != "" else "", text)
    return _TOKEN.sub(token, text)


def names_in(text: str) -> set[str]:
    """The names a text uses (§2.1): in placeholders and block markers."""
    names = set()
    for m in _NAMES.finditer(text):
        i = m.start()
        if i > 0 and text[i - 1] == "$" and (i < 2 or text[i - 2] != "$"):
            continue
        names.add(m.group(1))
    return names


def _declared(harness: dict[str, Any]) -> list[tuple[str, bool]]:
    """The names a file declares in `host_values` (§2.1), each with whether it is refreshed."""
    items = harness.get("host_values", [])
    out = []
    for n in items if isinstance(items, list) else []:
        if isinstance(n, str):
            out.append((n, False))
        elif isinstance(n, dict) and isinstance(n.get("name"), str):
            out.append((n["name"], n.get("refresh") == "request"))
    return out


def _known_names(harness: dict[str, Any]) -> set[str]:
    """The names a harness may use (§2.1): the standard ones and those it declares."""
    return set(STANDARD_VALUES) | {n for n, _ in _declared(harness)}


def refresh_names(harness: dict[str, Any]) -> set[str]:
    """The declared names whose values the host gives again before every request (`refresh: request`, §2.1)."""
    return {n for n, r in _declared(harness) if r}


def is_live(harness: dict[str, Any], text: str) -> bool:
    """Whether a text uses a refreshed name: a live text, filled before every request instead of at load (§2.1)."""
    return bool(names_in(text) & refresh_names(harness))


def live_texts(harness: dict[str, Any]) -> list[str]:
    """The live texts of a harness (§2.1): `prompt`, tools' `description` and `offered` strings that use a refreshed
    name, and the `with.text` of `session_start` hooks with `refresh: request`."""
    if not refresh_names(harness):
        return []
    texts = []
    if isinstance(harness.get("prompt"), str) and is_live(harness, harness["prompt"]):
        texts.append(harness["prompt"])
    for t in harness.get("tools", {}).values():
        for k in ("description", "offered"):
            if isinstance(t.get(k), str) and is_live(harness, t[k]):
                texts.append(t[k])
    for hook in harness.get("hooks", []):
        if hook.get("refresh") == "request" and isinstance(hook.get("with", {}).get("text"), str):
            texts.append(hook["with"]["text"])
    return texts


def live_names(harness: dict[str, Any]) -> list[str]:
    """The names whose values a run with live texts logs (§2.1, §7 `values`): every name its live texts use."""
    return sorted(set().union(*(names_in(t) for t in live_texts(harness))))


def fill_from(text: str, values: dict[str, Any]) -> str:
    """A text filled with a map of values; a missing name or a value that isn't a string raises ValueError (§2.1)."""
    def value(name: str) -> str:
        if not isinstance(values.get(name), str):
            raise ValueError(f"no value for ${{{name}}}")
        return values[name]
    return fill_text(text, value)


def _value_of(known: set[str], values: dict[str, Any]) -> Callable[[str], str]:
    def value(name: str) -> str:
        if name not in known:
            raise ValueError(f"${{{name}}} is neither a standard host value nor declared in host_values")
        if name not in values:
            raise ValueError(f"no value for ${{{name}}}")
        v = values[name]
        if not isinstance(v, str):
            raise ValueError(f"the value of ${{{name}}} is not a string")
        return v
    return value


def with_has_placeholders(w: dict[str, Any] | None) -> bool:
    """Whether a hook's `with` has a string the host's values fill (§2.1)."""
    return bool(w) and any(isinstance(v, str) and "${" in v for v in w.values())


def fill_with(harness: dict[str, Any], w: dict[str, Any], values: dict[str, Any]) -> dict[str, Any]:
    """The strings of a hook's `with` filled with the host's values when the hook fires (§2.1): its members whose
    values are strings; deeper strings stay as written. Raises ValueError when a value is missing or isn't a string."""
    value = _value_of(_known_names(harness), values)
    return {k: fill_text(v, value) if isinstance(v, str) else v for k, v in w.items()}


def fill_host_values(harness: dict[str, Any], values: dict[str, Any]) -> dict[str, Any]:
    """The harness with its host values filled in (§2.1): `prompt` and every tool's `description` and `offered`
    string. A live text (one that uses a refreshed name) stays as written and is filled before every request. Raises
    ValueError for a load error: a name neither standard nor declared, a name without a value, a value that isn't a
    string, or `${if …}`, `${else}` / `${end}` outside a block, in those texts or in hooks' `with` strings, which are
    checked here and filled when the hook fires (`fill_with`). The harness itself is checked by `harness_errors`, not
    here."""
    value = _value_of(_known_names(harness), values)

    def filled(text: str) -> str:
        out = fill_text(text, value)
        return text if is_live(harness, text) else out
    for hook in harness.get("hooks", []) if isinstance(harness.get("hooks"), list) else []:
        w = hook.get("with") if isinstance(hook, dict) else None
        if isinstance(w, dict):
            for v in w.values():
                if isinstance(v, str):
                    fill_text(v, value)

    out = dict(harness)
    if isinstance(out.get("prompt"), str):
        out["prompt"] = filled(out["prompt"])
    if isinstance(out.get("tools"), dict):
        out["tools"] = {tid: ({**t, **{k: filled(t[k]) for k in ("description", "offered") if isinstance(t.get(k), str)}}
                              if isinstance(t, dict) else t)
                        for tid, t in out["tools"].items()}
    return out


BUILT_INS = frozenset({"core_called_since", "core_last_result", "core_count", "core_deny", "core_context", "core_end",
                       "core_replace", "core_defer"})
# The joins of a fan-out (§13.1): votes read each run's answer as a decision, `collect` lists the answers.
VOTES = ("all_allow", "any_allow", "majority")
# `core_called_since`'s `since` for "since the current turn began" (§6); `@` can't occur in a tool id (§3.1).
TURN = "@turn"

# The built-in tool `core_spawn` as the model sees it (§10).
SPAWN_DESCRIPTION = ("Run a child agent on a subtask. harness: the child's complete harness; it may use only tools "
                     "and handlers you have. task: its first user message. Returns the child's final text.")
SPAWN_INPUT = {
    "type": "object",
    "required": ["harness", "task"],
    "additionalProperties": False,
    "properties": {"harness": {"type": "object"}, "task": {"type": "string"}},
}


def shown_tool(tid: str, t: dict) -> dict:
    """A declared tool as the model sees it: `core_spawn` gets its fixed schema and default description."""
    if tid == "core_spawn":
        return {"description": t.get("description", SPAWN_DESCRIPTION), "input": SPAWN_INPUT}
    return {"description": t.get("description", ""), "input": t.get("input", {})}

# YAML 1.2 core schema (spec §2): the same resolution as the TypeScript `yaml` package.
_TAG = "tag:yaml.org,2002:"
_NULL = re.compile(r"(?:~|null|Null|NULL)?\Z")
_BOOL = re.compile(r"(?:true|True|TRUE|false|False|FALSE)\Z")
_INT = re.compile(r"(?:0o[0-7]+|[-+]?[0-9]+|0x[0-9a-fA-F]+)\Z")
# A float needs a "." or an exponent, as in the TypeScript `yaml` package: there `!!float 1` is an error.
_FLOAT = re.compile(r"[-+]?(?:(?:\.[0-9]+|[0-9]+\.[0-9]*)(?:[eE][-+]?[0-9]+)?|[0-9]+[eE][-+]?[0-9]+)\Z")
_NOT_FINITE = re.compile(r"(?:[-+]?\.(?:inf|Inf|INF)|\.nan|\.NaN|\.NAN)\Z")
_SURROGATE_PAIR = re.compile("[" + chr(0xD800) + "-" + chr(0xDBFF) + "][" + chr(0xDC00) + "-" + chr(0xDFFF) + "]")


class _Resolver(BaseResolver):
    yaml_implicit_resolvers: dict = {}


for _tag, _regexp, _first in (
    ("null", _NULL, ["~", "n", "N", ""]),
    ("bool", _BOOL, list("tTfF")),
    ("int", _INT, list("-+0123456789")),
    ("float", _NOT_FINITE, list("-+.")),
    ("float", _FLOAT, list("-+.0123456789")),
):
    _Resolver.add_implicit_resolver(_TAG + _tag, _regexp, _first)


class _Constructor(SafeConstructor):
    yaml_constructors: dict = {}
    yaml_multi_constructors: dict = {}

    def _scalar(self, node: Any, regexp: re.Pattern[str]) -> str:
        value = self.construct_scalar(node)
        if not regexp.match(value):
            raise ConstructorError(None, None, f"{value!r} is not a valid {node.tag}", node.start_mark)
        return value

    def construct_str(self, node: Any) -> str:
        # YAML escapes a non-BMP character as two \u escapes; join them as ECMAScript strings do.
        return _SURROGATE_PAIR.sub(lambda m: m.group().encode("utf-16-le", "surrogatepass").decode("utf-16-le"),
                                   self.construct_scalar(node))

    def construct_null(self, node: Any) -> None:
        self._scalar(node, _NULL)

    def construct_bool(self, node: Any) -> bool:
        return self._scalar(node, _BOOL)[0] in "tT"

    def construct_int(self, node: Any) -> int | float:
        v = self._scalar(node, _INT)
        base = 8 if v.startswith("0o") else 16 if v.startswith("0x") else 10
        return number(int(v[2:] if base != 10 else v, base))

    def construct_float(self, node: Any) -> float:
        if _NOT_FINITE.match(self.construct_scalar(node)):
            raise ConstructorError(None, None, "infinity and NaN are not JSON", node.start_mark)
        x = float(self._scalar(node, _FLOAT))
        if not math.isfinite(x):
            raise ConstructorError(None, None, f"{x} is not a finite number", node.start_mark)
        return x

    def construct_seq(self, node: Any) -> list:
        return [self.construct_object(child, deep=True) for child in node.value]

    def construct_map(self, node: Any) -> dict:
        out: dict = {}
        for key_node, value_node in node.value:
            key = self.construct_object(key_node, deep=True)
            if not isinstance(key, str):
                raise ConstructorError(None, None, "mapping keys must be strings", key_node.start_mark)
            if key in out:
                raise ConstructorError(None, None, f"duplicate key {key!r}", key_node.start_mark)
            out[key] = self.construct_object(value_node, deep=True)
        return out

    def construct_unknown(self, node: Any) -> Any:
        raise ConstructorError(None, None, f"tag {node.tag} is not in the YAML 1.2 core schema", node.start_mark)


for _name in ("str", "null", "bool", "int", "float", "seq", "map"):
    _Constructor.add_constructor(_TAG + _name, getattr(_Constructor, "construct_" + _name))
_Constructor.add_constructor(None, _Constructor.construct_unknown)


class _Loader(Reader, Scanner, Parser, Composer, _Constructor, _Resolver):
    def __init__(self, text: str) -> None:
        Reader.__init__(self, text)
        Scanner.__init__(self)
        Parser.__init__(self)
        Composer.__init__(self)
        _Constructor.__init__(self)
        _Resolver.__init__(self)

    def compose_scalar_node(self, anchor: Any) -> ScalarNode:  # type: ignore[override]
        # As PyYAML's, except that the non-specific tag "!" makes a scalar a string (YAML 1.2).
        event = self.get_event()
        tag = event.tag
        if tag == "!":
            tag = self.DEFAULT_SCALAR_TAG
        elif tag is None:
            tag = self.resolve(ScalarNode, event.value, event.implicit)
        node = ScalarNode(tag, event.value, event.start_mark, event.end_mark, style=event.style)
        if anchor is not None:
            self.anchors[anchor] = node
        return node

    def process_directives(self):  # type: ignore[no-untyped-def]
        handles = super().process_directives()
        if self.yaml_version not in (None, (1, 2)):
            raise ConstructorError(None, None, "only YAML 1.2 is supported", None)
        return handles


# YAML 1.2 treats U+0085, U+2028 and U+2029 as ordinary characters; PyYAML (YAML 1.1) breaks lines
# at them. They pass through the parser as private-use stand-ins.
_HIDE = {0x85: 0xF0085, 0x2028: 0xF2028, 0x2029: 0xF2029}
_SHOW = {v: k for k, v in _HIDE.items()}


def _shown(v: Any) -> Any:
    if isinstance(v, str):
        return v.translate(_SHOW)
    if isinstance(v, list):
        return [_shown(x) for x in v]
    if isinstance(v, dict):
        return {_shown(k): _shown(x) for k, x in v.items()}
    return v


def read_harness(text: str) -> Any:
    """Harness text as a JSON value: YAML 1.2 core schema, JSON read as YAML (§2). Raises ValueError."""
    if any(chr(c) in text for c in _SHOW):
        raise ValueError("the characters U+F0085, U+F2028 and U+F2029 are not supported")
    loader = _Loader(text.translate(_HIDE))
    try:
        return _shown(loader.get_single_data())
    except (YAMLError, RecursionError) as e:
        raise ValueError(str(e)) from None
    finally:
        loader.dispose()


_STRUCTURE = structure_validator(json.loads((files("fausth") / "harness.v0.7.json").read_text("utf-8")))


def harness_errors(value: Any) -> list[str]:
    """What is wrong with a harness; empty if it is valid."""
    try:
        canonical(value)
    except ValueError as e:
        return [f"no canonical form (§1): {e}"]
    problems = [f"{e.json_path}: {e.message}" for e in _STRUCTURE.iter_errors(value)]
    if problems:
        return problems
    tools = value.get("tools", {})
    handlers = value.get("handlers", {})
    errors: list[str] = []

    for kind, decls in (("tools", tools), ("handlers", handlers)):
        for i, d in decls.items():
            errors += _launch_errors(f"{kind}.{i}", d, kind == "tools")
    for hid in handlers:
        if hid in tools:
            errors.append(f"{hid}: declared as a tool and as a handler")
        strip = handlers[hid].get("history", {}).get("strip")
        if strip is not None and not _compiles(strip):
            errors.append(f"handlers.{hid}.history.strip: not a valid regular expression")
    schemas = [(f"tools.{tid}.{k}", t.get(k)) for tid, t in tools.items() for k in ("input", "output")]
    schemas += [(f"handlers.{hid}.input", h.get("input")) for hid, h in handlers.items()]
    for where, schema in schemas:
        if schema is None:
            continue
        try:
            compile_schema(schema)
        except ValueError as e:
            errors.append(f"{where}: {e}")

    hook_ids: set[str] = set()
    by_id = {h["id"]: h for h in value.get("hooks", [])}
    for hook in value.get("hooks", []):
        hook_id, run = hook["id"], hook["run"]
        if hook_id in hook_ids:
            errors.append(f"hook {hook_id}: id is not unique")
        hook_ids.add(hook_id)
        if run not in BUILT_INS and run not in handlers:
            errors.append(f"hook {hook_id}: {run} is not a declared handler or a built-in")
        tool_refs: list[Any] = []
        match = hook.get("match", "*")
        if hook["on"] in ("pre_check", "pre_tool", "post_tool") and match != "*":
            tool_refs += match if isinstance(match, list) else [match]
        if run in BUILT_INS:
            tool = hook.get("with", {}).get("tool")
            since = hook.get("with", {}).get("since")
            tool_refs += [*(tool if isinstance(tool, list) else [tool]), *([] if since == TURN else [since])]
        # A hook's conditions (§5.5): tool ids as marks and in `where`, patterns that compile.
        for c in hook.get("when", []) if isinstance(hook.get("when"), list) else [hook["when"]] if "when" in hook else []:
            since = c.get("since", [])
            tool_refs += [m for m in (since if isinstance(since, list) else [since]) if not m.startswith("@")]
            where = c.get("where", {})
            tool_refs += where["tool"] if isinstance(where.get("tool"), list) else [where["tool"]] if "tool" in where else []
            if "matches" in where and not _compiles(where["matches"]):
                errors.append(f"hook {hook_id}: when: {where['matches']!r} is not a valid regular expression")
            # A `changed` condition (§5.5): a string member of this hook's `with` and of each hook `of` names.
            if "changed" in c:
                of = c.get("of", [])
                for other in [hook, *[by_id.get(h) for h in (of if isinstance(of, list) else [of])]]:
                    if other is None:
                        errors.append(f"hook {hook_id}: when: of names no hook")
                    elif not isinstance(other.get("with", {}).get(c["changed"]), str):
                        errors.append(f"hook {hook_id}: when: changed: {c['changed']} is not a string member of "
                                      f"hook {other['id']}'s with")
        # A handler whose launched run starts from the caller's history needs a hook input with `context` (§13.1).
        if "history" in handlers.get(run, {}) and hook["on"] not in ("pre_request", "post_response", "post_tool", "stop"):
            errors.append(f"hook {hook_id}: {run} takes the caller's history, which {hook['on']} has no context for")
        for tid in tool_refs:
            if isinstance(tid, str) and tid not in tools:
                errors.append(f"hook {hook_id}: {tid} is not a declared tool")
    # The placeholders of hooks' `with` strings (§2.1): names standard or declared, blocks well formed.
    known = _known_names(value)

    def checked(name: str) -> str:
        if name not in known:
            raise ValueError(f"${{{name}}} is neither a standard host value nor declared in host_values")
        return "x"
    for hook in value.get("hooks", []):
        for member, v in hook.get("with", {}).items():
            if isinstance(v, str):
                try:
                    fill_text(v, checked)
                except ValueError as e:
                    errors.append(f"hook {hook['id']}: with.{member}: {e}")
    # Names a call may use (§8.3): the ids and aliases, none twice; a request's `tools` names declared tools.
    names = set(tools)
    for tid, t in tools.items():
        for alias in t.get("aliases", []):
            if alias in names:
                errors.append(f"tools.{tid}.aliases: {alias} names another tool or alias")
            names.add(alias)
    for tid in value.get("request", {}).get("tools", []):
        if tid not in tools:
            errors.append(f"request.tools: {tid} is not a declared tool")
    if "response_format" in value.get("request", {}):
        try:
            compile_schema(value["request"]["response_format"]["schema"])
        except ValueError as e:
            errors.append(f"request.response_format.schema: {e}")
    if "schema" in value.get("request", {}).get("reply_check", {}):
        try:
            compile_schema(value["request"]["reply_check"]["schema"])
        except ValueError as e:
            errors.append(f"request.reply_check.schema: {e}")
    strip = value.get("session", {}).get("history", {}).get("strip")
    if strip is not None and not _compiles(strip):
        errors.append("session.history.strip: not a valid regular expression")
    declared: set[str] = set()
    for n, _ in _declared(value):
        if n in declared:
            errors.append(f"host_values: {n} is declared twice")
        declared.add(n)
    for name, template in value.get("texts", {}).items():
        for placeholder, _json in _PLACEHOLDER.findall(template):
            if placeholder not in TEXTS[name][0]:
                errors.append(f"texts.{name}: {{{placeholder}}} is not one of its placeholders")
    return errors


def _launch_errors(where: str, d: dict[str, Any], tool: bool) -> list[str]:
    """A tool's or handler's `launch` (§3.2, §13.1): a valid harness, and a join that fits: votes on a handler only,
    `collect` on a tool only, a judge's harness valid."""
    errors = []
    if "launch" in d:
        errors += [f"{where}.launch: {e}" for e in harness_errors(d["launch"])]
    join = d.get("join")
    if isinstance(join, dict) and "launch" in join:
        errors += [f"{where}.join.launch: {e}" for e in harness_errors(join["launch"])]
    elif join == "collect" and not tool:
        errors.append(f"{where}.join: collect gives a list, not a hook decision")
    elif join is not None and (join in VOTES or isinstance(join, dict)) and tool:
        errors.append(f"{where}.join: a vote decides a hook, not a tool's result")
    return errors


def _compiles(pattern: str) -> bool:
    """An ECMA-262 pattern that compiles (§3.2, §5.5)."""
    try:
        js_regex(pattern)
        return True
    except Exception:  # noqa: BLE001 - re.error and the translator's own
        return False


INCLUDE = "$include"


def read_harness_file(path: str | Path, _seen: tuple[Path, ...] = ()) -> Any:
    """A harness file with its includes resolved (§2): every object that is exactly `{$include: <path>}` is the
    document at that path, relative to the including file, read as a harness file and resolved the same way. A file
    that includes itself (directly or through others) or can't be read raises ValueError."""
    full = Path(path).resolve()
    if full in _seen:
        raise ValueError(f"{path} includes itself")
    try:
        text = full.read_text("utf-8")
    except OSError as e:
        raise ValueError(str(e)) from None

    def walk(v: Any) -> Any:
        if isinstance(v, list):
            return [walk(x) for x in v]
        if isinstance(v, dict):
            if list(v) == [INCLUDE] and isinstance(v[INCLUDE], str):
                return read_harness_file(full.parent / v[INCLUDE], (*_seen, full))
            return {k: walk(x) for k, x in v.items()}
        return v
    return walk(read_harness(text))
