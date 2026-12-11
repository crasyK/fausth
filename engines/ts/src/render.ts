// Rendering (spec §9): the provider-neutral request, a function of the harness and the log.
import { fill, fillFrom, isLive, resolveTool, shownTool, toolIds, type Harness, type RequestParams } from "./harness.js";
import { TOP, inScope, type Entry, type Scope } from "./log.js";
import { canonical, type Json } from "./values.js";

/** A tool call as the request carries it (§9): `args_text` only when it isn't the canonical form of `args` (§9.4). */
export type ToolCall = { call_id: string; tool: string; args: Json; args_text?: string };
/** A tool call as the log holds it (§7): also `malformed`, the model's text when it wasn't JSON. */
export type LoggedCall = ToolCall & { malformed?: string };
export type Message =
  | { role: "user" | "system" | "developer"; text: string; parts?: string[] }
  | { role: "assistant"; text: string; tool_calls: ToolCall[]; reasoning?: string; reasoning_opaque?: Json }
  | { role: "tool"; call_id: string; tool: string; text: string; ok?: false };
export interface Request {
  system: string;
  tools: { name: string; description: string; input: Json }[];
  messages: Message[];
  /** The request parameters (§9.5) other than `tools`, when there are any. */
  params?: Omit<RequestParams, "tools">;
}

/** The wrapper of a hook decision (§9.2). */
export function hookWrapper(event: string, id: string, decision: string, text: string): string {
  return `<hook event="${event}" id="${id}" decision="${decision}">${text.replaceAll("</hook>", "&lt;/hook>")}</hook>`;
}

/** The wrapper of a delivered interrupt (§9.2). */
export function interruptWrapper(source: string, text: string): string {
  return `<interrupt source="${source}">${text.replaceAll("</interrupt>", "&lt;/interrupt>")}</interrupt>`;
}

/** What the model sees of a tool result (§9.3); a failed one through the harness's `tool_error` text, if any (§8.2). */
export function resultText(ok: boolean, value: Json, toolError?: string): string {
  if (!ok) return toolError === undefined ? canonical({ error: value }) : fill(toolError, { error: value as string });
  return typeof value === "string" ? value : canonical(value);
}

/** The argument text of a call (§9.4): its `args_text`, else the canonical form of its `args`. */
export function argsText(call: ToolCall): string {
  return call.args_text ?? canonical(call.args);
}

/** A call's tool message while its log entries are read (§9.3). */
interface Slot {
  call_id: string;
  tool: string;
  modifies: string[];
  result?: string;
  denied?: string;
  replaced?: string;
  contexts: string[];
  ok: boolean;
  /** The assistant item of its reply (null for a resumed call, §13.3), and whether it has finished (its result or deny
   * logged). */
  reply: AssistantItem | null;
  finished: boolean;
}
type Transient = "request" | "until_tool";
/** How a message is placed (§5.4, §9.3). `kept`: a message a `replace_context` kept, which stays as it was (it never
 * merges into the message before it). `alone`: a message of its own, which merges with neither neighbour. `join`: it
 * joins the message before it ("parts" or a separator); `lead`: it leads the message after it. `transient`: it leaves
 * the conversation after the next request, or once a call of a declared tool has run. */
type Flags = { kept?: boolean; alone?: boolean; join?: string; lead?: boolean; before?: boolean; transient?: Transient };
type UserRole = "user" | "system" | "developer";
type AssistantItem = {
  role: "assistant"; text: string; tool_calls: ToolCall[]; reasoning?: string; reasoning_opaque?: Json;
  /** Calls a `post_response` `modify` made transient, and whether all of them are. */
  transientCalls?: Map<string, Transient>;
} & Flags;
type ToolItem = { role: "tool"; slot: Slot } & Flags;
type Item = ({ role: UserRole; text: string; parts?: string[]; hooks?: (string | undefined)[] }
  | AssistantItem
  | ToolItem
  | { role: "tool"; call_id: string; tool: string; text: string; ok?: false }) & Flags;
type Built = Message & Flags & { transientCalls?: Map<string, Transient> };

const joined = (parts: string[]) => parts.map((p) => `\n\n${p}`).join("");
const isUserRole = (role: string): role is UserRole => role === "user" || role === "system" || role === "developer";

/** A text added to a message: a new part, or after a separator (into its last part). */
function append(m: { text: string; parts?: string[] }, text: string, join: string): void {
  if (join === "parts") {
    m.parts = [...(m.parts ?? [m.text]), text];
    m.text = m.parts.join("\n\n");
  } else if (m.parts) {
    m.parts = [...m.parts.slice(0, -1), m.parts.at(-1)! + join + text];
    m.text = m.parts.join("\n\n");
  } else m.text += join + text;
}

/** Texts that lead a message: its first parts (each part of a leading message one of them), or before it with a
 * separator. */
function prepend(m: { text: string; parts?: string[] }, leading: { text: string; parts?: string[]; join: string }[]): void {
  for (const l of [...leading].reverse()) {
    if (l.join === "parts") {
      m.parts = [...(l.parts ?? [l.text]), ...(m.parts ?? [m.text])];
      m.text = m.parts.join("\n\n");
    } else if (m.parts) {
      m.parts = [l.text + l.join + m.parts[0]!, ...m.parts.slice(1)];
      m.text = m.parts.join("\n\n");
    } else m.text = l.text + l.join + m.text;
  }
}

/** The messages the items make (§9.3): tool messages built, user contributions in a row merged, joined and leading
 * texts placed. */
function messagesOf(items: Item[]): Built[] {
  const messages: Built[] = [];
  let leading: Built[] = [];
  for (const item of items) {
    let message: Built;
    if (item.role === "tool" && "slot" in item) {
      const s = item.slot;
      const body = s.denied ?? s.replaced ?? s.result;
      if (body === undefined) continue; // the call never finished
      message = {
        role: "tool", call_id: s.call_id, tool: s.tool, text: s.modifies.map((m) => `${m}\n`).join("") + body + joined(s.contexts),
        ...(!s.ok && { ok: false as const }), ...(item.transient && { transient: item.transient }),
      };
    } else {
      message = { ...item } as Built;
      if ("parts" in message && message.parts) message.parts = [...message.parts];
      if (message.role === "assistant") message.tool_calls = message.tool_calls.map((c) => ({ ...c }));
    }
    if (message.lead) {
      leading.push(message);
      continue;
    }
    if (leading.length > 0) {
      if (isUserRole(message.role) && leading.every((l) => l.role === message.role)) {
        prepend(message as { text: string; parts?: string[] }, leading.map((l) => ({
          text: l.text, ...("parts" in l && l.parts && { parts: l.parts }), join: l.join ?? "parts",
        })));
      } else messages.push(...leading.map(({ lead: _, ...l }) => l as Built));
      leading = [];
    }
    const last = messages.at(-1);
    if (message.join !== undefined && last && isUserRole(message.role) && last.role === message.role) {
      append(last as { text: string; parts?: string[] }, message.text, message.join);
      continue;
    }
    if (message.role === "user" && last?.role === "user" && !message.kept && !message.alone && !last.alone && message.join === undefined) {
      append(last, message.text, "\n\n");
    } else messages.push(message);
  }
  messages.push(...leading.map(({ lead: _, ...l }) => l as Built));
  return messages;
}

/** The items after a `replace_context`: one user message, then the newest `keep` messages as they were (§9.3). */
function replaced(items: Item[], text: string, keep: number, base?: Built[]): Item[] {
  const kept = keep > 0 ? (base ?? messagesOf(items)).slice(-keep).map((m) => ({ ...m, kept: true }) as Item) : [];
  return [{ role: "user", text }, ...kept];
}

/** A context message (§9): from a `session_start` `add_context` with `message`; `hooks`, the hook of each part. */
type ContextMessage = { role: UserRole | "assistant"; text: string; parts?: string[]; group?: string; lead?: boolean; hooks: string[] };

/** An item of a `replace_context` `messages` list (§5.4). */
export type ListItem = { keep: number } | { context: string }
  | { role: "user" | "assistant" | "developer" | "system"; text: string; join?: string; lead?: boolean; transient?: Transient };

/** A context message as an item. */
const contextItem = (m: ContextMessage): Item => ({
  role: m.role, text: m.text, ...(m.parts && { parts: [...m.parts] }), hooks: [...m.hooks],
  // an assistant context message has no calls (§5.4)
  ...(m.role === "assistant" && { tool_calls: [] }),
  ...(m.lead ? { lead: true } : { alone: true }),
}) as Item;

/** A `replace_context` (also one inside a `retry`) applied to the items (§5.4, §9.3). */
type Replacement = { text?: string; keep?: number; wrap?: boolean; messages?: ListItem[]; system?: string };

/** The values the run's `values` entries have given so far (§2.1, §7): the latest of each name. */
export function valuesOf(entries: readonly Entry[], scope: Scope): Record<string, string> {
  const values: Record<string, string> = {};
  for (const e of entries) if (e.type === "values" && inScope(e, scope)) Object.assign(values, e.values);
  return values;
}

/** A live text filled with the run's values (§2.1); a text that isn't live stays as it is. */
function live(harness: Harness, text: string, values: Record<string, string>): string {
  if (!isLive(harness, text)) return text;
  try {
    return fillFrom(text, values);
  } catch {
    return text;
  }
}

export function render(harness: Harness, entries: readonly Entry[], scope: Scope): Request {
  return renderParts(harness, entries, scope).request;
}

/** The request (§9), how many of its first messages are the context messages (§9.3), and their groups. */
export function renderParts(
  harness: Harness, entries: readonly Entry[], scope: Scope,
): { request: Request; head: number; groups: string[] } {
  const toolError = harness.texts?.tool_error;
  const values = valuesOf(entries, scope);
  let system = "";
  /** Whether `system` is the `system` entry's, whose prompt is filled with the run's values (§2.1). */
  let fromEntry = false;
  let items: Item[] = [];
  /** The context messages (§9.3): those of the latest `session_start` chain; `pending` collects the next chain's. */
  let head: ContextMessage[] = [];
  let pending: ContextMessage[] = [];
  const groups = new Map<string, ContextMessage>();
  const slots = new Map<string, Slot>();
  /** A call as the request shows it, and the model's arguments and text (for `shown: model`, §5.4). */
  const calls = new Map<string, { call: ToolCall; model: { args: Json; args_text?: string } }>();
  /** The last assistant item and its tool items, for `post_response` (§5.4). */
  let reply: { item: AssistantItem; tools: ToolItem[] } | undefined;
  let userContexts: Item[] = [];
  let interruptContexts: string[] = [];
  /** Rewritten tool messages by call id (§5.4 `rewrite`), and those for the next request only. */
  const rewritten = new Map<string, string>();
  let rewrittenOnce = new Map<string, string>();
  /** Request parameters (§9.5): the file's, the sticky ones, those for the next request only. */
  let sticky: RequestParams = {};
  let once: RequestParams = {};

  /** The context messages in front now (§9.3): those without `lead`, then the leading ones unless the conversation's
   * first message takes them as its first parts (`taken`). */
  const front = (): { messages: Built[]; leading: Item[]; taken: boolean } => {
    const kept = head.map(contextItem);
    const leading = kept.filter((m) => m.lead);
    const first = messagesOf(items)[0];
    const taken = leading.length > 0 && first !== undefined && isUserRole(first.role) && leading.every((l) => l.role === first.role);
    const own = taken ? [] : leading.map((l) => ({ ...l, lead: false, alone: true }));
    return { messages: messagesOf([...kept.filter((m) => !m.lead), ...own]), leading, taken };
  };
  const listed = (list: ListItem[], base?: Built[]): Item[] => {
    const n = front().messages.length;
    const conversation = base ?? messagesOf(items);
    return list.flatMap((m): Item[] => {
      if ("keep" in m) return [{ ...conversation[m.keep - n]!, kept: true } as Item];
      if ("context" in m) {
        // The group's context messages leave the front and stand here (§5.4).
        const moved = head.filter((c) => c.group === m.context);
        head = head.filter((c) => c.group !== m.context);
        return moved.map((c) => ({ ...contextItem(c), kept: true }));
      }
      const flags: Flags = {
        ...(m.join !== undefined && { join: m.join }), ...(m.lead && { lead: true }), ...(m.transient && { transient: m.transient }),
      };
      if (m.role === "assistant") return [{ role: "assistant", text: m.text, tool_calls: [], ...flags }];
      return [{ role: m.role, text: m.text, alone: true, ...flags }];
    });
  };
  /** The conversation a reply answered, when messages left it at the reply's `assistant` entry (`transient`): a
   * `retry`'s `replace_context` indexes that request's context (§5.4). */
  let answered: Built[] | undefined;
  const apply = (rc: Replacement, wrapper: () => string, base?: Built[]) => {
    if (rc.messages) items = listed(rc.messages, base);
    else items = replaced(items, rc.wrap === false ? rc.text! : wrapper(), rc.keep ?? 0, base);
    if (rc.system !== undefined) {
      system = rc.system;
      fromEntry = false;
    }
  };
  /** An unwrapped text's item with its placement (§5.4). */
  const own = (e: Entry, text: string): Item => ({
    role: ((e.role as UserRole | undefined) ?? "user"), text, alone: true,
    ...(e.join !== undefined && { join: e.join as string }), ...(e.lead === true && { lead: true }),
    ...(e.before === true && { before: true }),
    ...(e.transient !== undefined && { transient: e.transient as Transient }),
  });
  /** Transient messages and calls leave (§5.4): `request` ones after the next request, `until_tool` ones once a call
   * of a declared tool has run. */
  const leave = (kind: Transient) => {
    items = items.filter((it) => it.transient !== kind);
    for (const it of items) {
      if (it.role !== "assistant" || !it.transientCalls) continue;
      const gone = new Set([...it.transientCalls].filter(([, k]) => k === kind).map(([id]) => id));
      if (gone.size === 0) continue;
      it.tool_calls = it.tool_calls.filter((c) => !gone.has(c.call_id));
      for (const id of gone) it.transientCalls.delete(id);
    }
  };

  for (const e of entries) {
    if (!inScope(e, scope)) continue;
    if (e.type === "system") {
      system = e.text as string;
      fromEntry = true;
      head = pending;
      pending = [];
      groups.clear();
    } else if (e.type === "user") {
      // The user's message, then its contexts in hook order: wrapped ones merge into it (§9.3).
      // The user's message with its contexts in hook order: those `before` it, those that lead it, the message, the rest
      // after it, where wrapped ones merge into it (§5.4, §9.3).
      items.push(
        ...userContexts.filter((it) => it.before), ...userContexts.filter((it) => it.lead && !it.before),
        { role: "user", text: e.text as string }, ...userContexts.filter((it) => !it.lead && !it.before),
      );
      userContexts = [];
    } else if (e.type === "history") {
      // A launched run's first messages (§13.1), each a message of its own.
      for (const m of e.messages as unknown as Message[]) items.push({ ...m, alone: true } as unknown as Item);
    } else if (e.type === "resume") {
      // A resumed conversation (§13.3): its messages as they are; the last reply's calls without a tool message get one
      // each when their answers are logged, after the reply's other tool messages, in call order.
      const messages = (e.messages as unknown as Message[]).map((m) => (m.role === "assistant" ? { ...m, tool_calls: m.tool_calls.map((c) => ({ ...c })) } : { ...m }));
      for (const m of messages) items.push({ ...m, alone: true } as unknown as Item);
      const last = messages.findLastIndex((m) => m.role === "assistant");
      if (last >= 0) {
        const answered = new Set(messages.slice(last + 1).filter((m) => m.role === "tool").map((m) => (m as { call_id: string }).call_id));
        for (const c of (messages[last] as { tool_calls: ToolCall[] }).tool_calls) {
          if (answered.has(c.call_id)) continue;
          const slot: Slot = { call_id: c.call_id, tool: c.tool, modifies: [], contexts: [], ok: true, reply: null, finished: true };
          slots.set(c.call_id, slot);
          items.push({ role: "tool", slot });
        }
      }
    } else if (e.type === "interrupt") {
      items.push({ role: "user", text: interruptWrapper(e.source as string, e.text as string) + joined(interruptContexts) });
      interruptContexts = [];
    } else if (e.type === "assistant") {
      answered = items.some((it) => it.transient === "request") ? messagesOf(items) : undefined;
      leave("request");
      rewrittenOnce = new Map();
      once = {};
      // A call's `malformed` text is the log's record; the request carries what goes back (§9.4).
      const shown = (e.tool_calls as LoggedCall[]).map(({ malformed: _, ...call }) => call);
      const item: AssistantItem = { // the adapter decides whether the reasoning goes back (§9)
        role: "assistant", text: e.text as string, tool_calls: shown,
        ...(e.reasoning !== undefined && { reasoning: e.reasoning as string }),
        ...(e.reasoning_opaque !== undefined && { reasoning_opaque: e.reasoning_opaque as Json }),
      };
      const toolItems: ToolItem[] = [];
      for (const c of shown) {
        const slot: Slot = { call_id: c.call_id, tool: c.tool, modifies: [], contexts: [], ok: true, reply: item, finished: false };
        slots.set(c.call_id, slot);
        calls.set(c.call_id, { call: c, model: { args: c.args, ...(c.args_text !== undefined && { args_text: c.args_text }) } });
        toolItems.push({ role: "tool", slot });
      }
      items.push(item, ...toolItems);
      reply = { item, tools: toolItems };
    } else if (e.type === "tool_result") {
      const slot = slots.get(e.call_id as string);
      if (slot) {
        slot.result = e.ok ? resultText(true, e.result as Json) : resultText(false, e.error as Json, toolError);
        slot.ok = e.ok === true;
        finished(slot);
        // A call of a declared tool that isn't itself transient ends the `until_tool` messages (§5.4).
        const transientCall = slot.reply?.transientCalls?.has(slot.call_id) ?? false;
        if (Object.hasOwn(harness.tools ?? {}, e.tool as string) && !transientCall) leave("until_tool");
      }
    } else if (e.type === "hook") {
      const event = e.event as string;
      const decision = e.decision as string;
      const text = decision === "modify" ? ((e.text as string | undefined) ?? "args changed") : (e.text as string);
      const wrapper = text === undefined ? "" : e.wrap === false ? text : hookWrapper(event, e.hook as string, decision, text);
      if (e.request !== undefined) {
        if (e.sticky === true) sticky = { ...sticky, ...(e.request as RequestParams) };
        else once = { ...(e.request as RequestParams) };
      }
      if (event === "session_start") {
        // A context message (§5.4): the texts of one role and group are the parts of one message.
        const message = e.message as { role: UserRole; group?: string; lead?: boolean } | undefined;
        if (decision !== "add_context" || !message) continue;
        const hook = e.hook as string;
        if (message.group === undefined) {
          pending.push({ role: message.role, text: text!, hooks: [hook], ...(message.lead && { lead: true }) });
        } else {
          const key = `${message.role}\u0000${message.group}`;
          const known = groups.get(key);
          if (known) {
            known.parts!.push(text!);
            known.hooks.push(hook);
            known.text = known.parts!.join("\n\n");
          } else {
            const m: ContextMessage = {
              role: message.role, text: text!, parts: [text!], group: message.group, hooks: [hook], ...(message.lead && { lead: true }),
            };
            groups.set(key, m);
            pending.push(m);
          }
        }
        continue;
      }
      if (event === "pre_check") {
        const known = calls.get(e.call_id as string);
        if (decision === "modify" && known) {
          // `shown: modified` puts the modified arguments and their text in later requests; `model` keeps (or puts
          // back) the model's (§5.4).
          const { call, model } = known;
          delete call.args_text;
          if (e.shown === "modified") {
            call.args = e.args as Json;
            if (e.args_text !== undefined) call.args_text = e.args_text as string;
          } else Object.assign(call, model);
        }
        continue;
      }
      if (event === "post_response") {
        if (reply && e.render === true) {
          // The host's calls join the reply as calls of it, their tool messages after its own (§5.4, §9.3).
          const { item, tools } = reply;
          const at = items.indexOf(item) + 1 + tools.length;
          const added: ToolItem[] = [];
          for (const c of e.call as LoggedCall[]) {
            item.tool_calls.push({ ...c });
            const slot: Slot = { call_id: c.call_id, tool: c.tool, modifies: [], contexts: [], ok: true, reply: item, finished: false };
            slots.set(c.call_id, slot);
            added.push({ role: "tool", slot });
          }
          items.splice(at, 0, ...added);
          reply.tools = [...tools, ...added];
        }
        if (reply && decision === "modify") {
          // The listed calls, in that order, under their names; their tool messages likewise (§9.3).
          const { item, tools } = reply;
          const byId = new Map(item.tool_calls.map((c, i) => [c.call_id, { call: c, tool: tools[i]! }]));
          const start = items.indexOf(item);
          const newCalls: ToolCall[] = [];
          const newTools: ToolItem[] = [];
          const listed = e.calls as { call_id: string; tool: string; transient?: Transient }[];
          for (const m of listed) {
            const { call, tool } = byId.get(m.call_id)!;
            call.tool = m.tool;
            tool.slot.tool = m.tool;
            newCalls.push(call);
            newTools.push(tool);
            if (m.transient !== undefined) {
              item.transientCalls ??= new Map();
              item.transientCalls.set(m.call_id, m.transient);
              tool.transient = m.transient;
            }
          }
          item.tool_calls = newCalls;
          // A reply all of whose calls leave, leaves with them, when it has no text of its own.
          const kinds = new Set(listed.map((m) => m.transient));
          if (listed.length > 0 && kinds.size === 1 && !kinds.has(undefined) && item.text === "") item.transient = [...kinds][0];
          items.splice(start + 1, tools.length, ...newTools);
          reply.tools = newTools;
        } else if (reply && decision === "retry") {
          const { item, tools } = reply;
          items.splice(items.indexOf(item), 1 + tools.length);
          const rc = e.replace_context as Replacement | undefined;
          if (rc) apply(rc, () => hookWrapper(event, e.hook as string, "replace_context", rc.text!), answered);
          if (e.keep_reply === true) {
            if (e.transient !== undefined) {
              item.transient = e.transient as Transient;
              for (const t of tools) t.transient = e.transient as Transient;
            }
            items.push(item, ...tools);
          }
          if (e.text !== undefined) items.push(e.wrap === false ? own(e, wrapper) : { role: "user", text: wrapper });
          reply = undefined;
        }
        continue;
      }
      const slot = typeof e.call_id === "string" ? slots.get(e.call_id) : undefined;
      if (slot) {
        if (decision === "modify") slot.modifies.push(wrapper);
        else if (decision === "deny") {
          slot.denied = wrapper;
          slot.ok = false;
          finished(slot);
        } else if (decision === "replace") slot.replaced = wrapper;
        else if (decision === "add_context") slot.contexts.push(wrapper);
      } else if (event === "user_prompt") {
        // A `replace` is in the `user` entry already.
        if (decision === "add_context") userContexts.push(e.wrap === false ? own(e, wrapper) : { role: "user", text: wrapper });
        if (decision === "deny") userContexts = [];
      } else if (event === "interrupt") {
        if (decision === "add_context") interruptContexts.push(wrapper);
        if (decision === "deny") interruptContexts = [];
      } else if (event === "pre_request" && decision === "replace_context") {
        // The newest `keep` messages stay as they were and the text replaces the ones before them; or the list.
        apply(e as unknown as Replacement, () => wrapper);
      } else if (event === "pre_request" && decision === "rewrite") {
        const target = e.transient === true ? rewrittenOnce : rewritten;
        for (const r of e.results as { call_id: string; text: string }[]) {
          target.set(r.call_id, r.text);
          if (e.transient !== true) rewrittenOnce.delete(r.call_id);
        }
      } else if ((event === "pre_request" || event === "stop") && (decision === "add_context" || decision === "continue")) {
        items.push(e.wrap === false ? own(e, wrapper) : { role: "user", text: wrapper });
      }
    }
  }

  /** A finished call's tool message moves behind those of its reply that finished before it (§9.3: log order). */
  function finished(slot: Slot): void {
    if (slot.finished) return;
    slot.finished = true;
    const at = items.findIndex((it) => it.role === "tool" && "slot" in it && it.slot === slot);
    const start = slot.reply === null ? -1 : items.indexOf(slot.reply);
    if (at < 0 || start < 0) return;
    const [item] = items.splice(at, 1);
    let to = start + 1;
    while (to < items.length && items[to]!.role === "tool" && "slot" in items[to]! && (items[to] as ToolItem).slot.finished) to += 1;
    items.splice(to, 0, item!);
  }

  // The context messages in front, a refreshed one filled again (§2.1); then the conversation.
  const hooks = new Map((harness.hooks ?? []).map((h) => [h.id, h]));
  for (const m of head) {
    const texts = (m.parts ?? [m.text]).map((t, i) => {
      const hook = hooks.get(m.hooks[i]!);
      return hook?.refresh === "request" && typeof hook.with?.text === "string" ? fillOr(hook.with.text, values, t) : t;
    });
    if (m.parts) {
      m.parts = texts;
      m.text = texts.join("\n\n");
    } else m.text = texts[0]!;
  }
  const { messages: inFront, leading, taken } = front();
  const conversation = messagesOf([...(taken ? leading : []), ...items]);
  const name = (n: string) => (harness.name_shown === "model" ? n : resolveTool(harness, n) ?? n);
  const messages: Message[] = [...inFront, ...conversation].map((m) => {
    const { kept: _, alone: __, join: ___, lead: ____, transient: _____, transientCalls: ______, hooks: _______, before: ________, ...out } =
      m as Built & { hooks?: unknown };
    if (out.role === "assistant") return { ...out, tool_calls: out.tool_calls.map((c) => ({ ...c, tool: name(c.tool) })) };
    if (out.role === "tool") {
      const text = rewrittenOnce.get(out.call_id) ?? rewritten.get(out.call_id) ?? out.text;
      return { ...out, tool: name(out.tool), text };
    }
    return out;
  });
  if (fromEntry && isLive(harness, harness.prompt) && system.startsWith(harness.prompt)) {
    system = live(harness, harness.prompt, values) + system.slice(harness.prompt.length);
  }
  const params: RequestParams = { ...(harness.request ?? {}), ...sticky, ...once };
  const declared = harness.tools ?? {};
  const order = harness.tool_order === "activation" ? activationOrder(harness, entries, scope) : toolIds(harness);
  const tools = order.filter((id) => {
    const offered = declared[id]!.offered;
    if (offered === false || (typeof offered === "string" && live(harness, offered, values) === "")) return false;
    return params.tools === undefined || params.tools.includes(id);
  }).map((id) => {
    const t = shownTool(id, declared[id]!);
    return { name: id, ...t, description: live(harness, t.description, values) };
  });
  const { tools: _, reply_check: __, ...rest } = params; // neither is sent (§9.5)
  const request: Request = { system, tools, messages, ...(Object.keys(rest).length > 0 && { params: rest }) };
  const front_groups = [...new Set(head.filter((m) => m.group !== undefined).map((m) => m.group!))];
  return { request, head: inFront.length, groups: front_groups };
}

/** Whether a tool is offered with these values (§9): not `offered: false`, and an `offered` string not "" filled. */
function offeredWith(harness: Harness, id: string, values: Record<string, string>): boolean {
  const offered = harness.tools![id]!.offered;
  return !(offered === false || (typeof offered === "string" && live(harness, offered, values) === ""));
}

/** How tools offered at the same `values` entry are ordered (§9): by their filled `offered` text, shorter first, then
 * by code points. */
function activationKey(harness: Harness, id: string, values: Record<string, string>): number[] {
  const offered = harness.tools![id]!.offered;
  return Array.from(typeof offered === "string" ? live(harness, offered, values) : "", (c) => c.codePointAt(0)!);
}

function compareKeys(a: number[], b: number[]): number {
  if (a.length !== b.length) return a.length - b.length;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i]! - b[i]!;
  return 0;
}

/** The order of the tools under `tool_order: activation` (§9): those offered when the run starts, a turn starts (a
 * `user` entry) or the harness is replaced, in member order; then each tool whose `offered` turns non-empty at a
 * `values` entry after those already offered (several at once by their filled `offered` texts, a shorter one first,
 * then by code points, else in member order: a host's counter gives the order it loaded them in); one that stops
 * being offered leaves the order. The tools never offered follow in member order (the request leaves them out). */
export function activationOrder(harness: Harness, entries: readonly Entry[], scope: Scope): string[] {
  const ids = toolIds(harness);
  const values: Record<string, string> = {};
  let order: string[] = [];
  for (const e of entries) {
    if (!inScope(e, scope)) continue;
    if (e.type === "values") {
      Object.assign(values, e.values as Record<string, string>);
      const now = ids.filter((t) => offeredWith(harness, t, values));
      const added = now.filter((t) => !order.includes(t)).map((t) => ({ t, key: activationKey(harness, t, values) }));
      added.sort((a, b) => compareKeys(a.key, b.key)); // stable: member order between equals
      order = [...order.filter((t) => now.includes(t)), ...added.map((x) => x.t)];
    } else if (e.type === "run_start" || e.type === "user" || e.type === "harness_changed") {
      order = ids.filter((t) => offeredWith(harness, t, values));
    }
  }
  return [...order, ...ids.filter((t) => !order.includes(t))];
}

/** A run's conversation as its next request would show it (§9.3): the messages after the context messages. What a
 * host hands a resumed run of a run that ended `deferred` (§13.3). */
export function conversation(harness: Harness, entries: readonly Entry[], scope: Scope = TOP): Message[] {
  const { request, head } = renderParts(harness, entries, scope);
  return request.messages.slice(head);
}

/** A refreshed text filled with the values, or the logged text when it can't be. */
function fillOr(text: string, values: Record<string, string>, logged: string): string {
  try {
    return fillFrom(text, values);
  } catch {
    return logged;
  }
}

/** The next request's `reply_check` (§9.5, §14): the request's parameters as `params` are made (the file's
 * `request`, the sticky ones, the latest decision's after the last `assistant` entry), which adapters don't send. */
export function replyCheck(harness: Harness, entries: readonly Entry[], scope: Scope): RequestParams["reply_check"] {
  let sticky: RequestParams = {};
  let once: RequestParams = {};
  for (const e of entries) {
    if (!inScope(e, scope)) continue;
    if (e.type === "assistant") once = {};
    else if (e.type === "hook" && e.request !== undefined) {
      if (e.sticky === true) sticky = { ...sticky, ...(e.request as RequestParams) };
      else once = { ...(e.request as RequestParams) };
    }
  }
  return { ...(harness.request ?? {}), ...sticky, ...once }.reply_check;
}
