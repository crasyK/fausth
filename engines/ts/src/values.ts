// Values (spec §1): canonical form (RFC 8785), hash, excerpt, member order and the argument text in both of its
// forms (§9.4).

export type Json = null | boolean | number | string | Json[] | { [key: string]: Json };

const LONE_SURROGATE = /\p{Cs}/u;

/** The canonical form of a JSON value. Throws if the value has none (§1). */
export function canonical(value: unknown): string {
  if (value === null) return "null";
  switch (typeof value) {
    case "boolean":
      return value ? "true" : "false";
    case "number":
      // JSON.stringify formats finite numbers with ECMAScript Number::toString; -0 becomes "0".
      if (!Number.isFinite(value)) throw new Error("a non-finite number has no canonical form");
      return JSON.stringify(value);
    case "string":
      return quote(value);
    case "object": {
      if (Array.isArray(value)) return `[${value.map(canonical).join(",")}]`;
      const proto = Object.getPrototypeOf(value);
      if (proto !== Object.prototype && proto !== null) break;
      const obj = value as Record<string, unknown>;
      // The default sort compares UTF-16 code units, which is what RFC 8785 asks for.
      const members = Object.keys(obj).sort().map((k) => `${quote(k)}:${canonical(obj[k])}`);
      return `{${members.join(",")}}`;
    }
  }
  throw new Error(`not a JSON value: ${typeof value}`);
}

function quote(s: string): string {
  if (LONE_SURROGATE.test(s)) throw new Error("a string with a lone surrogate has no canonical form");
  return JSON.stringify(s);
}

/** Lowercase hex SHA-256 of the UTF-8 bytes of the canonical form (§1). */
export async function hash(value: unknown): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(canonical(value)));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

export const TRUNCATED = "…[truncated]";

/** `s` if it has at most `n` code points, else its first `n` code points and `…[truncated]` (§1). */
export function excerpt(s: string, n: number): string {
  const points = Array.from(s);
  return points.length <= n ? s : points.slice(0, n).join("") + TRUNCATED;
}

/**
 * The argument text of a value in the form `model_order` (§9.4): compact JSON, members in member order (§1), strings
 * and numbers as in the canonical form; with `indented`, two-space indentation. For a JSON value this is exactly what
 * `JSON.stringify` writes: `Object.keys` gives the member order. Throws if the value has no canonical form.
 */
export function argumentText(value: unknown, indented = false): string {
  canonical(value);
  return indented ? JSON.stringify(value, null, 2) : JSON.stringify(value);
}

/** How a call's arguments go back to the model (§9.4): a harness's `argument_text`. */
export type ArgumentForm = "model_order" | "sorted_ascii" | "as_sent" | "python_dumps";
/** The argument text's setting (§9.4): a form, or `python_dumps` with `ascii` (0.7.6). */
export type ArgumentSetting = ArgumentForm | { form: "python_dumps"; ascii: boolean };
export const ARGUMENT_FORMS: readonly ArgumentForm[] = ["model_order", "sorted_ascii", "as_sent", "python_dumps"];

/** A JSON value as Python's `json.loads` reads it: an integer token stays exact (its digits), any other number is a
 * double; a name that occurs twice keeps its last value. */
type PyValue = null | boolean | string | { int: string } | { float: number } | PyValue[] | Map<string, PyValue>;

/** Read JSON text keeping each number token's kind (§9.4, `sorted_ascii`). The text must be JSON (§1). */
function readTokens(text: string): PyValue {
  let i = 0;
  const NUMBER = /-?(?:0|[1-9][0-9]*)(\.[0-9]+)?([eE][+-]?[0-9]+)?/y;
  const space = () => {
    while (i < text.length && " \t\n\r".includes(text[i]!)) i += 1;
  };
  const string = (): string => {
    let j = i + 1;
    while (j < text.length && text[j] !== '"') j += text[j] === "\\" ? 2 : 1;
    const s = JSON.parse(text.slice(i, j + 1)) as string;
    i = j + 1;
    return s;
  };
  const value = (): PyValue => {
    space();
    const c = text[i];
    if (c === "{") {
      i += 1;
      const members = new Map<string, PyValue>();
      space();
      if (text[i] === "}") {
        i += 1;
        return members;
      }
      for (;;) {
        space();
        const name = string();
        space();
        i += 1; // ":"
        members.set(name, value()); // a repeated name keeps its last value
        space();
        if (text[i++] === "}") return members;
      }
    }
    if (c === "[") {
      i += 1;
      const items: PyValue[] = [];
      space();
      if (text[i] === "]") {
        i += 1;
        return items;
      }
      for (;;) {
        items.push(value());
        space();
        if (text[i++] === "]") return items;
      }
    }
    if (c === '"') return string();
    for (const [word, v] of [["true", true], ["false", false], ["null", null]] as const) {
      if (text.startsWith(word, i)) {
        i += word.length;
        return v;
      }
    }
    NUMBER.lastIndex = i;
    const m = NUMBER.exec(text);
    if (m === null) throw new Error("not JSON");
    i = NUMBER.lastIndex;
    if (m[1] === undefined && m[2] === undefined) return { int: m[0] === "-0" ? "0" : m[0] };
    return { float: Number(m[0]) };
  };
  const v = value();
  space();
  if (i !== text.length) throw new Error("not JSON");
  return v;
}

/** Python's `float.__repr__` of a finite double: the shortest digits that read back as it (ECMAScript's), with a
 * decimal point, in exponent form when the decimal exponent is below -4 or at least 16. */
export function pythonFloat(x: number): string {
  if (x === 0) return Object.is(x, -0) ? "-0.0" : "0.0";
  if (x < 0) return `-${pythonFloat(-x)}`;
  const [mantissa, exp] = x.toExponential().split("e") as [string, string];
  const digits = mantissa.replace(".", "");
  const e = Number(exp);
  if (e < -4 || e >= 16) {
    const head = digits.length === 1 ? digits : `${digits[0]}.${digits.slice(1)}`;
    return `${head}e${e < 0 ? "-" : "+"}${String(Math.abs(e)).padStart(2, "0")}`;
  }
  const n = e + 1; // digits before the decimal point
  if (n <= 0) return `0.${"0".repeat(-n)}${digits}`;
  if (n < digits.length) return `${digits.slice(0, n)}.${digits.slice(n)}`;
  return `${digits}${"0".repeat(n - digits.length)}.0`;
}

/** A string as Python's `json.dumps` writes it with `ensure_ascii`: every character outside U+0020–U+007E escaped,
 * a character above U+FFFF as its UTF-16 surrogate pair, hex digits in lowercase. */
function pyQuote(s: string, ascii = true): string {
  let out = '"';
  for (let k = 0; k < s.length; k += 1) {
    const u = s.charCodeAt(k);
    const c = s[k]!;
    if (c === '"') out += '\\"';
    else if (c === "\\") out += "\\\\";
    else if (c === "\n") out += "\\n";
    else if (c === "\r") out += "\\r";
    else if (c === "\t") out += "\\t";
    else if (c === "\b") out += "\\b";
    else if (c === "\f") out += "\\f";
    else if (u >= 0x20 && (u <= 0x7e || !ascii)) out += c; // with `ascii` false, Python's ensure_ascii=False
    else out += `\\u${u.toString(16).padStart(4, "0")}`;
  }
  return `${out}"`;
}

/** Python's string order: by code points, not UTF-16 code units. */
function byCodePoint(a: string, b: string): number {
  const x = Array.from(a, (c) => c.codePointAt(0)!);
  const y = Array.from(b, (c) => c.codePointAt(0)!);
  for (let k = 0; k < Math.min(x.length, y.length); k += 1) if (x[k] !== y[k]) return x[k]! - y[k]!;
  return x.length - y.length;
}

/** Python's `json.dumps` of a value `json.loads` read: `sorted` sorts members by code point; compact (no `newline`)
 * with `item` and `key` as separators, else indented by two spaces per level with `,` and `: `. */
function writePython(v: PyValue, newline: string | null, sorted: boolean, item: string, key: string, ascii = true): string {
  const w = (x: PyValue, n: string | null) => writePython(x, n, sorted, item, key, ascii);
  const q = (x: string) => pyQuote(x, ascii);
  if (v === null) return "null";
  if (v === true) return "true";
  if (v === false) return "false";
  if (typeof v === "string") return q(v);
  if (Array.isArray(v)) {
    if (v.length === 0) return "[]";
    if (newline === null) return `[${v.map((x) => w(x, null)).join(item)}]`;
    const inner = `${newline}  `;
    return `[${inner}${v.map((x) => w(x, inner)).join(`,${inner}`)}${newline}]`;
  }
  if (v instanceof Map) {
    if (v.size === 0) return "{}";
    const names = sorted ? [...v.keys()].sort(byCodePoint) : [...v.keys()];
    if (newline === null) return `{${names.map((k) => `${q(k)}${key}${w(v.get(k)!, null)}`).join(item)}}`;
    const inner = `${newline}  `;
    return `{${inner}${names.map((k) => `${q(k)}: ${w(v.get(k)!, inner)}`).join(`,${inner}`)}${newline}}`;
  }
  return "int" in v ? v.int : pythonFloat(v.float);
}

/**
 * The argument text in the form `sorted_ascii` (§9.4), from the model's argument text `raw`: what Python writes with
 * `json.dumps(json.loads(raw), separators=(",", ":"), sort_keys=True)`; with `indented`,
 * `json.dumps(json.loads(raw), indent=2, sort_keys=True)`. Throws if `raw` isn't JSON with a canonical form (§1).
 */
export function sortedAsciiText(raw: string, indented = false): string {
  canonical(JSON.parse(raw));
  return writePython(readTokens(raw), indented ? "\n" : null, true, ",", ":");
}

/**
 * The argument text in the form `python_dumps` (§9.4), from the model's argument text `raw`: what Python writes with
 * `json.dumps(json.loads(raw))`, its default separators `", "` and `": "`, members in the model's order (a repeated
 * name keeps its first place and its last value); with `indented`, `json.dumps(json.loads(raw), indent=2)`; with
 * `ascii` false, `ensure_ascii=False` (0.7.6).
 */
export function pythonDumpsText(raw: string, indented = false, ascii = true): string {
  canonical(JSON.parse(raw));
  return writePython(readTokens(raw), indented ? "\n" : null, false, ", ", ": ", ascii);
}

/** A string escaped as inside a JSON string, without its quotes (`{name:json}`, `${NAME:json}`): `"`, `\\` and
 * the characters below U+0020 escaped as in canonical form (§1), every other character as it is. */
export function jsonEscaped(s: string): string {
  return JSON.stringify(s).slice(1, -1);
}

/** The lenient reading's repairs (§14, 0.7.7). */
export const REPAIRS = ["fence", "prose", "literals", "quotes", "commas"] as const;
export type Repair = (typeof REPAIRS)[number];
const WS = " \t\n\r";
const SCALAR = /-?(?:0|[1-9][0-9]*)(?:\.[0-9]+)?(?:[eE][+-]?[0-9]+)?|true|false|null/y;
const LITERALS: Record<string, string> = { True: "true", False: "false", None: "null" };

function trimWs(s: string): string {
  let i = 0;
  let j = s.length;
  while (i < j && WS.includes(s[i]!)) i++;
  while (j > i && WS.includes(s[j - 1]!)) j--;
  return s.slice(i, j);
}

function strict(text: string): boolean {
  try {
    canonical(JSON.parse(text));
    return true;
  } catch {
    return false;
  }
}

/** The text of a reply's first fenced block (§14): after the first "```json", else after the first "```" that ends its
 * line, up to the next "```", trimmed of JSON white space; null without one. */
export function fenced(text: string): string | null {
  let start: number;
  const i = text.indexOf("```json");
  if (i >= 0) start = i + 7;
  else {
    const m = /```\r?\n/.exec(text);
    if (m === null) return null;
    start = m.index + 3;
  }
  const end = text.indexOf("```", start);
  return end < 0 ? null : trimWs(text.slice(start, end));
}

/** The JSON value a text begins with, after JSON white space (§14): an object or array to its matching bracket, a
 * string to its closing quote, else the longest number or literal; null when there is none. */
export function leadingValue(text: string): string | null {
  let i = 0;
  while (i < text.length && WS.includes(text[i]!)) i++;
  if (i >= text.length) return null;
  const ch = text[i]!;
  if (ch === "{" || ch === "[" || ch === '"') {
    let depth = 0;
    let j = i;
    const n = text.length;
    while (j < n) {
      const c = text[j]!;
      if (c === '"') {
        j++;
        while (j < n && text[j] !== '"') j += text[j] === "\\" ? 2 : 1;
        if (j >= n) return null;
        if (depth === 0) return text.slice(i, j + 1);
      } else if (c === "{" || c === "[") depth++;
      else if (c === "}" || c === "]") {
        depth--;
        if (depth === 0) return text.slice(i, j + 1);
      }
      j++;
    }
    return null;
  }
  SCALAR.lastIndex = i;
  const m = SCALAR.exec(text);
  return m === null ? null : text.slice(i, i + m[0].length);
}

const isWordStart = (c: string) => /^[A-Za-z_]$/.test(c);
const isWord = (c: string) => /^[A-Za-z0-9_]$/.test(c);

/** A text with the literal repairs (§14) made in one pass from left to right, outside JSON strings. */
export function repaired(text: string, repairs: readonly string[]): string {
  const out: string[] = [];
  let i = 0;
  const n = text.length;
  while (i < n) {
    const ch = text[i]!;
    if (ch === '"') {
      let j = i + 1;
      while (j < n && text[j] !== '"') j += text[j] === "\\" ? 2 : 1;
      j = Math.min(j + 1, n);
      out.push(text.slice(i, j));
      i = j;
    } else if (ch === "'" && repairs.includes("quotes")) {
      let j = i + 1;
      const buf = ['"'];
      let closed = false;
      while (j < n) {
        const d = text[j]!;
        if (d === "\\" && j + 1 < n) {
          buf.push(text[j + 1] === "'" ? "'" : text.slice(j, j + 2));
          j += 2;
        } else if (d === "'") {
          closed = true;
          j++;
          break;
        } else {
          buf.push(d === '"' ? '\\"' : d);
          j++;
        }
      }
      if (!closed) {
        out.push(text.slice(i));
        break;
      }
      out.push(buf.join("") + '"');
      i = j;
    } else if (ch === "," && repairs.includes("commas")) {
      let k = i + 1;
      while (k < n && WS.includes(text[k]!)) k++;
      if (!(k < n && (text[k] === "}" || text[k] === "]"))) out.push(ch);
      i++;
    } else if (isWordStart(ch)) {
      let j = i + 1;
      while (j < n && isWord(text[j]!)) j++;
      const word = text.slice(i, j);
      out.push(repairs.includes("literals") && Object.hasOwn(LITERALS, word) ? LITERALS[word]! : word);
      i = j;
    } else {
      out.push(ch);
      i++;
    }
  }
  return out.join("");
}

/** A reply's text read with the named repairs (§14, 0.7.7): the JSON text it reads as, or null. */
export function lenientRead(text: string, repairs: readonly string[]): string | null {
  const candidates = [text];
  if (repairs.includes("fence")) {
    const inner = fenced(text);
    if (inner !== null) candidates.push(inner);
  }
  const read = (c: string): string | null => {
    if (strict(c)) return c;
    if (repairs.includes("prose")) {
      const v = leadingValue(c);
      if (v !== null && strict(v)) return v;
    }
    return null;
  };
  for (const c of candidates) {
    const r = read(c);
    if (r !== null) return r;
  }
  if (repairs.some((k) => k === "literals" || k === "quotes" || k === "commas")) {
    for (const c of candidates) {
      const r = read(repaired(c, repairs));
      if (r !== null) return r;
    }
  }
  return null;
}
