// Builds the mod's engine bundle (plugin/hooks/fausth.js) and, for the parity check, the engine's fixture replay with
// the same validator (test/.build/replay.mjs).
import { build } from "esbuild";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

// The harness file's structure check (schema/harness.v0.7.json) as code Ajv writes now, so the mod runs it without
// generating code; the engine's own Ajv options for it (harness.ts).
const require = createRequire(import.meta.url);
const { Ajv2020 } = require("ajv/dist/2020.js");
const standalone = require("ajv/dist/standalone").default;
const schema07 = JSON.parse(readFileSync(new URL("../../schema/harness.v0.7.json", import.meta.url), "utf8"));
const ajv = new Ajv2020({ strict: false, allErrors: true, validateFormats: false, code: { source: true, esm: true } });
mkdirSync(new URL("./src/.gen/", import.meta.url), { recursive: true });
writeFileSync(new URL("./src/.gen/harness-check.js", import.meta.url), standalone(ajv, ajv.compile(schema07)));

const shim = fileURLToPath(new URL("./src/ajv-shim.ts", import.meta.url));
const alias = { name: "ajv-shim", setup(b) { b.onResolve({ filter: /^ajv(\/dist\/2020(\.js)?)?$/ }, () => ({ path: shim })); } };
const common = { bundle: true, format: "esm", plugins: [alias], logLevel: "warning", legalComments: "none" };

await build({ ...common, entryPoints: ["src/fausth.ts"], outfile: "plugin/hooks/fausth.js", platform: "neutral",
  mainFields: ["module", "main"], banner: { js: "// Fausth engine (TypeScript, spec harness/0.7.8) bundled for the Claude Code host. Built by build.mjs; do not edit." } });
await build({ ...common, entryPoints: ["../../engines/ts/src/node.ts"], outfile: "test/.build/replay.mjs", platform: "neutral", mainFields: ["module", "main"], external: ["node:*"] });
