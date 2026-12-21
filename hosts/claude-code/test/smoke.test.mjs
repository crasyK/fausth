// Claude Code headless with the mod, against a scripted model (test/stub.py), one scenario folder per test: the hosted
// run must log what the engine's own run of the same inputs logs, and Claude Code must send the model what the engine
// renders. Skipped where no `claude` is on PATH.
import { strict as assert } from "node:assert";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { replayDir } from "./.build/replay.mjs";

const here = new URL(".", import.meta.url).pathname;
const skip = spawnSync("claude", ["--version"], { encoding: "utf8" }).status === 0 ? false : "no claude on PATH";
const jsonl = (path) => readFileSync(path, "utf8").split("\n").filter((l) => l.trim()).map((l) => JSON.parse(l));

/** The text a tool result carries, as Claude Code sends it. */
const resultText = (block) =>
  typeof block.content === "string" ? block.content : block.content.map((b) => b.text ?? "").join("");

/** The name Claude Code keeps for a call's tool: a name the providers refuse is kept as `invalid-tool` (spec §15). */
const wireName = (name) => (/^[a-zA-Z0-9_-]{1,64}$/.test(name) ? name : "invalid-tool");

/** Runs a scenario; checks that its log replays and that every request Claude Code sent is the engine's. */
async function hosted(name) {
  const out = mkdtempSync(join(tmpdir(), `fausth-cc-${name}-`));
  execFileSync(join(here, "run-claude.sh"), [join(here, name), out], { stdio: "inherit", timeout: 240_000 });
  const result = JSON.parse(readFileSync(join(out, "result.json"), "utf8"));
  const log = readFileSync(join(out, "fausth.log.jsonl"), "utf8");
  const entries = log.trim().split("\n").map((l) => JSON.parse(l));

  // the hosted log is the engine's own run of what the host gave it
  const replay = await replayDir(join(out, "fixture"));
  assert.equal(replay.log, log);

  // what Claude Code sent is what the engine rendered: the system prompt, the tools, every message the engine added
  // a request the provider refused (the stub's `failed`) is no request the engine got a reply to
  const sent = jsonl(join(out, "requests.jsonl")).filter((r) => r.main && !r.failed).map((r) => r.body);
  const rendered = replay.requests.split("\n").filter((l) => l.trim()).map((l) => JSON.parse(l));
  // a request the host could not carry was rendered, and never sent
  const failed = entries.at(-1).reason === "infra_failure" ? 1 : 0;
  assert.equal(sent.length, rendered.length - failed);
  sent.forEach((body, i) => {
    const want = rendered[i];
    assert.equal(body.system.at(-1).text, want.system);
    for (const t of want.tools) assert.ok(body.tools.some((x) => x.name === t.name), `request ${i}: ${t.name} not offered`);
    const results = new Map(body.messages.flatMap((m) => (Array.isArray(m.content) ? m.content : []))
      .filter((b) => b.type === "tool_result").map((b) => [b.tool_use_id, b]));
    const texts = body.messages.flatMap((m) => (typeof m.content === "string" ? [m.content]
      : m.content.filter((b) => b.type === "text").map((b) => b.text)));
    const last = want.messages.map((m) => m.role).lastIndexOf("assistant");
    const calls = new Map(want.messages.flatMap((m) => m.tool_calls ?? []).map((c) => [c.call_id, c.tool]));
    const offered = new Set(body.tools.map((t) => t.name));
    want.messages.forEach((m, j) => {
      if (m.role === "tool") {
        const block = results.get(m.call_id);
        assert.ok(block, `request ${i}: no result for ${m.call_id}`);
        const text = resultText(block);
        // an error result Claude Code wraps in its own tags; a call to a tool it doesn't have it answers itself
        const tool = calls.get(m.call_id);
        const own = !offered.has(tool) && text === `<tool_use_error>Error: No such tool available: ${wireName(tool)}</tool_use_error>`;
        assert.ok(own || text === m.text || text === `<tool_use_error>${m.text}</tool_use_error>`, `request ${i}, ${m.call_id}: ${text}`);
      } else if (m.role === "user" && j > last) {
        assert.ok(texts.some((t) => t.includes(m.text)), `request ${i}: the message "${m.text}" was not sent`);
      }
    });
  });
  return { result, entries, sent, rendered, out, decisions: entries.filter((e) => e.type === "hook").map((e) => `${e.hook}:${e.decision}`) };
}

test("hosted on Claude Code: tool hooks, command bindings, the stop gate", { skip }, async () => {
  const { result, entries, sent, rendered, decisions } = await hosted("smoke");
  assert.equal(result.result, "Delivered.");
  assert.equal(entries.at(-1).reason, "stop");
  assert.deepEqual(decisions, ["guard:deny", "guard:modify", "note:add_context", "short-read:replace", "gate:continue", "gate:allow"]);
  // a command-bound tool is offered as the harness declares it (host tools keep the host's own definitions)
  const deliver = sent[0].tools.find((x) => x.name === "deliver"), declared = rendered[0].tools.find((x) => x.name === "deliver");
  assert.deepEqual([deliver.description, deliver.input_schema], [declared.description, declared.input]);
});

test("hosted on Claude Code: start contexts, a retry, a post_response end", { skip }, async () => {
  const { result, entries, sent, decisions } = await hosted("loop");
  assert.equal(result.result, "BYE now.");
  assert.equal(entries.at(-1).reason, "harness_end");
  assert.deepEqual(decisions, ["hello:add_context", "rules:add_context", "check:retry", "check:allow", "check:end"]);
  // the retry sent the step again as it was
  assert.deepEqual(sent[1].messages, sent[0].messages);
});

test("hosted on Claude Code: a retry that changes the conversation fails the run, unsent", { skip }, async () => {
  const { result, entries, sent } = await hosted("unhosted");
  assert.equal(entries.at(-1).reason, "infra_failure");
  assert.equal(sent.length, 1);
  assert.match(result.result, /^fausth: the run ended \(infra_failure: hosted on Claude Code: a post_response retry/);
});

test("hosted on Claude Code: a tool no one provides is rejected before any request", { skip }, async () => {
  const { result, entries, sent } = await hosted("missing");
  assert.equal(result.result, "Prompt dropped by a hook: fausth: no command binding and no Claude Code tool for Frobnicate");
  assert.equal(entries.at(-1).reason, "host_end");
  assert.equal(sent.length, 0);
});

test("hosted on Claude Code: a request parameter it can't send fails the run, unsent", { skip }, async () => {
  const { result, entries, sent } = await hosted("params");
  assert.equal(entries.at(-1).reason, "infra_failure");
  assert.equal(sent.length, 0);
  assert.match(result.result, /request parameters temperature are not carried on Claude Code/);
});

test("hosted on Claude Code: a tool name the provider refuses is kept as invalid-tool; the log keeps the model's", { skip }, async () => {
  const bad = 'Read "a/b.ts"} junk';
  const { result, entries, sent } = await hosted("badname");
  assert.equal(result.result, "Sorry.");
  assert.equal(entries.at(-1).reason, "stop");
  assert.deepEqual(entries.find((e) => e.type === "assistant").tool_calls.map((c) => c.tool), [bad]);
  assert.equal(entries.find((e) => e.type === "tool_result").tool, bad);
  const blocks = sent[1].messages.flatMap((m) => (Array.isArray(m.content) ? m.content : []));
  assert.deepEqual(blocks.filter((b) => b.type === "tool_use").map((b) => [b.id, b.name]), [["toolu_61", "invalid-tool"]]);
  assert.equal(blocks.find((b) => b.type === "tool_result").tool_use_id, "toolu_61");
});

test("hosted on Claude Code: a request the provider refuses ends the run with infra_failure", { skip }, async () => {
  const { entries, sent, out } = await hosted("refused");
  assert.equal(entries.at(-1).reason, "infra_failure");
  assert.equal(sent.length, 0);
  // the reply is the failure, not an empty answer
  assert.match(entries.find((e) => e.type === "assistant").failure, /^the model request failed/);
  assert.match(readFileSync(join(out, "fixture", "model.jsonl"), "utf8"), /"failure":"the model request failed/);
});
