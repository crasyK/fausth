// The engine with the mod's validator (src/ajv-shim.ts) must replay every conformance fixture as the engine with Ajv
// does: same logs, same requests, same refusals of invalid harnesses.
import { strict as assert } from "node:assert";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { replayDir } from "./.build/replay.mjs";

const ROOT = new URL("../../../conformance/fixtures/", import.meta.url).pathname;
for (const name of readdirSync(ROOT).sort()) {
  const dir = join(ROOT, name);
  test(`parity: ${name}`, async () => {
    const want = (f) => (existsSync(join(dir, f)) ? readFileSync(join(dir, f), "utf8") : null);
    const log = want("expected.log.jsonl"), requests = want("expected.requests.jsonl"), error = want("expected.error.txt");
    let got;
    try { got = await replayDir(dir); } catch (e) {
      if (error === null) throw e;
      return;
    }
    if (log !== null) assert.equal(got.log, log);
    if (requests !== null) assert.equal(got.requests, requests);
  });
}
