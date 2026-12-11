// 0.7.8: deferred calls and their resume (§5.4, §8, §13.3), the launch family (§3.2, §13.1), `end` with a `result`,
// `tool_order: activation` (§9). The fixtures `v078-*` show the runs; these are the failures a fixture can't show.
import { test } from "node:test";
import assert from "node:assert/strict";
import { run, type Host, type LaunchRequest } from "./engine.js";
import { harnessErrors, type Harness } from "./harness.js";
import { finalAnswer, launcher } from "./launch.js";
import type { Log } from "./log.js";
import { conversation, type Request } from "./render.js";
import { readHarnessFile } from "./node.js";
import { fileURLToPath } from "node:url";

const S = "harness/0.7.8";
type Obj = { [k: string]: unknown };

class TestHost {
  answers: unknown[];
  replies: unknown[];
  users: string[];
  requests: Request[] = [];
  launches: LaunchRequest[] = [];
  session?: () => unknown;
  launch?: (r: LaunchRequest) => Promise<unknown>;
  constructor(answers: unknown[] = [], replies?: unknown[], opts: { session?: unknown; launch?: (r: LaunchRequest) => unknown; user?: string[] } = {}) {
    this.answers = [...answers];
    this.replies = [...(replies ?? [{ text: "Done." }])];
    this.users = [...(opts.user ?? ["Go."])];
    if (opts.session !== undefined) this.session = () => opts.session;
    if (opts.launch !== undefined) {
      const f = opts.launch;
      this.launch = async (r) => {
        this.launches.push(r);
        return f(r);
      };
    }
  }
  async user() {
    return this.users.shift() ?? null;
  }
  async model(request: Request) {
    this.requests.push(request);
    return this.replies.shift();
  }
  async call() {
    return this.answers.shift();
  }
  interrupts() {
    return [];
  }
}
const h = (t: TestHost) => t as unknown as Host;

const TOOLS = { send: { description: "Send.", input: { type: "object" } }, read: { description: "Read.", input: { type: "object" } } };
const harness = (extra: Obj = {}): Harness => ({ spec: S, name: "h", prompt: "p", tools: { ...TOOLS }, ...extra }) as unknown as Harness;
const reply = (...calls: string[]) => ({ tool_calls: calls.map((t, i) => ({ tool: t, args: {}, call_id: `call_${i}` })) });
const end = (log: Log) => log.entries.at(-1)!;
const SUB = { spec: S, name: "x", prompt: "x" };

test("a deferring run hands its conversation to the resumed run", async () => {
  const hh = harness({ hooks: [{ id: "ask", on: "pre_tool", match: "send", run: "core_defer" }] });
  const log = await run(hh, h(new TestHost([{ ok: true, result: "inbox" }], [reply("read", "send")])));
  assert.deepEqual(end(log), { seq: 7, type: "run_end", reason: "deferred", deferred: ["call_1"] });
  const conv = conversation(hh, log.entries);
  assert.deepEqual(conv.map((m) => m.role), ["user", "assistant", "tool"]);
  const resumed = new TestHost([], [{ text: "Sent." }], {
    user: [], session: { id: "s", position: 2, resume: { conversation: conv, answers: [{ call_id: "call_1", ok: true, result: "ok" }] } },
  });
  const log2 = await run(hh, h(resumed));
  assert.deepEqual(log2.entries.map((e) => e.type), ["run_start", "system", "resume", "tool_result", "assistant", "run_end"]);
  assert.deepEqual(resumed.requests[0]!.messages.at(-1), { role: "tool", call_id: "call_1", tool: "send", text: "ok" });
});

test("every deferred call needs one answer", async () => {
  const conv = [{ role: "user", text: "Go." }, {
    role: "assistant", text: "", tool_calls: [{ call_id: "a", tool: "send", args: {} }, { call_id: "b", tool: "send", args: {} }],
  }];
  for (const answers of [
    [{ call_id: "a", expired: true }],
    [{ call_id: "a", expired: true }, { call_id: "a", expired: true }],
    [{ call_id: "a", expired: true }, { call_id: "b", expired: true }, { call_id: "c", expired: true }],
  ]) {
    const log = await run(harness(), h(new TestHost([], undefined, { session: { id: "s", position: 2, resume: { conversation: conv, answers } } })));
    assert.equal(end(log).reason, "infra_failure");
  }
  for (const resume of [
    { conversation: conv, answers: [{ call_id: "a", ok: true }] },
    { conversation: [{ role: "nobody" }], answers: [] }, { conversation: conv },
  ]) {
    const log = await run(harness(), h(new TestHost([], undefined, { session: { id: "s", position: 2, resume } })));
    assert.deepEqual(log.entries.map((e) => e.type), ["run_start", "run_end"]);
    assert.equal(end(log).reason, "infra_failure");
  }
});

test("a conversation without an open call is no resume", async () => {
  const conv = [{ role: "user", text: "Go." }, { role: "assistant", text: "Done.", tool_calls: [] }];
  const log = await run(harness(), h(new TestHost([], undefined, { session: { id: "s", position: 2, resume: { conversation: conv, answers: [] } } })));
  assert.equal(end(log).reason, "infra_failure");
});

test("a child run does not defer", async () => {
  const child = { spec: S, name: "c", prompt: "c", tools: { send: TOOLS.send } };
  const spawn = { tool: "core_spawn", args: { harness: child, task: "t" }, call_id: "s" };
  let log = await run(
    harness({ tools: { ...TOOLS, core_spawn: {} }, hooks: [{ id: "ask", on: "pre_tool", match: "send", run: "core_defer" }] }),
    h(new TestHost([], [{ tool_calls: [spawn] }, reply("send")])),
  );
  assert.ok(log.entries.some((e) => e.decision === "failed"));
  assert.equal(end(log).reason, "infra_failure");
  log = await run(harness({ tools: { ...TOOLS, core_spawn: {} } }), h(new TestHost([{ deferred: true }], [{ tool_calls: [spawn] }, reply("send")])));
  assert.equal(end(log).reason, "infra_failure");
});

test("a handler does not answer deferred and a host-run call is not deferred", async () => {
  let log = await run(harness({ handlers: { g: {} }, hooks: [{ id: "g", on: "pre_tool", match: "send", run: "g" }] }),
    h(new TestHost([{ deferred: true }], [reply("send")])));
  assert.equal(end(log).reason, "infra_failure");
  log = await run(harness({ handlers: { g: {} }, hooks: [{ id: "g", on: "post_response", run: "g" }] }),
    h(new TestHost([{ ok: true, result: { decision: "allow", call: { tool: "read", input: {} } } }, { deferred: true }])));
  assert.equal(end(log).reason, "infra_failure");
});

test("defer only on pre_tool", async () => {
  const log = await run(harness({ handlers: { g: {} }, hooks: [{ id: "g", on: "post_tool", match: "send", run: "g" }] }),
    h(new TestHost([{ ok: true, result: "x" }, { ok: true, result: { decision: "defer" } }], [reply("send")])));
  assert.equal(end(log).reason, "infra_failure");
});

test("a launch needs a host that launches", async () => {
  const log = await run(harness({ tools: { r: { description: "R.", input: { type: "object" }, launch: SUB } } }), h(new TestHost([], [reply("r")])));
  assert.equal(end(log).reason, "infra_failure");
});

test("a task path that leads nowhere and each that is no list", async () => {
  for (const decl of [{ task: "topic" }, { each: "items", join: "collect" }]) {
    const hh = harness({ tools: { r: { description: "R.", input: { type: "object" }, launch: SUB, ...decl } } });
    const log = await run(hh, h(new TestHost([], [{ tool_calls: [{ tool: "r", args: { items: "no" }, call_id: "c" }] }], { launch: () => ["x"] })));
    assert.equal(end(log).reason, "infra_failure");
  }
});

test("a launch answer of the wrong length fails a handler hook", async () => {
  const hh = harness({
    handlers: { v: { launch: SUB, each: "call.args.to", join: "all_allow" } },
    hooks: [{ id: "v", on: "pre_tool", match: "send", run: "v", on_failure: "skip" }],
  });
  const log = await run(hh, h(new TestHost([{ ok: true, result: "sent" }],
    [{ tool_calls: [{ tool: "send", args: { to: [1, 2] }, call_id: "c" }] }, { text: "Done." }], { launch: () => ["only one"] })));
  assert.deepEqual(log.entries.filter((e) => e.type === "hook").map((e) => e.decision), ["failed"]);
  assert.ok(log.entries.some((e) => e.type === "tool_result" && e.ok));
});

test("votes over no items allow, and tasks are strings or canonical JSON", async () => {
  const hh = harness({
    handlers: { v: { launch: SUB, each: "call.args.to", join: "majority" } },
    hooks: [{ id: "v", on: "pre_tool", match: "send", run: "v" }],
  });
  let t = new TestHost([{ ok: true, result: "sent" }], [{ tool_calls: [{ tool: "send", args: { to: [] }, call_id: "c" }] }, { text: "Done." }], { launch: () => [] });
  const log = await run(hh, h(t));
  assert.deepEqual(t.launches, []);
  assert.deepEqual(log.entries.filter((e) => e.type === "hook").map((e) => e.decision), ["allow"]);
  t = new TestHost([{ ok: true, result: "sent" }],
    [{ tool_calls: [{ tool: "send", args: { to: ["a", { z: 1, a: [2] }] }, call_id: "c" }] }, { text: "Done." }],
    { launch: (r) => r.tasks.map(() => "ok") });
  await run(hh, h(t));
  assert.deepEqual(t.launches[0]!.tasks, ["a", '{"a":[2],"z":1}']);
});

test("a judge decides a hook", async () => {
  const judge = { spec: S, name: "j", prompt: "j" };
  const hh = harness({
    handlers: { v: { launch: SUB, each: "call.args.to", join: { launch: judge } } },
    hooks: [{ id: "v", on: "pre_tool", match: "send", run: "v" }],
  });
  const answers = [["yes", { decision: "allow" }], [{ decision: "deny", text: "judged no" }]];
  const t = new TestHost([], [{ tool_calls: [{ tool: "send", args: { to: ["a", "b"] }, call_id: "c" }] }, { text: "Done." }],
    { launch: () => answers.shift() });
  const log = await run(hh, h(t));
  assert.deepEqual(t.launches[1]!.tasks, ['["yes",{"decision":"allow"}]']);
  assert.deepEqual(t.launches[1]!.harness, judge);
  assert.deepEqual(log.entries.filter((e) => e.type === "hook").map((e) => e.text), ["judged no"]);
});

test("end with a result is the answer of a launched run", async () => {
  const sub = { ...SUB, handlers: { f: {} }, hooks: [{ id: "f", on: "stop", run: "f" }] };
  const launch = launcher(h(new TestHost([{ ok: true, result: { decision: "end", result: { n: 1 } } }], [{ text: "last words" }])));
  assert.deepEqual(await launch({ id: "r", harness: sub, tasks: ["t"] }), [{ n: 1 }]);
  const log = await run(sub as unknown as Harness, h(new TestHost([{ ok: true, result: { decision: "end" } }], [{ text: "last words" }])));
  assert.equal(finalAnswer(log), "last words");
  assert.equal(end(log).result, undefined);
});

test("a result is logged only when the end ends the run", async () => {
  const hh = harness({ handlers: { f: {} }, hooks: [{ id: "f", on: "stop", run: "f" }] });
  const log = await run(hh, h(new TestHost([{ ok: true, result: { decision: "end", text: "why", result: "answer" } }])));
  assert.deepEqual(end(log), { seq: 6, type: "run_end", reason: "harness_end", result: "answer" });
  for (const bad of [{ decision: "end", result: NaN }, { decision: "end", result: 1, other: 2 }]) {
    const l = await run(hh, h(new TestHost([{ ok: true, result: bad }])));
    assert.equal(end(l).reason, "infra_failure");
  }
});

test("tool_order activation after a reload starts again", async () => {
  const hh = harness({
    tool_order: "activation", host_values: [{ name: "ON", refresh: "request" }],
    tools: { a: { description: "A.", input: { type: "object" }, offered: "${ON}" }, b: { description: "B.", input: { type: "object" } } },
  });
  const values = [{ ON: "" }, { ON: "1" }];
  const t = new TestHost([{ ok: true, result: "x" }, { ok: true, result: "x" }], [reply("b"), reply("b"), { text: "Done." }]);
  const host = Object.assign(t, {
    hostValues: () => values[Math.min(t.requests.length, values.length - 1)],
    harness: (step: number) => (step === 2 ? { ...hh, name: "again" } : null),
  });
  await run(hh, h(host));
  assert.deepEqual(t.requests.map((r) => r.tools.map((x) => x.name)), [["b"], ["b", "a"], ["a", "b"]]);
});

test("the v078 harness files check", () => {
  assert.ok(harnessErrors(harness({
    handlers: { h: { launch: SUB, history: { last: 1 } } }, hooks: [{ id: "h", on: "user_prompt", run: "h" }],
  })).length > 0);
  assert.deepEqual(harnessErrors(harness({ hooks: [{ id: "e", on: "stop", run: "core_end" }] })), []);
});

test("the inbox example checks", () => {
  const inbox = readHarnessFile(fileURLToPath(new URL("../../../examples/inbox/harness.yaml", import.meta.url)));
  assert.deepEqual(harnessErrors(inbox), []);
});
