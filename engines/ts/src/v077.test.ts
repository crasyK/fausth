// 0.7.7: sessions of runs (§13.3), a `post_response` decision's host-run calls (§5.4), the lenient reply check (§14).
// The fixtures `v077-*` show the runs; these are the vectors and the failures a fixture can't show.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { sessionHistory } from "./conditions.js";
import { run, type Host } from "./engine.js";
import type { Harness } from "./harness.js";
import { lenientRead, pythonDumpsText, type Repair } from "./values.js";

const conformance = fileURLToPath(new URL("../../../conformance/", import.meta.url));
type Obj = { [k: string]: unknown };

const lenient = JSON.parse(readFileSync(`${conformance}lenient.json`, "utf8")).cases as
  { name: string; text: string; repairs: Repair[]; read: string | null; output_text?: string }[];
for (const c of lenient) {
  test(`lenient vector: ${c.name}`, () => {
    const raw = lenientRead(c.text, c.repairs);
    assert.equal(raw, c.read);
    if (raw !== null) assert.equal(pythonDumpsText(raw), c.output_text);
  });
}

const sessions = JSON.parse(readFileSync(`${conformance}session.json`, "utf8")).cases as
  { name: string; runs: never; history: never; messages: unknown }[];
for (const c of sessions) {
  test(`session vector: ${c.name}`, () => assert.deepEqual(sessionHistory(c.runs, c.history), c.messages));
}

function host(answers: unknown[], opts: { replies?: unknown[]; session?: unknown; values?: Obj; seen?: (id: string, input: Obj) => unknown } = {}) {
  const replies = [...(opts.replies ?? [{ text: "Done." }])];
  const queue = [...answers];
  const inputs: [string, Obj][] = [];
  let asked = false;
  const h: Obj = {
    user: () => (asked ? null : ((asked = true), "Go.")),
    model: () => replies.shift(),
    call: (id: string, input: Obj) => {
      inputs.push([id, input]);
      return opts.seen ? opts.seen(id, input) : queue.shift();
    },
    interrupts: () => [],
  };
  if (opts.session !== undefined) h.session = () => opts.session;
  if (opts.values !== undefined) h.hostValues = () => opts.values;
  return { host: h as unknown as Host, inputs };
}

const harness = (extra: Obj = {}): Harness => ({
  spec: "harness/0.7.7", name: "h", prompt: "p",
  tools: { act: { description: "Act.", offered: false, input: { type: "object", required: ["a"], properties: { a: { type: "string" } } } } },
  handlers: { reply: {} }, hooks: [{ id: "reply", on: "post_response", run: "reply" }], ...extra,
}) as unknown as Harness;

const entries = async (h: Harness, x: Host) => (await run(h, x)).entries as Obj[];

const wrong: Obj[] = [
  { decision: "allow", call: { tool: "nope", input: { a: "x" } } }, // not a declared tool
  { decision: "allow", call: { tool: "act", input: { a: 1 } } }, // fails the tool's schema
  { decision: "allow", call: [] }, // an empty list
  { decision: "allow", call: { tool: "act", input: { a: "x" }, x: 1 } }, // a member too many
  { decision: "allow", call: { tool: "act", input: { a: "x" } }, render: "yes" },
  { decision: "allow", render: true }, // render without call
  { decision: "modify", calls: [], call: { tool: "act", input: { a: "x" } } },
  { decision: "allow", carry: "notes" }, // carry is a stop decision's
];
for (const [i, result] of wrong.entries()) {
  test(`a wrong call or carry fails the hook (${i})`, async () => {
    const { host: x, inputs } = host([{ ok: true, result }, { ok: true, result: "acted" }]);
    const log = await entries(harness(), x);
    assert.equal(log.find((e) => e.type === "hook")!.decision, "failed");
    assert.equal(log.at(-1)!.reason, "infra_failure");
    assert.deepEqual(inputs.map(([id]) => id), ["reply"]);
  });
}

test("host calls count toward max_tool_calls and are in the view", async () => {
  const h = harness({ limits: { max_tool_calls: 1 } }) as unknown as Obj & { handlers: Obj; hooks: Obj[] };
  h.handlers.look = {};
  h.hooks.push({ id: "look", on: "stop", run: "look" });
  const one = host([{ ok: true, result: { decision: "allow", call: { tool: "act", input: { a: "x" } } } },
    { ok: true, result: "acted" }, { ok: true, result: { decision: "allow" } }]);
  const log = await entries(h as unknown as Harness, one.host);
  assert.deepEqual(one.inputs.at(-1)![1].view, [{ step: 1, tool: "act", args: { a: "x" }, ok: true, result: "acted" }]);
  assert.equal(log.at(-1)!.reason, "stop");
  const two = host([{ ok: true, result: { decision: "allow", call: [{ tool: "act", input: { a: "x" } }, { tool: "act", input: { a: "x" } }] } },
    { ok: true, result: "acted" }]);
  assert.equal((await entries(h as unknown as Harness, two.host)).at(-1)!.reason, "limit");
});

test("a malformed session is an infrastructure failure", async () => {
  for (const bad of [{ id: "", position: 1 }, { id: "s", position: 0 }, { id: "s", position: 1, runs: [{ task: "t" }] },
    { id: "s", position: 1, carry: 3 }, { id: "s", position: 1, x: 1 }, "s"]) {
    const log = await entries(harness(), host([], { session: bad }).host);
    assert.deepEqual(log.map((e) => e.type), ["run_start", "run_end"]);
    assert.equal(log[0]!.session, undefined);
    assert.equal(log.at(-1)!.reason, "infra_failure");
  }
});

test("CARRY fills over the host's values and a bad carry fails", async () => {
  const h = {
    spec: "harness/0.7.7", name: "h", prompt: "p", handlers: { notes: {} },
    hooks: [{ id: "in", on: "user_prompt", run: "core_context", with: { text: "[${CARRY}]" } }, { id: "notes", on: "stop", run: "notes" }],
  } as unknown as Harness;
  const log = await entries(h, host([{ ok: true, result: { decision: "allow", carry: "" } }],
    { session: { id: "s", position: 1 }, values: { CARRY: "the host's" } }).host);
  assert.deepEqual(log[0]!.session, { id: "s", position: 1 }); // an empty carry isn't logged
  assert.equal(log.find((e) => e.hook === "in")!.text, "[]");
  assert.deepEqual(log.at(-1), { seq: log.at(-1)!.seq, type: "run_end", reason: "stop", carry: "" });
  const bad = await entries(h, host([{ ok: true, result: { decision: "allow", carry: ["x"] } }]).host);
  assert.equal(bad.at(-1)!.reason, "infra_failure");
});

test("a session without history in the file logs no history", async () => {
  const runs = [{ task: "t", answer: "a" }];
  const plain = await entries({ spec: "harness/0.7.7", name: "h", prompt: "p" } as unknown as Harness,
    host([], { session: { id: "s", position: 2, runs } }).host);
  assert.ok(!plain.some((e) => e.type === "history"));
  const declared = await entries({ spec: "harness/0.7.7", name: "h", prompt: "p", session: { history: {} } } as unknown as Harness,
    host([], { session: { id: "s", position: 2, runs } }).host);
  assert.deepEqual(declared.find((e) => e.type === "history")!.messages,
    [{ role: "user", text: "t" }, { role: "assistant", text: "a", tool_calls: [] }]);
});

test("reply_check without lenient reads strictly; lenient gives output_text", async () => {
  const h = {
    spec: "harness/0.7.7", name: "h", prompt: "p", handlers: { check: {} },
    hooks: [{ id: "check", on: "post_response", run: "check" }], request: { reply_check: {} },
  } as unknown as Harness;
  const seen: Obj[] = [];
  const watch = (_: string, input: Obj) => {
    const reply = input.reply as Obj;
    seen.push(Object.fromEntries(Object.entries(reply).filter(([k]) => ["output", "invalid_output", "output_text"].includes(k))));
    return { ok: true, result: { decision: "allow" } };
  };
  const fenced = '```json\n{"a": 1}\n```';
  await run(h, host([], { replies: [{ text: fenced }], seen: watch }).host);
  await run({ ...h, request: { reply_check: { lenient: true } } }, host([], { replies: [{ text: fenced }], seen: watch }).host);
  await run(h, host([], { replies: [{ text: '{"b": 2}' }], seen: watch }).host);
  assert.deepEqual(seen, [{ invalid_output: true }, { output: { a: 1 }, output_text: '{"a": 1}' }, { output: { b: 2 } }]);
});
