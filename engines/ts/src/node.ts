// Node-only helpers: reading a fixture directory for the replay host.
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { readHarness } from "./harness.js";
import { replayFiles, type FixtureFiles } from "./replay.js";
import type { Json } from "./values.js";

/** A harness file with its includes resolved (§2): every object that is exactly `{$include: <path>}` is the document
 * at that path, relative to the including file, read as a harness file and resolved the same way. A file that
 * includes itself (directly or through others) or can't be read throws. */
export function readHarnessFile(path: string, seen: string[] = []): Json {
  const full = resolve(path);
  if (seen.includes(full)) throw new Error(`${path} includes itself`);
  const base = dirname(full);
  const walk = (v: Json): Json => {
    if (Array.isArray(v)) return v.map(walk);
    if (v !== null && typeof v === "object") {
      const keys = Object.keys(v);
      if (keys.length === 1 && keys[0] === "$include" && typeof v.$include === "string") {
        return readHarnessFile(join(base, v.$include), [...seen, full]);
      }
      return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, walk(x)]));
    }
    return v;
  };
  return walk(readHarness(readFileSync(full, "utf8")));
}

const NAMES = ["model", "tools", "user", "interrupts", "reloads", "tokens"] as const;

export function readFixture(dir: string): FixtureFiles {
  const files: FixtureFiles = { harness: readFileSync(join(dir, "harness.json"), "utf8") };
  for (const name of NAMES) {
    const path = join(dir, `${name}.jsonl`);
    if (existsSync(path)) files[name] = readFileSync(path, "utf8");
  }
  const values = join(dir, "host_values.json");
  if (existsSync(values)) files.host_values = readFileSync(values, "utf8");
  const history = join(dir, "history.json");
  if (existsSync(history)) files.history = readFileSync(history, "utf8");
  const session = join(dir, "session.json");
  if (existsSync(session)) files.session = readFileSync(session, "utf8");
  for (const [name, file] of [["host_values_steps", "host_values.jsonl"], ["detached", "detached.jsonl"], ["host_text", "host_text.jsonl"]] as const) {
    const path = join(dir, file);
    if (existsSync(path)) files[name] = readFileSync(path, "utf8");
  }
  return files;
}

/** Replay a fixture directory; returns the log and the rendered requests as JSON Lines. */
export function replayDir(dir: string): Promise<{ log: string; requests: string }> {
  return replayFiles(readFixture(dir));
}
