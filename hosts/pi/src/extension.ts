// Fausth on pi (spec §15, a hosted run): pi keeps its loop, its model call and its tools; the harness file named by
// FAUSTH_HARNESS decides at pi's events, and the engine writes the run's Fausth log. Every request pi sends is the
// engine's own: `context_with_system` replaces pi's transcript, prompt and tool declarations with the engine's rendering.
//
// Where each harness event meets pi:
//   user_prompt, session_start   input (a deny handles the prompt: no request)
//   the request, pre_request      context_with_system (the engine's request as pi's messages; parameters in
//                                 before_provider_request)
//   post_response                 message_end (the reply goes to the engine; a retry or an end shows at the next step;
//                                 a failed request waits for pi's own retry, below)
//   pre_check, pre_tool           tool_call (block with the engine's text, or run with the engine's arguments)
//   post_tool                     the tool's execute (each declared tool is the extension's; the result goes to
//                                 the engine), tool_execution_end (a call pi refused before running it)
//   stop, a retry                 agent_before_settle (the engine's next request continues the run)
// Without FAUSTH_HARNESS the extension does nothing.
//
// A failed model request (a reset connection, a 503) is pi's to retry first, by its own rule and retry settings (§5.4:
// retrying is the host's job before it reports a failure): the failure is held, a retry sends the engine's request
// again, and only a failure pi gives up on reaches the engine. The log shows no attempt that was retried.
import { spawn } from "node:child_process";
import { appendFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import * as pc from "@earendil-works/pi-coding-agent";
import { HostedRun } from "../../../engines/ts/src/hosted.js";
import { harnessErrors, readHarness } from "../../../engines/ts/src/harness.js";
import { readHarnessFile } from "../../../engines/ts/src/node.js";
import type { ModelResponse, ResponseCall } from "../../../engines/ts/src/engine.js";
import type { Request } from "../../../engines/ts/src/render.js";
import { canonical, type Json } from "../../../engines/ts/src/values.js";

type Binding = { host: true | string } | { command: string[]; cwd?: string };
type Answer = { ok: true; result: Json } | { ok: false; error: string };

/** pi's built-in tools, which a declared tool without a command is (by its name, or the name `host` gives). */
const BUILTINS: Record<string, (cwd: string) => any> = {
  read: (cwd) => pc.createReadToolDefinition(cwd),
  bash: (cwd) => pc.createBashToolDefinition(cwd),
  edit: (cwd) => pc.createEditToolDefinition(cwd),
  write: (cwd) => pc.createWriteToolDefinition(cwd),
  grep: (cwd) => pc.createGrepToolDefinition(cwd),
  find: (cwd) => pc.createFindToolDefinition(cwd),
  ls: (cwd) => pc.createLsToolDefinition(cwd),
};

/** Arguments are the engine's to check (it validated them against the harness's schema); pi takes any object. */
const ANY_OBJECT = { type: "object", additionalProperties: true };

/** A tool name every provider takes (OpenAI's rule, the strictest). A call the model named otherwise (a path, markup,
 * its own thoughts) goes back to the provider as INVALID_TOOL, with its id and its result unchanged: a provider refuses
 * the whole request for it (a 400 no retry mends). The log keeps the name the model wrote. */
const TOOL_NAME = /^[a-zA-Z0-9_-]{1,64}$/;
const INVALID_TOOL = "invalid-tool";
const wireName = (name: string): string => (TOOL_NAME.test(name) ? name : INVALID_TOOL);

/** The request parameters pi carries, by the provider payload's key. */
const PARAMS = ["temperature", "top_p", "max_tokens"] as const;

interface Active {
  run: HostedRun;
  logPath: string;
  fixtureDir?: string;
  /** Calls the engine was given an answer for, or that pi was told not to run. */
  answered: Set<string>;
  /** The request pi is sending now, for its parameters. */
  sending: Request | null;
  error?: string;
  /** A failed reply pi may still retry: it reaches the engine once pi settles without retrying. */
  held?: any;
  /** The run's end was reported. */
  reported?: boolean;
}

let active: Active | null = null;
let failure: string | null = null;

/** A command binding: the input as canonical JSON on stdin, the result on stdout (a tool's as text, a handler's as
 * JSON: its decision); a failure exits non-zero, its stderr the error. */
function command(b: { command: string[]; cwd?: string }, input: Json, json = false): Promise<Answer> {
  return new Promise((done) => {
    const [cmd, ...args] = b.command;
    const child = spawn(cmd!, args, { cwd: b.cwd, stdio: ["pipe", "pipe", "pipe"] });
    let out = "";
    let err = "";
    child.stdout.on("data", (d) => (out += d));
    child.stderr.on("data", (d) => (err += d));
    child.on("error", (e) => done({ ok: false, error: e.message }));
    child.on("close", (code) => {
      if (code !== 0) return done({ ok: false, error: (err || out).replace(/\n$/, "") || `exit ${code}` });
      if (!json) return done({ ok: true, result: out.replace(/\n$/, "") });
      try {
        done({ ok: true, result: JSON.parse(out) as Json });
      } catch {
        done({ ok: false, error: `the handler's output is not JSON: ${out.slice(0, 200)}` });
      }
    });
    child.stdin.end(canonical(input));
  });
}

const textOf = (content: any): string =>
  typeof content === "string" ? content : (content ?? []).filter((b: any) => b.type === "text").map((b: any) => b.text).join("");

/** The engine's request as pi's messages: its system prompt and tools as the leading system message, then its
 * conversation. */
function toPi(request: Request, model: any): any[] {
  const now = Date.now();
  const out: any[] = [{
    role: "system", content: request.system, timestamp: now,
    toolsAdded: request.tools.map((t) => ({ name: t.name, description: t.description, parameters: t.input })),
  }];
  for (const m of request.messages) {
    if (m.role === "user") out.push({ role: "user", content: m.text, timestamp: now });
    else if (m.role === "system" || m.role === "developer") out.push({ role: "system", content: m.text, timestamp: now });
    else if (m.role === "tool") {
      out.push({ role: "toolResult", toolCallId: m.call_id, toolName: wireName(m.tool), content: [{ type: "text", text: m.text }],
        isError: m.ok === false, timestamp: now });
    } else {
      const content: any[] = [];
      if (m.reasoning) {
        content.push({ type: "thinking", thinking: m.reasoning,
          // the signature pi gave, kept as the engine's opaque reasoning (§14: `{provider, data}`)
          ...(typeof (m.reasoning_opaque as any)?.data === "string" && { thinkingSignature: (m.reasoning_opaque as any).data }) });
      }
      if (m.text) content.push({ type: "text", text: m.text });
      for (const c of m.tool_calls) {
        content.push({ type: "toolCall", id: c.call_id, name: wireName(c.tool),
          arguments: c.args !== null && typeof c.args === "object" && !Array.isArray(c.args) ? c.args : {} });
      }
      out.push({ role: "assistant", content, api: model?.api, provider: model?.provider, model: model?.id,
        usage: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0, totalTokens: 0,
          cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0, total: 0 } },
        stopReason: m.tool_calls.length > 0 ? "toolUse" : "stop", timestamp: now });
    }
  }
  return out;
}

/** pi's assistant message as the model response the engine takes (spec §14). pi parses the arguments: their text as
 * the model wrote it is not kept. */
function fromPi(message: any): ModelResponse {
  if (message.stopReason === "error") return { failure: String(message.errorMessage ?? "the provider failed") };
  let text = "";
  let reasoning = "";
  let opaque: string | undefined;
  const calls: ResponseCall[] = [];
  for (const b of message.content ?? []) {
    if (b.type === "text") text += b.text;
    else if (b.type === "thinking") { reasoning += b.thinking; opaque ??= b.thinkingSignature; }
    else if (b.type === "toolCall") {
      calls.push(b.argumentsError ? { tool: b.name, malformed: String(b.argumentsError), call_id: b.id }
        : { tool: b.name, args: b.arguments as Json, call_id: b.id });
    }
  }
  const out: ModelResponse = { text, tool_calls: calls };
  if (reasoning) out.reasoning = reasoning;
  if (opaque) out.reasoning_opaque = { provider: "pi", data: opaque };
  const finish = { stop: "stop", length: "length", toolUse: "tool_calls" }[message.stopReason as string];
  if (finish) out.finish = finish;
  if (message.usage) out.usage = { input: message.usage.input, output: message.usage.output };
  return out;
}

/** Why pi can't send the engine's request, or null: the parameters it carries are temperature, top_p and max_tokens. */
function uncarried(request: Request): string | null {
  const { reply_check: _, ...params } = (request.params ?? {}) as Record<string, unknown>;
  const other = Object.keys(params).filter((k) => !(PARAMS as readonly string[]).includes(k));
  return other.length > 0 ? `the request parameters ${other.join(", ")} are not carried on pi` : null;
}

function save(a: Active): void {
  if (!a.fixtureDir) return;
  mkdirSync(a.fixtureDir, { recursive: true });
  for (const [name, text] of Object.entries(a.run.fixture())) {
    const file = name === "harness" ? "harness.json" : name === "host_values" ? "host_values.json" : `${name}.jsonl`;
    if (text) writeFileSync(join(a.fixtureDir, file), text);
  }
}

/** Runs a call the engine let through and hands its result to the engine: the model reads the engine's rendering,
 * and once the run is over the result ends pi's turn (`terminate`). */
async function settle(id: string, run: () => Promise<any>): Promise<any> {
  const a = active;
  if (!a) return run();
  let result: any;
  let answer: Answer;
  try {
    result = await run();
    answer = { ok: true, result: textOf(result?.content) };
  } catch (err) {
    answer = { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
  a.answered.add(id);
  a.run.ran(id, answer);
  const shown = await a.run.shown(id);
  save(a);
  if (!answer.ok) throw new Error(shown);
  return { content: [{ type: "text", text: shown }], details: result?.details, terminate: ended(a) };
}

const ended = (a: Active) => a.run.events.some((x) => x.t === "ended");

function load(pi: any, ctx: any): void {
  const path = process.env.FAUSTH_HARNESS;
  if (!path) return;
  try {
    const cwd = ctx.cwd as string;
    const harness = readHarnessFile(resolve(cwd, path)) as any;
    const errors = harnessErrors(harness);
    if (errors.length > 0) throw new Error(`invalid harness ${path}: ${errors.join("; ")}`);
    const bindings = new Map<string, Binding>();
    const deployment = process.env.FAUSTH_DEPLOYMENT;
    if (deployment) {
      const file = resolve(cwd, deployment);
      const d = readHarness(readFileSync(file, "utf8")) as { bindings?: Record<string, Binding> };
      for (const [id, b] of Object.entries(d.bindings ?? {})) {
        if ("command" in b) bindings.set(id, { ...b, cwd: resolve(dirname(file), b.cwd ?? ".") });
        else if (b.host === true || typeof b.host === "string") bindings.set(id, b);
        else throw new Error(`binding ${id}: a binding is {host: true}, {host: <pi tool>} or {command: [...]}`);
      }
    }
    for (const id of Object.keys(harness.handlers ?? {})) {
      if (!("command" in (bindings.get(id) ?? {}))) throw new Error(`handler ${id} has no command binding`);
    }
    // The declared tools, each the extension's own (a pi built-in wrapped, or a command), run one after another: the
    // engine decides a reply's calls in order, and each call's result goes to the engine before pi goes on.
    const tools: string[] = [];
    for (const [name, t] of Object.entries<any>(harness.tools ?? {})) {
      const b = bindings.get(name);
      if (b && "command" in b) {
        pi.registerTool({
          name, label: name, description: t.description ?? "", parameters: ANY_OBJECT, executionMode: "sequential",
          execute: (id: string, params: Json) => settle(id, async () => {
            const answer = await command(b, params);
            if (!answer.ok) throw new Error(answer.error);
            return { content: [{ type: "text", text: String(answer.result) }], details: undefined };
          }),
        });
      } else {
        const builtin = typeof b?.host === "string" ? b.host : name;
        const make = BUILTINS[builtin];
        if (!make) throw new Error(`no command binding and no pi tool for ${name}`);
        const def = make(cwd);
        pi.registerTool({
          ...def, name, parameters: ANY_OBJECT, executionMode: "sequential",
          execute: (id: string, params: unknown, signal: unknown, onUpdate: unknown, c: unknown) =>
            settle(id, () => def.execute(id, params, signal, onUpdate, c)),
        });
      }
      tools.push(name);
    }
    pi.setActiveTools(tools);
    const sessionId = ctx.sessionManager?.getSessionId?.() ?? String(Date.now());
    const logPath = resolve(cwd, process.env.FAUSTH_LOG || `.fausth/runs/${sessionId}.log.jsonl`);
    mkdirSync(dirname(logPath), { recursive: true });
    writeFileSync(logPath, "");
    const now = new Date();
    const values = {
      CWD: cwd, HOME: process.env.HOME ?? "", DATE: now.toISOString().slice(0, 10), YEAR: String(now.getUTCFullYear()),
      TIMEZONE: "UTC", OS: process.platform, PROVIDER: String(ctx.model?.provider ?? ""), MODEL: String(ctx.model?.id ?? ""),
    };
    const run = new HostedRun(harness, {
      values: () => values,
      onEntry: (e) => appendFileSync(logPath, `${canonical(e as unknown as Json)}\n`),
      handler: (id, input) => {
        const b = bindings.get(id);
        return b && "command" in b ? command(b, input, true) : Promise.reject(new Error(`handler ${id} has no command binding`));
      },
    });
    const fixture = process.env.FAUSTH_FIXTURE;
    active = { run, logPath, answered: new Set(), sending: null, ...(fixture && { fixtureDir: resolve(cwd, fixture) }) };
  } catch (err) {
    failure = `fausth: ${err instanceof Error ? err.message : String(err)}`;
  }
}

/** The run is over where pi would ask the model again (the run ended after calls pi went on from): say why, and stop
 * pi. */
function over(a: Active, ctx: any, reason: string): void {
  report(a, reason);
  ctx.abort();
}

/** Says once, on stderr, why the run ended (its log has the rest). */
function report(a: Active, reason: string): void {
  if (a.reported) return;
  a.reported = true;
  process.stderr.write(`fausth: the run ended (${reason}${a.error ? `: ${a.error}` : ""})\n`);
}

/** pi settled without retrying a failed request: the failure goes to the engine (a `post_response` hook may still
 * answer it), and the run's end names it. */
async function giveUp(a: Active): Promise<void> {
  const m = a.held;
  if (!m) return;
  a.held = undefined;
  a.sending = null;
  const response = fromPi(m);
  a.error = `the model request failed: ${(response as { failure: string }).failure}`;
  await a.run.respond(response);
  save(a);
}

export default function fausth(pi: any): void {
  pi.on("session_start", async (_e: any, ctx: any) => load(pi, ctx));

  pi.on("input", async (e: any) => {
    if (failure) {
      process.stderr.write(`${failure}\n`);
      return { action: "handled" };
    }
    const a = active;
    if (!a || e.source === "extension") return { action: "continue" };
    const action = await a.run.submit(e.text);
    save(a);
    if (action.kind === "user") {
      process.stderr.write(`${a.run.denial() || "fausth: the harness denied the message"}\n`);
      return { action: "handled" };
    }
    if (action.kind === "ended") {
      process.stderr.write(`fausth: the run ended (${action.reason})\n`);
      return { action: "handled" };
    }
    return { action: "continue" };
  });

  pi.on("context_with_system", async (_e: any, ctx: any) => {
    const a = active;
    if (!a) return undefined;
    if (a.held) {
      // pi retries the failed request: the engine still waits for its response, and gets the same request again
      process.stderr.write(`fausth: pi retries the model request (${a.held.errorMessage ?? "the provider failed"})\n`);
      a.held = undefined;
    }
    for (;;) {
      const action = await a.run.next();
      if (action.kind !== "request") {
        save(a);
        over(a, ctx, action.kind === "ended" ? action.reason : "no request");
        return undefined;
      }
      const why = uncarried(action.request);
      if (why) {
        a.error = `hosted on pi: ${why}`;
        a.run.fail(a.error);
        continue;
      }
      a.sending = action.request;
      return { messages: toPi(action.request, ctx.model) };
    }
  });

  pi.on("before_provider_request", (e: any) => {
    const params = (active?.sending?.params ?? {}) as Record<string, unknown>;
    const set = PARAMS.filter((k) => params[k] !== undefined);
    if (set.length === 0 || !e.payload || typeof e.payload !== "object") return undefined;
    const payload = { ...e.payload };
    for (const k of set) {
      // an OpenAI-style payload may name the output limit max_completion_tokens
      const key = k === "max_tokens" && "max_completion_tokens" in payload ? "max_completion_tokens" : k;
      payload[key] = params[k];
    }
    return payload;
  });

  pi.on("message_end", async (e: any) => {
    const a = active;
    if (!a || e.message?.role !== "assistant" || a.sending === null) return undefined;
    if (e.message.stopReason === "error") {
      a.held = e.message;
      return undefined;
    }
    a.sending = null;
    a.error = undefined;
    await a.run.respond(fromPi(e.message));
    save(a);
    return undefined;
  });

  pi.on("tool_call", async (e: any) => {
    const a = active;
    if (!a || e.parentToolCallId) return undefined;
    const v = await a.run.verdict(e.toolCallId);
    save(a);
    if (!v.run) {
      a.answered.add(e.toolCallId);
      // once the run is over, a blocked call ends pi's turn too
      return { block: true, reason: v.text, terminate: ended(a) };
    }
    for (const k of Object.keys(e.input)) delete e.input[k];
    Object.assign(e.input, v.args);
    return undefined;
  });

  // a call pi did not run (an unknown tool, arguments it could not take): the engine gets pi's error, where it waits
  pi.on("tool_execution_end", async (e: any) => {
    const a = active;
    if (!a || e.parentToolCallId || a.answered.has(e.toolCallId)) return undefined;
    a.answered.add(e.toolCallId);
    const v = await a.run.verdict(e.toolCallId);
    if (v.run) a.run.ran(e.toolCallId, { ok: false, error: textOf(e.result?.content) || "pi did not run the call" });
    save(a);
    return undefined;
  });

  // the engine's stop (a `continue`) or a retry of a reply without calls: one more request
  pi.on("agent_before_settle", async (e: any) => {
    const a = active;
    if (!a) return undefined;
    await giveUp(a);
    const action = await a.run.next();
    save(a);
    if (action.kind !== "request") return undefined;
    const text = HostedRun.contexts(action.request).join("\n\n") || "Continue.";
    return { entries: [...e.entries, { type: "custom_message", customType: "fausth", content: text, display: false }], continue: true };
  });

  pi.on("agent_settled", async () => {
    const a = active;
    if (a) await giveUp(a);
    const end = a?.run.events.find((x) => x.t === "ended") as { reason: string } | undefined;
    if (a && end) report(a, end.reason);
  });

  pi.on("session_shutdown", async () => {
    const a = active;
    if (!a) return;
    await giveUp(a);
    a.run.close();
    await Promise.race([a.run.done.catch(() => null), new Promise((r) => setTimeout(r, 5000))]);
    save(a);
  });
}
