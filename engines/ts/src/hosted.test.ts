// A hosted run must log what the engine's own run logs (spec §15): each fixture that a hosted run can carry is driven
// the way a host drives one (the host asks the model, runs the calls the engine lets through, gives the user's
// messages) and its log must equal the fixture's expected log byte for byte.
import { strict as assert } from "node:assert";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { harnessErrors, readHarness, type Harness } from "./harness.js";
import { HostedRun } from "./hosted.js";
import { replayFiles } from "./replay.js";
import { canonical, type Json } from "./values.js";

const ROOT = join(import.meta.dirname, "../../../conformance/fixtures");
/** Files a hosted run has no counterpart of yet: interrupts, reloads, detached runs, token counts, histories, sessions. */
/** Fixtures whose run a host that runs the reply's calls in the model's order can't carry: their `post_response`
 * `modify` reorders the calls (§15). */
const REORDERS = ["v07-post-response-modify"];
const UNHOSTED = ["interrupts.jsonl", "reloads.jsonl", "detached.jsonl", "tokens.jsonl", "history.json", "session.json",
  "host_values.jsonl", "host_text.jsonl"];

type Line = { [k: string]: unknown };
const lines = (path: string): Line[] =>
  existsSync(path) ? readFileSync(path, "utf8").split("\n").filter((l) => l.trim()).map((l) => JSON.parse(l) as Line) : [];

function hostable(dir: string, h: Harness): boolean {
  if (UNHOSTED.some((f) => existsSync(join(dir, f)))) return false;
  const name = dir.split("/").at(-1)!;
  if (name.startsWith("infra-") || REORDERS.includes(name)) return false; // infrastructure failures are the host's own
  const text = canonical(h as unknown as Json);
  if (text.includes('"core_spawn"') || text.includes('"launch"') || h.tool_concurrency === "parallel") return false;
  // a run that ends with an infrastructure failure or a host's end is the host's own business
  const model = lines(join(dir, "model.jsonl"));
  if (model.some((l) => l.end === true || "error" in l) || lines(join(dir, "user.jsonl")).some((l) => l.end === true)) return false;
  return existsSync(join(dir, "expected.log.jsonl"));
}

async function drive(dir: string, harness: Harness): Promise<{ log: string; run: HostedRun }> {
  const model = lines(join(dir, "model.jsonl"));
  const tools = lines(join(dir, "tools.jsonl"));
  const user = lines(join(dir, "user.jsonl"));
  const values = existsSync(join(dir, "host_values.json")) ? JSON.parse(readFileSync(join(dir, "host_values.json"), "utf8")) : undefined;
  const answer = (id: string) => {
    const line = tools.shift();
    if (line === undefined || line.id !== id) throw new Error(`tools.jsonl has no answer for ${id}`);
    const { id: _, ...rest } = line;
    return rest;
  };
  const run = new HostedRun(harness, {
    values: values ? () => values : undefined,
    handler: async (id) => answer(id),
  });
  for (;;) {
    const action = await run.next();
    if (action.kind === "ended") break;
    if (action.kind === "user") {
      const line = user.shift();
      if (line === undefined) run.close();
      else await run.submit(String(line.text));
      continue;
    }
    const line = model.shift();
    if (line === undefined) throw new Error("model.jsonl has no more responses");
    const reaction = await run.respond(line as never);
    if (reaction.kind !== "go") continue;
    // the reply's calls, as the host holds them: the ids of the logged reply
    const reply = [...run.entries].reverse().find((e) => e.type === "assistant" && e.depth === undefined)!;
    for (const call of reply.tool_calls as { call_id: string }[]) {
      const verdict = await run.verdict(call.call_id);
      if (!verdict.run) continue;
      run.ran(call.call_id, answer(verdict.tool) as never);
      await run.shown(call.call_id);
    }
  }
  return { log: (await run.done).text(), run };
}

for (const name of readdirSync(ROOT).sort()) {
  const dir = join(ROOT, name);
  const harness = readHarness(readFileSync(join(dir, "harness.json"), "utf8")) as unknown as Harness;
  if (harnessErrors(harness).length > 0 || !hostable(dir, harness)) continue;
  test(`hosted: ${name}`, async () => {
    const expected = readFileSync(join(dir, "expected.log.jsonl"), "utf8");
    const { log, run } = await drive(dir, harness);
    assert.equal(log, expected);
    // what the run recorded replays to the same log
    assert.equal((await replayFiles(run.fixture())).log, expected);
  });
}

test("hosted: a reordering modify ends the run as an infrastructure failure, without waiting", async () => {
  const dir = join(ROOT, REORDERS[0]!);
  const harness = readHarness(readFileSync(join(dir, "harness.json"), "utf8")) as unknown as Harness;
  const { log } = await drive(dir, harness);
  assert.equal(JSON.parse(log.trim().split("\n").at(-1)!).reason, "infra_failure");
});

test("hosted: a request the host can't carry fails the run, and the recording replays to the same log", async () => {
  const harness = readHarness(JSON.stringify({ spec: "harness/0.7.8", name: "brief", prompt: "Be brief." })) as unknown as Harness;
  const run = new HostedRun(harness);
  assert.equal((await run.next()).kind, "user");
  const action = await run.submit("Hi.");
  assert.equal(action.kind, "request");
  run.fail("hosted: the host can't send this request");
  assert.deepEqual(await run.next(), { kind: "ended", reason: "infra_failure" });
  const log = (await run.done).text();
  assert.equal((await replayFiles(run.fixture())).log, log);
});

test("hosted: an abort while the engine waits for the user ends the run as the host's, and replays", async () => {
  const harness = readHarness(JSON.stringify({ spec: "harness/0.7.8", name: "brief", prompt: "Be brief." })) as unknown as Harness;
  const run = new HostedRun(harness);
  assert.equal((await run.next()).kind, "user");
  run.abort();
  assert.deepEqual(await run.next(), { kind: "ended", reason: "host_end" });
  const log = (await run.done).text();
  assert.equal((await replayFiles(run.fixture())).log, log);
});
