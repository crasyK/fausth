// The replay host (spec §14): answers a run from a fixture's recorded files. Browser-safe: it
// takes the files' texts; `node.ts` reads them from a directory.
import { HostEnd, InfraFailure, run, type Host, type Interrupt } from "./engine.js";
import { harnessErrors, readHarness, type Harness } from "./harness.js";
import { canonical } from "./values.js";

/** A fixture's input files as text; the recorded ones are optional. */
export interface FixtureFiles {
  harness: string;
  model?: string;
  tools?: string;
  user?: string;
  interrupts?: string;
  reloads?: string;
  /** `host_values.json`: the host's values when a hook fires (§2.1, §14). */
  host_values?: string;
  /** `host_values.jsonl`: `{step, values}`, values that hold from that step on (§2.1 `refresh`, §14). */
  host_values_steps?: string;
  /** `detached.jsonl`: `{step, id, text}`, results of detached runs (§13.2, §14). */
  detached?: string;
  /** `host_text.jsonl`: `{text}`, the host's part of each engine text that asks for one (§8.2, §14). */
  host_text?: string;
  /** `tokens.jsonl`: `{tokens, messages?}`, the host's token counts in order (§5.5, §14). */
  tokens?: string;
  /** `history.json`: the messages a launched run starts from (§13.1, §14). */
  history?: string;
  /** `session.json`: the session the run belongs to (§13.3, §14). */
  session?: string;
}

type Line = { [member: string]: unknown };

const lines = (text = ""): Line[] => text.split("\n").filter((l) => l.trim() !== "").map((l) => JSON.parse(l) as Line);

/** Replay a fixture; returns the log and the rendered requests as JSON Lines. */
export async function replayFiles(files: FixtureFiles): Promise<{ log: string; requests: string }> {
  const harness = readHarness(files.harness);
  const errors = harnessErrors(harness);
  if (errors.length > 0) throw new Error(`invalid harness: ${errors.join("; ")}`);
  const model = lines(files.model);
  const tools = lines(files.tools);
  const user = lines(files.user);
  const pending = lines(files.interrupts);
  const reloads = lines(files.reloads);
  const hostValues = files.host_values === undefined ? {} : (JSON.parse(files.host_values) as Record<string, unknown>);
  const valueSteps = lines(files.host_values_steps);
  const detached = lines(files.detached);
  const hostTexts = lines(files.host_text);
  const counts = lines(files.tokens);
  const history = files.history === undefined ? null : (JSON.parse(files.history) as unknown);
  const session = files.session === undefined ? null : (JSON.parse(files.session) as unknown);
  const requests: string[] = [];
  /** Answers recorded in tools.jsonl, taken in order. */
  const answer = (id: string) => {
    const line = tools.shift();
    if (line === undefined || line.id !== id || line.unreachable === true) {
      throw new InfraFailure(`tools.jsonl has no answer for ${id}`);
    }
    const { id: _, ...rest } = line;
    return rest;
  };
  /** A launched run's answer (§13.1, §14): a line `{id, ok: true, result}`. */
  const runAnswer = (id: string) => {
    const line = answer(id);
    if (line.ok !== true || Object.keys(line).length !== 2 || !("result" in line)) {
      throw new InfraFailure(`the launched run of ${id} has no answer`);
    }
    return line.result;
  };

  const host: Host = {
    async user() {
      const line = user.shift();
      if (line === undefined) return null;
      if (line.end === true) throw new HostEnd("user.jsonl ends the run");
      if (typeof line.text !== "string") throw new InfraFailure("a user.jsonl line has no text");
      return line.text;
    },
    async model(request) {
      requests.push(`${canonical(request)}\n`);
      const line = model.shift();
      if (line === undefined) throw new InfraFailure("model.jsonl has no more responses");
      if (line.end === true) throw new HostEnd("model.jsonl ends the run");
      if ("error" in line) throw new InfraFailure(String(line.error));
      return line;
    },
    async call(id) {
      return answer(id);
    },
    async launch(request) {
      // One line per launched run, in task order (§13.1, §14).
      return request.tasks.map(() => runAnswer(request.id));
    },
    async callParallel(calls) {
      // The calls finish in the order of their lines: each line answers the first call of its id not yet answered; a
      // launch takes one line per run and finishes at its last.
      const out: { index: number; answer: unknown }[] = [];
      const open = calls.map((c, index) => ({ c, index, runs: [] as unknown[] }));
      while (open.length > 0) {
        const line = tools[0];
        const at = line === undefined ? -1 : open.findIndex((o) => o.c.id === line.id);
        if (at < 0) throw new InfraFailure("tools.jsonl has no answer for the parallel calls");
        const o = open[at]!;
        if (!("launch" in o.c)) {
          open.splice(at, 1);
          out.push({ index: o.index, answer: answer(o.c.id) });
          continue;
        }
        o.runs.push(runAnswer(o.c.id));
        if (o.runs.length === o.c.launch.tasks.length) {
          open.splice(at, 1);
          out.push({ index: o.index, answer: o.runs });
        }
      }
      return out;
    },
    detached(step) {
      const due: unknown[] = [];
      for (let i = 0; i < detached.length; ) {
        const line = detached[i]!;
        if ((line.step as number) <= step) {
          const { step: _, ...result } = line;
          due.push(result);
          detached.splice(i, 1);
        } else i += 1;
      }
      return due;
    },
    async waitDetached() {
      return detached.splice(0).map(({ step: _, ...result }) => result);
    },
    tokens() {
      const line = counts.shift();
      if (line === undefined) throw new InfraFailure("tokens.jsonl has no more counts");
      return line;
    },
    history() {
      return history;
    },
    session() {
      return session;
    },
    hostText() {
      // The next line's text; none when the file has no more lines (the engine writes "").
      const line = hostTexts.shift();
      if (line === undefined) return null;
      if (typeof line.text !== "string") throw new InfraFailure("a host_text.jsonl line has no text");
      return line.text;
    },
    interrupts(step) {
      const due: Interrupt[] = [];
      for (let i = 0; i < pending.length; ) {
        const line = pending[i]!;
        if ((line.step as number) <= step) {
          due.push({ source: line.source as string, text: line.text as string });
          pending.splice(i, 1);
        } else i += 1;
      }
      return due;
    },
    hostValues() {
      // The values from host_values.json, then those of every host_values.jsonl line whose step has come.
      const now = { ...hostValues };
      for (const line of valueSteps) if ((line.step as number) <= requests.length) Object.assign(now, line.values);
      return now;
    },
    harness(step) {
      const line = reloads[0];
      if (line === undefined || (line.step as number) > step) return null;
      reloads.shift();
      return line.harness;
    },
  };
  const log = await run(harness as unknown as Harness, host);
  return { log: log.text(), requests: requests.join("") };
}
