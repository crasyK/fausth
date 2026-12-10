// Conditions on hooks (spec §5.5), the cut of a compaction (§5.6) and a launched run's history (§13.1).
import type { Hook, SessionHistory } from "./harness.js";
import { inScope, type Entry, type Scope } from "./log.js";
import type { Message } from "./render.js";
import { canonical, type Json } from "./values.js";

export type Mark = string;
/** A count's bound: a number, or for `tokens` a share of the host's window less some tokens (§5.5). */
export type Bound = number | { window: number; less?: number };
/** A `tokens` count's `min` or `max` may also be a non-empty list of bounds (§5.5). */
export interface CountCondition { count: string; since?: Mark | Mark[]; min?: Bound | Bound[]; max?: Bound | Bound[] }
export interface CallPredicate { tool?: string | string[]; ok?: boolean; malformed?: boolean; matches?: string }
export interface StreakCondition {
  streak: "calls" | "steps"; where?: CallPredicate; same?: "call" | "result"; since?: Mark | Mark[]; min: number;
}
/** `changed` (§5.5, 0.7.6): a `with` member's filled text against its text at the latest firing of this hook or of
 * the hooks `of` names. */
export interface ChangedCondition { changed: string; of?: string | string[] }
export type Condition = CountCondition | StreakCondition | ChangedCondition;
export interface Cut { tokens?: number; messages?: number; at?: "turn" | "user" | "any" }
export interface HistorySelection { last?: number; reasoning?: boolean; strip?: string; open_result?: string; ack?: string }

/** A call for streaks (§5.5): finished ones carry `seq`, `ok` and the result or error. */
export interface Item {
  tool: string; args: Json; malformed: boolean; finished: boolean; step?: number; seq?: number;
  ok?: boolean; result?: Json; error?: string;
}

/** A hook's `when` as a list (§5.5): one condition or a list of them. */
export function conditions(when: Condition | Condition[] | undefined): Condition[] {
  if (when === undefined) return [];
  return Array.isArray(when) ? when : [when];
}

/** When a condition is checked (§5.5): 0 the log's, 1 `messages`, 2 `tokens`, 3 `changed` (checked between the
 * log's and `messages`, once the hook's `with` is filled). */
export function stage(c: Condition): number {
  if ("changed" in c) return 3;
  return "count" in c && c.count === "messages" ? 1 : "count" in c && c.count === "tokens" ? 2 : 0;
}

export function needsTokens(hook: Hook): boolean {
  return conditions(hook.when).some((c) => "count" in c && c.count === "tokens") || hook.cut?.tokens !== undefined;
}

/** The run's finished calls in the order they finished (§5.3), each with the `seq` of the entry that finished it, its
 * step, the tool it ran as, the arguments it ran with, how it finished and whether its text was malformed. */
export function finishedCalls(entries: readonly Entry[], scope: Scope, resolve: (name: string) => string): Item[] {
  const calls = new Map<string, Item>();
  const out: Item[] = [];
  let step = 0;
  for (const e of entries) {
    if (!inScope(e, scope)) continue;
    if (e.type === "hook" && Array.isArray(e.call)) {
      // A `post_response` decision's host-run calls (§5.4), of the reply's step.
      for (const c of e.call as { call_id: string; tool: string; args: Json }[]) {
        calls.set(c.call_id, { step, tool: resolve(c.tool), args: c.args, malformed: false, finished: false });
      }
      continue;
    }
    if (e.type === "assistant") {
      step = e.step as number;
      for (const c of e.tool_calls as { call_id: string; tool: string; args: Json; malformed?: string }[]) {
        calls.set(c.call_id, { step: e.step as number, tool: resolve(c.tool), args: c.args, malformed: c.malformed !== undefined, finished: false });
      }
    } else if (e.type === "hook" && e.event === "post_response" && e.decision === "modify") {
      for (const c of e.calls as { call_id: string; tool: string }[]) {
        const call = calls.get(c.call_id);
        if (call) call.tool = resolve(c.tool);
      }
    } else if (e.type === "hook" && typeof e.call_id === "string") {
      const call = calls.get(e.call_id);
      if (call && e.decision === "modify") call.args = e.args as Json;
      if (call && e.decision === "deny") out.push({ ...call, seq: e.seq, finished: true, ok: false, error: e.text as string });
    } else if (e.type === "tool_result") {
      const call = calls.get(e.call_id as string);
      if (!call) continue;
      const done = e.ok ? { ok: true, result: e.result as Json } : { ok: false, error: e.error as string };
      out.push({ ...call, seq: e.seq, finished: true, ...done });
    }
  }
  return out;
}

/** The `seq` after which a count or a streak counts (§5.5): the latest of the marks the log has, else 0. */
export function markSeq(entries: readonly Entry[], scope: Scope, hookId: string, since: Mark | Mark[] | undefined): number {
  if (since === undefined) return 0;
  const marks = Array.isArray(since) ? since : [since];
  let best = 0;
  for (const e of entries) {
    if (!inScope(e, scope)) continue;
    for (const m of marks) {
      let hit: boolean;
      if (m === "@turn") hit = e.type === "user";
      else if (m === "@reply") hit = e.type === "assistant";
      else if (m === "@fired") hit = e.type === "hook" && e.hook === hookId && e.decision !== "allow" && e.decision !== "failed";
      else if (m === "@compaction") {
        hit = e.type === "hook" && (e.decision === "replace_context" || (e.decision === "retry" && e.replace_context !== undefined));
      } else hit = e.type === "tool_result" && e.tool === m && e.ok === true;
      if (hit) best = Math.max(best, e.seq);
    }
  }
  return best;
}

/** A log unit's count after the mark (§5.5). */
export function count(c: CountCondition, entries: readonly Entry[], scope: Scope, hookId: string, calls: Item[]): number {
  const after = markSeq(entries, scope, hookId, c.since);
  if (c.count === "calls" || c.count === "failed_calls") {
    return calls.filter((x) => x.seq! > after && (c.count === "calls" || !x.ok)).length;
  }
  let n = 0;
  for (const e of entries) {
    if (e.seq <= after || !inScope(e, scope)) continue;
    if (c.count === "steps" && e.type === "assistant") n++;
    else if (c.count === "replies" && e.type === "assistant" && (e.text !== "" || (e.tool_calls as Json[]).length > 0)) n++;
    else if (c.count === "fired" && e.type === "hook" && e.hook === hookId && e.decision !== "allow" && e.decision !== "failed") n++;
  }
  return n;
}

export function inRange(n: number, c: CountCondition): boolean {
  return (c.min === undefined || n >= (c.min as number)) && (c.max === undefined || n <= (c.max as number));
}

/** A `tokens` count's bounds (§5.5): numbers, `{window, less}` relative to the host's window, or a non-empty list of
 * them; `min` holds at the list's smallest bound, `max` at its largest. A window bound without a positive window drops
 * out of its list, and a bound (or list) left with none doesn't hold. */
export function tokensInRange(counted: { tokens: number; window: number }, c: CountCondition): boolean {
  const bound = (b: Bound): number | null => {
    if (typeof b === "number") return b;
    return counted.window > 0 ? b.window * counted.window - (b.less ?? 0) : null;
  };
  for (const k of ["min", "max"] as const) {
    const given = c[k];
    if (given === undefined) continue;
    const bounds = (Array.isArray(given) ? given : [given]).map(bound).filter((b): b is number => b !== null);
    if (bounds.length === 0) return false;
    if (k === "min" ? counted.tokens < Math.min(...bounds) : counted.tokens > Math.max(...bounds)) return false;
  }
  return true;
}

function resultText(item: Item): string {
  if (!item.ok) return item.error!;
  return typeof item.result === "string" ? item.result : canonical(item.result!);
}

/** A call predicate (§5.5); a call that hasn't run satisfies neither `ok` nor `matches`. */
function satisfies(item: Item, where: CallPredicate): boolean {
  if (where.tool !== undefined && ![where.tool].flat().includes(item.tool)) return false;
  if (where.ok !== undefined && !(item.finished && item.ok === where.ok)) return false;
  if (where.malformed !== undefined && item.malformed !== where.malformed) return false;
  if (where.matches !== undefined && !(item.finished && new RegExp(where.matches, "u").test(resultText(item)))) return false;
  return true;
}

function key(item: Item, same: "call" | "result"): string | null {
  const k: Json[] = [item.tool, canonical(item.args)];
  if (same === "result") {
    if (!item.finished) return null; // never the same by result
    k.push(item.ok!, canonical((item.ok ? item.result : item.error)!));
  }
  return canonical(k);
}

/** The length of the streak that ends with the newest item (§5.5). `pending` are the calls that haven't run (the
 * reply's on `post_response`, the call being checked on `pre_check` and `pre_tool`); `currentStep` the step that is
 * no item yet (on tool events). */
export function streak(
  c: StreakCondition, entries: readonly Entry[], scope: Scope, hookId: string, calls: Item[], pending: Item[],
  currentStep: number | undefined,
): number {
  const after = markSeq(entries, scope, hookId, c.since);
  const done = calls.filter((x) => x.seq! > after);
  let items: Item[][];
  if (c.streak === "calls") items = [...done.map((x) => [x]), ...pending.map((p) => [p])];
  else {
    const steps = new Map<number, Item[]>();
    for (const x of done) {
      if (x.step === currentStep) continue;
      if (!steps.has(x.step!)) steps.set(x.step!, []);
      steps.get(x.step!)!.push(x);
    }
    items = [...steps.keys()].sort((a, b) => a - b).map((s) => steps.get(s)!);
    if (pending.length > 0) items.push(pending);
  }
  if (items.length === 0) return 0;
  const same = c.same;
  const newest = same ? items.at(-1)!.map((x) => key(x, same)) : null;
  let n = 0;
  for (const it of [...items].reverse()) {
    if (c.where !== undefined && !it.every((x) => satisfies(x, c.where!))) break;
    if (same && (newest!.includes(null) || canonical(it.map((x) => key(x, same))) !== canonical(newest!))) break;
    n++;
  }
  return n;
}

/** The hook input's `cut` (§5.6): the first kept message's index in `context`, how many are kept, and where its turn
 * starts when the cut splits one. */
export function cutPoint(cut: Cut, context: Message[], head: number, sizes: number[] | undefined): { [k: string]: Json } {
  const at = cut.at ?? "turn";
  const n = context.length;
  const point = (i: number) => {
    const role = context[i]!.role;
    return at === "turn" ? role !== "tool" : at === "user" ? role === "user" : true;
  };
  const points: number[] = [];
  for (let i = head; i < n; i++) if (point(i)) points.push(i);
  const budget = cut.tokens ?? cut.messages!;
  let index: number;
  if (points.length === 0) index = head;
  else {
    index = points[0]!;
    let acc = 0;
    for (let i = n - 1; i >= head; i--) {
      acc += sizes ? sizes[i - head]! : 1;
      if (acc >= budget) {
        index = points.find((p) => p >= i) ?? points.at(-1)!;
        break;
      }
    }
  }
  const out: { [k: string]: Json } = { index, keep: n - index };
  if (index < n && context[index]!.role !== "user") {
    for (let j = index - 1; j >= head; j--) {
      if (context[j]!.role === "user") {
        out.turn_start = j;
        break;
      }
    }
  }
  return out;
}

/** The messages a launched run starts from (§13.1): the caller's `context` selected by the handler's `history`. */
export function selectHistory(context: Message[], decl: HistorySelection): Message[] {
  let msgs = context.map((m) => ({ ...m }) as Message);
  if (decl.last !== undefined) {
    let i = msgs.length;
    let k = 0;
    while (i > 0 && k < decl.last) {
      if (msgs[i - 1]!.role === "tool") while (i > 0 && msgs[i - 1]!.role === "tool") i--;
      else i--;
      k++;
    }
    msgs = msgs.slice(i);
  }
  if (decl.reasoning === false) {
    msgs = msgs.map((m) => {
      if (m.role !== "assistant") return m;
      const { reasoning: _r, reasoning_opaque: _o, ...rest } = m;
      return rest;
    });
  }
  if (decl.strip !== undefined) {
    const pattern = new RegExp(decl.strip, "gu");
    const kept: Message[] = [];
    for (const original of msgs) {
      if (original.role === "tool") {
        kept.push(original);
        continue;
      }
      const m = { ...original } as Message & { parts?: string[] };
      if (m.parts !== undefined) {
        const parts = m.parts.map((p) => p.replace(pattern, "").trim()).filter((p) => p !== "");
        if (parts.length > 0) {
          m.parts = parts;
          m.text = parts.join("\n\n");
        } else {
          delete m.parts;
          m.text = "";
        }
      } else m.text = m.text.replace(pattern, "").trim();
      if (m.text === "" && !(m.role === "assistant" && m.tool_calls.length > 0)) continue;
      kept.push(m);
    }
    msgs = kept;
  }
  if (msgs.length === 0) return msgs;
  const last = msgs.at(-1)!;
  if (decl.open_result !== undefined && last.role === "assistant" && last.tool_calls.length > 0) {
    for (const c of last.tool_calls) msgs.push({ role: "tool", call_id: c.call_id, tool: c.tool, text: decl.open_result });
  }
  if (decl.ack !== undefined && msgs.at(-1)!.role !== "assistant") msgs.push({ role: "assistant", text: decl.ack, tool_calls: [] });
  return msgs;
}

/** The messages a run starts from, its session's earlier runs (§13.3): the newest `last` runs, each its task as a
 * user message and its answer as an assistant message (those `each` names), with `strip` applied as §13.1's step 3
 * but no message dropped. */
export function sessionHistory(runs: { task: string; answer: string }[], decl: SessionHistory): Message[] {
  const chosen = decl.last !== undefined ? runs.slice(Math.max(0, runs.length - decl.last)) : runs;
  const each = decl.each ?? ["task", "answer"];
  let msgs: Message[] = [];
  for (const r of chosen) {
    if (each.includes("task")) msgs.push({ role: "user", text: r.task });
    if (each.includes("answer")) msgs.push({ role: "assistant", text: r.answer, tool_calls: [] });
  }
  if (decl.strip !== undefined) {
    const pattern = new RegExp(decl.strip, "gu");
    msgs = msgs.map((m) => ({ ...m, text: m.text.replace(pattern, "").trim() }) as Message);
  }
  return msgs;
}

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const only = (m: Record<string, unknown>, allowed: string[]) => Object.keys(m).every((k) => allowed.includes(k));

/** A message of the neutral request (§9), as a launched run's history may hold it. */
export function isMessage(m: unknown): boolean {
  if (!isObject(m) || typeof m.text !== "string") return false;
  if (m.parts !== undefined && !(Array.isArray(m.parts) && m.parts.length > 0 && m.parts.every((p) => typeof p === "string"))) return false;
  if (m.role === "user" || m.role === "developer" || m.role === "system") return only(m, ["role", "text", "parts"]);
  if (m.role === "assistant") {
    return only(m, ["role", "text", "tool_calls", "reasoning", "reasoning_opaque"]) && Array.isArray(m.tool_calls)
      && m.tool_calls.every((c) => isObject(c) && typeof c.call_id === "string" && typeof c.tool === "string" && "args" in c
        && only(c, ["call_id", "tool", "args", "args_text"]))
      && (m.reasoning === undefined || typeof m.reasoning === "string");
  }
  if (m.role === "tool") {
    return only(m, ["role", "text", "call_id", "tool", "ok"]) && typeof m.call_id === "string" && typeof m.tool === "string"
      && (m.ok === undefined || m.ok === false);
  }
  return false;
}
