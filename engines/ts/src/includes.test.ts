// 0.7.3 (§2): `$include`, resolved by the file reader; the same cases as the Python and Rust engines'.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { harnessErrors } from "./harness.js";
import { readHarnessFile } from "./node.js";
import { canonical } from "./values.js";

const dir = new URL("../../../conformance/includes/", import.meta.url).pathname;

test("includes resolve relative to the including file, nested", () => {
  assert.equal(canonical(readHarnessFile(`${dir}main.yaml`)), readFileSync(`${dir}main.yaml.expected`, "utf8").trimEnd());
});

test("a file that includes itself, or a missing file, fails", () => {
  assert.throws(() => readHarnessFile(`${dir}cycle-a.yaml`));
  assert.throws(() => readHarnessFile(`${dir}missing.yaml`));
});

test("an $include that isn't a string is an ordinary member", () => {
  assert.notDeepEqual(harnessErrors(readHarnessFile(`${dir}not-a-path.yaml`)), []);
});
