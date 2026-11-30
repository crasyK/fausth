"""The harness file (spec §2, §2.1, §3, §5.1, §6, §8.2): reading it, filling its host values, checking it."""
from __future__ import annotations

import json
import math
import re
from importlib.resources import files
from typing import Any, Callable

from yaml.composer import Composer
from yaml.constructor import ConstructorError, SafeConstructor
from yaml.error import YAMLError
from yaml.nodes import ScalarNode
from yaml.parser import Parser
from yaml.reader import Reader
from yaml.resolver import BaseResolver
from yaml.scanner import Scanner

from .schema import compile_schema, structure_validator
from .values import canonical, hash, member_names, number

SPEC = "harness/0.7.2"  # the only spec value this engine runs (spec, Versions)

# The engine's texts (§8.2): each one's placeholders and its default (`tool_error` has none: §9.3).
TEXTS = {
    "unknown_tool": (("tool", "args", "args_indented"), "invalid arguments: unknown tool"),
    "invalid_arguments": (("tool", "args", "args_indented", "reasons"), "invalid arguments: {reasons}"),
    "malformed_arguments": (("tool", "text", "parse_error"), "invalid arguments: the arguments must be a JSON object"),
    "tool_error": (("error",), None),
}
_PLACEHOLDER = re.compile(r"\{([a-z_]+)\}")


def fill(template: str, values: dict[str, str]) -> str:
    """A text of `texts` (or its default) with its placeholders filled in (§8.2); values are not escaped."""
    return _PLACEHOLDER.sub(lambda m: values.get(m.group(1), m.group(0)), template)


def tool_ids(harness: dict[str, Any]) -> list[str]:
    """The ids of `tools` in the order the model is offered them (§9): member order (§1)."""
    return member_names(harness.get("tools", {}))


def harness_hash(harness: dict[str, Any]) -> str:
    """`harness_hash` (§2): the hash of the resolved harness with its tool order."""
    return hash([harness, tool_ids(harness)])


# The standard host values (§2.1); a file declares any other name it uses in `host_values`.
STANDARD_VALUES = ("CWD", "HOME", "DATE", "YEAR", "TIMEZONE", "OS", "MODEL", "PROVIDER")
_BLOCK = re.compile(r"\n\n\$\{if ([A-Z][A-Z0-9_]*)\}\n(.*?)\n\$\{end\}(?=\n\n|\Z)", re.S)
_SLOT = re.compile(r"\n\n\$\{([A-Z][A-Z0-9_]*)\}(?=\n\n|\Z)")
_TOKEN = re.compile(r"\$\$\{|\$\{([A-Z][A-Z0-9_]*)\}|\$\{(?:if |end\})")


_LINE_IF = re.compile(r"\$\{if ([A-Z][A-Z0-9_]*)\}\Z")


def _line_blocks(text: str, value: Callable[[str], str]) -> str:
    """Line blocks (§2.1 step 2): a line `${if NAME}`, the lines after it up to the next line `${end}`, and that line;
    the marker lines go when the value isn't "", all of the block's lines when it is."""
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
        if value(m.group(1)) != "":
            out.extend(lines[i + 1:end])
        i = end + 1
    return "\n".join(out)


def fill_text(text: str, value: Callable[[str], str]) -> str:
    """One text filled by the four steps of §2.1. `value` gives a name's value or raises ValueError."""
    def token(m: re.Match[str]) -> str:
        if m.group(0) == "$${":
            return "${"
        if m.group(1) is None:
            raise ValueError("${if …} or ${end} outside a block")
        return value(m.group(1))

    text = _BLOCK.sub(lambda m: "\n\n" + m.group(2) if value(m.group(1)) != "" else "", text)
    text = _line_blocks(text, value)
    text = _SLOT.sub(lambda m: m.group(0) if value(m.group(1)) != "" else "", text)
    return _TOKEN.sub(token, text)


def _known_names(harness: dict[str, Any]) -> set[str]:
    """The names a harness may use (§2.1): the standard ones and those it declares."""
    declared = harness.get("host_values", [])
    return set(STANDARD_VALUES) | {n for n in (declared if isinstance(declared, list) else []) if isinstance(n, str)}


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
    """The harness with its host values filled in (§2.1): `prompt` and every tool's `description`. Raises ValueError
    for a load error: a name neither standard nor declared, a name without a value, a value that isn't a string, or
    `${if …}` / `${end}` outside a block, in those texts or in hooks' `with` strings, which are checked here and filled
    when the hook fires (`fill_with`). The harness itself is checked by `harness_errors`, not here."""
    value = _value_of(_known_names(harness), values)
    for hook in harness.get("hooks", []) if isinstance(harness.get("hooks"), list) else []:
        w = hook.get("with") if isinstance(hook, dict) else None
        if isinstance(w, dict):
            for v in w.values():
                if isinstance(v, str):
                    fill_text(v, value)

    out = dict(harness)
    if isinstance(out.get("prompt"), str):
        out["prompt"] = fill_text(out["prompt"], value)
    if isinstance(out.get("tools"), dict):
        out["tools"] = {tid: ({**t, "description": fill_text(t["description"], value)}
                              if isinstance(t, dict) and isinstance(t.get("description"), str) else t)
                        for tid, t in out["tools"].items()}
    return out


BUILT_INS = frozenset({"core_called_since", "core_last_result", "core_count", "core_deny", "core_context"})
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

    for hid in handlers:
        if hid in tools:
            errors.append(f"{hid}: declared as a tool and as a handler")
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
    for name, template in value.get("texts", {}).items():
        for placeholder in _PLACEHOLDER.findall(template):
            if placeholder not in TEXTS[name][0]:
                errors.append(f"texts.{name}: {{{placeholder}}} is not one of its placeholders")
    return errors
