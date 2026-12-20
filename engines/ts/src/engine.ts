// The run loop (spec §8), hooks (§5, §6) and child runs (§10).
import {
  SPAWN_INPUT, TEXTS, TURN, fill, fillWith, harnessErrors, harnessHash, liveNames, refreshNames, resolveTool,
  withHasPlaceholders, type Event, type Handler, type Harness, type Hook, type Tool, type RequestParams, type ResponseFormat, type TextName,
} from "./harness.js";
import * as cond from "./conditions.js";
import { Log, TOP, callId, inScope, view, type Entry, type Scope, type ViewEntry } from "./log.js";
import {
  argsText, hookWrapper, render, renderParts, replyCheck, valuesOf, type ListItem, type LoggedCall, type Message, type Request,
} from "./render.js";
import { argumentReasons, compileSchema, requiredReasons, type Check } from "./schema.js";
import {
  REPAIRS, argumentText, canonical, excerpt, lenientRead, pythonDumpsText, sortedAsciiText, type Json,
} from "./values.js";

/** A tool call as the model response gives it (§14): its arguments, with the model's text for them (`raw`), or
 * the text that wasn't JSON. */
export type ResponseCall =
  | { tool: string; args: Json; raw?: string; call_id?: string }
  | { tool: string; malformed: string; parse_error?: string; call_id?: string };
export interface ModelResponse {
  text?: string;
  tool_calls?: ResponseCall[];
  reasoning?: string;
  reasoning_opaque?: Json;
  usage?: { [k: string]: Json };
  /** Why the response ended, as the provider said it (§14). */
  finish?: string;
  /** The response failed: the provider rejected the request or the answer broke off (§14). */
  failure?: string;
  /** The response came from the harness's own cache (§14, 0.7.6). */
  cached?: boolean;
  /** The requests the host abandoned or sent again before this response, in its words (§7 `attempt`). */
  attempts?: string[];
}
export type Answer = { ok: true; result: Json } | { ok: false; error: string };
export interface Interrupt { source: string; text: string }

/** What the engine needs from a host (§13). Methods throw InfraFailure when they can't answer, and
 * HostEnd when the host ends the run (§8, §12.2). */
export interface Host {
  /** The next user message, or null when the conversation is over. */
  user(): Promise<string | null>;
  model(request: Request): Promise<unknown>;
  /** Call the binding of a tool or handler; the answer is checked by the engine (§3.3). For a tool call, `meta` gives
   * the call's id in the log (§7), which a host that runs the model's calls itself (a hosted run) matches its own to. */
  call(id: string, input: Json, meta?: { call_id: string }): Promise<unknown>;
  /** Interrupts queued for delivery at this step boundary, in arrival order (§11). */
  interrupts(step: number): Interrupt[];
  /** A replacement harness to take at this step boundary, or null (§12.3). */
  harness?(step: number): unknown;
  /** Optional: the reasons text for arguments that failed a tool's input schema, from the host's own validator,
   * or null for the engine's (§8.1). After a pre_check `modify`, `args` are the modified ones. */
  reasons?(tool: string, args: Json): string | null | undefined;
  /** Optional: the host's values at this moment, for the strings of a hook's `with` when the hook fires and for the
   * refreshed names before every request (§2.1). A host without it has none. */
  hostValues?(): Record<string, unknown>;
  /** Optional: the host's part of an engine text, `{host}` (§8.2): for `unknown_tool`, from the name the model
   * called and its argument text; null or undefined for "". */
  hostText?(text: TextName, tool: string, args: string): string | null | undefined;
  /** Optional: results of detached runs (§13.2) that finished since the last call, `{id, text}` in the order they
   * finished. Asked at every top-level step boundary and before the next user message. */
  detached?(step: number): unknown[];
  /** Optional: asked when the conversation has no user message left: wait for the detached runs still running
   * whose results go to the next turn, and return their results (`[]` when none runs). */
  waitDetached?(): Promise<unknown[]>;
  /** Optional: run a reply's calls together (`tool_concurrency: parallel`, §8): the answers with the index of their
   * call, in the order they finished. A host without it calls them one after another. */
  callParallel?(calls: ({ id: string; input: Json } | { id: string; launch: LaunchRequest })[]): Promise<{ index: number; answer: unknown }[]>;
  /** Optional: run the launched runs of a tool or handler with `launch` (§3.2, §13.1): the answers, one per task in
   * task order, each the run's answer (its `end`'s `result`, else its last assistant text). A run without an answer
   * throws InfraFailure. In `callParallel`, `{id, launch}` items stand for such a launch; their answer is this list. */
  launch?(request: LaunchRequest): Promise<unknown>;
  /** Optional: the host's count of a hook's request (§5.5), `{tokens}` or `{tokens, messages}`, for a hook whose `when`
   * or `cut` counts tokens; `input` is the hook input without `view`. */
  tokens?(input: Json): unknown;
  /** Optional: the messages a launched run starts from (§13.1), or null; asked once, at the run's start. */
  history?(): unknown;
  /** Optional: the session a top-level run belongs to (§13.3), `{id, position, runs?, carry?, resume?}`, or null;
   * asked once, before `run_start`. */
  session?(): unknown;
  /** Optional: hears every log entry as it is appended, children's included (a hosted run reads the log as it grows). */
  entry?(entry: Entry): void;
}

/** What the host launches for a tool or handler with `launch` (§13.1): the harness, one task per run, the caller's
 * history for a handler that takes it, and how many may run at once. */
export interface LaunchRequest { id: string; harness: Json; tasks: string[]; history?: Json; max_concurrent?: number }

export class InfraFailure extends Error {}
/** Thrown by a host to end the run (its user left, `timeout_ms` passed): `host_end` (§12.2). */
export class HostEnd extends Error {}

type LimitName = "max_steps" | "max_tool_calls" | "max_depth" | "max_continues" | "max_hook_text" | "max_context_text";
type Effective = Record<LimitName, number>;
const LIMITS: LimitName[] = ["max_steps", "max_tool_calls", "max_depth", "max_continues", "max_hook_text", "max_context_text"];
const DEFAULTS: Omit<Effective, "max_context_text"> = {
  max_steps: 1000, max_tool_calls: 1000, max_depth: 1, max_continues: 3, max_hook_text: 4000,
};

/** Decisions each event allows besides `allow` (§4), and what a failed built-in check becomes (§6). */
const ALLOWED: Record<Event, string[]> = {
  session_start: ["add_context"],
  user_prompt: ["deny", "replace", "add_context"],
  pre_request: ["replace_context", "add_context", "rewrite", "end"],
  post_response: ["modify", "retry", "end"],
  pre_check: ["modify", "reject"],
  pre_tool: ["deny", "modify", "add_context", "defer"],
  post_tool: ["replace", "add_context", "end"],
  stop: ["continue", "add_context", "end"],
  interrupt: ["deny", "add_context"],
};
const PUSH_BACK: Partial<Record<Event, string>> = {
  pre_tool: "deny", user_prompt: "deny", interrupt: "deny", stop: "continue", post_tool: "add_context",
};
const ENDS_CHAIN = new Set(["deny", "continue", "retry", "end", "reject", "defer"]);
/** The members a `hook` entry logs when its decision has them (§7). */
const LOGGED = [
  "text", "args", "shown", "args_text", "calls", "keep", "wrap", "message", "messages", "system", "keep_reply", "replace_context",
  "role", "join", "lead", "before", "transient", "request", "sticky", "results",
  "call", "render", "carry", "result",
] as const;
/** The placement members of an unwrapped text (§5.4): its role, how it joins a neighbour, how long it stays. */
const PLACEMENT = ["role", "join", "lead", "transient"] as const;
/** The events whose `add_context` takes `wrap` (§5.4); `continue` takes it too. */
const WRAPS = new Set<Event>(["user_prompt", "pre_request", "stop"]);
/** What the response says beyond its text and calls, logged in the `assistant` entry as given (§7, §14). */
const RESPONSE_EXTRAS = ["reasoning", "reasoning_opaque", "usage", "finish", "failure", "cached"] as const;
/** The decisions that take `wrap: false` beside their `text` on one event (§5.4, 0.7.6): the text is the tool message. */
const WRAPPED_RESULTS = new Set(["pre_tool deny", "post_tool replace"]);

type CallChange = { call_id: string; tool: string; transient?: Transient };
type Transient = "request" | "until_tool";
type ContextMessage = { role: "system" | "developer" | "user" | "assistant"; group?: string; lead?: boolean };
/** A `replace_context`'s members (§5.4): `text` (with `keep`, `wrap`) or `messages`, and `system`. */
interface Replacement { text?: string; keep?: number; wrap?: boolean; messages?: ListItem[]; system?: string }
interface Decision extends Replacement {
  hook: Hook; decision: string; args?: Json; message?: ContextMessage;
  shown?: "model" | "modified"; args_text?: string; calls?: CallChange[]; keep_reply?: boolean;
  replace_context?: Replacement;
  role?: string; join?: string; lead?: boolean; before?: boolean; transient?: Json; request?: RequestParams;
  sticky?: boolean; results?: { call_id: string; text: string }[];
  /** A `post_response` decision's host-run calls and whether they render (§5.4); a `stop` decision's carry (§13.3). */
  call?: HostCall[]; render?: boolean; carry?: string;
  /** An `end` decision's result (§5.4, §13.1). */
  result?: Json;
  /** A pre_check hook's own `args_text`, as it gave it (not logged as such). */
  given?: string;
}
type ReplyCall = LoggedCall & { raw?: string };
/** A host-run call: its tool and arguments; once logged, its id and argument text too (§5.4, §7). */
interface HostCall { tool: string; args: Json; call_id?: string; args_text?: string }
/** The host's session (§13.3). */
interface Session { id: string; position: number; runs?: { task: string; answer: string }[]; carry?: string; resume?: Resume }
/** A session's `resume` (§13.3): the deferring run's conversation, and an answer for each deferred call. */
interface Resume { conversation: Message[]; answers: ResumeAnswer[] }
type ResumeAnswer = { call_id: string; ok: true; result: Json } | { call_id: string; ok: false; text: string } | { call_id: string; expired: true };
interface Reply { text: string; tool_calls: ReplyCall[]; [k: string]: Json | undefined }
interface Members {
  call?: { tool: string; args: Json; raw?: string; malformed?: string }; result?: Answer; message?: string;
  interrupt?: Interrupt; continued?: number; reply?: Reply; context?: Json[];
  /** How many of `context`'s first messages are context messages (§9.3), and their groups. */
  head?: number;
  groups?: string[];
}
/** A call ready to run: the tool it resolves to, its arguments; `spawn`, the answer of a `core_spawn` call. */
interface Ready { call: LoggedCall; id: string; args: Json; spawn?: Answer | null }
/** A hook with the run whose harness declared it (inherited hooks keep their harness, §10). */
interface Owned { hook: Hook; owner: Run }
type Reason = "stop" | "limit" | "infra_failure" | "host_end" | "harness_end" | "deferred";

class Ended extends Error {
  constructor(readonly reason: "stop" | "limit" | "harness_end" | "deferred") {
    super(reason);
  }
}

/** Run a validated harness to its end and return the log. */
export async function run(harness: Harness, host: Host): Promise<Log> {
  const log = new Log(host.entry ? (e) => host.entry!(e) : undefined);
  await new Run(harness, host, log, TOP, topLimits(harness), { step: 0 }, undefined, []).run(null);
  return log;
}

function topLimits(harness: Harness): Effective {
  const limits = Object.fromEntries(LIMITS.map((n) => [n, harness.limits?.[n] ?? (DEFAULTS as Effective)[n]])) as Effective;
  limits.max_context_text = harness.limits?.max_context_text ?? limits.max_hook_text;
  return limits;
}

const SOURCE = /^[a-zA-Z0-9_-]{1,64}$/;
/** The form of the engine's own call ids (§7), which a provider's id may not take. */
const ENGINE_ID = /^c[0-9]+-[0-9]+$/;

class Run {
  /** Requests and tool calls of this run and its children (§8, §10). */
  stepsUsed = 0;
  toolCallsUsed = 0;
  lastText = "";
  /** The step at which this run's latest user message was admitted (§5.3). */
  turn = 0;
  schemas = new Map<string, Check>();
  /** Detached results to deliver as the next user messages (§13.2), in the order they finished. */
  held: { id: string; text: string }[] = [];
  /** The current reply as logged and modified, for `post_tool` hooks (§5.3). */
  reply: Reply | undefined;
  /** Each hook's latest firing (§5.5 `changed`): its seq and filled `with`. */
  fired = new Map<string, { seq: number; with: { [k: string]: Json } }>();
  /** The reply's calls beyond their tool's `max_per_reply` (§8). */
  over = new Set<string>();
  /** Compiled response formats' schemas, by canonical form (§5.3). */
  formats = new Map<string, Check>();
  /** The session the top-level run belongs to (§13.3). */
  session: Session | null = null;
  /** `${CARRY}`: what the session's previous run handed on (§13.3); a child's is its parent's. */
  carry = "";
  /** The latest `carry` of this run's `stop` hooks, for its `run_end` (§13.3). */
  carried: string | undefined;
  /** The `result` of the `end` that ended the run, for its `run_end` (§13.1). */
  ended: { result: Json } | undefined;
  /** The reply's deferred calls (§8), in the order the reply's calls run. */
  deferred: string[] = [];

  constructor(
    public harness: Harness,
    readonly host: Host,
    readonly log: Log,
    readonly scope: Scope,
    public limits: Effective,
    /** The current step (§8), shared by every run in the log. */
    readonly counter: { step: number },
    readonly parent: Run | undefined,
    readonly inherited: Owned[],
  ) {
    if (parent) this.carry = parent.carry;
    this.compile();
  }

  private compile(): void {
    this.schemas = new Map();
    for (const [id, t] of Object.entries(this.harness.tools ?? {})) {
      if (id === "core_spawn") this.schemas.set("tools.core_spawn.input", compileSchema(SPAWN_INPUT));
      if (t.input) this.schemas.set(`tools.${id}.input`, compileSchema(t.input));
      if (t.output) this.schemas.set(`tools.${id}.output`, compileSchema(t.output));
    }
    for (const [id, h] of Object.entries(this.harness.handlers ?? {})) {
      if (h.input) this.schemas.set(`handlers.${id}.input`, compileSchema(h.input));
    }
  }

  get step(): number {
    return this.counter.step;
  }

  /** A call's argument text in this run's harness's form (§9.4), compact or indented. */
  argumentText(call: { args: Json; raw?: string }, indented = false): string {
    let form = this.harness.argument_text ?? "model_order";
    let ascii = true;
    if (typeof form === "object") ({ form, ascii } = form); // `{form: python_dumps, ascii}` (§9.4)
    // An empty `raw` reads as {} (§14): only `as_sent` keeps it.
    const raw = call.raw === "" ? undefined : call.raw;
    if (form === "sorted_ascii") return sortedAsciiText(raw ?? argumentText(call.args), indented);
    if (form === "python_dumps") return pythonDumpsText(raw ?? argumentText(call.args), indented, ascii);
    if (form === "as_sent" && !indented && call.raw !== undefined) return call.raw;
    return argumentText(call.args, indented);
  }

  /** The argument text of arguments a `pre_check` hook modified (§5.4, §9.4): the hook's `args_text`, else the
   * arguments written as for a call without `raw`. */
  modifiedText(args: Json, given: string | undefined, indented = false): string {
    if (given === undefined) return this.argumentText({ args }, indented);
    return indented ? this.argumentText({ args, raw: given }, true) : given;
  }

  /** One of the engine's texts (§8.2): the harness's wording, else the default. */
  text(name: TextName, values: Record<string, string>): string {
    return fill(this.harness.texts?.[name] ?? TEXTS[name].default!, values);
  }

  /** The name a call shows (§8.3): the model's, or with `name_shown: resolved` the tool it resolves to. */
  shownName(name: string): string {
    if (this.harness.name_shown === "model") return name;
    return resolveTool(this.harness, name) ?? name;
  }

  /** The view of this run (§5.3), its calls under the tools they resolve to (§8.3). */
  view(): ViewEntry[] {
    return view(this.log.entries, this.scope, (name) => resolveTool(this.harness, name) ?? name);
  }

  get hooks(): Owned[] {
    return [...this.inherited, ...(this.harness.hooks ?? []).map((hook) => ({ hook, owner: this as Run }))];
  }

  append(type: string, members: { [member: string]: Json }) {
    return this.log.append(this.scope, type, members);
  }

  /** Run to the end. A child's only user message is its task; the top level asks the host. */
  async run(task: string | null): Promise<Reason> {
    const start: { [k: string]: Json } = { harness_hash: await harnessHash(this.harness), depth: this.scope.depth };
    let failed = false;
    if (!this.parent) {
      try {
        this.session = checkSession(this.host.session?.() ?? null);
      } catch (e) {
        if (!(e instanceof InfraFailure)) throw e;
        failed = true;
      }
      if (this.session !== null) {
        this.carry = this.session.carry ?? "";
        start.session = { id: this.session.id, position: this.session.position, ...(this.carry !== "" && { carry: this.carry }) };
      }
    }
    this.append("run_start", start);
    let reason: Reason;
    try {
      if (failed) throw new InfraFailure("malformed session");
      if (!this.parent) this.refresh(true);
      await this.start();
      const resume = this.session?.resume;
      if (resume !== undefined) this.resume(resume);
      else if (!this.parent) this.history();
      // The first turn has no user message (§8 step 2, §13.3).
      if (resume !== undefined || (!this.parent && this.harness.start === "request")) await this.takeTurn();
      let pending = task;
      for (;;) {
        let text: unknown;
        let from: string | undefined;
        if (this.parent) text = pending;
        else {
          // Detached results for the next turn come first (§13.2); then the user; then the runs still running.
          this.takeDetached(this.host.detached?.(this.step) ?? []);
          if (this.held.length === 0) {
            text = await this.host.user();
            if (text === null) this.takeDetached((await this.host.waitDetached?.()) ?? []);
          }
          if (this.held.length > 0 && (text === null || text === undefined)) {
            const next = this.held.shift()!;
            text = next.text;
            from = next.id;
          }
        }
        pending = null;
        if (text === null) throw new Ended("stop");
        if (typeof text !== "string" || !isJson(text)) throw new InfraFailure("malformed user message");
        const decisions = await this.chain("user_prompt", { message: text });
        if (decisions.some((d) => d.decision === "deny")) continue;
        const replaced = decisions.filter((d) => d.decision === "replace").at(-1)?.text;
        this.append("user", { text: replaced ?? text, ...(from !== undefined && { detached: from }) });
        this.turn = this.step;
        await this.takeTurn();
      }
    } catch (e) {
      if (e instanceof Ended) reason = e.reason;
      else if (e instanceof InfraFailure) reason = "infra_failure";
      else if (e instanceof HostEnd) reason = "host_end";
      else throw e;
    }
    const end: { [k: string]: Json } = { reason };
    if (reason === "deferred") end.deferred = [...this.deferred];
    if (this.carried !== undefined) end.carry = this.carried;
    if (reason === "harness_end" && this.ended !== undefined) end.result = this.ended.result;
    this.append("run_end", end);
    return reason;
  }

  /** A run that resumes a deferring run's conversation (§13.3): the `resume` entry, then each deferred call's answer
   * as its `tool_result`, in the order of the calls; no hooks run for them, and they are no calls of this run. */
  private resume(resume: Resume): void {
    const { conversation, answers } = resume;
    const last = conversation.findLastIndex((m) => m.role === "assistant");
    const answered = new Set(conversation.slice(last + 1).filter((m) => m.role === "tool").map((m) => (m as { call_id: string }).call_id));
    const calls = last >= 0 ? ((conversation[last] as { tool_calls?: LoggedCall[] }).tool_calls ?? []) : [];
    const open = calls.filter((c) => !answered.has(c.call_id));
    const byId = new Map(answers.map((a) => [a.call_id, a]));
    if (open.length === 0 || byId.size !== answers.length || byId.size !== open.length || !open.every((c) => byId.has(c.call_id))) {
      throw new InfraFailure("the resume's answers don't answer the deferred calls");
    }
    this.append("resume", { messages: conversation as unknown as Json });
    for (const c of open) {
      const a = byId.get(c.call_id)!;
      const id = resolveTool(this.harness, c.tool);
      let answer: Answer;
      if ("expired" in a) answer = { ok: false, error: this.text("deferred_expired", { tool: this.shownName(c.tool) }) };
      else if (a.ok) answer = checkAnswer({ ok: true, result: a.result }, id === undefined ? undefined : this.schemas.get(`tools.${id}.output`));
      else answer = { ok: false, error: a.text };
      this.result(c, id ?? c.tool, answer);
    }
  }

  /** A run's first messages: the session's earlier runs as the file's `session.history` selects them (§13.3), then a
   * launched run's caller's history its binding hands over (§13.1); logged once, after the `system` entry, when there
   * are any. */
  private history(): void {
    const decl = this.harness.session?.history;
    const earlier = decl !== undefined && this.session !== null ? cond.sessionHistory(this.session.runs ?? [], decl) : [];
    const given = this.host.history?.();
    if (given !== undefined && given !== null
      && (!Array.isArray(given) || !isJson(given) || !given.every(cond.isMessage))) throw new InfraFailure("malformed history");
    const messages = [...earlier, ...((given as Json[] | null | undefined) ?? [])];
    if (messages.length > 0) this.append("history", { messages: messages as Json });
  }

  /** Run the `session_start` hooks and log the assembled system prompt (§9.1). */
  private async start(): Promise<void> {
    const contexts = await this.chain("session_start", {});
    // Contexts with `message` are context messages, not part of the system prompt (§9.1).
    const system = this.harness.prompt + contexts.filter((d) => d.message === undefined)
      .map((d) => `\n\n${hookWrapper("session_start", d.hook.id, d.decision, d.text!)}`).join("");
    this.append("system", { text: system });
  }

  /** The top-level step boundary (§8 step 3.1): a replacement harness, then queued interrupts. */
  private async boundary(): Promise<void> {
    const next = this.host.harness?.(this.step);
    if (next !== undefined && next !== null) {
      if (harnessErrors(next).length > 0) throw new InfraFailure("the host's replacement harness is not valid");
      this.harness = next as Harness;
      this.limits = topLimits(this.harness);
      this.compile();
      this.append("harness_changed", { harness_hash: await harnessHash(this.harness) });
      this.refresh(true);
      await this.start();
      if (this.stepsUsed >= this.limits.max_steps) throw new Ended("limit");
    }
    for (const interrupt of this.host.interrupts(this.step)) {
      if (!isObject(interrupt) || typeof interrupt.source !== "string" || !SOURCE.test(interrupt.source)
        || typeof interrupt.text !== "string" || !isJson(interrupt.text)) {
        throw new InfraFailure("malformed interrupt");
      }
      const { source, text } = interrupt;
      const decisions = await this.chain("interrupt", { interrupt: { source, text } });
      if (decisions.some((d) => d.decision === "deny")) continue;
      this.append("interrupt", { source, text, step: this.step });
    }
    this.takeDetached(this.host.detached?.(this.step) ?? []);
  }

  /** Results of detached runs (§13.2): a `pending` one is logged now (and in the view from then on), a `next_turn`
   * one waits for the next user message. Anything else than `{id, text}` of a detached tool or handler of this
   * harness is an infrastructure failure. */
  private takeDetached(results: unknown[]): void {
    if (!Array.isArray(results)) throw new InfraFailure("malformed detached results");
    for (const r of results) {
      const id = isObject(r) ? r.id : undefined;
      const declared = typeof id === "string"
        ? (Object.hasOwn(this.harness.tools ?? {}, id) ? this.harness.tools![id] : this.harness.handlers?.[id]) : undefined;
      if (!isObject(r) || Object.keys(r).length !== 2 || typeof r.text !== "string" || !isJson(r.text)
        || !declared || declared.detach !== true) throw new InfraFailure("malformed detached result");
      if (declared.deliver === "pending") this.append("detached", { id: id as string, text: r.text, step: this.step });
      else this.held.push({ id: id as string, text: r.text });
    }
  }

  /** The values of the refreshed names (§2.1): at the start, every name the live texts use; before each request,
   * the refreshed ones whose values changed, each logged in a `values` entry. */
  private refresh(start: boolean): void {
    const names = start ? liveNames(this.harness) : [...refreshNames(this.harness)].sort();
    if (names.length === 0) return;
    const now = this.host.hostValues?.() ?? {};
    const known = valuesOf(this.log.entries, this.scope);
    const changed: { [k: string]: Json } = {};
    for (const name of names) {
      const v = now[name];
      if (!Object.hasOwn(now, name) || typeof v !== "string" || !isJson(v)) throw new InfraFailure(`no value for \${${name}}`);
      if (known[name] !== v) changed[name] = v;
    }
    if (Object.keys(changed).length > 0) this.append("values", { values: changed });
  }

  private async takeTurn(): Promise<void> {
    let continued = 0;
    for (;;) {
      if (this.stepsUsed >= this.limits.max_steps) throw new Ended("limit");
      if (!this.parent) {
        await this.boundary();
        this.refresh(false);
      }
      const pre = await this.chain("pre_request", {});
      if (pre.some((d) => d.decision === "end")) throw new Ended("harness_end");
      const { request, head, groups } = renderParts(this.harness, this.log.entries, this.scope);
      const check = replyCheck(this.harness, this.log.entries, this.scope);
      const response = checkResponse(await this.host.model(request));
      const responseFormat = request.params?.response_format;
      this.counter.step += 1;
      for (let r: Run | undefined = this; r; r = r.parent) r.stepsUsed += 1;
      for (const text of response.attempts ?? []) this.append("attempt", { step: this.step, text });
      const given = response.tool_calls ?? [];
      const calls = this.loggedCalls(given);
      this.lastText = response.text ?? "";
      const extras: { [k: string]: Json } = {};
      for (const k of RESPONSE_EXTRAS) if (response[k] !== undefined) extras[k] = response[k] as Json;
      this.append("assistant", { step: this.step, text: this.lastText, tool_calls: calls as Json, ...extras });
      // The reply as logged, each call with the model's `raw` text (§5.3); the request it answers.
      const { usage: _, ...replyExtras } = extras;
      const reply: Reply = {
        text: this.lastText,
        tool_calls: calls.map((c, i) => { const raw = (given[i] as { raw?: string }).raw; return raw === undefined ? c : { ...c, raw }; }),
        ...replyExtras,
      };
      if (check !== undefined && response.failure === undefined) {
        const schema = check.schema ?? responseFormat?.schema;
        Object.assign(reply, this.readOutput(schema, this.lastText, check.lenient ?? false));
      } else if (responseFormat !== undefined && response.failure === undefined) {
        Object.assign(reply, this.readOutput(responseFormat.schema, this.lastText));
      }
      const decisions = await this.chain("post_response", { reply, context: request.messages as Json[], head, groups });
      if (decisions.some((d) => d.decision === "end")) throw new Ended("harness_end");
      if (decisions.some((d) => d.decision === "retry")) continue;
      if (response.failure !== undefined) throw new InfraFailure("the model response failed and no post_response hook answered it");
      let pairs = calls.map((c, i) => [c, given[i]!] as const);
      const modified = decisions.filter((d) => d.decision === "modify").at(-1)?.calls;
      this.reply = reply;
      if (modified) {
        // Only the listed calls run, in that order, under their names (§5.4).
        const byId = new Map(pairs.map((p) => [p[0].call_id, p]));
        pairs = modified.map((m) => { const [c, r] = byId.get(m.call_id)!; return [{ ...c, tool: m.tool }, r] as const; });
        const originals = new Map(reply.tool_calls.map((c) => [c.call_id, c]));
        this.reply = { ...reply, tool_calls: modified.map((m) => ({ ...originals.get(m.call_id)!, tool: m.tool })) };
      }
      this.over = this.overLimit(pairs.map((p) => p[0]));
      if (this.harness.tool_concurrency === "parallel") await this.parallel(pairs);
      else for (const [call, r] of pairs) await this.toolCall(call, r);
      if (this.deferred.length > 0) {
        const order = pairs.map((p) => p[0].call_id);
        this.deferred.sort((a, b) => order.indexOf(a) - order.indexOf(b));
        throw new Ended("deferred"); // the run waits for the deferred calls' answers (§8, §13.3)
      }
      if (pairs.length > 0) continue;
      if (continued < this.limits.max_continues) {
        const decisions = await this.chain("stop", { message: this.lastText, continued });
        if (decisions.some((d) => d.decision === "end")) throw new Ended("harness_end");
        if (decisions.some((d) => d.decision === "continue")) {
          continued += 1;
          continue;
        }
      }
      return;
    }
  }

  /** The engine's reading of a structured reply (§5.3, §14): `output`, the text read as JSON (with a lenient check,
   * after its repairs, and `output_text`, the value written back) when it is valid against the schema, else
   * `invalid_output: true`. */
  private readOutput(schema: ResponseFormat["schema"] | undefined, text: string, lenient: boolean | string[] = false):
    { output: Json; output_text?: string } | { invalid_output: true } {
    const raw = lenient === false ? text : lenientRead(text, lenient === true ? REPAIRS : lenient);
    let value: Json;
    try {
      if (raw === null) return { invalid_output: true };
      value = JSON.parse(raw) as Json;
    } catch {
      return { invalid_output: true };
    }
    if (schema !== undefined) {
      const key = canonical(schema as Json);
      if (!this.formats.has(key)) this.formats.set(key, compileSchema(schema));
      if (!this.formats.get(key)!(value)) return { invalid_output: true };
    }
    return { output: value, ...(lenient !== false && { output_text: pythonDumpsText(raw!) }) };
  }

  /** The calls of a reply beyond their tool's `max_per_reply` (§3.2, §8): each tool's later calls, in run order. */
  private overLimit(calls: LoggedCall[]): Set<string> {
    const seen = new Map<string, number>();
    const over = new Set<string>();
    for (const call of calls) {
      const id = resolveTool(this.harness, call.tool);
      const max = id === undefined ? undefined : this.harness.tools?.[id]?.max_per_reply;
      if (max === undefined) continue;
      seen.set(id!, (seen.get(id!) ?? 0) + 1);
      if (seen.get(id!)! > max) over.add(call.call_id);
    }
    return over;
  }

  /** The response's calls as the log holds them (§7): ids, argument texts, malformed texts. */
  private loggedCalls(calls: ResponseCall[]): LoggedCall[] {
    const seq = this.log.entries.length + 1;
    const used = new Set<string>();
    for (const e of this.log.entries) {
      if (e.type === "assistant") for (const c of e.tool_calls as LoggedCall[]) used.add(c.call_id);
    }
    return calls.map((c, i) => {
      // The provider's id, unless it is empty, taken, or of the engine's form (§7).
      const given = c.call_id;
      const id = given && !used.has(given) && !ENGINE_ID.test(given) ? given : callId(seq, i);
      used.add(id);
      if ("malformed" in c) {
        // Its arguments go back as {} (§9.4), or with `as_sent` as the model wrote them.
        const shown = this.harness.argument_text === "as_sent" ? { args_text: c.malformed } : {};
        return { call_id: id, tool: c.tool, args: {}, malformed: c.malformed, ...shown };
      }
      const text = this.argumentText(c); // written now, in the form of the harness that runs the call (§9.4)
      return { call_id: id, tool: c.tool, args: c.args, ...(text !== canonical(c.args) && { args_text: text }) };
    });
  }

  private async toolCall(call: LoggedCall, response: ResponseCall): Promise<void> {
    const ready = await this.prepare(call, response);
    if (ready === null) return;
    if (ready.spawn !== undefined) {
      if (ready.spawn !== null) await this.finish(ready, ready.spawn);
      return;
    }
    const answer = this.harness.tools![ready.id]!.launch !== undefined
      ? await this.toolLaunch(ready.id, ready.args) : await this.host.call(ready.id, ready.args, { call_id: ready.call.call_id });
    await this.answered(ready, answer);
  }

  /** A call's binding answered: deferred (§3.3), or its result checked, logged and its `post_tool` hooks run. */
  private async answered(p: Ready, answer: unknown): Promise<void> {
    if (isObject(answer) && Object.keys(answer).length === 1 && answer.deferred === true) {
      if (this.parent) throw new InfraFailure("a binding deferred a call of a child run");
      this.deferred.push(p.call.call_id);
      return;
    }
    await this.finish(p, checkAnswer(answer, this.schemas.get(`tools.${p.id}.output`)));
  }

  /** A tool bound to launched runs (§13.1): the run's answer, a fan-out's list (`collect`), or its judge's answer as
   * the result. */
  private async toolLaunch(id: string, args: Json, answers?: Json[]): Promise<Answer> {
    const decl = this.harness.tools![id]!;
    answers ??= await this.launched(id, this.launchRequest(id, decl, args));
    if (isObject(decl.join) && "launch" in decl.join) {
      answers = await this.launched(id, { id, harness: decl.join.launch as unknown as Json, tasks: [canonical(answers)] });
    }
    return { ok: true, result: decl.join === "collect" ? answers : answers[0]! };
  }

  /** What the host launches for a tool or handler with `launch` (§13.1): a task for the input or for each item of the
   * list at `each`, and the caller's history for a handler that takes it. */
  private launchRequest(id: string, decl: Tool | Handler, input: Json, context?: Json): LaunchRequest {
    let items: Json[];
    if (decl.each !== undefined) {
      const v = at(input, decl.each);
      if (!Array.isArray(v)) throw new InfraFailure(`${id}: each does not give a list`);
      items = v;
    } else items = [input];
    const tasks = items.map((item) => {
      const v = decl.task !== undefined ? at(item, decl.task) : item;
      if (v === undefined) throw new InfraFailure(`${id}: the task's path leads nowhere`);
      return typeof v === "string" ? v : canonical(v);
    });
    const request: LaunchRequest = { id, harness: decl.launch as unknown as Json, tasks };
    const history = (decl as Handler).history;
    if (history !== undefined) {
      if (!Array.isArray(context)) throw new InfraFailure(`${id}: no context for the history`);
      request.history = cond.selectHistory(context as unknown as Message[], history) as unknown as Json;
    }
    if (decl.max_concurrent !== undefined) request.max_concurrent = decl.max_concurrent;
    return request;
  }

  /** The host's answers to a launch request: one JSON value per task, in task order (§13.1). */
  private async launched(id: string, request: LaunchRequest): Promise<Json[]> {
    if (request.tasks.length === 0) return [];
    if (!this.host.launch) throw new InfraFailure(`${id}: the host launches no runs`);
    const answers = await this.host.launch(request);
    if (!Array.isArray(answers) || answers.length !== request.tasks.length || !isJson(answers)) {
      throw new InfraFailure(`${id}: malformed launch answers`);
    }
    return answers as Json[];
  }

  /** A handler's answer (§3.3): its binding's, or for a handler with `launch` the decision its runs give (§13.1): a
   * run's answer that is an object with `decision` is that decision, any other answer `allow`; a vote holds or gives
   * the first answer in item order that isn't `allow`; a judge's answer is the decision. */
  private async handlerAnswer(hid: string, input: { [k: string]: Json }): Promise<unknown> {
    const decl = this.harness.handlers?.[hid];
    if (decl === undefined || decl.launch === undefined) return this.host.call(hid, input);
    const answers = await this.launched(hid, this.launchRequest(hid, decl, input, input.context));
    const asDecision = (a: Json): Json => (isObject(a) && "decision" in a ? a : { decision: "allow" });
    const join = decl.join;
    if (isObject(join) && "launch" in join) {
      const judged = await this.launched(hid, { id: hid, harness: join.launch as unknown as Json, tasks: [canonical(answers)] });
      return { ok: true, result: asDecision(judged[0]!) };
    }
    const decisions = answers.map(asDecision) as { [k: string]: Json }[];
    if (join === undefined) return { ok: true, result: decisions[0]! };
    const allows = decisions.filter((a) => a.decision === "allow").length;
    const n = decisions.length;
    const holds = n === 0 || (join === "all_allow" && allows === n) || (join === "any_allow" && allows > 0)
      || (join === "majority" && 2 * allows > n) || (isObject(join) && "quorum" in join && allows >= Math.min(join.quorum as number, n));
    if (holds) return { ok: true, result: { decision: "allow" } };
    return { ok: true, result: decisions.find((a) => a.decision !== "allow")! };
  }

  /** A reply's calls run together (`tool_concurrency: parallel`, §8): each call up to its execution in order, then the
   * bindings together, their results logged in the order they finished, each followed by its `post_tool` hooks. */
  private async parallel(pairs: (readonly [LoggedCall, ResponseCall])[]): Promise<void> {
    const ready: Ready[] = [];
    for (const [call, r] of pairs) {
      const p = await this.prepare(call, r);
      if (p === null) continue;
      if (p.spawn !== undefined) {
        if (p.spawn !== null) await this.finish(p, p.spawn);
        continue;
      }
      ready.push(p);
    }
    if (ready.length === 0) return;
    const tools = this.harness.tools!;
    const inputs: ({ id: string; input: Json } | { id: string; launch: LaunchRequest })[] = [];
    const callIds: string[] = [];
    for (const p of [...ready]) {
      if (tools[p.id]!.launch === undefined) {
        inputs.push({ id: p.id, input: p.args });
        callIds.push(p.call.call_id);
        continue;
      }
      const request = this.launchRequest(p.id, tools[p.id]!, p.args);
      if (request.tasks.length === 0) {
        // A fan-out over no items launches nothing: its answer is there now.
        ready.splice(ready.indexOf(p), 1);
        await this.answered(p, await this.toolLaunch(p.id, p.args, []));
        continue;
      }
      inputs.push({ id: p.id, launch: request });
      callIds.push(p.call.call_id);
    }
    if (ready.length === 0) return;
    let answers: { index: number; answer: unknown }[];
    if (this.host.callParallel) answers = await this.host.callParallel(inputs);
    else {
      answers = [];
      for (const [index, c] of inputs.entries()) {
        answers.push({
          index, answer: "launch" in c ? await this.launched(c.id, c.launch) : await this.host.call(c.id, c.input, { call_id: callIds[index]! }),
        });
      }
    }
    const seen = new Set<number>();
    if (!Array.isArray(answers) || answers.length !== ready.length) throw new InfraFailure("malformed parallel answers");
    for (const a of answers) {
      if (!isObject(a) || !Number.isInteger(a.index) || a.index < 0 || a.index >= ready.length || seen.has(a.index)) {
        throw new InfraFailure("malformed parallel answers");
      }
      seen.add(a.index);
      const p = ready[a.index]!;
      const c = inputs[a.index]!;
      let answer = a.answer;
      if ("launch" in c) {
        if (!Array.isArray(answer) || answer.length !== c.launch.tasks.length || !isJson(answer)) {
          throw new InfraFailure(`${p.id}: malformed launch answers`);
        }
        answer = await this.toolLaunch(p.id, p.args, answer as Json[]);
      }
      await this.answered(p, answer);
    }
  }

  /** A call up to its execution (§8 step 5): the limit, the tool it resolves to, `pre_check`, the argument check,
   * `pre_tool`. Null when the call is over (its result or deny is logged); a `core_spawn` call has run. */
  private async prepare(call: LoggedCall, response: ResponseCall): Promise<Ready | null> {
    if (this.toolCallsUsed >= this.limits.max_tool_calls) throw new Ended("limit");
    for (let r: Run | undefined = this; r; r = r.parent) r.toolCallsUsed += 1;
    // the tool as the model named it (or as a post_response `modify` renamed it), shown as §8.3 says
    const name = this.shownName(call.tool);
    let shown = () => ({
      tool: name, args: argsText(call),
      args_indented: this.argumentText("malformed" in response ? call : response, true),
    });
    const id = resolveTool(this.harness, call.tool);
    if (id === undefined) {
      const values = { ...shown(), host: this.hostText("unknown_tool", call.tool, argsText(call)) };
      this.result(call, call.tool, { ok: false, error: this.text("unknown_tool", values) });
      return null;
    }
    if (this.over.has(call.call_id)) {
      // Beyond the tool's `max_per_reply`: answered without running, no hooks (§8).
      const values = { tool: name, max: canonical(this.harness.tools![id]!.max_per_reply!) };
      this.result(call, id, { ok: false, error: this.text("over_reply_limit", values) });
      return null;
    }
    // Repair before the check (§5.4): the hooks see the model's text; the last `modify` gives the arguments.
    const raw = "raw" in response ? response.raw : undefined;
    const before = {
      tool: id, args: call.args, ...(raw !== undefined && { raw }), ...(call.malformed !== undefined && { malformed: call.malformed }),
    };
    const checks = await this.chain("pre_check", { call: before }, call, id);
    const rejected = checks.find((d) => d.decision === "reject");
    if (rejected) {
      this.result(call, id, { ok: false, error: rejected.text! });
      return null;
    }
    const repair = checks.filter((d) => d.decision === "modify").at(-1);
    let args = repair ? repair.args! : call.args;
    if (repair) {
      // The texts show the checked arguments, as `shown: modified` would (§8.2).
      const values = { tool: name, args: this.modifiedText(args, repair.given), args_indented: this.modifiedText(args, repair.given, true) };
      shown = () => values;
    } else if (call.malformed !== undefined) {
      const parseError = ("parse_error" in response && response.parse_error) || "";
      this.result(call, id, { ok: false, error: this.text("malformed_arguments", { tool: name, text: call.malformed, parse_error: parseError }) });
      return null;
    }
    const level = id === "core_spawn" ? "schema" : this.harness.tools![id]!.check_arguments ?? this.harness.check_arguments ?? "schema";
    const schema = id === "core_spawn" ? SPAWN_INPUT : this.harness.tools![id]!.input;
    const fails = level === "schema" ? !this.schemas.get(`tools.${id}.input`)!(args)
      : level === "required" ? requiredReasons(schema, args).length > 0 : false;
    if (fails) {
      const own = this.host.reasons?.(id, args);
      if (own !== undefined && own !== null && (typeof own !== "string" || !isJson(own))) throw new InfraFailure("malformed reasons from the host");
      const reasons = own ?? (level === "schema" ? argumentReasons(schema, args) : requiredReasons(schema, args).join("; "));
      this.result(call, id, { ok: false, error: this.text("invalid_arguments", { ...shown(), reasons }) });
      return null;
    }
    const pre = await this.chain("pre_tool", { call: { tool: id, args } }, call, id);
    if (pre.some((d) => d.decision === "deny")) return null;
    if (pre.some((d) => d.decision === "defer")) {
      this.deferred.push(call.call_id); // it waits for the host's answer in a later run (§8, §13.3)
      return null;
    }
    args = pre.filter((d) => d.decision === "modify").at(-1)?.args ?? args;
    if (id === "core_spawn") {
      const spawn = await this.spawn(call, args as unknown as { harness: Harness; task: string });
      return spawn === null ? null : { call, id, args, spawn };
    }
    return { call, id, args };
  }

  /** A call's answer logged, then its `post_tool` hooks (§8 step 5). */
  private async finish(p: Ready, answer: Answer): Promise<void> {
    this.result(p.call, p.id, answer);
    const post = await this.chain("post_tool", { call: { tool: p.id, args: p.args }, result: answer }, p.call, p.id);
    if (post.some((d) => d.decision === "end")) throw new Ended("harness_end"); // the reply's later calls don't run (§5.4)
  }

  /** The host's part of an engine text (§8.2): a string, or "" when the host has none. */
  private hostText(name: TextName, tool: string, args: string): string {
    const own = this.host.hostText?.(name, tool, args);
    if (own === undefined || own === null) return "";
    if (typeof own !== "string" || !isJson(own)) throw new InfraFailure("malformed host text");
    return own;
  }

  private result(call: LoggedCall, tool: string, answer: Answer): void {
    this.append("tool_result", { call_id: call.call_id, tool, ...answer });
  }

  /** `core_spawn` (§10): the narrowing check, then the child run. Null if the check denied it. */
  private async spawn(call: LoggedCall, args: { harness: Harness; task: string }): Promise<Answer | null> {
    const child = args.harness;
    const denial = this.narrowing(child);
    if (denial !== null) {
      const text = excerpt(denial, this.limits.max_hook_text);
      this.append("hook", { hook: "core_spawn", event: "pre_tool", decision: "deny", text, call_id: call.call_id });
      return null;
    }
    const limits = Object.fromEntries(LIMITS.map((n) => [n, child.limits?.[n] ?? this.allowance(n)])) as Effective;
    const scope = { depth: this.scope.depth + 1, parent_call: call.call_id };
    const run = new Run(child, this.host, this.log, scope, limits, this.counter, this, this.hooks);
    const reason = await run.run(args.task);
    if (reason === "infra_failure") throw new InfraFailure("the child run failed");
    if (reason === "host_end") throw new HostEnd("the host ended the run in a child");
    return { ok: true, result: { text: run.lastText, steps: run.stepsUsed, tool_calls: run.toolCallsUsed } };
  }

  /** How much of a limit a child may have: what is left of a budget, else the limit itself. */
  private allowance(name: LimitName): number {
    if (name === "max_steps") return this.limits.max_steps - this.stepsUsed;
    if (name === "max_tool_calls") return this.limits.max_tool_calls - this.toolCallsUsed;
    return this.limits[name];
  }

  /** The first failed narrowing check's text (§10), or null if the child may run. */
  private narrowing(child: Harness): string | null {
    if (harnessErrors(child).length > 0) return "child harness is not valid";
    const tools = this.harness.tools ?? {};
    const childTools = child.tools ?? {};
    for (const id of Object.keys(childTools).sort()) {
      if (!Object.hasOwn(tools, id)) return `child tool ${id} is not a parent tool`;
      if (canonical(childTools[id]!.input ?? null) !== canonical(tools[id]!.input ?? null)) {
        return `child tool ${id} has a different input schema`;
      }
    }
    for (const id of Object.keys(child.handlers ?? {}).sort()) {
      if (!Object.hasOwn(this.harness.handlers ?? {}, id)) return `child handler ${id} is not a parent handler`;
    }
    for (const name of LIMITS) {
      const declared = child.limits?.[name];
      if (declared !== undefined && declared > this.allowance(name)) {
        return `child limit ${name} exceeds the parent's ${canonical(this.allowance(name))}`;
      }
    }
    if (Object.hasOwn(childTools, "core_spawn") && !(this.scope.depth + 1 < this.limits.max_depth)) {
      return `child at depth ${this.scope.depth + 1} may not spawn`;
    }
    return null;
  }

  /** Run the hooks of an event in order (§5.2), log each decision, and return the ones that act. */
  private async chain(event: Event, members: Members, call?: LoggedCall, tool?: string): Promise<Decision[]> {
    const acting: Decision[] = [];
    let current = members.call;
    let replaced: string | undefined;
    let message = members.message;
    let reply = members.reply;
    const key = tool ?? call?.tool ?? members.interrupt?.source;
    for (const { hook, owner } of this.hooks) {
      if (hook.on !== event || !matches(hook.match, key)) continue;
      // The hook's conditions (§5.5): first those that read only the log.
      const when = cond.conditions(hook.when);
      if (when.length > 0 && !this.holds(when.filter((c) => cond.stage(c) === 0), hook, event, call, current, reply)) continue;
      // The strings of `with`, filled with the host's values now (§2.1).
      let w = hook.with ?? {};
      if (withHasPlaceholders(hook.with)) {
        try {
          // `${CARRY}` is the session's (§13.3), whatever the host's values say.
          w = fillWith(owner.harness, w, { ...(this.host.hostValues?.() ?? {}), CARRY: this.carry });
        } catch (e) {
          throw new InfraFailure(`hook ${hook.id}: ${e instanceof Error ? e.message : String(e)}`);
        }
      }
      // `changed` (§5.5): the filled member against its text at the latest firing of this hook or those `of` names.
      if (!when.filter((c) => cond.stage(c) === 3).every((c) => this.changed(c as cond.ChangedCondition, hook, w))) continue;
      const input: { [k: string]: Json } = {
        event, hook: hook.id, with: w, step: this.step, turn: this.turn, view: this.view() as Json,
      };
      if (current) input.call = current;
      if (members.result) input.result = members.result;
      if (replaced !== undefined) input.replaced = replaced;
      if (message !== undefined) input.message = message;
      if (members.interrupt) input.interrupt = { ...members.interrupt };
      if (members.continued !== undefined) input.continued = members.continued;
      if (reply) input.reply = reply as unknown as Json;
      if (event === "post_tool" && this.reply) input.reply = this.reply as unknown as Json;
      // The request's messages as they would be rendered now (§5.3), on pre_request with its system prompt and tools;
      // on post_response, the request the response answers.
      let head = members.head ?? 0;
      let groups = members.groups ?? [];
      if (event === "pre_request" || event === "stop" || event === "post_tool") {
        const parts = renderParts(this.harness, this.log.entries, this.scope);
        input.context = parts.request.messages as Json;
        head = parts.head;
        groups = parts.groups;
        if (event === "pre_request") {
          input.system = parts.request.system;
          input.tools = parts.request.tools as unknown as Json;
        }
      }
      if (event === "post_response") input.context = members.context!;
      // The usage the run's last response reported (§5.3).
      if (event === "pre_request" || event === "stop" || event === "post_response") {
        const usage = this.log.entries.findLast((e) => e.type === "assistant" && inScope(e, this.scope))?.usage;
        if (usage !== undefined) input.usage = usage;
      }

      // Then `messages` and the host's token count (§5.5), and the cut (§5.6).
      if (when.length > 0 || hook.cut !== undefined) {
        const conversation = input.context !== undefined ? (input.context as Json[]).length - head : 0;
        if (!when.filter((c) => cond.stage(c) === 1).every((c) => cond.inRange(conversation, c as cond.CountCondition))) continue;
        const counted = cond.needsTokens(hook) ? this.countTokens(input, conversation, hook.cut?.tokens !== undefined) : undefined;
        if (!when.filter((c) => cond.stage(c) === 2).every((c) => cond.tokensInRange(counted!, c as cond.CountCondition))) continue;
        if (counted !== undefined) input.tokens = counted.tokens;
        if (hook.cut !== undefined) input.cut = cond.cutPoint(hook.cut, input.context as unknown as Message[], head, counted?.messages);
      }
      const ids = event === "post_response" ? members.reply!.tool_calls.map((c) => c.call_id) : undefined;
      const d = await this.decide(hook, owner, event, input, w, head, groups, current?.tool, ids);
      const where: { [k: string]: Json } = call ? { call_id: call.call_id } : {};
      if (d === null) {
        this.append("hook", { hook: hook.id, event, decision: "failed", ...where });
        if ((hook.on_failure ?? "end") === "end") throw new InfraFailure(`hook ${hook.id} failed`);
        continue;
      }
      if (d.call !== undefined) {
        // The host's calls get ids of the engine's form, from this entry's `seq` (§5.4, §7).
        const seq = this.log.entries.length + 1;
        d.call = d.call.map((c, i) => this.hostCallEntry(callId(seq, i), c));
      }
      const logged: { [k: string]: Json } = {};
      for (const k of LOGGED) if (d[k] !== undefined) logged[k] = d[k] as Json;
      const entry = this.append("hook", { hook: hook.id, event, decision: d.decision, ...logged, ...where });
      if (d.carry !== undefined) this.carried = d.carry;
      if (d.result !== undefined) this.ended = { result: d.result };
      if (d.call !== undefined) await this.hostCalls(d.call);
      if (d.decision === "allow") continue;
      this.fired.set(hook.id, { seq: entry.seq as number, with: w });
      acting.push(d);
      if (d.decision === "modify" && event === "post_response") {
        const originals = new Map(members.reply!.tool_calls.map((c) => [c.call_id, c]));
        reply = { ...reply!, tool_calls: d.calls!.map((c) => ({ ...originals.get(c.call_id)!, tool: c.tool })) };
      } else if (d.decision === "modify" && event === "pre_check") {
        current = { tool: current!.tool, args: d.args!, ...(current!.raw !== undefined && { raw: current!.raw }) };
      } else if (d.decision === "modify") current = { tool: current!.tool, args: d.args! };
      if (d.decision === "replace" && event === "user_prompt") message = d.text;
      else if (d.decision === "replace") replaced = d.text;
      if (ENDS_CHAIN.has(d.decision)) break;
    }
    return acting;
  }

  /** A host-run call as its `hook` entry logs it (§5.4, §7): its id, tool, arguments and their text in the harness's
   * form when it differs from the canonical one. */
  private hostCallEntry(cid: string, c: HostCall): HostCall {
    const text = this.argumentText({ args: c.args });
    return { call_id: cid, tool: c.tool, args: c.args, ...(text !== canonical(c.args) && { args_text: text }) };
  }

  /** A `post_response` decision's calls (§5.4): each counted as a call, run by its tool's binding, its answer logged as
   * its `tool_result`; no hooks run for them. */
  private async hostCalls(calls: HostCall[]): Promise<void> {
    for (const c of calls) {
      if (this.toolCallsUsed >= this.limits.max_tool_calls) throw new Ended("limit");
      for (let r: Run | undefined = this; r; r = r.parent) r.toolCallsUsed += 1;
      const answer = checkAnswer(await this.host.call(c.tool, c.args), this.schemas.get(`tools.${c.tool}.output`));
      this.result(c as LoggedCall, c.tool, answer);
    }
  }

  /** A decision's `call`: one `{tool, input}` or a non-empty list of them, each `tool` a declared tool and its `input`
   * passing the tool's check (§8); `render` a boolean. Null if they are wrong. */
  private callsOf(out: Record<string, unknown>): HostCall[] | null {
    if (out.render !== undefined && typeof out.render !== "boolean") return null;
    const items = Array.isArray(out.call) ? out.call : [out.call];
    if (items.length === 0 || !isJson(items)) return null;
    const tools = this.harness.tools ?? {};
    const calls: HostCall[] = [];
    for (const c of items) {
      if (!isObject(c) || Object.keys(c).length !== 2 || !("tool" in c) || !("input" in c) || typeof c.tool !== "string"
        || !Object.hasOwn(tools, c.tool) || c.tool === "core_spawn") return null;
      const level = tools[c.tool]!.check_arguments ?? this.harness.check_arguments ?? "schema";
      if (level === "schema" && !this.schemas.get(`tools.${c.tool}.input`)!(c.input)) return null;
      if (level === "required" && requiredReasons(tools[c.tool]!.input, c.input as Json).length > 0) return null;
      calls.push({ tool: c.tool, args: c.input as Json });
    }
    return calls;
  }

  /** A `changed` condition (§5.5): whether the member's filled text differs from its text at the latest firing of this
   * hook or of a hook `of` names, in this run; true when none of them has fired. */
  private changed(c: cond.ChangedCondition, hook: Hook, w: { [k: string]: Json }): boolean {
    let latest: { seq: number; with: { [k: string]: Json } } | undefined;
    for (const id of [hook.id, ...[c.of ?? []].flat()]) {
      const f = this.fired.get(id);
      if (f !== undefined && (latest === undefined || f.seq > latest.seq)) latest = f;
    }
    return latest === undefined || latest.with[c.changed] !== w[c.changed];
  }

  /** Whether the conditions that read only the log hold (§5.5), in order. */
  private holds(when: cond.Condition[], hook: Hook, event: Event, call: LoggedCall | undefined, current: Members["call"], reply: Reply | undefined): boolean {
    if (when.length === 0) return true;
    const resolve = (n: string) => resolveTool(this.harness, n) ?? n;
    const calls = cond.finishedCalls(this.log.entries, this.scope, resolve);
    let pending: cond.Item[] = [];
    if (event === "post_response" && reply) {
      pending = reply.tool_calls.map((c) => ({ tool: resolve(c.tool), args: c.args, malformed: c.malformed !== undefined, finished: false }));
    } else if ((event === "pre_check" || event === "pre_tool") && current && call) {
      pending = [{ tool: current.tool, args: current.args, malformed: call.malformed !== undefined, finished: false }];
    }
    const currentStep = event === "pre_check" || event === "pre_tool" || event === "post_tool" ? this.step : undefined;
    for (const c of when) {
      if ("count" in c) {
        if (!cond.inRange(cond.count(c, this.log.entries, this.scope, hook.id, calls), c)) return false;
      } else if ("streak" in c && cond.streak(c, this.log.entries, this.scope, hook.id, calls, pending, currentStep) < c.min) return false;
    }
    return true;
  }

  /** The host's token count for a hook's request (§5.5): `{tokens}`, with a cut that counts tokens also `messages`, one
   * count for each message of the conversation. */
  private countTokens(input: { [k: string]: Json }, conversation: number, perMessage: boolean): { tokens: number; window: number; messages?: number[] } {
    if (!this.host.tokens) throw new InfraFailure("the host counts no tokens");
    const { view: _, ...rest } = input;
    const answer = this.host.tokens(rest);
    const isCount = (n: unknown) => typeof n === "number" && Number.isInteger(n) && n >= 0;
    if (!isObject(answer) || !isCount(answer.tokens) || !Object.keys(answer).every((k) => k === "tokens" || k === "messages" || k === "window")
      || (answer.window !== undefined && !isCount(answer.window))) {
      throw new InfraFailure("malformed token count");
    }
    if (answer.messages !== undefined && !(Array.isArray(answer.messages) && answer.messages.every(isCount))) {
      throw new InfraFailure("malformed token count");
    }
    if (perMessage && (answer.messages === undefined || (answer.messages as number[]).length !== conversation)) {
      throw new InfraFailure("the token count has no count for each message");
    }
    return {
      tokens: answer.tokens as number, window: (answer.window as number | undefined) ?? 0,
      ...(answer.messages !== undefined && { messages: answer.messages as number[] }),
    };
  }

  /** One hook's decision (§5.4), or null if the hook failed. */
  private async decide(
    hook: Hook, owner: Run, event: Event, input: { [k: string]: Json }, w: { [k: string]: Json }, head: number,
    groups: string[], tool?: string, ids?: string[],
  ): Promise<Decision | null> {
    const cap = (text: string) => excerpt(text, this.limits.max_hook_text);
    const capContext = (text: string) => excerpt(text, this.limits.max_context_text);
    const context = () => (input.context as Json[]).length;
    if (hook.run.startsWith("core_")) {
      if (hook.run === "core_defer") {
        if (this.parent) return null; // a child run doesn't defer (§8)
        return { hook, decision: "defer", ...(w.text !== undefined && { text: cap(w.text as string) }) };
      }
      if (hook.run === "core_end") return { hook, decision: "end", ...(w.text !== undefined && { text: cap(w.text as string) }) };
      if (hook.run === "core_context") {
        // An unwrapped text or a context message is whole (§5.4).
        const whole = w.wrap === false || w.message !== undefined;
        const d: Decision = { hook, decision: "add_context", text: whole ? (w.text as string) : capContext(w.text as string) };
        for (const k of ["wrap", "message", ...PLACEMENT, "before"] as const) if (w[k] !== undefined) (d as unknown as Record<string, Json>)[k] = w[k]!;
        return d;
      }
      // The admitted message, whole (§5.4).
      if (hook.run === "core_replace") return { hook, decision: "replace", text: w.text as string };
      const failure = check(hook.run, w, this.step, this.turn, input.view as ViewEntry[]);
      return failure === null ? { hook, decision: "allow" } : { hook, decision: PUSH_BACK[event]!, text: cap(failure) };
    }
    const schema = owner.schemas.get(`handlers.${hook.run}.input`);
    if (schema && !schema(input)) return null;
    let answer: unknown;
    try {
      answer = await this.handlerAnswer(hook.run, input);
    } catch (e) {
      if (e instanceof InfraFailure) return null;
      throw e;
    }
    if (!isObject(answer) || answer.ok !== true || Object.keys(answer).length !== 2 || !isObject(answer.result)) return null;
    let out = answer.result;
    const decision = out.decision;
    if (typeof decision !== "string" || (decision !== "allow" && !ALLOWED[event].includes(decision))) return null;
    // A `post_response` decision's host-run calls (§5.4), a `stop` decision's carry (§13.3).
    const extra: Partial<Decision> = {};
    if (event === "post_response" && ("call" in out || "render" in out)) {
      if (decision !== "allow" && decision !== "retry" && decision !== "end") return null;
      const calls = this.callsOf(out);
      if (calls === null) return null;
      extra.call = calls;
      if (out.render !== undefined) extra.render = out.render as boolean;
      const { call: _, render: __, ...rest } = out;
      out = rest;
    }
    if (event === "stop" && "carry" in out) {
      if (typeof out.carry !== "string" || !isJson(out.carry)) return null;
      extra.carry = out.carry;
      const { carry: _, ...rest } = out;
      out = rest;
    }
    const d = this.decision(hook, event, input, out, decision, head, groups, cap, capContext, context, tool, ids);
    return d === null ? null : { ...d, ...extra };
  }

  /** A handler's decision without its `call`, `render` and `carry` (§5.4), or null if it is wrong. */
  private decision(
    hook: Hook, event: Event, input: { [k: string]: Json }, out: Record<string, unknown>, decision: string, head: number,
    groups: string[], cap: (text: string) => string, capContext: (text: string) => string, context: () => number,
    tool?: string, ids?: string[],
  ): Decision | null {
    const members = Object.keys(out).filter((k) => k !== "decision").sort().join(",");
    const names = members === "" ? [] : members.split(",");
    if (decision === "allow") return members === "" ? { hook, decision } : null;
    if (decision === "modify" && event === "pre_check") return this.repair(hook, out, members);
    if (decision === "modify" && event === "post_response") return changedCalls(hook, out, members, ids ?? []);
    if (decision === "retry") return this.retry(hook, out, context(), head, groups, cap);
    if (decision === "end") {
      if (!names.every((k) => k === "text" || k === "result")) return null;
      if (out.text !== undefined && (typeof out.text !== "string" || !isJson(out.text))) return null;
      if (out.result !== undefined && !isJson(out.result)) return null;
      return {
        hook, decision, ...(out.text !== undefined && { text: cap(out.text as string) }),
        ...(out.result !== undefined && { result: out.result as Json }),
      };
    }
    if (decision === "defer") {
      // A call that waits for the host (§5.4); its `text` is the host's, not the model's.
      if (this.parent || (members !== "" && members !== "text")) return null;
      if (out.text !== undefined && (typeof out.text !== "string" || !isJson(out.text))) return null;
      return { hook, decision, ...(out.text !== undefined && { text: cap(out.text as string) }) };
    }
    if (decision === "reject") {
      // The call's result, whole (§5.4).
      if (members !== "text" || typeof out.text !== "string" || !isJson(out.text)) return null;
      return { hook, decision, text: out.text };
    }
    if (decision === "rewrite") return rewrite(hook, out, names, input.context as Json[]);
    if (decision === "replace" && event === "user_prompt") {
      // The admitted message, whole (§5.4).
      if (members !== "text" || typeof out.text !== "string" || !isJson(out.text)) return null;
      return { hook, decision, text: out.text };
    }
    if (decision === "modify") {
      if (members !== "args" && members !== "args,text") return null;
      if (out.text !== undefined && typeof out.text !== "string") return null;
      if (!isJson(out.args) || !this.schemas.get(`tools.${tool}.input`)!(out.args)) return null;
      return { hook, decision, args: out.args as Json, ...(out.text !== undefined && { text: cap(out.text as string) }) };
    }
    if (decision === "replace_context") {
      const rc = this.replacement(out, context(), head, groups, cap);
      return rc && { hook, decision, ...rc };
    }
    if (decision === "add_context" || decision === "continue") {
      // Optional `wrap` where the event takes it, `message` on session_start (§5.4); those texts are whole. An unwrapped
      // text takes its placement (`role`, `join`, `lead`, `transient`), a `continue` request parameters.
      const allowed = [
        "text", "wrap", "message", ...PLACEMENT, ...(decision === "continue" ? ["request", "sticky"] : []),
        ...(decision === "add_context" && event === "user_prompt" ? ["before"] : []),
      ];
      if (!names.includes("text") || names.some((m) => !allowed.includes(m))) return null;
      if (typeof out.text !== "string" || !isJson(out.text)) return null;
      if (out.wrap !== undefined && (typeof out.wrap !== "boolean" || !(decision === "continue" || WRAPS.has(event)))) return null;
      const message = out.message;
      if (message !== undefined && (event !== "session_start" || !isContextMessage(message))) return null;
      const placement = this.placement(out, out.wrap === false);
      if (placement === null) return null;
      const params = this.params(out);
      if (params === null) return null;
      if (out.before !== undefined) {
        // A message of its own in front of the user's (§5.4): unwrapped, neither joining nor leading.
        if (typeof out.before !== "boolean" || out.wrap !== false || out.join !== undefined || out.lead !== undefined) return null;
        placement.before = out.before;
      }
      const whole = out.wrap === false || message !== undefined;
      return {
        hook, decision, text: whole ? out.text : decision === "add_context" ? capContext(out.text) : cap(out.text),
        ...(out.wrap !== undefined && { wrap: out.wrap as boolean }),
        ...(message !== undefined && { message: message as ContextMessage }), ...placement, ...params,
      };
    }
    if (WRAPPED_RESULTS.has(`${event} ${decision}`) && members === "text,wrap") {
      // The tool message is the text itself (§5.4, 0.7.6), logged whole.
      if (typeof out.text !== "string" || !isJson(out.text) || typeof out.wrap !== "boolean") return null;
      return { hook, decision, text: out.wrap ? cap(out.text) : out.text, wrap: out.wrap };
    }
    if (members !== "text" || typeof out.text !== "string" || !isJson(out.text)) return null;
    return { hook, decision, text: cap(out.text) };
  }

  /** The placement members of a decision's text (§5.4): `role` (user, developer, system), `join` ("parts" or a
   * separator), `lead` and `transient` (request, until_tool), only on an unwrapped text; `transient` neither with
   * `join` nor with `lead`. Null if they are wrong. */
  private placement(out: { [k: string]: unknown }, unwrapped: boolean): Partial<Decision> | null {
    const d: Partial<Decision> = {};
    if (PLACEMENT.every((k) => out[k] === undefined)) return d;
    if (!unwrapped) return null;
    if (out.role !== undefined) {
      if (!["user", "developer", "system"].includes(out.role as string)) return null;
      d.role = out.role as string;
    }
    if (out.join !== undefined) {
      if (typeof out.join !== "string" || !isJson(out.join)) return null;
      d.join = out.join;
    }
    if (out.lead !== undefined) {
      if (typeof out.lead !== "boolean") return null;
      d.lead = out.lead;
    }
    if (out.transient !== undefined) {
      if (out.transient !== "request" && out.transient !== "until_tool") return null;
      if (out.join !== undefined || out.lead !== undefined) return null;
      d.transient = out.transient;
    }
    return d;
  }

  /** A decision's request parameters (§9.5): `request` and `sticky`. Null if they are wrong. */
  private params(out: { [k: string]: unknown }): Partial<Decision> | null {
    if (out.request === undefined) return out.sticky === undefined ? {} : null;
    const request = requestParams(out.request, this.harness);
    if (request === null) return null;
    if (out.sticky !== undefined && typeof out.sticky !== "boolean") return null;
    return { request, ...(out.sticky !== undefined && { sticky: out.sticky as boolean }) };
  }

  /** A `retry` (§5.4): optional `text`, `wrap`, `keep_reply`, a `replace_context` in that decision's shape, the
   * placement of its text (its `transient` also for the kept reply) and request parameters. */
  private retry(
    hook: Hook, out: { [k: string]: unknown }, context: number, head: number, groups: string[], cap: (text: string) => string,
  ): Decision | null {
    const names = Object.keys(out).filter((k) => k !== "decision");
    if (names.some((k) => !["text", "wrap", "keep_reply", "replace_context", ...PLACEMENT, "request", "sticky"].includes(k))) return null;
    if ((out.wrap !== undefined && typeof out.wrap !== "boolean") || (out.keep_reply !== undefined && typeof out.keep_reply !== "boolean")) return null;
    if (out.text !== undefined && (typeof out.text !== "string" || !isJson(out.text))) return null;
    // Without a text, only `transient` applies (to the kept reply); with one, the text must be unwrapped.
    const unwrapped = out.text === undefined ? PLACEMENT.every((k) => k === "transient" || out[k] === undefined) : out.wrap === false;
    const placement = this.placement(out, unwrapped);
    if (placement === null) return null;
    const params = this.params(out);
    if (params === null) return null;
    const d: Decision = { hook, decision: "retry", ...placement, ...params };
    if (out.text !== undefined) d.text = out.wrap === false ? (out.text as string) : cap(out.text as string);
    if (out.wrap !== undefined) d.wrap = out.wrap as boolean;
    if (out.keep_reply !== undefined) d.keep_reply = out.keep_reply as boolean;
    if (out.replace_context !== undefined) {
      if (!isObject(out.replace_context)) return null;
      const rc = this.replacement(out.replace_context, context, head, groups, cap);
      if (!rc) return null;
      d.replace_context = rc;
    }
    return d;
  }

  /** A `replace_context`'s members (§5.4), on `pre_request` or inside a `retry`: `text` with optional `keep` (at most
   * the conversation's messages) and `wrap`, or a `messages` list; either with an optional `system`. `context` is the
   * number of the hook input's context messages, `head` how many of them are context messages and `groups` their
   * groups. Unwrapped texts, the list's and `system` are whole. */
  private replacement(
    out: { [k: string]: unknown }, context: number, head: number, groups: string[], cap: (text: string) => string,
  ): Replacement | null {
    const names = Object.keys(out).filter((k) => k !== "decision");
    if (names.some((k) => !["text", "keep", "wrap", "messages", "system"].includes(k))) return null;
    if (out.system !== undefined && (typeof out.system !== "string" || !isJson(out.system))) return null;
    const system = out.system !== undefined ? { system: out.system as string } : {};
    if (out.messages !== undefined) {
      if (out.text !== undefined || out.keep !== undefined || out.wrap !== undefined || !Array.isArray(out.messages)) return null;
      const seen = new Set<number>();
      const named = new Set<string>();
      const messages: ListItem[] = [];
      for (const m of out.messages as unknown[]) {
        if (!isObject(m)) return null;
        const keys = Object.keys(m).sort().join(",");
        if (keys === "keep") {
          const i = m.keep;
          if (!Number.isInteger(i) || (i as number) < head || (i as number) >= context || seen.has(i as number)) return null;
          seen.add(i as number);
          messages.push({ keep: i as number });
        } else if (keys === "context") {
          // A group of context messages moves here (§5.4).
          if (typeof m.context !== "string" || !groups.includes(m.context) || named.has(m.context)) return null;
          named.add(m.context);
          messages.push({ context: m.context });
        } else {
          const extra = Object.keys(m).filter((k) => k !== "role" && k !== "text");
          if (!["user", "assistant", "developer", "system"].includes(m.role as string) || typeof m.text !== "string" || !isJson(m.text)) return null;
          if (extra.some((k) => !(PLACEMENT as readonly string[]).includes(k) || k === "role")) return null;
          const placement = this.placement({ ...m, role: undefined }, true);
          if (placement === null || (m.role === "assistant" && (m.join !== undefined || m.lead !== undefined))) return null;
          messages.push({ role: m.role as "user", text: m.text, ...placement } as ListItem);
        }
      }
      return { messages, ...system };
    }
    if (typeof out.text !== "string" || !isJson(out.text)) return null;
    const keep = out.keep;
    if (keep !== undefined && !(Number.isInteger(keep) && (keep as number) >= 0 && (keep as number) <= context - head)) return null;
    if (out.wrap !== undefined && typeof out.wrap !== "boolean") return null;
    return {
      text: out.wrap === false ? out.text : cap(out.text),
      ...(keep !== undefined && { keep: keep as number }), ...(out.wrap !== undefined && { wrap: out.wrap as boolean }), ...system,
    };
  }

  /** A `pre_check` `modify` (§5.4): `args`, `shown` and, with `shown: modified`, an optional `args_text` that reads as
   * `args`. The arguments are checked against the schema afterwards, as any call's. */
  private repair(hook: Hook, out: { [k: string]: unknown }, members: string): Decision | null {
    if ((members !== "args,shown" && members !== "args,args_text,shown") || (out.shown !== "model" && out.shown !== "modified")) return null;
    if (!isJson(out.args)) return null;
    const given = out.args_text;
    if (given !== undefined && (out.shown !== "modified" || typeof given !== "string" || !isJson(given) || !reads(given, out.args))) return null;
    const args = out.args as Json;
    const d: Decision = { hook, decision: "modify", args, shown: out.shown, ...(given !== undefined && { given: given as string }) };
    if (out.shown === "modified") {
      const text = this.modifiedText(args, given as string | undefined);
      if (text !== canonical(args)) d.args_text = text;
    }
    return d;
  }
}

/** A `post_response` `modify` (§5.4): `calls`, a list of `{call_id, tool}` naming the reply's calls, none twice. */
function changedCalls(hook: Hook, out: { [k: string]: unknown }, members: string, ids: string[]): Decision | null {
  const calls = out.calls;
  if (members !== "calls" || !Array.isArray(calls) || !isJson(calls)) return null;
  const seen = new Set<string>();
  for (const c of calls) {
    const keys = Object.keys(c ?? {}).sort().join(",");
    if (!isObject(c) || (keys !== "call_id,tool" && keys !== "call_id,tool,transient") || typeof c.tool !== "string"
      || typeof c.call_id !== "string" || !ids.includes(c.call_id) || seen.has(c.call_id)) return null;
    if (c.transient !== undefined && c.transient !== "request" && c.transient !== "until_tool") return null;
    seen.add(c.call_id);
  }
  return {
    hook, decision: "modify",
    calls: (calls as CallChange[]).map((c) => ({ call_id: c.call_id, tool: c.tool, ...(c.transient !== undefined && { transient: c.transient }) })),
  };
}

/** A `rewrite` (§5.4, `pre_request`): `results`, a non-empty list of `{call_id, text}` naming tool messages of the
 * hook input's `context`, none twice; optional `transient: true`. */
function rewrite(hook: Hook, out: { [k: string]: unknown }, names: string[], context: Json[]): Decision | null {
  if (!names.includes("results") || names.some((k) => k !== "results" && k !== "transient")) return null;
  if (out.transient !== undefined && typeof out.transient !== "boolean") return null;
  const results = out.results;
  if (!Array.isArray(results) || results.length === 0) return null;
  const tools = new Set(context.flatMap((m) => (isObject(m) && m.role === "tool" ? [m.call_id as string] : [])));
  const seen = new Set<string>();
  for (const r of results) {
    if (!isObject(r) || Object.keys(r).sort().join(",") !== "call_id,text" || typeof r.call_id !== "string"
      || typeof r.text !== "string" || !isJson(r.text) || !tools.has(r.call_id) || seen.has(r.call_id)) return null;
    seen.add(r.call_id);
  }
  const d: Decision = { hook, decision: "rewrite", results: (results as { call_id: string; text: string }[]).map((r) => ({ call_id: r.call_id, text: r.text })) };
  if (out.transient !== undefined) d.transient = out.transient as boolean;
  return d;
}

/** Request parameters (§9.5): `max_tokens` (a non-negative integer), `reasoning_effort` (a string), `tool_choice`
 * (`auto`, `none`, `required`) and `tools` (distinct declared tool ids). Null if they are wrong. */
export function requestParams(v: unknown, harness: Harness): RequestParams | null {
  if (!isObject(v) || !isJson(v)) return null;
  for (const [k, x] of Object.entries(v)) {
    if (k === "max_tokens" && Number.isInteger(x) && (x as number) >= 0) continue;
    if (k === "reasoning_effort" && typeof x === "string") continue;
    if (k === "tool_choice" && (x === "auto" || x === "none" || x === "required")) continue;
    if (k === "tools" && Array.isArray(x) && new Set(x).size === x.length
      && x.every((t) => typeof t === "string" && Object.hasOwn(harness.tools ?? {}, t))) continue;
    if ((k === "temperature" || k === "top_p") && typeof x === "number" && x >= 0) continue;
    if (k === "n" && Number.isInteger(x) && (x as number) >= 1) continue;
    if (k === "response_format" && isResponseFormat(x)) continue;
    if (k === "reply_check" && isReplyCheck(x)) continue;
    return null;
  }
  return v as RequestParams;
}

/** A `reply_check` (§9.5, §14, 0.7.7): an optional JSON Schema object `schema` that compiles, and `lenient`, a boolean
 * or a non-empty list of distinct repairs. */
function isReplyCheck(v: unknown): boolean {
  if (!isObject(v) || !Object.keys(v).every((k) => k === "schema" || k === "lenient")) return false;
  const lenient = v.lenient ?? false;
  if (!(typeof lenient === "boolean" || (Array.isArray(lenient) && lenient.length > 0 && new Set(lenient).size === lenient.length
    && lenient.every((r) => typeof r === "string" && (REPAIRS as readonly string[]).includes(r))))) return false;
  if (v.schema === undefined) return true;
  if (!isObject(v.schema)) return false;
  try {
    compileSchema(v.schema);
    return true;
  } catch {
    return false;
  }
}

/** The host's session (§13.3): null, or `{id, position}` with optional `runs` (each `{task, answer}`, strings) and
 * `carry` (a string). Anything else is an infrastructure failure. */
function checkSession(v: unknown): Session | null {
  if (v === null || v === undefined) return null;
  const ok = isObject(v) && "id" in v && "position" in v
    && Object.keys(v).every((k) => ["id", "position", "runs", "carry", "resume"].includes(k))
    && (v.resume === undefined || isResume(v.resume))
    && typeof v.id === "string" && v.id !== "" && typeof v.position === "number" && Number.isInteger(v.position) && v.position >= 1
    && typeof (v.carry ?? "") === "string" && Array.isArray(v.runs ?? [])
    && ((v.runs ?? []) as unknown[]).every((r) => isObject(r) && Object.keys(r).length === 2 && typeof r.task === "string"
      && typeof r.answer === "string")
    && isJson(v);
  if (!ok) throw new InfraFailure("malformed session");
  return v as unknown as Session;
}

/** A session's `resume` (§13.3): `conversation`, a list of neutral messages, and `answers`, each `{call_id, ok: true,
 * result}`, `{call_id, ok: false, text}` or `{call_id, expired: true}`. */
function isResume(v: unknown): boolean {
  if (!isObject(v) || Object.keys(v).length !== 2 || !Array.isArray(v.conversation) || !Array.isArray(v.answers)
    || !v.conversation.every(cond.isMessage)) return false;
  return v.answers.every((a) => {
    if (!isObject(a) || typeof a.call_id !== "string") return false;
    const keys = Object.keys(a).filter((k) => k !== "call_id").sort().join(",");
    return (keys === "expired" && a.expired === true) || (keys === "ok,result" && a.ok === true)
      || (keys === "ok,text" && a.ok === false && typeof a.text === "string");
  });
}

const FORMAT_NAME = /^[a-zA-Z0-9_-]{1,64}$/;

/** A `response_format` (§9.5): `name`, a JSON Schema object `schema` that compiles, an optional boolean `strict`. */
function isResponseFormat(v: unknown): boolean {
  if (!isObject(v) || !Object.hasOwn(v, "name") || !Object.hasOwn(v, "schema")
    || !Object.keys(v).every((k) => k === "name" || k === "schema" || k === "strict")
    || typeof v.name !== "string" || !FORMAT_NAME.test(v.name) || !isObject(v.schema)
    || (v.strict !== undefined && typeof v.strict !== "boolean")) return false;
  try {
    compileSchema(v.schema);
    return true;
  } catch {
    return false;
  }
}

/** A context message's `message` (§5.4): `role` system, developer, user or assistant (without `group` and `lead`), an
 * optional string `group` and an optional boolean `lead`. */
function isContextMessage(m: unknown): boolean {
  if (!isObject(m) || !["system", "developer", "user", "assistant"].includes(m.role as string)) return false;
  if (m.role === "assistant" && Object.keys(m).length !== 1) return false;
  return Object.keys(m).every((k) => k === "role" || (k === "group" && typeof m.group === "string" && isJson(m.group))
    || (k === "lead" && typeof m.lead === "boolean"));
}

function matches(match: string | string[] | undefined, key: string | undefined): boolean {
  if (match === undefined || match === "*") return true;
  return key !== undefined && (Array.isArray(match) ? match.includes(key) : match === key);
}

type Call = Extract<ViewEntry, { tool: string }>;

/** A built-in check (§6): null if it passes, else the failure text. */
function check(run: string, w: { [k: string]: Json }, step: number, turn: number, entries: ViewEntry[]): string | null {
  const calls = entries.filter((e): e is Call => "tool" in e);
  const successful = (tool: Json) => (e: Call) => e.tool === tool && e.ok;
  const seen = (e: Call) => e.step < step;
  if (run === "core_called_since") {
    const tools = [w.tool!].flat();
    const named = tools.join(" or ");
    if (w.since === TURN) {
      if (calls.some((e) => tools.some((t) => successful(t)(e)) && seen(e) && e.step > turn)) return null;
      return `${named} not called this turn`;
    }
    const since = w.since === undefined ? -1 : calls.findLastIndex(successful(w.since));
    if (calls.slice(since + 1).some((e) => tools.some((t) => successful(t)(e)) && seen(e))) return null;
    return since >= 0 ? `${named} not called since the last ${w.since}` : `${named} not called yet`;
  }
  if (run === "core_last_result") {
    const last = calls.filter((e) => successful(w.tool!)(e) && seen(e)).at(-1);
    if (last === undefined || !last.ok) return `${w.tool} has no successful call yet`;
    const value = at(last.result, w.path as string);
    return value !== undefined && canonical(value) === canonical(w.eq) ? null : `last ${w.tool} result ${w.path} is not ${canonical(w.eq)}`;
  }
  if (run === "core_count") {
    return calls.filter(successful(w.tool!)).length < (w.max as number) ? null : `${w.tool} limit reached (${canonical(w.max)})`;
  }
  return w.text as string; // core_deny
}

/** The value at a `.`-separated path of member names and array indexes (§6); undefined if none. */
function at(value: Json, path: string): Json | undefined {
  if (path === "") return value;
  let v: Json | undefined = value;
  for (const segment of path.split(".")) {
    if (Array.isArray(v) && /^(0|[1-9][0-9]*)$/.test(segment)) v = v[Number(segment)];
    else if (isObject(v) && Object.hasOwn(v, segment)) v = v[segment] as Json;
    else return undefined;
  }
  return v;
}

const isObject = (v: unknown): v is { [k: string]: unknown } => typeof v === "object" && v !== null && !Array.isArray(v);

/** A tool call of a model response (§14): `args` with an optional `raw`, or `malformed` text with an optional
 * `parse_error`; an optional id. */
function isResponseCall(c: unknown): boolean {
  if (!isObject(c) || typeof c.tool !== "string" || ("args" in c) === ("malformed" in c)) return false;
  if (c.call_id !== undefined && typeof c.call_id !== "string") return false;
  if ("malformed" in c) {
    return typeof c.malformed === "string" && (c.parse_error === undefined || typeof c.parse_error === "string") && c.raw === undefined;
  }
  // An empty `raw` is an argument text a provider reads as no arguments: `args` is {} (§14).
  const empty = c.raw === "" && isObject(c.args) && Object.keys(c.args).length === 0;
  return c.parse_error === undefined && (c.raw === undefined || empty || (typeof c.raw === "string" && reads(c.raw, c.args)));
}

/** `raw` is JSON text whose value (read as §1 reads numbers) is `args`. */
function reads(raw: string, args: unknown): boolean {
  try {
    return canonical(JSON.parse(raw)) === canonical(args);
  } catch {
    return false;
  }
}

/** A model response as the transport delivered it; anything else breaks the interface. */
function checkResponse(v: unknown): ModelResponse {
  const ok = isObject(v)
    && (v.text === undefined || typeof v.text === "string")
    && (v.reasoning === undefined || typeof v.reasoning === "string")
    && (v.reasoning_opaque === undefined || (isObject(v.reasoning_opaque) && Object.keys(v.reasoning_opaque).length === 2
      && typeof v.reasoning_opaque.provider === "string" && "data" in v.reasoning_opaque))
    && (v.usage === undefined || isObject(v.usage))
    && (v.finish === undefined || typeof v.finish === "string")
    && (v.failure === undefined || typeof v.failure === "string")
    && (v.cached === undefined || typeof v.cached === "boolean")
    && (v.tool_calls === undefined || (Array.isArray(v.tool_calls) && v.tool_calls.every(isResponseCall)))
    && (v.attempts === undefined || (Array.isArray(v.attempts) && v.attempts.every((a) => typeof a === "string")));
  if (!ok || !isJson(v)) throw new InfraFailure("malformed model response");
  return v as ModelResponse;
}

/** A binding's answer (§3.3): `{ok: true, result}` or `{ok: false, error}`, nothing else. */
function checkAnswer(v: unknown, output: Check | undefined): Answer {
  if (isObject(v) && v.ok === true && Object.keys(v).length === 2 && "result" in v && isJson(v.result)) {
    if (output && !output(v.result)) throw new InfraFailure("result fails the output schema");
    return { ok: true, result: v.result as Json };
  }
  if (isObject(v) && v.ok === false && Object.keys(v).length === 2 && typeof v.error === "string" && isJson(v.error)) {
    return { ok: false, error: v.error };
  }
  throw new InfraFailure("malformed binding answer");
}

function isJson(v: unknown): boolean {
  try {
    canonical(v);
    return true;
  } catch {
    return false;
  }
}
