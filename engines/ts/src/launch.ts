// A binding that launches another Fausth run (spec §13.1): the harness it is handed, with its own log and limits.
//
// A handler bound this way takes the harness from its hook's `with` (`with.harness`: the calling file names its
// sub-agent, so all of a system's harnesses are in one resolved document); a tool takes it from its arguments
// (`harness`: an orchestrator's model writes a sub-agent at runtime). The launched run inherits none of the
// caller's hooks and is not narrowed against the caller's harness (unlike `core_spawn`, §10). It is a top-level run
// of its own: one user message, the task the binding makes from its input, and its log is not the caller's.
import { InfraFailure, run, type Host, type LaunchRequest } from "./engine.js";
import { selectHistory, type HistorySelection } from "./conditions.js";
import { fillHostValues, harnessErrors, type Harness } from "./harness.js";
import type { Log } from "./log.js";
import type { Message } from "./render.js";
import type { Json } from "./values.js";

export type Binding = (input: Json) => Promise<unknown>;

/** core_spawn's words (§10). */
const INVALID = "child harness is not valid";

const isObject = (v: unknown): v is { [k: string]: Json } => typeof v === "object" && v !== null && !Array.isArray(v);

/** The harness a binding is handed (§13.1): a hook input's `with.harness`, else a tool's `harness` argument. */
export function handedHarness(input: Json): unknown {
  if (isObject(input) && "event" in input && isObject(input.with)) return input.with.harness;
  return isObject(input) ? input.harness : undefined;
}

/** The text of the run's last top-level assistant entry, "" if none (as `core_spawn` returns it, §10). */
export function finalText(log: Log): string {
  const last = log.entries.findLast((e) => e.type === "assistant" && e.depth === undefined);
  return (last?.text as string | undefined) ?? "";
}

/** A launched run's answer (§13.1): the `result` of the `end` that ended it, else its final text. */
export function finalAnswer(log: Log): Json {
  const end = log.entries.at(-1);
  return end?.type === "run_end" && end.result !== undefined ? (end.result as Json) : finalText(log);
}

/** A host's `launch` (§3.2, §13.1) for a file's tools and handlers with `launch`: each task of the request a run of its
 * harness on `host` (its host values filled first with `values`, when given), starting from the request's `history`;
 * the answers in task order. The runs go one after another (`max_concurrent` is a host's to honour). A run that ends
 * with `infra_failure`, `host_end` or `deferred`, or a harness whose values can't be filled, leaves the launch without
 * an answer: InfraFailure. */
export function launcher(host: Host, options: { values?: Record<string, string>; onLog?: (log: Log) => void } = {}):
  (request: LaunchRequest) => Promise<Json[]> {
  return async (request) => {
    let harness = request.harness as unknown as Harness;
    if (options.values) {
      try {
        harness = fillHostValues(harness, options.values);
      } catch (e) {
        throw new InfraFailure(`${request.id}: ${e instanceof Error ? e.message : String(e)}`);
      }
    }
    const answers: Json[] = [];
    for (const task of request.tasks) {
      const log = await run(harness, oneTask(host, task, options.values, request.history as unknown as Message[] | undefined));
      options.onLog?.(log);
      const reason = log.entries.at(-1)!.reason;
      if (reason === "infra_failure" || reason === "host_end" || reason === "deferred") {
        throw new InfraFailure(`${request.id}: the launched run ended with ${reason}`);
      }
      answers.push(finalAnswer(log));
    }
    return answers;
  };
}

export interface LaunchOptions {
  /** Picks the handed harness; by default `handedHarness`. */
  harness?: (input: Json) => unknown;
  /** The answer from the log of a run that ended with `stop`, `limit` or `harness_end`; by default `{ok: true,
   * result: <its answer>}`, the `result` of the `end` that ended it, else its final text. */
  answer?: (log: Log) => unknown;
  /** Whether the launched run's deployment binds an id; a handed harness that declares another is not valid. */
  binds?: (id: string) => boolean;
  /** Receives every launched run's log, however it ended, for the host to keep. */
  onLog?: (log: Log) => void;
  /** The launching host's values (§2.1): the handed harness is filled with them first. */
  values?: Record<string, string>;
  /** The bound handler's `history` (§13.1): the launched run starts from the hook input's `context`, selected. */
  history?: HistorySelection;
}

/** A binding (input → answer, §3.3) that runs the harness it is handed on `host`, `task(input)` its only user
 * message. A handed harness that isn't valid (§2, §3, §5.1), or declares an id the launched run's deployment doesn't
 * bind, gets `ok: false`, `child harness is not valid`: world feedback for a tool, a failed hook for a handler
 * (§5.4). `host` serves the launched run (its model transport and its own bindings); its `user()` is never asked.
 * A task that isn't a string is an infrastructure failure. A run that ends with `infra_failure` or `host_end`
 * leaves the binding without an answer: InfraFailure, the caller's infrastructure failure (§3.3). */
export function harnessBinding(host: Host, task: (input: Json) => unknown, options: LaunchOptions = {}): Binding {
  const pick = options.harness ?? handedHarness;
  return async (input) => {
    let handed = pick(input);
    if (options.values && handed && typeof handed === "object" && !Array.isArray(handed)) {
      try {
        handed = fillHostValues(handed as Harness, options.values);
      } catch {
        return { ok: false, error: INVALID };
      }
    }
    if (harnessErrors(handed).length > 0 || (options.binds && !declared(handed as Harness).every(options.binds))) {
      return { ok: false, error: INVALID };
    }
    const text = task(input);
    if (typeof text !== "string") throw new InfraFailure("the binding's task is not a string");
    let messages: Message[] | undefined;
    if (options.history) {
      if (!isObject(input) || !Array.isArray(input.context)) throw new InfraFailure("the binding's input has no context for the history");
      messages = selectHistory(input.context as unknown as Message[], options.history);
    }
    const log = await run(handed as Harness, oneTask(host, text, options.values, messages));
    options.onLog?.(log);
    const reason = log.entries.at(-1)!.reason;
    if (reason === "infra_failure" || reason === "host_end" || reason === "deferred") {
      throw new InfraFailure(`the launched run ended with ${reason}`);
    }
    return options.answer ? options.answer(log) : { ok: true, result: finalAnswer(log) };
  };
}

/** The ids a deployment binds for a harness (§13): its tools and handlers, built-ins aside. */
function declared(harness: Harness): string[] {
  return [...Object.keys(harness.tools ?? {}), ...Object.keys(harness.handlers ?? {})].filter((id) => id !== "core_spawn");
}

/** The launched run's host: the task is its only user message; everything else is the given host's (its values when
 * a hook fires, §2.1, else the launching host's values given at launch). */
function oneTask(host: Host, task: string, values?: Record<string, string>, history?: Message[]): Host {
  let pending = true;
  return {
    async user() {
      if (!pending) return null;
      pending = false;
      return task;
    },
    model: (request) => host.model(request),
    call: (id, input) => host.call(id, input),
    interrupts: (step) => host.interrupts(step),
    ...(host.harness && { harness: (step: number) => host.harness!(step) }),
    ...(host.reasons && { reasons: (tool: string, args: Json) => host.reasons!(tool, args) }),
    ...(host.tokens && { tokens: (input: Json) => host.tokens!(input) }),
    ...(host.launch && { launch: (request: LaunchRequest) => host.launch!(request) }),
    ...(history && { history: () => history }),
    ...(host.hostValues ? { hostValues: () => host.hostValues!() } : values && { hostValues: () => values }),
  };
}
