// The engine as the mod imports it: a hosted run, the harness reader and the log's form. Bundled into
// plugin/hooks/fausth.js by build.mjs, with Ajv replaced by src/ajv-shim.ts.
export { HostedRun, NOT_RUN, type HostedAction, type Verdict } from "../../../engines/ts/src/hosted.js";
export { harnessErrors, readHarness, SPEC, type Harness } from "../../../engines/ts/src/harness.js";
export { canonical, type Json } from "../../../engines/ts/src/values.js";
export type { Entry } from "../../../engines/ts/src/log.js";
export type { ModelResponse } from "../../../engines/ts/src/engine.js";
export type { Request } from "../../../engines/ts/src/render.js";
import { readHarness } from "../../../engines/ts/src/harness.js";
import type { Json } from "../../../engines/ts/src/values.js";

const dirname = (p: string) => (p.includes("/") ? p.slice(0, p.lastIndexOf("/")) || "/" : ".");
const join = (base: string, rel: string) => (rel.startsWith("/") ? rel : `${base}/${rel}`);

/** A harness file with its includes resolved (spec §2), read through the host's `read`. */
export async function readHarnessFile(read: (path: string) => Promise<string>, path: string, seen: string[] = []): Promise<Json> {
  if (seen.includes(path)) throw new Error(`${path} includes itself`);
  const base = dirname(path);
  const walk = async (v: Json): Promise<Json> => {
    if (Array.isArray(v)) return Promise.all(v.map(walk));
    if (v !== null && typeof v === "object") {
      const keys = Object.keys(v);
      if (keys.length === 1 && keys[0] === "$include" && typeof v.$include === "string") {
        return readHarnessFile(read, join(base, v.$include), [...seen, path]);
      }
      const out: { [k: string]: Json } = {};
      for (const [k, x] of Object.entries(v)) out[k] = await walk(x);
      return out;
    }
    return v;
  };
  return walk(readHarness(await read(path)));
}
