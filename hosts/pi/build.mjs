// Bundles the extension with the engine into extension/fausth.js (committed: a pi install runs no build). pi supplies
// its own packages to extensions, so they stay external.
import { build } from "esbuild";

await build({
  entryPoints: [new URL("./src/extension.ts", import.meta.url).pathname],
  outfile: new URL("./extension/fausth.js", import.meta.url).pathname,
  bundle: true, format: "esm", platform: "node", target: "node22", logLevel: "warning", legalComments: "none",
  external: ["@earendil-works/*", "typebox"],
  banner: { js: "// Fausth on pi: built from hosts/pi/src/extension.ts and engines/ts (spec §15). Do not edit.\nimport { createRequire as __fausthRequire } from 'node:module';\nconst require = __fausthRequire(import.meta.url);" },
});

// the engine's fixture replay, for the tests (test/.build/replay.mjs)
await build({
  entryPoints: [new URL("../../engines/ts/src/node.ts", import.meta.url).pathname],
  outfile: new URL("./test/.build/replay.mjs", import.meta.url).pathname,
  bundle: true, format: "esm", platform: "node", target: "node22", logLevel: "warning",
  banner: { js: "import { createRequire as __r } from 'node:module';\nconst require = __r(import.meta.url);" },
});
