// A hosted run (spec §15): another harness (Claude Code, pi) owns the loop and the model call; the engine runs the
// harness file beside it and decides at the host's events. The engine's run is unchanged: this module is a Host whose
// answers come from the host's events, and a set of awaitables that tell the host what the engine decided.
import { HostEnd, InfraFailure, run, type Host, type ModelResponse } from "./engine.js";
import type { Harness, TextName } from "./harness.js";
import { TOP, type Entry, type Log } from "./log.js";
import { render, type Message, type Request } from "./render.js";
import type { FixtureFiles } from "./replay.js";
import type { Json } from "./values.js";

/** What the engine does next, as the host meets it. */
export type HostedAction =
  | { kind: "request"; request: Request }
  | { kind: "user" }
  | { kind: "ended"; reason: string };

/** The engine's word on one of the reply's calls: run it (with these arguments), or answer it with this text. */
export type Verdict = { run: true; tool: string; args: Json } | { run: false; text: string };

/** What a reply came to once its `post_response` hooks ran. */
export type Reaction = { kind: "go" } | { kind: "retry"; request: Request } | { kind: "ended"; reason: string };

/** The host's answer for a call it ran: what the model reads of it, and whether the tool failed. */
export type Ran = { ok: true; result: Json } | { ok: false; error: string };

type Event =
  | { t: "entry"; e: Entry }
  | { t: "user" }
  | { t: "request"; request: Request; answer: (r: unknown) => void; fail: (e: Error) => void }
  | { t: "call"; call_id: string; tool: string; args: Json; answer: (a: unknown) => void; fail: (e: Error) => void }
  | { t: "ended"; reason: string };

export interface HostedOptions {
  /** The host's values (§2.1), read when a hook fires and before every request. */
  values?: () => Record<string, unknown>;
  /** Hears every log entry as it is appended. */
  onEntry?: (entry: Entry) => void;
  /** The host's part of an engine text (§8.2). */
  hostText?: (text: TextName, tool: string, args: string) => string | null | undefined;
  /** The bindings of handlers (§3.2): a hook that runs a handler waits for its answer here. */
  handler?: (id: string, input: Json) => Promise<unknown>;
}

/** The texts the host shows for a call the engine dropped (a `post_response` `modify` left it out): the model reads
 * that it did not run. */
export const NOT_RUN = "This call was not run.";

export class HostedRun {
  readonly events: Event[] = [];
  readonly entries: Entry[] = [];
  /** The run's log once it ended. */
  readonly done: Promise<Log>;
  private waiters: (() => void)[] = [];
  private userAnswer: ((text: string | null) => void) | null = null;
  private userFail: ((err: Error) => void) | null = null;
  private aborted = false;
  private answered = new Set<Event>();
  private closed = false;
  private reason: string | null = null;
  /** What the host gave the engine, as a fixture's files record it (§14): the run replays from `fixture()`. */
  private recorded = { model: [] as unknown[], tools: [] as unknown[], user: [] as unknown[], hostText: [] as unknown[],
    values: undefined as Record<string, unknown> | undefined };

  constructor(readonly harness: Harness, private readonly options: HostedOptions = {}) {
    const self = this;
    const host: Host = {
      user: () => new Promise<string | null>((resolve, reject) => {
        if (self.aborted) return reject(new HostEnd("the host ended the run"));
        if (self.closed) return resolve(null);
        self.userAnswer = resolve;
        self.userFail = reject;
        self.push({ t: "user" });
      }),
      model: (request) => new Promise((answer, fail) => self.push({ t: "request", request, answer, fail })),
      call: (tool, args, meta) => new Promise((answer, fail) => {
        if (meta === undefined) {
          if (!options.handler) return fail(new InfraFailure(`${tool}: the host binds no handlers`));
          return options.handler(tool, args).then(
            (a) => { self.recorded.tools.push({ id: tool, ...(a as object) }); answer(a); },
            (err) => { self.recorded.tools.push({ id: tool, unreachable: true }); fail(err); });
        }
        self.push({ t: "call", call_id: meta.call_id, tool, args, answer, fail });
      }),
      interrupts: () => [],
      hostValues: options.values ? () => (self.recorded.values ??= options.values!()) : undefined,
      hostText: options.hostText && ((text, tool, args) => {
        const t = options.hostText!(text, tool, args);
        self.recorded.hostText.push({ text: t ?? null });
        return t;
      }),
      entry: (e) => {
        self.entries.push(e);
        options.onEntry?.(e);
        self.push({ t: "entry", e });
      },
    };
    this.done = run(harness, host).then(
      (log) => { this.end(String(log.entries.at(-1)?.reason ?? "stop")); return log; },
      (err) => { this.end("infra_failure"); throw err; },
    );
    this.done.catch(() => {});
  }

  private end(reason: string) {
    if (this.reason !== null) return;
    this.reason = reason;
    this.push({ t: "ended", reason });
  }

  private push(e: Event) {
    this.events.push(e);
    const waiting = this.waiters;
    this.waiters = [];
    for (const w of waiting) w();
  }

  /** The first event at or after `from` that `pick` takes, as its index; waits for it. */
  private async find(from: number, pick: (e: Event, i: number) => boolean): Promise<number> {
    for (let i = from; ; i++) {
      while (i >= this.events.length) await new Promise<void>((r) => this.waiters.push(r));
      if (pick(this.events[i]!, i)) return i;
    }
  }

  /** The engine's next action that the host has not answered: a request to send, a user message to give, or the
   * run's end. */
  async next(): Promise<HostedAction> {
    const i = await this.find(0, (e) =>
      (e.t === "request" && !this.answered.has(e)) || (e.t === "user" && !this.answered.has(e)) || e.t === "ended");
    const e = this.events[i]!;
    if (e.t === "request") return { kind: "request", request: e.request };
    if (e.t === "user") return { kind: "user" };
    return { kind: "ended", reason: (e as { reason: string }).reason };
  }

  /** The user's message: the engine's next action once its `user_prompt` and `session_start` hooks ran. A `user` action
   * means the message was denied (its text is `denial()`). */
  async submit(text: string): Promise<HostedAction> {
    const pending = await this.next();
    if (pending.kind !== "user") throw new Error(`the engine waits for no user message (${pending.kind})`);
    this.answerUser(text);
    return this.next();
  }

  private answerUser(text: string | null) {
    const e = [...this.events].reverse().find((x) => x.t === "user" && !this.answered.has(x));
    if (e) this.answered.add(e);
    if (text !== null) this.recorded.user.push({ text });
    const answer = this.userAnswer;
    this.userAnswer = this.userFail = null;
    answer?.(text);
  }

  /** The text of the latest denial of a user message (`user_prompt` `deny`), for a host that drops the prompt. */
  denial(): string {
    const deny = [...this.entries].reverse().find((e) => e.type === "hook" && e.event === "user_prompt" && e.decision === "deny");
    return typeof deny?.text === "string" ? deny.text : "";
  }

  /** The host's model answered the pending request; resolves once the reply's `post_response` hooks ran. */
  async respond(response: ModelResponse): Promise<Reaction> {
    const i = this.events.findIndex((e) => e.t === "request" && !this.answered.has(e));
    if (i < 0) throw new Error("no request is waiting for a response");
    const e = this.events[i] as Extract<Event, { t: "request" }>;
    this.answered.add(e);
    this.recorded.model.push(structuredClone(response));
    e.answer(response);
    // The reply's assistant entry, then its post_response hooks; the first event past them ends the chain.
    const a = await this.find(i + 1, (x) => (x.t === "entry" && x.e.type === "assistant" && x.e.depth === undefined) || x.t === "ended");
    if (this.events[a]!.t === "ended") return { kind: "ended", reason: this.reason! };
    const past = await this.find(a + 1, (x) => !(x.t === "entry" && x.e.type === "hook" && x.e.event === "post_response"));
    const decisions = this.events.slice(a + 1, past).map((x) => (x as { e: Entry }).e.decision);
    if (decisions.includes("end")) {
      await this.find(past, (x) => x.t === "ended");
      return { kind: "ended", reason: this.reason! };
    }
    if (decisions.includes("retry")) {
      const next = await this.next();
      if (next.kind === "request") return { kind: "retry", request: next.request };
      return { kind: "ended", reason: this.reason ?? "stop" };
    }
    return { kind: "go" };
  }

  /** Whether the engine runs the reply's call `callId`, and with what arguments; or the text the model reads in its
   * place (a deny, an unknown tool, failed arguments, a call a `post_response` `modify` dropped). */
  async verdict(callId: string): Promise<Verdict> {
    const about = (x: Event) => (x.t === "call" && x.call_id === callId) || (x.t === "entry" && x.e.call_id === callId);
    const past = (x: Event) => x.t === "request" || x.t === "user" || x.t === "ended";
    const start = await this.replyStart(callId);
    if (this.events[start]!.t === "ended") return { run: false, text: NOT_RUN };
    const order = ((this.events[start] as { e: Entry }).e.tool_calls as { call_id: string }[]).map((c) => c.call_id);
    // The engine asks for a later call of the reply first: a `post_response` `modify` reordered the calls, and a host
    // that runs them in the model's order would wait for ever. The run fails (§15: the host's order holds).
    const reordered = (x: Event) => x.t === "call" && !this.answered.has(x) && order.indexOf(x.call_id) > order.indexOf(callId);
    const first = await this.find(start + 1, (x) => about(x) || past(x) || reordered(x));
    const e0 = this.events[first]!;
    if (e0.t === "call" && e0.call_id !== callId) {
      this.answered.add(e0);
      e0.fail(new InfraFailure(`hosted: the harness reordered the reply's calls (${e0.call_id} before ${callId})`));
      return { run: false, text: NOT_RUN };
    }
    if (past(e0)) return { run: false, text: NOT_RUN };
    const decided = await this.find(first, (x) => (x.t === "call" && x.call_id === callId) || !about(x));
    const e = this.events[decided]!;
    if (e.t === "call" && e.call_id === callId) {
      return this.answered.has(e) ? { run: false, text: NOT_RUN } : { run: true, tool: e.tool, args: e.args };
    }
    return { run: false, text: this.shownText(callId) };
  }

  /** The host ran the call: its answer goes to the engine. */
  ran(callId: string, answer: Ran): void {
    const e = this.events.find((x) => x.t === "call" && x.call_id === callId && !this.answered.has(x)) as
      Extract<Event, { t: "call" }> | undefined;
    if (!e) throw new Error(`no call ${callId} is waiting for its answer`);
    this.answered.add(e);
    this.recorded.tools.push({ id: e.tool, ...answer });
    e.answer(answer);
  }

  /** What the model reads of call `callId`, once the engine is done with it (its result checked, its `post_tool` hooks
   * run). */
  async shown(callId: string): Promise<string> {
    const at = await this.find(0, (x) => (x.t === "call" && x.call_id === callId) || x.t === "ended");
    if (this.events[at]!.t === "call") await this.find(at + 1, (x) => !(x.t === "entry" && x.e.call_id === callId));
    return this.shownText(callId);
  }

  /** The texts a request carries after its latest assistant message besides tool results: the contexts the engine
   * added after the calls (`post_tool`, `pre_request`, `stop` `add_context` and `continue`), for a host that can only
   * attach text to its own next request. */
  static contexts(request: Request): string[] {
    const last = request.messages.map((m) => m.role).lastIndexOf("assistant");
    return request.messages.slice(last + 1).filter((m) => m.role !== "tool").map((m) => (m as { text: string }).text);
  }

  /** The run as a fixture's input files (§14): replaying them with the engine's own run gives this run's log. A run the
   * host aborted records the model's end. */
  fixture(): FixtureFiles {
    // in their own key order: an argument text follows the model's (§9.4)
    const jsonl = (xs: unknown[]) => xs.map((x) => `${JSON.stringify(x)}\n`).join("");
    // the harness in its own key order: the tool order is part of the run (§2 `harness_hash`)
    const files: FixtureFiles = { harness: JSON.stringify(this.harness), model: jsonl(this.recorded.model),
      tools: jsonl(this.recorded.tools), user: jsonl(this.recorded.user) };
    if (this.recorded.values !== undefined) files.host_values = JSON.stringify(this.recorded.values);
    if (this.recorded.hostText.length > 0) files.host_text = jsonl(this.recorded.hostText);
    return files;
  }

  /** The host's conversation is over: the engine's next `user()` gets null and the run ends. */
  close(): void {
    this.closed = true;
    if (this.userAnswer) this.answerUser(null);
  }

  /** The host can't send the pending request as the engine rendered it (§15: what a host can't carry fails the run):
   * the run ends as an infrastructure failure. */
  fail(message: string): void {
    const e = this.events.find((x) => x.t === "request" && !this.answered.has(x)) as Extract<Event, { t: "request" }> | undefined;
    if (!e) throw new Error("no request is waiting for a response");
    this.answered.add(e);
    this.recorded.model.push({ error: message });
    e.fail(new InfraFailure(message));
  }

  /** Stop the run from the host's side (`host_end`). */
  abort(): void {
    this.closed = true;
    this.aborted = true;
    if (this.events.some((e) => e.t === "request" && !this.answered.has(e))) this.recorded.model.push({ end: true });
    for (const e of this.events) {
      if ((e.t === "request" || e.t === "call") && !this.answered.has(e)) {
        this.answered.add(e);
        e.fail(new HostEnd("the host ended the run"));
      }
    }
    const fail = this.userFail;
    if (this.userAnswer && fail) {
      const e = [...this.events].reverse().find((x) => x.t === "user" && !this.answered.has(x));
      if (e) this.answered.add(e);
      this.userAnswer = this.userFail = null;
      this.recorded.user.push({ end: true });
      fail(new HostEnd("the host ended the run"));
    }
  }

  /** Index of the assistant entry whose reply holds `callId` (waits for it), or of the run's end. */
  private replyStart(callId: string): Promise<number> {
    return this.find(0, (x) => x.t === "ended" ||
      (x.t === "entry" && x.e.type === "assistant" && (x.e.tool_calls as { call_id: string }[]).some((c) => c.call_id === callId)));
  }

  private shownText(callId: string): string {
    const request = render(this.harness, this.entries, TOP);
    const m = request.messages.find((x) => x.role === "tool" && x.call_id === callId) as Extract<Message, { role: "tool" }> | undefined;
    return m?.text ?? NOT_RUN;
  }
}
