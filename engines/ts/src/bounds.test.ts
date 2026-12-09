// A `tokens` count's bounds (§5.5): numbers, window bounds and lists of them, with and without the host's window.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { tokensInRange, type CountCondition } from "./conditions.js";

interface Vector { name: string; condition: CountCondition; counted: { tokens: number; window?: number }; holds: boolean }
const { vectors } = JSON.parse(readFileSync(new URL("../../../conformance/bounds.json", import.meta.url), "utf8")) as { vectors: Vector[] };

for (const v of vectors) {
  test(`bounds: ${v.name}`, () => {
    assert.equal(tokensInRange({ tokens: v.counted.tokens, window: v.counted.window ?? 0 }, v.condition), v.holds);
  });
}
