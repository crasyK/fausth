// pi headless with the extension, against a scripted model (../../shared/stub.py), one scenario folder per test: the
// hosted run must log what the engine's own run of the same inputs logs, and pi must send exactly the requests the
// engine renders (pi sends the engine's request whole: system prompt, tools with their schemas, every message).
import { strict as assert } from "node:assert";
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { replayDir } from "./.build/replay.mjs";

const here = new URL(".", import.meta.url).pathname;
const jsonl = (path) => readFileSync(path, "utf8").split("\n").filter((l) => l.trim()).map((l) => JSON.parse(l));

/** An Anthropic Messages request in the engine's request form (§9), to compare with what the engine rendered. */
function engineForm(body) {
  const messages = [];
  for (const m of body.messages) {
    const blocks = typeof m.content === "string" ? [{ type: "text", text: m.content }] : m.content;
    if (m.role === "assistant") {
      messages.push({
        role: "assistant",
        text: blocks.filter((b) => b.type === "text").map((b) => b.text).join(""),
        calls: blocks.filter((b) => b.type === "tool_use").map((b) => ({ call_id: b.id, tool: b.name, args: b.input })),
      });
      continue;
    }
    for (const b of blocks) {
      if (b.type === "tool_result") {
        const text = typeof b.content === "string" ? b.content : b.content.map((c) => c.text ?? "").join("");
        messages.push({ role: "tool", call_id: b.tool_use_id, text, error: b.is_error === true });
      } else if (b.type === "text") messages.push({ role: "user", text: b.text });
    }
  }
  return {
    system: (body.system ?? []).map((b) => b.text).join(""),
    tools: (body.tools ?? []).map((t) => ({ name: t.name, description: t.description, input: t.input_schema })),
    messages,
  };
}

/** The name pi sends for a call's tool: a name the providers refuse goes as `invalid-tool` (spec §15, pi). */
const wireName = (name) => (/^[a-zA-Z0-9_-]{1,64}$/.test(name) ? name : "invalid-tool");

/** The engine's rendered request in the same form, as pi carries it. */
function rendered(r) {
  return {
    system: r.system,
    tools: r.tools,
    messages: r.messages.map((m) => m.role === "assistant"
      ? { role: "assistant", text: m.text, calls: m.tool_calls.map((c) => ({ call_id: c.call_id, tool: wireName(c.tool), args: c.args })) }
      : m.role === "tool" ? { role: "tool", call_id: m.call_id, text: m.text, error: m.ok === false }
      : { role: m.role, text: m.text }),
  };
}

/** Runs a scenario; checks that its log replays and that every request pi sent is the engine's. */
async function hosted(name) {
  const out = mkdtempSync(join(tmpdir(), `fausth-pi-${name}-`));
  execFileSync(join(here, "run-pi.sh"), [join(here, name), out], { stdio: "inherit", timeout: 240_000 });
  const stderr = readFileSync(join(out, "stderr.txt"), "utf8");
  // a deployment rejected before the run starts leaves no log
  if (!existsSync(join(out, "fausth.log.jsonl"))) return { stderr, entries: [], sent: jsonl(join(out, "requests.jsonl")).filter((r) => r.main) };
  const log = readFileSync(join(out, "fausth.log.jsonl"), "utf8");
  const entries = log.trim().split("\n").map((l) => JSON.parse(l));
  const replay = await replayDir(join(out, "fixture"));
  assert.equal(replay.log, log);
  // a request the stub failed was retried by pi: it is no request of the engine's
  const main = jsonl(join(out, "requests.jsonl")).filter((r) => r.main);
  const bodies = main.filter((r) => !r.failed).map((r) => r.body);
  const failedBodies = main.filter((r) => r.failed).map((r) => r.body);
  const sent = bodies.map(engineForm);
  const want = replay.requests.split("\n").filter((l) => l.trim()).map((l) => rendered(JSON.parse(l)));
  const failed = entries.at(-1).reason === "infra_failure" ? 1 : 0;
  assert.deepEqual(sent, want.slice(0, want.length - failed));
  return {
    result: readFileSync(join(out, "result.txt"), "utf8").trim(),
    stderr,
    entries, sent, bodies, failedBodies,
    decisions: entries.filter((e) => e.type === "hook").map((e) => `${e.hook}:${e.decision}`),
  };
}

test("hosted on pi: tool hooks, command bindings, the stop gate", async () => {
  const { result, entries, decisions } = await hosted("smoke");
  assert.equal(result, "Delivered.");
  assert.equal(entries.at(-1).reason, "stop");
  assert.deepEqual(decisions, ["guard:deny", "guard:modify", "note:add_context", "short-read:replace", "gate:continue", "gate:allow"]);
});

test("hosted on pi: start contexts, a retry, a post_response end", async () => {
  const { entries, sent, decisions } = await hosted("loop");
  assert.equal(entries.at(-1).reason, "harness_end");
  assert.deepEqual(decisions, ["hello:add_context", "rules:add_context", "check:retry", "check:allow", "check:end"]);
  assert.deepEqual(sent[1], sent[0]);
});

test("hosted on pi: a retry that changes the conversation is carried", async () => {
  const { result, entries, sent, decisions } = await hosted("rewrite");
  assert.equal(result, "Fine.");
  assert.equal(entries.at(-1).reason, "stop");
  assert.deepEqual(decisions, ["hello:add_context", "rules:add_context", "check:retry", "check:allow"]);
  assert.equal(sent.length, 2);
  assert.ok(sent[1].messages.some((m) => m.text.includes("Try again.")));
});

test("hosted on pi: a tool no one provides is rejected before any request", async () => {
  const { stderr, entries, sent } = await hosted("missing");
  assert.match(stderr, /fausth: no command binding and no pi tool for Frobnicate/);
  assert.equal(entries.length, 0);
  assert.equal(sent.length, 0);
});

test("hosted on pi: request parameters in the payload; a post_tool end stops pi before another request", async () => {
  const { entries, sent, stderr, bodies } = await hosted("params");
  assert.equal(entries.at(-1).reason, "harness_end");
  assert.equal(sent.length, 1);
  assert.deepEqual([bodies[0].temperature, bodies[0].top_p, bodies[0].max_tokens], [0.2, 0.9, 500]);
  assert.match(stderr, /fausth: the run ended \(harness_end\)/);
});

test("hosted on pi: a thinking model's signature is kept and goes back with its turn", async () => {
  const { result, entries, decisions, bodies } = await hosted("thinking");
  assert.equal(result, "Listed.");
  assert.equal(entries.at(-1).reason, "stop");
  assert.deepEqual(decisions, ["guard:modify"]);
  const replies = entries.filter((e) => e.type === "assistant");
  assert.deepEqual(replies.map((e) => e.reasoning_opaque), [{ provider: "pi", data: "sig-one-4f2a" }, { provider: "pi", data: "sig-two-9c1e" }]);
  assert.equal(entries.find((e) => e.type === "tool_result").ok, true);
  // the second request carries the first reply's thinking with its signature
  const thinking = bodies[1].messages.flatMap((m) => Array.isArray(m.content) ? m.content : []).filter((b) => b.type === "thinking");
  assert.deepEqual(thinking.map((b) => [b.thinking, b.signature]), [["I list the folder.", "sig-one-4f2a"]]);
});

test("hosted on pi: a failed model request is pi's to retry; the log shows only the reply", async () => {
  const { result, entries, sent, bodies, failedBodies, stderr } = await hosted("flaky");
  assert.equal(result, "Listed.");
  assert.equal(entries.at(-1).reason, "stop");
  assert.equal(entries.find((e) => e.type === "tool_result").ok, true);
  assert.equal(entries.filter((e) => e.type === "assistant").length, 2);
  assert.ok(!JSON.stringify(entries).includes("fail"));
  // a 503, a reset connection, a reset in the middle of the body: each resends the engine's second request
  assert.equal(sent.length, 2);
  assert.equal(failedBodies.length, 3);
  for (const b of failedBodies) assert.deepEqual(b.messages, bodies[1].messages);
  assert.equal((stderr.match(/fausth: pi retries the model request/g) ?? []).length, 3);
});

test("hosted on pi: a request pi gives up on ends the run, and its end names the cause", async () => {
  const { entries, sent, failedBodies, stderr } = await hosted("broken");
  assert.equal(entries.at(-1).reason, "infra_failure");
  assert.equal(sent.length, 0);
  // the first try and pi's 3 retries
  assert.equal(failedBodies.length, 4);
  assert.match(stderr, /fausth: the run ended \(infra_failure: the model request failed: .*503/);
});

test("hosted on pi: a tool name the provider refuses goes back as invalid-tool; the log keeps the model's", async () => {
  const bad = 'Read "a/b.ts"} junk';
  const { result, entries, bodies, failedBodies } = await hosted("badname");
  assert.equal(result, "Sorry.");
  assert.equal(entries.at(-1).reason, "stop");
  assert.equal(failedBodies.length, 0);
  assert.deepEqual(entries.find((e) => e.type === "assistant").tool_calls.map((c) => c.tool), [bad]);
  const res = entries.find((e) => e.type === "tool_result");
  assert.equal(res.ok, false);
  assert.equal(res.tool, bad);
  // the second request: the call under the fixed name, with its id, and its result as the engine rendered it
  const blocks = bodies[1].messages.flatMap((m) => Array.isArray(m.content) ? m.content : []);
  assert.deepEqual(blocks.filter((b) => b.type === "tool_use").map((b) => [b.id, b.name]), [["toolu_61", "invalid-tool"]]);
  const tr = blocks.find((b) => b.type === "tool_result");
  assert.equal(tr.tool_use_id, "toolu_61");
  assert.equal(tr.is_error, true);
});
