// The harness file (spec §2, §2.1, §3, §5.1, §6, §8.2): reading it, filling its host values, checking it.
import { Ajv2020 } from "ajv/dist/2020.js";
import { parseDocument } from "yaml";
import schema07 from "../../../schema/harness.v0.7.json" with { type: "json" };
import { conditions, type Condition, type Cut, type HistorySelection } from "./conditions.js";
import { compileSchema } from "./schema.js";
import { canonical, hash, jsonEscaped, type ArgumentSetting, type Json } from "./values.js";

export type Event =
  | "session_start" | "user_prompt" | "pre_request" | "post_response" | "pre_check" | "pre_tool" | "post_tool"
  | "stop" | "interrupt";
export type Schema = { [key: string]: Json };

/** How a tool's arguments are checked before it runs (§8): against its input schema, only for the required members,
 * or not at all. */
export type ArgumentCheck = "schema" | "required" | "none";
export interface Tool {
  description?: string;
  input?: Schema;
  output?: Schema;
  check_arguments?: ArgumentCheck;
  /** Other names a call may use for this tool (§8.3). */
  aliases?: string[];
  /** Whether a request offers the tool (§9): `false`, or a string, offered when it isn't "" (§2.1). */
  offered?: boolean | string;
  detach?: boolean;
  deliver?: Deliver;
  /** How many calls of it one reply may run (§3.2, 0.7.6). */
  max_per_reply?: number;
  /** The harness its launched runs run (§3.2, §13.1, 0.7.8), and how they are made and joined. */
  launch?: Harness; task?: string; each?: string; max_concurrent?: number; join?: Join;
}
/** How a fan-out's answers are joined (§13.1, 0.7.8). */
export type Join = "all_allow" | "any_allow" | "majority" | "collect" | { quorum: number } | { launch: Harness };
/** The votes among the joins: each run's answer read as a hook decision. */
export const VOTES = ["all_allow", "any_allow", "majority"];
/** How a detached run's result reaches the run that launched it (§13.2). */
export type Deliver = "next_turn" | "pending";
export interface Handler {
  description?: string; input?: Schema; detach?: boolean; deliver?: Deliver;
  /** Its launched run starts from the caller's history (§13.1). */
  history?: HistorySelection;
  launch?: Harness; task?: string; each?: string; max_concurrent?: number; join?: Join;
}
/** Request parameters (§9.5). */
export interface RequestParams {
  max_tokens?: number; reasoning_effort?: string; tool_choice?: string; tools?: string[];
  temperature?: number; top_p?: number; n?: number; response_format?: ResponseFormat;
  /** The engine's reading of the reply, not sent (§9.5, §14, 0.7.7). */
  reply_check?: ReplyCheck;
}
/** A reply check (§14, 0.7.7): an optional schema and the lenient reading's repairs. */
export interface ReplyCheck { schema?: Schema; lenient?: boolean | string[] }
/** How a run starts from its session's earlier runs (§13.3, 0.7.7). */
export interface SessionHistory { each?: ("task" | "answer")[]; last?: number; strip?: string }
/** A structured reply's format (§9.5, 0.7.6). */
export interface ResponseFormat { name: string; schema: Schema; strict?: boolean }
export type HostValue = string | { name: string; refresh?: "request" };
export interface Hook {
  id: string;
  on: Event;
  match?: string | string[];
  run: string;
  with?: { [key: string]: Json };
  on_failure?: "end" | "skip";
  /** On a `session_start` `core_context` with `message`: its text filled again before every request (§2.1). */
  refresh?: "request";
  /** The conditions under which the hook runs (§5.5). */
  when?: Condition | Condition[];
  /** The cut point of a compaction (§5.6). */
  cut?: Cut;
}
export interface Limits {
  max_steps?: number;
  max_tool_calls?: number;
  max_depth?: number;
  max_continues?: number;
  max_hook_text?: number;
  max_context_text?: number;
  timeout_ms?: number;
}
export type TextName = "unknown_tool" | "invalid_arguments" | "malformed_arguments" | "tool_error" | "over_reply_limit"
  | "deferred_expired";
export interface Harness {
  spec: string;
  name: string;
  prompt: string;
  tools?: { [id: string]: Tool };
  handlers?: { [id: string]: Handler };
  hooks?: Hook[];
  limits?: Limits;
  texts?: { [name in TextName]?: string };
  /** How a call's arguments go back to the model (§9.4); `model_order` when absent. */
  argument_text?: ArgumentSetting;
  /** The host values the file uses beyond the standard ones (§2.1). */
  host_values?: HostValue[];
  check_arguments?: ArgumentCheck;
  name_match?: "exact" | "normalized";
  name_shown?: "model" | "resolved";
  tool_concurrency?: "sequential" | "parallel";
  request?: RequestParams;
  /** What starts the run (§8 step 2): the user's message, or with `request` the first request (0.7.6). */
  start?: "user" | "request";
  /** How the run starts from its session's earlier runs (§13.3, 0.7.7). */
  session?: { history?: SessionHistory };
  /** The order of the offered tools (§9, 0.7.8): member order, or the order they were activated in. */
  tool_order?: "member" | "activation";
}

/** The only spec value this engine runs: a 0.7.8 engine runs only `harness/0.7.8` files (spec, Versions). */
export const SPEC = "harness/0.7.8";

/** The engine's texts (§8.2): each one's placeholders and its default (`tool_error` has none: §9.3). */
export const TEXTS: Record<TextName, { placeholders: string[]; default?: string }> = {
  unknown_tool: { placeholders: ["tool", "args", "args_indented", "host"], default: "invalid arguments: unknown tool" },
  invalid_arguments: { placeholders: ["tool", "args", "args_indented", "reasons"], default: "invalid arguments: {reasons}" },
  malformed_arguments: {
    placeholders: ["tool", "text", "parse_error"], default: "invalid arguments: the arguments must be a JSON object",
  },
  tool_error: { placeholders: ["error"] },
  over_reply_limit: { placeholders: ["tool", "max"], default: "{tool} was not run: at most {max} calls of it per reply" },
  deferred_expired: { placeholders: ["tool"], default: "{tool} was not run: no answer came in time" },
};
const PLACEHOLDER = /\{([a-z_]+)(:json)?\}/g;

/** A text of `texts` (or its default) with its placeholders filled in (§8.2); values are not escaped, except in the
 * form `{name:json}`, which writes the value as inside a JSON string. */
export function fill(template: string, values: Record<string, string>): string {
  return template.replace(PLACEHOLDER, (whole, name: string, json: string | undefined) => {
    if (!Object.hasOwn(values, name)) return whole;
    return json ? jsonEscaped(values[name]!) : values[name]!;
  });
}

/** A name for comparison under `name_match: normalized` (§8.3): ASCII letters in lower case, `_` left out. */
export function normalizedName(name: string): string {
  return name.replace(/[A-Z]/g, (c) => c.toLowerCase()).replaceAll("_", "");
}

/** The declared tool a call's name resolves to (§8.3): the id itself, else a tool with that alias, else (with
 * `name_match: normalized`) the first tool in member order whose id or an alias normalizes alike; undefined if none. */
export function resolveTool(h: Harness, name: string): string | undefined {
  const tools = h.tools ?? {};
  if (Object.hasOwn(tools, name)) return name;
  for (const [id, t] of Object.entries(tools)) if ((t.aliases ?? []).includes(name)) return id;
  if (h.name_match === "normalized") {
    const n = normalizedName(name);
    for (const [id, t] of Object.entries(tools)) {
      if ([id, ...(t.aliases ?? [])].some((x) => normalizedName(x) === n)) return id;
    }
  }
  return undefined;
}

/** The ids of `tools` in the order the model is offered them (§9): member order (§1), which `Object.keys` gives. */
export function toolIds(h: Harness): string[] {
  return Object.keys(h.tools ?? {});
}

/** `harness_hash` (§2): the hash of the resolved harness with its tool order. */
export function harnessHash(h: Harness): Promise<string> {
  return hash([h as unknown as Json, toolIds(h)]);
}

/** The standard host values (§2.1); a file declares any other name it uses in `host_values`. */
export const STANDARD_VALUES = ["CWD", "HOME", "DATE", "YEAR", "TIMEZONE", "OS", "MODEL", "PROVIDER", "CARRY"] as const;
const BLOCK = /\n\n\$\{if (!?)([A-Z][A-Z0-9_]*)\}\n([\s\S]*?)\n\$\{end\}(?=\n\n|$)/g;
const LINE_IF = /^\$\{if (!?)([A-Z][A-Z0-9_]*)\}$/;
const SLOT = /\n\n\$\{([A-Z][A-Z0-9_]*)\}(?=\n\n|$)/g;
const TOKEN = /\$\$\{|\$\{([A-Z][A-Z0-9_]*)(:json|:keep)?\}|\$\{(?:if |end\}|else\})/g;
const ELSE = "${else}";

/** Whether a block's condition holds: the value isn't "" (`${if NAME}`), or is (`${if !NAME}`). */
const holds = (not: string, value: string) => (value !== "") !== (not === "!");

/** The index of a block's `${else}` line among `lines`, skipping the line blocks inside it (a paragraph block's body
 * may hold line blocks with an `${else}` of their own), or -1. */
function elseLine(lines: string[]): number {
  for (let i = 0; i < lines.length; i += 1) {
    if (lines[i] === ELSE) return i;
    if (LINE_IF.test(lines[i]!)) {
      const end = lines.indexOf("${end}", i + 1);
      if (end >= 0) i = end;
    }
  }
  return -1;
}

/** Line blocks (§2.1 step 2): a line `${if NAME}` (or `${if !NAME}`), the lines after it up to the next line `${end}`,
 * and that line; an `${else}` line among them splits them in two. The marker lines go; the lines before `${else}` stay
 * when the condition holds, the lines after it when it doesn't. */
function lineBlocks(text: string, value: (name: string) => string): string {
  const lines = text.split("\n");
  const out: string[] = [];
  for (let i = 0; i < lines.length; i += 1) {
    const m = LINE_IF.exec(lines[i]!);
    const end = m ? lines.indexOf("${end}", i + 1) : -1;
    if (!m || end < 0) {
      out.push(lines[i]!);
      continue;
    }
    const body = lines.slice(i + 1, end);
    const e = body.indexOf(ELSE);
    const [yes, no] = e < 0 ? [body, []] : [body.slice(0, e), body.slice(e + 1)];
    out.push(...(holds(m[1]!, value(m[2]!)) ? yes : no));
    i = end;
  }
  return out.join("\n");
}

/** One text filled by the four steps of §2.1. `value` gives a name's value or throws. */
export function fillText(text: string, value: (name: string) => string): string {
  const blocks = text.replace(BLOCK, (_, not: string, name: string, body: string) => {
    const lines = body.split("\n");
    const e = elseLine(lines);
    const [yes, no] = e < 0 ? [body, null] : [lines.slice(0, e).join("\n"), lines.slice(e + 1).join("\n")];
    const kept = holds(not, value(name)) ? yes : no;
    return kept === null ? "" : `\n\n${kept}`;
  });
  const lines = lineBlocks(blocks, value);
  const slots = lines.replace(SLOT, (whole, name: string) => (value(name) !== "" ? whole : ""));
  return slots.replace(TOKEN, (whole, name: string | undefined, json: string | undefined) => {
    if (whole === "$${") return "${";
    if (name === undefined) throw new Error("${if …}, ${else} or ${end} outside a block");
    return json === ":json" ? jsonEscaped(value(name)) : value(name);
  });
}

/** The names a text uses (§2.1): in placeholders and block markers. */
export function namesIn(text: string): Set<string> {
  const names = new Set<string>();
  for (const m of text.matchAll(/\$\{(?:if !?)?([A-Z][A-Z0-9_]*)(?::json|:keep)?\}/g)) {
    if (m.index > 0 && text[m.index - 1] === "$" && (m.index < 2 || text[m.index - 2] !== "$")) continue;
    names.add(m[1]!);
  }
  return names;
}

/** The names a file declares in `host_values` (§2.1): a name, or `{name, refresh}`. */
function declaredNames(harness: Harness): { name: string; refresh: boolean }[] {
  const items = Array.isArray(harness.host_values) ? harness.host_values : [];
  return items.flatMap((n) => {
    if (typeof n === "string") return [{ name: n, refresh: false }];
    if (n && typeof n === "object" && typeof n.name === "string") return [{ name: n.name, refresh: n.refresh === "request" }];
    return [];
  });
}

/** The names a harness may use (§2.1): the standard ones and those it declares. */
function knownNames(harness: Harness): Set<string> {
  return new Set<string>([...STANDARD_VALUES, ...declaredNames(harness).map((d) => d.name)]);
}

/** The declared names whose values the host gives again before every request (`refresh: request`, §2.1). */
export function refreshNames(harness: Harness): Set<string> {
  return new Set(declaredNames(harness).filter((d) => d.refresh).map((d) => d.name));
}

/** Whether a text uses a refreshed name: a live text, filled before every request instead of at load (§2.1). */
export function isLive(harness: Harness, text: string): boolean {
  const refresh = refreshNames(harness);
  return [...namesIn(text)].some((n) => refresh.has(n));
}

/** The live texts of a harness (§2.1): `prompt`, tools' `description` and `offered` strings that use a refreshed
 * name, and the `with.text` of `session_start` hooks with `refresh: request`. */
export function liveTexts(harness: Harness): string[] {
  const texts: string[] = [];
  if (refreshNames(harness).size === 0) return texts;
  if (typeof harness.prompt === "string" && isLive(harness, harness.prompt)) texts.push(harness.prompt);
  for (const t of Object.values(harness.tools ?? {})) {
    if (typeof t.description === "string" && isLive(harness, t.description)) texts.push(t.description);
    if (typeof t.offered === "string" && isLive(harness, t.offered)) texts.push(t.offered);
  }
  for (const hook of harness.hooks ?? []) {
    if (hook.refresh === "request" && typeof hook.with?.text === "string") texts.push(hook.with.text);
  }
  return texts;
}

/** The names whose values a run with live texts logs (§2.1, §7 `values`): every name its live texts use. */
export function liveNames(harness: Harness): string[] {
  const names = new Set<string>();
  for (const text of liveTexts(harness)) for (const n of namesIn(text)) names.add(n);
  return [...names].sort();
}

/** A text filled with a map of values, a missing name or a value that isn't a string throwing (§2.1). */
export function fillFrom(text: string, values: Record<string, unknown>): string {
  return fillText(text, (name) => {
    const v = values[name];
    if (!Object.hasOwn(values, name) || typeof v !== "string") throw new Error(`no value for \${${name}}`);
    return v;
  });
}

/** A name's value from a host's map (§2.1), or a thrown load error. */
function valueOf(known: Set<string>, values: Record<string, unknown>): (name: string) => string {
  return (name: string): string => {
    if (!known.has(name)) throw new Error(`\${${name}} is neither a standard host value nor declared in host_values`);
    if (!Object.hasOwn(values, name)) throw new Error(`no value for \${${name}}`);
    const v = values[name];
    if (typeof v !== "string") throw new Error(`the value of \${${name}} is not a string`);
    return v;
  };
}

/** Whether a hook's `with` has a string the host's values fill (§2.1). */
export function withHasPlaceholders(w: { [k: string]: Json } | undefined): boolean {
  return w !== undefined && Object.values(w).some((v) => typeof v === "string" && v.includes("${"));
}

/** The strings of a hook's `with` filled with the host's values when the hook fires (§2.1): its members whose values
 * are strings; deeper strings stay as written. Throws when a value is missing or isn't a string. */
export function fillWith(harness: Harness, w: { [k: string]: Json }, values: Record<string, unknown>): { [k: string]: Json } {
  const value = valueOf(knownNames(harness), values);
  return Object.fromEntries(Object.entries(w).map(([k, v]) => [k, typeof v === "string" ? fillText(v, value) : v]));
}

/** The harness with its host values filled in (§2.1): `prompt` and every tool's `description` and `offered` string.
 * A live text (one that uses a refreshed name) stays as written and is filled before every request. Throws for a load
 * error: a name neither standard nor declared, a name without a value, a value that isn't a string, or `${if …}`,
 * `${else}` / `${end}` outside a block, in those texts or in hooks' `with` strings, which are checked here and filled
 * when the hook fires (`fillWith`). The harness itself is checked by `harnessErrors`, not here. */
export function fillHostValues(harness: Harness, values: Record<string, unknown>): Harness {
  const value = valueOf(knownNames(harness), values);
  const check = (text: string) => fillText(text, value);
  const fill = (text: string) => (isLive(harness, text) ? (check(text), text) : fillText(text, value));
  for (const hook of Array.isArray(harness.hooks) ? harness.hooks : []) {
    const w = hook && typeof hook === "object" ? hook.with : undefined;
    if (w && typeof w === "object" && !Array.isArray(w)) {
      for (const v of Object.values(w)) if (typeof v === "string") check(v);
    }
  }
  const out: Harness = { ...harness };
  if (typeof out.prompt === "string") out.prompt = fill(out.prompt);
  if (out.tools && typeof out.tools === "object") {
    out.tools = Object.fromEntries(Object.entries(out.tools).map(([id, t]) => {
      if (!t || typeof t !== "object") return [id, t];
      const filled: Tool = { ...t };
      if (typeof t.description === "string") filled.description = fill(t.description);
      if (typeof t.offered === "string") filled.offered = fill(t.offered);
      return [id, filled];
    }));
  }
  return out;
}

export const BUILT_INS = new Set(["core_called_since", "core_last_result", "core_count", "core_deny", "core_context", "core_end",
  "core_replace", "core_defer"]);
/** The events whose hook input has `context` (§5.3). */
export const CONTEXT_EVENTS = new Set<Event>(["pre_request", "post_response", "stop", "post_tool"]);

/** An ECMA-262 pattern that compiles (§3.2, §5.5). */
function compiles(pattern: string): boolean {
  try {
    new RegExp(pattern, "u");
    return true;
  } catch {
    return false;
  }
}
/** `core_called_since`'s `since` for "since the current turn began" (§6); `@` can't occur in a tool id (§3.1). */
export const TURN = "@turn";

/** The built-in tool `core_spawn` as the model sees it (§10). */
export const SPAWN_DESCRIPTION =
  "Run a child agent on a subtask. harness: the child's complete harness; it may use only tools and handlers you have. task: its first user message. Returns the child's final text.";
export const SPAWN_INPUT: Schema = {
  type: "object",
  required: ["harness", "task"],
  additionalProperties: false,
  properties: { harness: { type: "object" }, task: { type: "string" } },
};

/** A declared tool as the model sees it: `core_spawn` gets its fixed schema and default description. */
export function shownTool(id: string, t: Tool): { description: string; input: Schema } {
  if (id === "core_spawn") return { description: t.description ?? SPAWN_DESCRIPTION, input: SPAWN_INPUT };
  return { description: t.description ?? "", input: t.input ?? {} };
}

/** Harness text as a JSON value: YAML 1.2 core schema, JSON read as YAML (§2). Throws otherwise. */
export function readHarness(text: string): Json {
  const doc = parseDocument(text, { version: "1.2", schema: "core", uniqueKeys: true, merge: false, prettyErrors: false });
  const problem = doc.errors[0] ?? doc.warnings[0];
  if (problem) throw new Error(problem.message);
  if (doc.directives?.yaml.version !== "1.2") throw new Error("only YAML 1.2 is supported");
  return toJson(doc.toJS({ mapAsMap: true, maxAliasCount: -1 }));
}

function toJson(v: unknown): Json {
  if (v instanceof Map) {
    const members: [string, Json][] = [];
    for (const [k, x] of v) {
      if (typeof k !== "string") throw new Error(`mapping key ${String(k)} is not a string`);
      members.push([k, toJson(x)]);
    }
    return Object.fromEntries(members);
  }
  if (Array.isArray(v)) return v.map(toJson);
  if (v === null || typeof v === "string" || typeof v === "boolean") return v;
  if (typeof v === "number" && Number.isFinite(v)) return v;
  throw new Error(`not a JSON value: ${String(v)}`);
}

const ajv = new Ajv2020({ strict: false, allErrors: true, validateFormats: false });
const checkStructure = ajv.compile(schema07);

/** A tool's or handler's `launch` (§3.2, §13.1): a valid harness, and a join that fits: votes on a handler only,
 * `collect` on a tool only, a judge's harness valid. */
function launchErrors(where: string, d: Tool | Handler, tool: boolean): string[] {
  const errors: string[] = [];
  if (d.launch !== undefined) errors.push(...harnessErrors(d.launch).map((e) => `${where}.launch: ${e}`));
  const join = d.join;
  if (typeof join === "object" && join !== null && "launch" in join) {
    errors.push(...harnessErrors(join.launch).map((e) => `${where}.join.launch: ${e}`));
  } else if (join === "collect" && !tool) {
    errors.push(`${where}.join: collect gives a list, not a hook decision`);
  } else if (join !== undefined && tool && (typeof join === "object" || VOTES.includes(join))) {
    errors.push(`${where}.join: a vote decides a hook, not a tool's result`);
  }
  return errors;
}

/** What is wrong with a harness; empty if it is valid. */
export function harnessErrors(value: unknown): string[] {
  try {
    canonical(value);
  } catch (e) {
    return [`no canonical form (§1): ${e instanceof Error ? e.message : String(e)}`];
  }
  if (!checkStructure(value)) {
    return (checkStructure.errors ?? []).map((e) => `${e.instancePath || "/"}: ${e.message ?? "invalid"}`);
  }
  const h = value as unknown as Harness;
  const tools = h.tools ?? {};
  const handlers = h.handlers ?? {};
  const errors: string[] = [];

  for (const [id, x] of Object.entries(tools)) errors.push(...launchErrors(`tools.${id}`, x, true));
  for (const [id, x] of Object.entries(handlers)) errors.push(...launchErrors(`handlers.${id}`, x, false));
  for (const [id, x] of Object.entries(handlers)) {
    if (Object.hasOwn(tools, id)) errors.push(`${id}: declared as a tool and as a handler`);
    if (x.history?.strip !== undefined && !compiles(x.history.strip)) errors.push(`handlers.${id}.history.strip: not a valid regular expression`);
  }
  const schemas: [string, Schema | undefined][] = [];
  for (const [id, t] of Object.entries(tools)) schemas.push([`tools.${id}.input`, t.input], [`tools.${id}.output`, t.output]);
  for (const [id, x] of Object.entries(handlers)) schemas.push([`handlers.${id}.input`, x.input]);
  for (const [where, schema] of schemas) {
    if (schema === undefined) continue;
    try {
      compileSchema(schema);
    } catch (e) {
      errors.push(`${where}: ${e instanceof Error ? e.message : String(e)}`);
    }
  }

  const hookIds = new Set<string>();
  const byId = new Map((h.hooks ?? []).map((x) => [x.id, x]));
  for (const hook of h.hooks ?? []) {
    if (hookIds.has(hook.id)) errors.push(`hook ${hook.id}: id is not unique`);
    hookIds.add(hook.id);
    if (!BUILT_INS.has(hook.run) && !Object.hasOwn(handlers, hook.run)) {
      errors.push(`hook ${hook.id}: ${hook.run} is not a declared handler or a built-in`);
    }
    const toolRefs: unknown[] = [];
    if ((hook.on === "pre_check" || hook.on === "pre_tool" || hook.on === "post_tool") && hook.match !== undefined && hook.match !== "*") {
      toolRefs.push(...[hook.match].flat());
    }
    if (BUILT_INS.has(hook.run)) toolRefs.push(...[hook.with?.tool].flat(), ...(hook.with?.since === TURN ? [] : [hook.with?.since]));
    // A hook's conditions (§5.5): tool ids as marks and in `where`, patterns that compile.
    for (const c of conditions(hook.when)) {
      if (!("changed" in c)) toolRefs.push(...[c.since ?? []].flat().filter((m) => !m.startsWith("@")));
      if ("streak" in c && c.where !== undefined) {
        if (c.where.tool !== undefined) toolRefs.push(...[c.where.tool].flat());
        if (c.where.matches !== undefined && !compiles(c.where.matches)) {
          errors.push(`hook ${hook.id}: when: ${JSON.stringify(c.where.matches)} is not a valid regular expression`);
        }
      }
      // A `changed` condition (§5.5): a string member of this hook's `with` and of each hook `of` names.
      if ("changed" in c) {
        for (const other of [hook, ...[c.of ?? []].flat().map((x) => byId.get(x))]) {
          if (other === undefined) errors.push(`hook ${hook.id}: when: of names no hook`);
          else if (typeof other.with?.[c.changed] !== "string") {
            errors.push(`hook ${hook.id}: when: changed: ${c.changed} is not a string member of hook ${other.id}'s with`);
          }
        }
      }
    }
    // A handler whose launched run starts from the caller's history needs a hook input with `context` (§13.1).
    if (handlers[hook.run]?.history !== undefined && Object.hasOwn(handlers, hook.run) && !CONTEXT_EVENTS.has(hook.on)) {
      errors.push(`hook ${hook.id}: ${hook.run} takes the caller's history, which ${hook.on} has no context for`);
    }
    for (const id of toolRefs) {
      if (typeof id === "string" && !Object.hasOwn(tools, id)) errors.push(`hook ${hook.id}: ${id} is not a declared tool`);
    }
  }
  // The placeholders of hooks' `with` strings (§2.1): names standard or declared, blocks well formed.
  const known = knownNames(h);
  for (const hook of h.hooks ?? []) {
    for (const [member, v] of Object.entries(hook.with ?? {})) {
      if (typeof v !== "string") continue;
      try {
        fillText(v, (name) => {
          if (!known.has(name)) throw new Error(`\${${name}} is neither a standard host value nor declared in host_values`);
          return "x";
        });
      } catch (e) {
        errors.push(`hook ${hook.id}: with.${member}: ${e instanceof Error ? e.message : String(e)}`);
      }
    }
  }
  // Names a call may use (§8.3): the ids and aliases, none twice; a request's `tools` names declared tools.
  const names = new Set(Object.keys(tools));
  for (const [id, t] of Object.entries(tools)) {
    for (const alias of t.aliases ?? []) {
      if (names.has(alias)) errors.push(`tools.${id}.aliases: ${alias} names another tool or alias`);
      names.add(alias);
    }
  }
  for (const id of h.request?.tools ?? []) if (!Object.hasOwn(tools, id)) errors.push(`request.tools: ${id} is not a declared tool`);
  if (h.request?.response_format !== undefined) {
    try {
      compileSchema(h.request.response_format.schema);
    } catch (e) {
      errors.push(`request.response_format.schema: ${e instanceof Error ? e.message : String(e)}`);
    }
  }
  if (h.request?.reply_check?.schema !== undefined) {
    try {
      compileSchema(h.request.reply_check.schema);
    } catch (e) {
      errors.push(`request.reply_check.schema: ${e instanceof Error ? e.message : String(e)}`);
    }
  }
  if (h.session?.history?.strip !== undefined && !compiles(h.session.history.strip)) {
    errors.push("session.history.strip: not a valid regular expression");
  }
  const declared = new Set<string>();
  for (const v of h.host_values ?? []) {
    const name = typeof v === "string" ? v : v.name;
    if (declared.has(name)) errors.push(`host_values: ${name} is declared twice`);
    declared.add(name);
  }
  for (const [name, template] of Object.entries(h.texts ?? {})) {
    const allowed = TEXTS[name as TextName].placeholders;
    for (const [, placeholder] of template.matchAll(PLACEHOLDER)) {
      if (!allowed.includes(placeholder!)) errors.push(`texts.${name}: {${placeholder}} is not one of its placeholders`);
    }
  }
  return errors;
}
