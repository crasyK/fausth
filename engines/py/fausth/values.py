"""Values (spec §1): canonical form (RFC 8785), hash, excerpt, member order and the argument text in both of its
forms (§9.4)."""
from __future__ import annotations

import hashlib
import json
import math
import re
from typing import Any

_LONE_SURROGATE = re.compile("[" + chr(0xD800) + "-" + chr(0xDFFF) + "]")
_ARRAY_INDEX = re.compile(r"(?:0|[1-9][0-9]*)\Z")

TRUNCATED = "…[truncated]"


def parse_json(text: str) -> Any:
    """Read JSON text. NaN and Infinity are not JSON (Python's reader accepts them by default)."""
    return json.loads(text, parse_constant=_not_json, parse_int=lambda s: number(int(s)))


def _not_json(name: str) -> Any:
    raise ValueError(f"{name} is not JSON")


def number(n: int) -> int | float:
    """An integer as the double an engine reads (§1): exact up to 2^53, rounded beyond."""
    if abs(n) <= 2**53:
        return n
    try:
        return float(n)
    except OverflowError:
        return math.inf if n > 0 else -math.inf


def canonical(value: Any) -> str:
    """The canonical form of a JSON value. Raises ValueError if the value has none (§1)."""
    if value is None:
        return "null"
    if value is True:
        return "true"
    if value is False:
        return "false"
    if isinstance(value, int):
        try:
            return _number(float(value))  # numbers are doubles (§1)
        except OverflowError:
            raise ValueError("a non-finite number has no canonical form") from None
    if isinstance(value, float):
        return _number(value)
    if isinstance(value, str):
        return _quote(value)
    if isinstance(value, list):
        return "[" + ",".join(canonical(v) for v in value) + "]"
    if isinstance(value, dict):
        if not all(isinstance(k, str) for k in value):
            raise ValueError("object keys must be strings")
        keys = sorted(value, key=_utf16)
        return "{" + ",".join(_quote(k) + ":" + canonical(value[k]) for k in keys) + "}"
    raise ValueError(f"not a JSON value: {type(value).__name__}")


def _utf16(key: str) -> bytes:
    # Big-endian UTF-16 bytes compare like UTF-16 code units, the order RFC 8785 asks for.
    return key.encode("utf-16-be", "surrogatepass")


def _quote(s: str) -> str:
    if _LONE_SURROGATE.search(s):
        raise ValueError("a string with a lone surrogate has no canonical form")
    # json.dumps escapes exactly what ECMAScript JSON.stringify escapes.
    return json.dumps(s, ensure_ascii=False)


def _number(x: float) -> str:
    """ECMAScript Number::toString of a finite double."""
    if not math.isfinite(x):
        raise ValueError("a non-finite number has no canonical form")
    if x == 0:
        return "0"
    if x < 0:
        return "-" + _number(-x)
    # repr gives the shortest digits that round-trip, which is what ECMAScript requires.
    mantissa, _, exp = repr(x).partition("e")
    whole, _, frac = mantissa.partition(".")
    digits = (whole + frac).lstrip("0")
    s = digits.rstrip("0")
    k = len(s)
    n = k + int(exp or 0) - len(frac) + (len(digits) - k)  # x = s × 10^(n−k)
    if k <= n <= 21:
        return s + "0" * (n - k)
    if 0 < n <= 21:
        return s[:n] + "." + s[n:]
    if -6 < n <= 0:
        return "0." + "0" * -n + s
    e = n - 1
    head = s if k == 1 else s[0] + "." + s[1:]
    return f"{head}e{'+' if e >= 0 else '-'}{abs(e)}"


def member_names(obj: dict[str, Any]) -> list[str]:
    """Member order (§1): names that are array indexes first, in ascending numeric order, then the others in
    document order. ECMAScript orders an object's own keys so, and `JSON.parse` keeps it."""
    def index(k: str) -> bool:
        return bool(_ARRAY_INDEX.match(k)) and int(k) < 2**32 - 1

    return sorted((k for k in obj if index(k)), key=int) + [k for k in obj if not index(k)]


# how a call's arguments go back to the model (§9.4)
ARGUMENT_FORMS = ("model_order", "sorted_ascii", "as_sent", "python_dumps")


def argument_text(value: Any, indented: bool = False) -> str:
    """The argument text of a value in the form `model_order` (§9.4): compact JSON, members in member order (§1),
    strings and numbers as in the canonical form; with `indented`, two-space indentation. What ECMAScript's
    `JSON.stringify` writes."""
    canonical(value)  # raises if there is no canonical form
    return _text(value, "\n" if indented else None)


def _text(value: Any, newline: str | None) -> str:
    if isinstance(value, list) and value:
        if newline is None:
            return "[" + ",".join(_text(v, None) for v in value) + "]"
        inner = newline + "  "
        return "[" + inner + ("," + inner).join(_text(v, inner) for v in value) + newline + "]"
    if isinstance(value, dict) and value:
        names = member_names(value)
        if newline is None:
            return "{" + ",".join(_quote(k) + ":" + _text(value[k], None) for k in names) + "}"
        inner = newline + "  "
        return "{" + inner + ("," + inner).join(_quote(k) + ": " + _text(value[k], inner) for k in names) + newline + "}"
    return canonical(value)  # a scalar, [] or {}


def sorted_ascii_text(raw: str, indented: bool = False) -> str:
    """The argument text in the form `sorted_ascii` (§9.4), from the model's argument text `raw`: exactly what
    `json.dumps(json.loads(raw), separators=(",", ":"), sort_keys=True)` writes (with `indented`,
    `json.dumps(json.loads(raw), indent=2, sort_keys=True)`): integers exact, other numbers as `float.__repr__`,
    names sorted by code point, every character outside U+0020–U+007E escaped. Raises ValueError if `raw` isn't
    JSON with a canonical form (§1)."""
    canonical(parse_json(raw))
    value = json.loads(raw, parse_constant=_not_json)
    if indented:
        return json.dumps(value, indent=2, sort_keys=True, ensure_ascii=True)
    return json.dumps(value, separators=(",", ":"), sort_keys=True, ensure_ascii=True)


def python_dumps_text(raw: str, indented: bool = False, ascii: bool = True) -> str:
    """The argument text in the form `python_dumps` (§9.4), from the model's argument text `raw`: exactly what
    `json.dumps(json.loads(raw))` writes, its default separators `", "` and `": "`, members in the model's order (with
    `indented`, `json.dumps(json.loads(raw), indent=2)`); with `ascii` False, `ensure_ascii=False` (§9.4, 0.7.6). Raises
    ValueError if `raw` isn't JSON with a canonical form (§1)."""
    canonical(parse_json(raw))
    value = json.loads(raw, parse_constant=_not_json)
    return json.dumps(value, indent=2, ensure_ascii=ascii) if indented else json.dumps(value, ensure_ascii=ascii)


def json_escaped(s: str) -> str:
    """A string escaped as inside a JSON string, without its quotes (`{name:json}`, `${NAME:json}`): `"`, `\\` and
    the characters below U+0020 escaped as in canonical form (§1), every other character as it is."""
    return _quote(s)[1:-1]


def hash(value: Any) -> str:  # noqa: A001 (the spec's name)
    """Lowercase hex SHA-256 of the UTF-8 bytes of the canonical form (§1)."""
    return hashlib.sha256(canonical(value).encode("utf-8")).hexdigest()


def excerpt(s: str, n: int) -> str:
    """`s` if it has at most `n` code points, else its first `n` code points and `…[truncated]`."""
    return s if len(s) <= n else s[:n] + TRUNCATED


# The lenient reading of a reply (§14, 0.7.7): the repairs, in the order a list names them for nobody but the reader.
REPAIRS = ("fence", "prose", "literals", "quotes", "commas")
_WS = " \t\n\r"
_FENCE = re.compile(r"```\r?\n")
_SCALAR = re.compile(r"-?(?:0|[1-9][0-9]*)(?:\.[0-9]+)?(?:[eE][+-]?[0-9]+)?|true|false|null")
_LITERALS = {"True": "true", "False": "false", "None": "null"}


def _strict(text: str) -> bool:
    try:
        canonical(parse_json(text))
        return True
    except (ValueError, RecursionError):
        return False


def fenced(text: str) -> str | None:
    """The text of a reply's first fenced block (§14): after the first "```json", else after the first "```" that
    ends its line, up to the next "```", trimmed of JSON white space; None without one."""
    i = text.find("```json")
    if i >= 0:
        start = i + 7
    else:
        m = _FENCE.search(text)
        if m is None:
            return None
        start = m.start() + 3
    end = text.find("```", start)
    return None if end < 0 else text[start:end].strip(_WS)


def leading_value(text: str) -> str | None:
    """The JSON value a text begins with, after JSON white space (§14): an object or array to its matching bracket, a
    string to its closing quote (each read with JSON's strings and escapes), else the longest number or literal; None
    when there is none."""
    i = len(text) - len(text.lstrip(_WS))
    if i >= len(text):
        return None
    ch = text[i]
    if ch in "{[\"":
        depth, j, n = 0, i, len(text)
        while j < n:
            c = text[j]
            if c == '"':
                j += 1
                while j < n and text[j] != '"':
                    j += 2 if text[j] == "\\" else 1
                if j >= n:
                    return None
                if depth == 0:
                    return text[i:j + 1]
            elif c in "{[":
                depth += 1
            elif c in "}]":
                depth -= 1
                if depth == 0:
                    return text[i:j + 1]
            j += 1
        return None
    m = _SCALAR.match(text, i)
    return text[i:m.end()] if m else None


def repaired(text: str, repairs: tuple[str, ...] | list[str]) -> str:
    """A text with the literal repairs (§14) made in one pass from left to right, outside JSON strings: `literals`
    writes the words True, False and None as true, false and null; `quotes` writes a string in single quotes in double
    ones (`\\'` becomes `'`, a `"` inside is escaped, other escapes stay); `commas` drops a comma that only white space
    separates from a closing `}` or `]`."""
    out: list[str] = []
    i, n = 0, len(text)
    while i < n:
        ch = text[i]
        if ch == '"':
            j = i + 1
            while j < n and text[j] != '"':
                j += 2 if text[j] == "\\" else 1
            j = min(j + 1, n)
            out.append(text[i:j])
            i = j
        elif ch == "'" and "quotes" in repairs:
            j, buf, closed = i + 1, ['"'], False
            while j < n:
                d = text[j]
                if d == "\\" and j + 1 < n:
                    buf.append("'" if text[j + 1] == "'" else text[j:j + 2])
                    j += 2
                elif d == "'":
                    closed = True
                    j += 1
                    break
                else:
                    buf.append('\\"' if d == '"' else d)
                    j += 1
            if not closed:
                out.append(text[i:])
                break
            out.append("".join(buf) + '"')
            i = j
        elif ch == "," and "commas" in repairs:
            k = i + 1
            while k < n and text[k] in _WS:
                k += 1
            if not (k < n and text[k] in "}]"):
                out.append(ch)
            i += 1
        elif ch.isascii() and (ch.isalpha() or ch == "_"):
            j = i + 1
            while j < n and text[j].isascii() and (text[j].isalnum() or text[j] == "_"):
                j += 1
            word = text[i:j]
            out.append(_LITERALS.get(word, word) if "literals" in repairs else word)
            i = j
        else:
            out.append(ch)
            i += 1
    return "".join(out)


def lenient_read(text: str, repairs: tuple[str, ...] | list[str]) -> str | None:
    """A reply's text read with the named repairs (§14, 0.7.7): the JSON text it reads as, or None. The candidates are
    the text and (`fence`) its fenced block's text; each is read as JSON, with `prose` also as the value it begins
    with; then, with any literal repair named, each candidate repaired, read the same way. The first that reads wins."""
    candidates = [text]
    if "fence" in repairs:
        inner = fenced(text)
        if inner is not None:
            candidates.append(inner)

    def read(c: str) -> str | None:
        if _strict(c):
            return c
        if "prose" in repairs:
            v = leading_value(c)
            if v is not None and _strict(v):
                return v
        return None

    for c in candidates:
        r = read(c)
        if r is not None:
            return r
    if any(k in repairs for k in ("literals", "quotes", "commas")):
        for c in candidates:
            r = read(repaired(c, repairs))
            if r is not None:
                return r
    return None
