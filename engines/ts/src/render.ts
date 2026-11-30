// Rendering (spec §9): the provider-neutral request, a function of the harness and the log.
import { fill, shownTool, toolIds, type Harness } from "./harness.js";
import { inScope, type Entry, type Scope } from "./log.js";
import { canonical, type Json } from "./values.js";

/** A tool call as the request carries it (§9): `args_text` only when it isn't the canonical form of `args` (§9.4). */
export type ToolCall = { call_id: string; tool: string; args: Json; args_text?: string };
/** A tool call as the log holds it (§7): also `malformed`, the model's text when it wasn't JSON. */
export type LoggedCall = ToolCall & { malformed?: string };
export type Message =
  | { role: "user"; text: string; parts?: string[] }
  | { role: "system" | "developer"; text: string; parts?: string[] }
  | { role: "assistant"; text: string; tool_calls: ToolCall[]; reasoning?: string; reasoning_opaque?: Json }
  | { role: "tool"; call_id: string; tool: string; text: string };
export interface Request {
  system: string;
  tools: { name: string; description: string; input: Json }[];
  messages: Message[];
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
}
type AssistantItem = { role: "assistant"; text: string; tool_calls: ToolCall[]; reasoning?: string; reasoning_opaque?: Json };
type ToolItem = { role: "tool"; slot: Slot };
/** A message so far, or a tool message still being read. `kept`: a message a `replace_context` kept, which
 * stays as it was (it never merges into the message before it, §9.3). `alone`: a message of its own (the unwrapped
 * text of a `retry`, an `add_context` or a `continue`, a new user message of a `messages` list), which merges with
 * neither neighbour. */
type Item = ({ role: "user"; text: string }
  | AssistantItem
  | ToolItem
  | { role: "tool"; call_id: string; tool: string; text: string }) & { kept?: boolean; alone?: boolean };
type Built = Message & { kept?: boolean; alone?: boolean };

const joined = (parts: string[]) => parts.map((p) => `\n\n${p}`).join("");

/** The messages the items make (§9.3): tool messages built, user contributions in a row merged. */
function messagesOf(items: Item[]): Built[] {
  const messages: Built[] = [];
  for (const item of items) {
    let message: Built;
    if (item.role === "tool" && "slot" in item) {
      const s = item.slot;
      const body = s.denied ?? s.replaced ?? s.result;
      if (body === undefined) continue; // the call never finished
      message = { role: "tool", call_id: s.call_id, tool: s.tool, text: s.modifies.map((m) => `${m}\n`).join("") + body + joined(s.contexts) };
    } else message = { ...item } as Built;
    const last = messages.at(-1);
    if (message.role === "user" && last?.role === "user" && !message.kept && !message.alone && !last.alone) last.text += `\n\n${message.text}`;
    else messages.push(message);
  }
  return messages;
}

/** The items after a `replace_context`: one user message, then the newest `keep` messages as they were (§9.3). */
function replaced(items: Item[], text: string, keep: number): Item[] {
  const kept = keep > 0 ? messagesOf(items).slice(-keep).map((m) => ({ ...m, kept: true }) as Item) : [];
  return [{ role: "user", text }, ...kept];
}

/** A context message (§9): from a `session_start` `add_context` with `message`. */
type ContextMessage = { role: "system" | "developer" | "user"; text: string; parts?: string[] };

/** An item of a `replace_context` `messages` list (§5.4). */
export type ListItem = { keep: number } | { role: "user" | "assistant"; text: string };

/** The items after a `replace_context` with `messages` (§5.4): kept messages of the conversation by their index in
 * the context (whose first `head` messages are the context messages), new ones as their text. */
function listed(items: Item[], list: ListItem[], head: number): Item[] {
  const conversation = messagesOf(items);
  return list.map((m): Item => {
    if ("keep" in m) return { ...conversation[m.keep - head]!, kept: true } as Item;
    if (m.role === "assistant") return { role: "assistant", text: m.text, tool_calls: [] };
    return { role: "user", text: m.text, alone: true };
  });
}

/** A `replace_context` (also one inside a `retry`) applied to the items (§5.4, §9.3). */
type Replacement = { text?: string; keep?: number; wrap?: boolean; messages?: ListItem[]; system?: string };

export function render(harness: Harness, entries: readonly Entry[], scope: Scope): Request {
  return renderParts(harness, entries, scope).request;
}

/** The request (§9), and how many of its first messages are the context messages (§9.3). */
export function renderParts(harness: Harness, entries: readonly Entry[], scope: Scope): { request: Request; head: number } {
  const toolError = harness.texts?.tool_error;
  let system = "";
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
  const apply = (rc: Replacement, wrapper: () => string) => {
    if (rc.messages) items = listed(items, rc.messages, head.length);
    else items = replaced(items, rc.wrap === false ? rc.text! : wrapper(), rc.keep ?? 0);
    if (rc.system !== undefined) system = rc.system;
  };
  let interruptContexts: string[] = [];

  for (const e of entries) {
    if (!inScope(e, scope)) continue;
    if (e.type === "system") {
      system = e.text as string;
      head = pending;
      pending = [];
      groups.clear();
    } else if (e.type === "user") {
      // The user's message, then its contexts in hook order: wrapped ones merge into it (§9.3).
      items.push({ role: "user", text: e.text as string }, ...userContexts);
      userContexts = [];
    } else if (e.type === "interrupt") {
      items.push({ role: "user", text: interruptWrapper(e.source as string, e.text as string) + joined(interruptContexts) });
      interruptContexts = [];
    } else if (e.type === "assistant") {
      // A call's `malformed` text is the log's record; the request carries what goes back (§9.4).
      const shown = (e.tool_calls as LoggedCall[]).map(({ malformed: _, ...call }) => call);
      const item: AssistantItem = { // the adapter decides whether the reasoning goes back (§9)
        role: "assistant", text: e.text as string, tool_calls: shown,
        ...(e.reasoning !== undefined && { reasoning: e.reasoning as string }),
        ...(e.reasoning_opaque !== undefined && { reasoning_opaque: e.reasoning_opaque as Json }),
      };
      const toolItems: ToolItem[] = [];
      for (const c of shown) {
        const slot: Slot = { call_id: c.call_id, tool: c.tool, modifies: [], contexts: [] };
        slots.set(c.call_id, slot);
        calls.set(c.call_id, { call: c, model: { args: c.args, ...(c.args_text !== undefined && { args_text: c.args_text }) } });
        toolItems.push({ role: "tool", slot });
      }
      items.push(item, ...toolItems);
      reply = { item, tools: toolItems };
    } else if (e.type === "tool_result") {
      const slot = slots.get(e.call_id as string);
      if (slot) slot.result = e.ok ? resultText(true, e.result as Json) : resultText(false, e.error as Json, toolError);
    } else if (e.type === "hook") {
      const event = e.event as string;
      const decision = e.decision as string;
      const text = decision === "modify" ? ((e.text as string | undefined) ?? "args changed") : (e.text as string);
      const wrapper = text === undefined ? "" : e.wrap === false ? text : hookWrapper(event, e.hook as string, decision, text);
      if (event === "session_start") {
        // A context message (§5.4): the texts of one role and group are the parts of one message.
        const message = e.message as { role: "system" | "developer" | "user"; group?: string } | undefined;
        if (decision !== "add_context" || !message) continue;
        if (message.group === undefined) pending.push({ role: message.role, text: text! });
        else {
          const key = `${message.role}\u0000${message.group}`;
          const known = groups.get(key);
          if (known) {
            known.parts!.push(text!);
            known.text = known.parts!.join("\n\n");
          } else {
            const m: ContextMessage = { role: message.role, text: text!, parts: [text!] };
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
        if (reply && decision === "modify") {
          // The listed calls, in that order, under their names; their tool messages likewise (§9.3).
          const { item, tools } = reply;
          const byId = new Map(item.tool_calls.map((c, i) => [c.call_id, { call: c, tool: tools[i]! }]));
          const start = items.indexOf(item);
          const newCalls: ToolCall[] = [];
          const newTools: ToolItem[] = [];
          for (const m of e.calls as { call_id: string; tool: string }[]) {
            const { call, tool } = byId.get(m.call_id)!;
            call.tool = m.tool;
            tool.slot.tool = m.tool;
            newCalls.push(call);
            newTools.push(tool);
          }
          item.tool_calls = newCalls;
          items.splice(start + 1, tools.length, ...newTools);
          reply.tools = newTools;
        } else if (reply && decision === "retry") {
          const { item, tools } = reply;
          items.splice(items.indexOf(item), 1 + tools.length);
          const rc = e.replace_context as Replacement | undefined;
          if (rc) apply(rc, () => hookWrapper(event, e.hook as string, "replace_context", rc.text!));
          if (e.keep_reply === true) items.push(item, ...tools);
          if (e.text !== undefined) items.push({ role: "user", text: wrapper, ...(e.wrap === false && { alone: true }) });
          reply = undefined;
        }
        continue;
      }
      const slot = typeof e.call_id === "string" ? slots.get(e.call_id) : undefined;
      if (slot) {
        if (decision === "modify") slot.modifies.push(wrapper);
        else if (decision === "deny") slot.denied = wrapper;
        else if (decision === "replace") slot.replaced = wrapper;
        else if (decision === "add_context") slot.contexts.push(wrapper);
      } else if (event === "user_prompt") {
        // A `replace` is in the `user` entry already.
        if (decision === "add_context") userContexts.push({ role: "user", text: wrapper, ...(e.wrap === false && { alone: true }) });
        if (decision === "deny") userContexts = [];
      } else if (event === "interrupt") {
        if (decision === "add_context") interruptContexts.push(wrapper);
        if (decision === "deny") interruptContexts = [];
      } else if (event === "pre_request" && decision === "replace_context") {
        // The newest `keep` messages stay as they were and the text replaces the ones before them; or the list.
        apply(e as unknown as Replacement, () => wrapper);
      } else if ((event === "pre_request" || event === "stop") && (decision === "add_context" || decision === "continue")) {
        items.push({ role: "user", text: wrapper, ...(e.wrap === false && { alone: true }) });
      }
    }
  }

  const messages: Message[] = [
    ...head.map((m) => ({ ...m, ...(m.parts && { parts: [...m.parts] }) })),
    ...messagesOf(items).map(({ kept: _, alone: __, ...m }) => m as Message),
  ];
  const declared = harness.tools ?? {};
  const tools = toolIds(harness).map((name) => ({ name, ...shownTool(name, declared[name]!) }));
  return { request: { system, tools, messages }, head: head.length };
}
