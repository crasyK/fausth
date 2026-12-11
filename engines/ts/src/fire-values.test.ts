// 0.7.2 (§2.1): a hook's `with` strings are filled with the host's values each time the hook fires, which a replay
// fixture (one `host_values.json`) can't show changing.
import { test } from "node:test";
import assert from "node:assert/strict";
import { run, type Host } from "./engine.js";
import type { Harness } from "./harness.js";
import type { Request } from "./render.js";

const harness: Harness = {
  spec: "harness/0.7.8", name: "n", prompt: "p", host_values: ["NOW"],
  tools: { t: { description: "T.", input: { type: "object" } } },
  hooks: [{ id: "clock", on: "pre_request", run: "core_context", with: { text: "It is ${NOW} on ${DATE}.", wrap: false } }],
};

function host(values?: () => Record<string, unknown>): Host & { requests: Request[] } {
  const replies: unknown[] = [{ tool_calls: [{ tool: "t", args: {} }] }, { text: "Done." }];
  const requests: Request[] = [];
  let asked = false;
  return {
    requests,
    async user() { if (asked) return null; asked = true; return "Go."; },
    async model(request) { requests.push(request); return replies.shift(); },
    async call() { return { ok: true, result: "x" }; },
    interrupts: () => [],
    ...(values && { hostValues: values }),
  };
}

test("with strings are filled when the hook fires, with the host's values at that moment", async () => {
  let minute = 0;
  const h = host(() => ({ NOW: `12:0${minute++}`, DATE: "2026-11-29" }));
  const log = await run(harness, h);
  assert.equal(log.entries.at(-1)!.reason, "stop");
  const last = (r: Request) => r.messages.at(-1)!;
  assert.deepEqual(last(h.requests[0]!), { role: "user", text: "It is 12:00 on 2026-11-29." });
  assert.deepEqual(last(h.requests[1]!), { role: "user", text: "It is 12:01 on 2026-11-29." });
  assert.equal(h.requests[1]!.messages.length, 5);
});

test("a host without values can't fill them: an infrastructure failure", async () => {
  const log = await run(harness, host());
  assert.equal(log.entries.at(-1)!.reason, "infra_failure");
});
