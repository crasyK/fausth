//! Rendering (spec §9): the provider-neutral request, a function of the harness and the log.

use crate::harness::{fill, fill_from, is_live, shown_tool, Harness};
use crate::log::{in_scope, kind, Entry, Scope};
use crate::value::{canon, Map, Value};
use std::collections::HashMap;

/// A tool offered to the model (§9).
#[derive(Clone, Debug, PartialEq)]
pub struct ToolSpec {
    pub name: String,
    pub description: String,
    pub input: Value,
}

/// A tool call as the request carries it (§9): `args_text` only when it isn't the canonical form of `args` (§9.4).
#[derive(Clone, Debug, PartialEq)]
pub struct ToolCall {
    pub call_id: String,
    pub tool: String,
    pub args: Value,
    pub args_text: Option<String>,
}

impl ToolCall {
    /// The argument text of the call (§9.4): its `args_text`, else the canonical form of its `args`.
    pub fn text(&self) -> String {
        self.args_text.clone().unwrap_or_else(|| canon(&self.args))
    }

    pub fn to_value(&self) -> Value {
        let mut m = Map::new();
        m.insert("call_id", Value::from(self.call_id.as_str()));
        m.insert("tool", Value::from(self.tool.as_str()));
        m.insert("args", self.args.clone());
        if let Some(t) = &self.args_text {
            m.insert("args_text", Value::from(t.as_str()));
        }
        Value::Object(m)
    }

    /// A call from a logged or requested call object (a log's `malformed` is left out).
    pub fn from_value(v: &Value) -> ToolCall {
        ToolCall {
            call_id: v.get_str("call_id").unwrap_or_default().to_owned(),
            tool: v.get_str("tool").unwrap_or_default().to_owned(),
            args: v.get("args").cloned().unwrap_or(Value::Null),
            args_text: v.get_str("args_text").map(str::to_owned),
        }
    }
}

/// A message of the request (§9). `Context` is a message with its own role or parts: a context message (§9.3), a
/// system or developer message of the conversation, or a user message of parts (§5.4); `role` is `system`,
/// `developer` or `user`, and `parts` its texts when it has them (`text` is then the parts joined with "\n\n").
/// `Tool`'s `ok` is `Some(false)` for a failed call (§9.3).
#[derive(Clone, Debug, PartialEq)]
pub enum Message {
    Context { role: String, text: String, parts: Option<Vec<String>> },
    User { text: String },
    Assistant { text: String, tool_calls: Vec<ToolCall>, reasoning: Option<String>, reasoning_opaque: Option<Value> },
    Tool { call_id: String, tool: String, text: String, ok: Option<bool> },
}

impl Message {
    pub fn to_value(&self) -> Value {
        let mut m = Map::new();
        match self {
            Message::Context { role, text, parts } => {
                m.insert("role", Value::from(role.as_str()));
                m.insert("text", Value::from(text.as_str()));
                if let Some(p) = parts {
                    m.insert("parts", Value::Array(p.iter().map(|t| Value::from(t.as_str())).collect()));
                }
            }
            Message::User { text } => {
                m.insert("role", Value::from("user"));
                m.insert("text", Value::from(text.as_str()));
            }
            Message::Assistant { text, tool_calls, reasoning, reasoning_opaque } => {
                m.insert("role", Value::from("assistant"));
                m.insert("text", Value::from(text.as_str()));
                m.insert("tool_calls", Value::Array(tool_calls.iter().map(ToolCall::to_value).collect()));
                if let Some(r) = reasoning {
                    m.insert("reasoning", Value::from(r.as_str()));
                }
                if let Some(o) = reasoning_opaque {
                    m.insert("reasoning_opaque", o.clone());
                }
            }
            Message::Tool { call_id, tool, text, ok } => {
                m.insert("role", Value::from("tool"));
                m.insert("call_id", Value::from(call_id.as_str()));
                m.insert("tool", Value::from(tool.as_str()));
                m.insert("text", Value::from(text.as_str()));
                if let Some(ok) = ok {
                    m.insert("ok", Value::Bool(*ok));
                }
            }
        }
        Value::Object(m)
    }

    pub fn from_value(v: &Value) -> Option<Message> {
        let text = || v.get_str("text").unwrap_or_default().to_owned();
        let parts = v
            .get("parts")
            .and_then(Value::as_array)
            .map(|p| p.iter().map(|t| t.as_str().unwrap_or_default().to_owned()).collect::<Vec<String>>());
        Some(match v.get_str("role")? {
            role @ ("system" | "developer") => Message::Context { role: role.to_owned(), text: text(), parts },
            "user" if parts.is_some() => Message::Context { role: "user".into(), text: text(), parts },
            "user" => Message::User { text: text() },
            "assistant" => Message::Assistant {
                text: text(),
                tool_calls: v
                    .get("tool_calls")
                    .and_then(Value::as_array)
                    .map(|c| c.iter().map(ToolCall::from_value).collect())
                    .unwrap_or_default(),
                reasoning: v.get_str("reasoning").map(str::to_owned),
                reasoning_opaque: v.get("reasoning_opaque").cloned(),
            },
            "tool" => Message::Tool {
                call_id: v.get_str("call_id").unwrap_or_default().to_owned(),
                tool: v.get_str("tool").unwrap_or_default().to_owned(),
                text: text(),
                ok: v.get("ok").and_then(Value::as_bool),
            },
            _ => return None,
        })
    }

    /// A message of text from its role, text and parts: `User` when it is a plain user message.
    fn of_text(role: &str, text: String, parts: Option<Vec<String>>) -> Message {
        if role == "user" && parts.is_none() {
            Message::User { text }
        } else {
            Message::Context { role: role.to_owned(), text, parts }
        }
    }

    /// The role, text and parts of a message of text (user, system or developer), else `None`.
    fn as_text(&self) -> Option<(&str, &str, Option<&Vec<String>>)> {
        match self {
            Message::User { text } => Some(("user", text, None)),
            Message::Context { role, text, parts } => Some((role, text, parts.as_ref())),
            _ => None,
        }
    }
}

/// The provider-neutral request (§9): what the model sees; `params`, its request parameters other than `tools`
/// (§9.5), when it has any.
#[derive(Clone, Debug, PartialEq)]
pub struct Request {
    pub system: String,
    pub tools: Vec<ToolSpec>,
    pub messages: Vec<Message>,
    pub params: Option<Map>,
}

impl Request {
    /// The request as JSON, the shape `expected.requests.jsonl` records (§9, §14).
    pub fn to_value(&self) -> Value {
        let tools = self
            .tools
            .iter()
            .map(|t| {
                let mut m = Map::new();
                m.insert("name", Value::from(t.name.as_str()));
                m.insert("description", Value::from(t.description.as_str()));
                m.insert("input", t.input.clone());
                Value::Object(m)
            })
            .collect();
        let mut m = Map::new();
        m.insert("system", Value::from(self.system.as_str()));
        m.insert("tools", Value::Array(tools));
        m.insert("messages", Value::Array(self.messages.iter().map(Message::to_value).collect()));
        if let Some(p) = &self.params {
            m.insert("params", Value::Object(p.clone()));
        }
        Value::Object(m)
    }

    pub fn from_value(v: &Value) -> Option<Request> {
        Some(Request {
            system: v.get_str("system")?.to_owned(),
            tools: v
                .get("tools")?
                .as_array()?
                .iter()
                .map(|t| ToolSpec {
                    name: t.get_str("name").unwrap_or_default().to_owned(),
                    description: t.get_str("description").unwrap_or_default().to_owned(),
                    input: t.get("input").cloned().unwrap_or(Value::Null),
                })
                .collect(),
            messages: v.get("messages")?.as_array()?.iter().map(Message::from_value).collect::<Option<_>>()?,
            params: v.get("params").and_then(Value::as_object).cloned(),
        })
    }
}

/// The wrapper of a hook decision (§9.2).
pub fn hook_wrapper(event: &str, id: &str, decision: &str, text: &str) -> String {
    format!(
        "<hook event=\"{event}\" id=\"{id}\" decision=\"{decision}\">{}</hook>",
        text.replace("</hook>", "&lt;/hook>")
    )
}

/// The wrapper of a delivered interrupt (§9.2).
pub fn interrupt_wrapper(source: &str, text: &str) -> String {
    format!("<interrupt source=\"{source}\">{}</interrupt>", text.replace("</interrupt>", "&lt;/interrupt>"))
}

/// What the model sees of a tool result (§9.3); a failed one through the harness's `tool_error` text, if any.
pub fn result_text(ok: bool, value: &Value, tool_error: Option<&str>) -> String {
    if !ok {
        return match (tool_error, value) {
            (Some(t), Value::String(e)) => fill(t, &[("error", e)]),
            (Some(t), other) => fill(t, &[("error", &canon(other))]),
            (None, v) => {
                let mut m = Map::new();
                m.insert("error", v.clone());
                canon(&Value::Object(m))
            }
        };
    }
    match value {
        Value::String(s) => s.clone(),
        v => canon(v),
    }
}

/// A call's tool message while its log entries are read (§9.3): also whether it failed, its reply (the assistant
/// entry's `seq`) and whether it has finished.
#[derive(Default)]
struct Slot {
    call_id: String,
    tool: String,
    modifies: Vec<String>,
    result: Option<String>,
    denied: Option<String>,
    replaced: Option<String>,
    contexts: Vec<String>,
    failed: bool,
    reply: usize,
    finished: bool,
}

/// How a user message merges (§9.3): `Kept`, a message a `replace_context` kept, stays as it was (it never merges
/// into the message before it); `Alone`, a message of its own (an unwrapped text, a new message of a `messages`
/// list, a context message), merges with neither neighbour.
#[derive(Clone, Copy, PartialEq, Eq, Default)]
enum Mark {
    #[default]
    Merges,
    Kept,
    Alone,
}

/// How a message is placed (§5.4, §9.3): its mark; `join`, "parts" or a separator by which it joins the message
/// before it; `lead`, it leads the message after it; `transient`, it leaves the conversation after the next request
/// (`request`) or once a call of a declared tool has run (`until_tool`). An assistant message also carries its
/// reply's `seq` and the calls a `post_response` `modify` made transient; a context message the hooks of its parts.
#[derive(Clone, Default)]
struct Flags {
    mark: Mark,
    join: Option<String>,
    lead: bool,
    /// On a user_prompt `add_context`: a message of its own in front of the user's (§5.4, 0.7.6).
    before: bool,
    transient: Option<String>,
    reply: Option<usize>,
    transient_calls: Vec<(String, String)>,
}

/// A message so far, or a tool message still being read (with its transient kind).
#[derive(Clone)]
enum Item {
    Message(Message, Flags),
    Slot(usize, Option<String>),
}

fn joined(parts: &[String]) -> String {
    parts.iter().map(|p| format!("\n\n{p}")).collect()
}

/// A text added to a message of text: a new part, or after a separator (into its last part).
fn append(m: &Message, text: &str, join: &str) -> Message {
    let (role, own, parts) = m.as_text().expect("a message of text");
    if join == "parts" {
        let mut parts = parts.cloned().unwrap_or_else(|| vec![own.to_owned()]);
        parts.push(text.to_owned());
        let joined = parts.join("\n\n");
        return Message::of_text(role, joined, Some(parts));
    }
    match parts {
        Some(p) => {
            let mut p = p.clone();
            let last = p.pop().unwrap_or_default();
            p.push(format!("{last}{join}{text}"));
            let joined = p.join("\n\n");
            Message::of_text(role, joined, Some(p))
        }
        None => Message::of_text(role, format!("{own}{join}{text}"), None),
    }
}

/// Texts that lead a message of text: its first parts (each part of a leading message one of them), or before it
/// with a separator.
fn prepend(m: &Message, leading: &[(Message, Flags)]) -> Message {
    let mut m = m.clone();
    for (lead, flags) in leading.iter().rev() {
        let (role, text, parts) = m.as_text().expect("a message of text");
        let (_, lead_text, lead_parts) = lead.as_text().expect("a message of text");
        let join = flags.join.clone().unwrap_or_else(|| "parts".into());
        m = if join == "parts" {
            let mut all: Vec<String> = lead_parts.cloned().unwrap_or_else(|| vec![lead_text.to_owned()]);
            all.extend(parts.cloned().unwrap_or_else(|| vec![text.to_owned()]));
            let joined = all.join("\n\n");
            Message::of_text(role, joined, Some(all))
        } else if let Some(p) = parts {
            let mut p = p.clone();
            p[0] = format!("{lead_text}{join}{}", p[0]);
            let joined = p.join("\n\n");
            Message::of_text(role, joined, Some(p))
        } else {
            Message::of_text(role, format!("{lead_text}{join}{text}"), None)
        };
    }
    m
}

/// The messages the items make (§9.3): tool messages built, user contributions in a row merged, joined and leading
/// texts placed.
fn messages_of(items: &[Item], slots: &[Slot]) -> Vec<(Message, Flags)> {
    let mut messages: Vec<(Message, Flags)> = Vec::new();
    let mut leading: Vec<(Message, Flags)> = Vec::new();
    let flush = |leading: &mut Vec<(Message, Flags)>, messages: &mut Vec<(Message, Flags)>| {
        for (m, mut f) in leading.drain(..) {
            f.lead = false;
            messages.push((m, f));
        }
    };
    for item in items {
        let (message, flags) = match item {
            Item::Slot(i, transient) => {
                let s = &slots[*i];
                let Some(body) = s.denied.as_ref().or(s.replaced.as_ref()).or(s.result.as_ref()) else {
                    continue; // the call never finished
                };
                let text = format!(
                    "{}{body}{}",
                    s.modifies.iter().map(|m| format!("{m}\n")).collect::<String>(),
                    joined(&s.contexts)
                );
                let ok = s.failed.then_some(false);
                let flags = Flags { transient: transient.clone(), ..Flags::default() };
                (Message::Tool { call_id: s.call_id.clone(), tool: s.tool.clone(), text, ok }, flags)
            }
            Item::Message(m, f) => (m.clone(), f.clone()),
        };
        if flags.lead {
            leading.push((message, flags));
            continue;
        }
        let mut message = message;
        if !leading.is_empty() {
            let role = message.as_text().map(|(r, _, _)| r.to_owned());
            if role.as_deref().is_some_and(|r| leading.iter().all(|(l, _)| l.as_text().map(|t| t.0) == Some(r))) {
                message = prepend(&message, &leading);
                leading.clear();
            } else {
                flush(&mut leading, &mut messages);
            }
        }
        let role = message.as_text().map(|(r, _, _)| r.to_owned());
        if let (Some(join), Some(role)) = (&flags.join, &role) {
            if let Some((last, _)) = messages.last_mut() {
                if last.as_text().is_some_and(|(r, _, _)| r == role) {
                    *last = append(last, message.as_text().expect("text").1, join);
                    continue;
                }
            }
        }
        if role.as_deref() == Some("user") && flags.mark == Mark::Merges && flags.join.is_none() {
            if let Some((last, last_flags)) = messages.last_mut() {
                if last.as_text().is_some_and(|(r, _, _)| r == "user") && last_flags.mark != Mark::Alone {
                    *last = append(last, message.as_text().expect("text").1, "\n\n");
                    continue;
                }
            }
        }
        messages.push((message, flags));
    }
    flush(&mut leading, &mut messages);
    messages
}

/// The items after a `replace_context`: one user message, then the newest `keep` messages as they were (§9.3).
fn replaced(items: &[Item], slots: &[Slot], text: String, keep: usize, base: Option<&[(Message, Flags)]>) -> Vec<Item> {
    let mut next = vec![Item::Message(Message::User { text }, Flags::default())];
    if keep > 0 {
        let messages = base.map_or_else(|| messages_of(items, slots), <[_]>::to_vec);
        let from = messages.len().saturating_sub(keep);
        next.extend(messages.into_iter().skip(from).map(|(m, f)| Item::Message(m, kept(f))));
    }
    next
}

/// A message's flags once a `replace_context` keeps it.
fn kept(f: Flags) -> Flags {
    Flags { mark: if f.mark == Mark::Alone { Mark::Alone } else { Mark::Kept }, ..f }
}

/// A context message (§9) while the log is read: its role, text, parts, group, `lead` and the hooks of its parts.
#[derive(Clone)]
struct Ctx {
    role: String,
    text: String,
    parts: Option<Vec<String>>,
    group: Option<String>,
    lead: bool,
    hooks: Vec<String>,
}

impl Ctx {
    fn item(&self, mark: Mark) -> Item {
        let flags = Flags { mark: if self.lead { Mark::Merges } else { mark }, lead: self.lead, ..Flags::default() };
        if self.role == "assistant" {
            // An assistant context message has no calls (§5.4, 0.7.6).
            let message = Message::Assistant {
                text: self.text.clone(),
                tool_calls: Vec::new(),
                reasoning: None,
                reasoning_opaque: None,
            };
            return Item::Message(message, flags);
        }
        Item::Message(
            Message::Context { role: self.role.clone(), text: self.text.clone(), parts: self.parts.clone() },
            flags,
        )
    }
}

/// The values the run's `values` entries have given so far (§2.1, §7): the latest of each name.
pub fn values_of(entries: &[Entry], scope: &Scope) -> Map {
    let mut values = Map::new();
    for e in entries.iter().filter(|e| in_scope(e, scope) && kind(e) == "values") {
        for (k, v) in e.get("values").and_then(Value::as_object).into_iter().flat_map(Map::iter) {
            values.insert(k.clone(), v.clone());
        }
    }
    values
}

/// A live text filled with the run's values (§2.1); a text that isn't live stays as it is.
fn live(harness: &Harness, text: &str, values: &Map) -> String {
    if !is_live(&harness.0, text) {
        return text.to_owned();
    }
    fill_from(text, values).unwrap_or_else(|_| text.to_owned())
}

/// The request for the run in `scope` (§9): its system prompt, the harness's tools, the messages of its log.
pub fn render(harness: &Harness, entries: &[Entry], scope: &Scope) -> Request {
    render_parts(harness, entries, scope).0
}

/// The state of a rendering while the log is read.
struct State {
    items: Vec<Item>,
    slots: Vec<Slot>,
    head: Vec<Ctx>,
}

impl State {
    /// The context messages in front now (§9.3): those without `lead`, then the leading ones unless the
    /// conversation's first message takes them as its first parts (`taken`).
    fn front(&self) -> (Vec<(Message, Flags)>, Vec<Item>, bool) {
        let leading: Vec<Item> = self.head.iter().filter(|c| c.lead).map(|c| c.item(Mark::Alone)).collect();
        let conversation = messages_of(&self.items, &self.slots);
        let roles: Vec<&str> = self.head.iter().filter(|c| c.lead).map(|c| c.role.as_str()).collect();
        let taken = !roles.is_empty()
            && conversation
                .first()
                .and_then(|(m, _)| m.as_text())
                .is_some_and(|(r, _, _)| roles.iter().all(|x| *x == r));
        let mut own: Vec<Item> = self.head.iter().filter(|c| !c.lead).map(|c| c.item(Mark::Alone)).collect();
        if !taken {
            own.extend(self.head.iter().filter(|c| c.lead).map(|c| Ctx { lead: false, ..c.clone() }.item(Mark::Alone)));
        }
        (messages_of(&own, &self.slots), leading, taken)
    }

    /// The items after a `replace_context` with `messages` (§5.4): kept messages by their index in the context, a
    /// group of context messages moved here, new messages as their text.
    fn listed(&mut self, list: &[Value], base: Option<&[(Message, Flags)]>) -> Vec<Item> {
        let n = self.front().0.len();
        let conversation = base.map_or_else(|| messages_of(&self.items, &self.slots), <[_]>::to_vec);
        let mut out = Vec::new();
        for m in list {
            if let Some(i) = m.get("keep").and_then(Value::as_f64) {
                if let Some((message, flags)) = conversation.get(i as usize - n) {
                    out.push(Item::Message(message.clone(), kept(flags.clone())));
                }
                continue;
            }
            if let Some(group) = m.get_str("context") {
                // The group's context messages leave the front and stand here (§5.4).
                for c in self.head.iter().filter(|c| c.group.as_deref() == Some(group)) {
                    out.push(match c.item(Mark::Alone) {
                        Item::Message(m, f) => Item::Message(m, kept(f)),
                        other => other,
                    });
                }
                self.head.retain(|c| c.group.as_deref() != Some(group));
                continue;
            }
            let text = m.get_str("text").unwrap_or_default().to_owned();
            let role = m.get_str("role").unwrap_or("user");
            let mut flags = Flags {
                join: m.get_str("join").map(str::to_owned),
                lead: m.get("lead") == Some(&Value::Bool(true)),
                transient: m.get_str("transient").map(str::to_owned),
                ..Flags::default()
            };
            if role == "assistant" {
                let message =
                    Message::Assistant { text, tool_calls: Vec::new(), reasoning: None, reasoning_opaque: None };
                out.push(Item::Message(message, flags));
            } else {
                flags.mark = Mark::Alone;
                out.push(Item::Message(Message::of_text(role, text, None), flags));
            }
        }
        out
    }

    /// A `replace_context` (on `pre_request` or inside a `retry`) applied to the items (§5.4, §9.3): the list, or the
    /// text (`wrapper` when it is wrapped) and the newest `keep` messages; and `system`.
    /// `base`: the conversation a reply answered, when messages left it at the reply's `assistant` entry
    /// (`transient`): a `retry`'s `replace_context` indexes that request's context (§5.4).
    fn apply(
        &mut self,
        rc: &Map,
        system: &mut String,
        from_entry: &mut bool,
        wrapper: impl FnOnce() -> String,
        base: Option<&[(Message, Flags)]>,
    ) {
        if let Some(Value::String(new)) = rc.get("system") {
            *system = new.clone();
            *from_entry = false;
        }
        if let Some(list) = rc.get("messages").and_then(Value::as_array) {
            self.items = self.listed(list, base);
            return;
        }
        let text = if rc.get("wrap") == Some(&Value::Bool(false)) {
            rc.get_str("text").unwrap_or_default().to_owned()
        } else {
            wrapper()
        };
        let keep = rc.get("keep").and_then(Value::as_f64).unwrap_or(0.0) as usize;
        self.items = replaced(&self.items, &self.slots, text, keep, base);
    }

    /// Transient messages and calls leave (§5.4): `request` ones after the next request, `until_tool` ones once a
    /// call of a declared tool has run.
    fn leave(&mut self, kind: &str) {
        self.items.retain(|it| match it {
            Item::Message(_, f) => f.transient.as_deref() != Some(kind),
            Item::Slot(_, t) => t.as_deref() != Some(kind),
        });
        for it in &mut self.items {
            if let Item::Message(Message::Assistant { tool_calls, .. }, f) = it {
                let gone: Vec<String> =
                    f.transient_calls.iter().filter(|(_, k)| k == kind).map(|(c, _)| c.clone()).collect();
                if gone.is_empty() {
                    continue;
                }
                tool_calls.retain(|c| !gone.contains(&c.call_id));
                f.transient_calls.retain(|(c, _)| !gone.contains(c));
            }
        }
    }

    /// A finished call's tool message moves behind those of its reply that finished before it (§9.3: log order).
    fn finished(&mut self, i: usize) {
        if self.slots[i].finished {
            return;
        }
        self.slots[i].finished = true;
        let reply = self.slots[i].reply;
        let at = self.items.iter().position(|it| matches!(it, Item::Slot(k, _) if *k == i));
        let start = self.items.iter().position(|it| matches!(it, Item::Message(_, f) if f.reply == Some(reply)));
        let (Some(at), Some(start)) = (at, start) else { return };
        let item = self.items.remove(at);
        let mut to = start + 1;
        while to < self.items.len() && matches!(&self.items[to], Item::Slot(k, _) if self.slots[*k].finished) {
            to += 1;
        }
        self.items.insert(to, item);
    }
}

/// The request (§9), how many of its first messages are the context messages (§9.3), and their groups.
pub fn render_parts(harness: &Harness, entries: &[Entry], scope: &Scope) -> (Request, usize, Vec<String>) {
    let tool_error = harness.text("tool_error");
    let values = values_of(entries, scope);
    let mut system = String::new();
    // Whether `system` is the `system` entry's, whose prompt is filled with the run's values (§2.1).
    let mut from_entry = false;
    let mut st = State { items: Vec::new(), slots: Vec::new(), head: Vec::new() };
    // The context messages (§9.3): those of the latest `session_start` chain are `st.head`; `pending` collects the
    // next chain's, `groups` where each role and group's message is in it.
    let mut pending: Vec<Ctx> = Vec::new();
    let mut groups: HashMap<(String, String), usize> = HashMap::new();
    let mut slot_of: HashMap<String, usize> = HashMap::new();
    // The last reply (its assistant entry's `seq`) and its slots, for `post_response` and `pre_check` (§5.4); the
    // model's own arguments and text of each of its calls, for `shown: model`.
    let mut reply: Option<(usize, Vec<usize>)> = None;
    let mut model_args: HashMap<String, (Value, Option<String>)> = HashMap::new();
    let mut user_contexts: Vec<Item> = Vec::new();
    let mut interrupt_contexts: Vec<String> = Vec::new();
    // Rewritten tool messages by call id (§5.4 `rewrite`), and those for the next request only.
    let mut rewritten: HashMap<String, String> = HashMap::new();
    let mut rewritten_once: HashMap<String, String> = HashMap::new();
    // Request parameters (§9.5): the sticky ones, those for the next request only.
    let mut sticky = Map::new();
    let mut once = Map::new();
    // The conversation a reply answered, when `transient: request` messages left it at the reply's entry (§5.4).
    let mut answered: Option<Vec<(Message, Flags)>> = None;
    let s = |e: &Entry, k: &str| e.get(k).and_then(Value::as_str).unwrap_or_default().to_owned();
    // An unwrapped text's item with its placement (§5.4).
    let own = |e: &Entry, text: String| -> Item {
        let flags = Flags {
            mark: Mark::Alone,
            join: e.get_str("join").map(str::to_owned),
            lead: e.get("lead") == Some(&Value::Bool(true)),
            before: e.get("before") == Some(&Value::Bool(true)),
            transient: e.get_str("transient").map(str::to_owned),
            ..Flags::default()
        };
        Item::Message(Message::of_text(e.get_str("role").unwrap_or("user"), text, None), flags)
    };
    let index_of = |items: &[Item], seq: usize| {
        items.iter().position(|it| matches!(it, Item::Message(_, f) if f.reply == Some(seq)))
    };

    for e in entries.iter().filter(|e| in_scope(e, scope)) {
        match kind(e) {
            "system" => {
                system = s(e, "text");
                from_entry = true;
                st.head = std::mem::take(&mut pending);
                groups.clear();
            }
            "user" => {
                // The user's message with its contexts in hook order: those `before` it, those that lead it, the
                // message, the rest after it, where wrapped ones merge into it (§5.4, §9.3).
                let flags = |it: &Item| match it {
                    Item::Message(_, f) => (f.before, f.lead),
                    Item::Slot(..) => (false, false),
                };
                let contexts = std::mem::take(&mut user_contexts);
                st.items.extend(contexts.iter().filter(|it| flags(it).0).cloned());
                st.items.extend(contexts.iter().filter(|it| flags(it) == (false, true)).cloned());
                st.items.push(Item::Message(Message::User { text: s(e, "text") }, Flags::default()));
                st.items.extend(contexts.into_iter().filter(|it| flags(it) == (false, false)));
            }
            "history" => {
                // A launched run's first messages (§13.1), each a message of its own.
                for m in e.get("messages").and_then(Value::as_array).into_iter().flatten() {
                    if let Some(message) = Message::from_value(m) {
                        st.items.push(Item::Message(message, Flags { mark: Mark::Alone, ..Flags::default() }));
                    }
                }
            }
            "resume" => {
                // A resumed conversation (§13.3): its messages as they are; the last reply's calls without a tool
                // message get one each when their answers are logged, after the reply's other tool messages, in
                // call order.
                let messages: Vec<Value> = e.get("messages").and_then(Value::as_array).cloned().unwrap_or_default();
                for m in &messages {
                    if let Some(message) = Message::from_value(m) {
                        st.items.push(Item::Message(message, Flags { mark: Mark::Alone, ..Flags::default() }));
                    }
                }
                if let Some(last) = messages.iter().rposition(|m| m.get_str("role") == Some("assistant")) {
                    let answered: Vec<&str> = messages[last + 1..]
                        .iter()
                        .filter(|m| m.get_str("role") == Some("tool"))
                        .filter_map(|m| m.get_str("call_id"))
                        .collect();
                    for c in messages[last].get("tool_calls").and_then(Value::as_array).into_iter().flatten() {
                        let id = c.get_str("call_id").unwrap_or_default();
                        if answered.contains(&id) {
                            continue;
                        }
                        st.slots.push(Slot {
                            call_id: id.to_owned(),
                            tool: c.get_str("tool").unwrap_or_default().to_owned(),
                            finished: true,
                            ..Slot::default()
                        });
                        let i = st.slots.len() - 1;
                        slot_of.insert(id.to_owned(), i);
                        st.items.push(Item::Slot(i, None));
                    }
                }
            }
            "interrupt" => {
                let text =
                    format!("{}{}", interrupt_wrapper(&s(e, "source"), &s(e, "text")), joined(&interrupt_contexts));
                st.items.push(Item::Message(Message::User { text }, Flags::default()));
                interrupt_contexts.clear();
            }
            "assistant" => {
                let transient_request = st.items.iter().any(|it| match it {
                    Item::Message(_, f) => f.transient.as_deref() == Some("request"),
                    Item::Slot(_, t) => t.as_deref() == Some("request"),
                });
                answered = transient_request.then(|| messages_of(&st.items, &st.slots));
                st.leave("request");
                rewritten_once.clear();
                once = Map::new();
                // A call's `malformed` text is the log's record; the request carries what goes back (§9.4).
                let calls: Vec<ToolCall> = e
                    .get("tool_calls")
                    .and_then(Value::as_array)
                    .map(|c| c.iter().map(ToolCall::from_value).collect())
                    .unwrap_or_default();
                let seq = e.get("seq").and_then(Value::as_f64).unwrap_or(0.0) as usize;
                let message = Message::Assistant {
                    text: s(e, "text"),
                    tool_calls: calls.clone(),
                    reasoning: e.get("reasoning").and_then(Value::as_str).map(str::to_owned),
                    reasoning_opaque: e.get("reasoning_opaque").cloned(),
                };
                st.items.push(Item::Message(message, Flags { reply: Some(seq), ..Flags::default() }));
                let mut own_slots = Vec::new();
                for c in calls {
                    st.slots.push(Slot {
                        call_id: c.call_id.clone(),
                        tool: c.tool.clone(),
                        reply: seq,
                        ..Slot::default()
                    });
                    let i = st.slots.len() - 1;
                    slot_of.insert(c.call_id.clone(), i);
                    model_args.insert(c.call_id, (c.args, c.args_text));
                    own_slots.push(i);
                    st.items.push(Item::Slot(i, None));
                }
                reply = Some((seq, own_slots));
            }
            "tool_result" => {
                if let Some(&i) = e.get("call_id").and_then(Value::as_str).and_then(|id| slot_of.get(id)) {
                    let ok = e.get("ok") == Some(&Value::Bool(true));
                    st.slots[i].result = Some(if ok {
                        result_text(true, e.get("result").unwrap_or(&Value::Null), None)
                    } else {
                        result_text(false, e.get("error").unwrap_or(&Value::Null), tool_error)
                    });
                    st.slots[i].failed = !ok;
                    st.finished(i);
                    // A call of a declared tool that isn't itself transient ends the `until_tool` messages (§5.4).
                    let call_id = st.slots[i].call_id.clone();
                    let seq = st.slots[i].reply;
                    let transient_call = st.items.iter().any(|it| {
                        matches!(it, Item::Message(_, f) if f.reply == Some(seq) && f.transient_calls.iter().any(|(c, _)| *c == call_id))
                    });
                    if harness.tool(&s(e, "tool")).is_some() && !transient_call {
                        st.leave("until_tool");
                    }
                }
            }
            "hook" => {
                let event = s(e, "event");
                let decision = s(e, "decision");
                let text = match (decision.as_str(), e.get("text").and_then(Value::as_str)) {
                    ("modify", t) => Some(t.unwrap_or("args changed").to_owned()),
                    (_, t) => t.map(str::to_owned),
                };
                let unwrapped = e.get("wrap") == Some(&Value::Bool(false));
                let wrapper = match text {
                    None => String::new(),
                    Some(t) if unwrapped => t,
                    Some(t) => hook_wrapper(&event, &s(e, "hook"), &decision, &t),
                };
                if let Some(Value::Object(r)) = e.get("request") {
                    if e.get("sticky") == Some(&Value::Bool(true)) {
                        for (k, v) in r.iter() {
                            sticky.insert(k.clone(), v.clone());
                        }
                    } else {
                        once = r.clone();
                    }
                }
                if event == "session_start" {
                    // A context message (§5.4): the texts of one role and group are the parts of one message.
                    let (Some(message), "add_context") = (e.get("message"), decision.as_str()) else { continue };
                    let role = message.get_str("role").unwrap_or_default().to_owned();
                    let lead = message.get("lead") == Some(&Value::Bool(true));
                    let text = s(e, "text");
                    let hook = s(e, "hook");
                    match message.get_str("group") {
                        None => pending.push(Ctx { role, text, parts: None, group: None, lead, hooks: vec![hook] }),
                        Some(group) => {
                            if let Some(&i) = groups.get(&(role.clone(), group.to_owned())) {
                                let c = &mut pending[i];
                                if let Some(parts) = &mut c.parts {
                                    parts.push(text);
                                    c.text = parts.join("\n\n");
                                }
                                c.hooks.push(hook);
                            } else {
                                groups.insert((role.clone(), group.to_owned()), pending.len());
                                pending.push(Ctx {
                                    role,
                                    text: text.clone(),
                                    parts: Some(vec![text]),
                                    group: Some(group.to_owned()),
                                    lead,
                                    hooks: vec![hook],
                                });
                            }
                        }
                    }
                    continue;
                }
                if event == "pre_check" {
                    // `shown: modified` puts the modified arguments and their text in later requests; `model` keeps
                    // (or puts back) the model's (§5.4).
                    let id = s(e, "call_id");
                    if let (true, Some((seq, _))) = (decision == "modify", &reply) {
                        if let Some(at) = index_of(&st.items, *seq) {
                            if let Item::Message(Message::Assistant { tool_calls, .. }, _) = &mut st.items[at] {
                                if let Some(c) = tool_calls.iter_mut().find(|c| c.call_id == id) {
                                    if e.get_str("shown") == Some("modified") {
                                        c.args = e.get("args").cloned().unwrap_or(Value::Null);
                                        c.args_text = e.get_str("args_text").map(str::to_owned);
                                    } else if let Some((args, text)) = model_args.get(&id) {
                                        c.args = args.clone();
                                        c.args_text = text.clone();
                                    }
                                }
                            }
                        }
                    }
                    continue;
                }
                if event == "post_response" {
                    let Some((seq, mut own_slots)) = reply.clone() else { continue };
                    let Some(at) = index_of(&st.items, seq) else { continue };
                    if e.get("render") == Some(&Value::Bool(true)) {
                        // The host's calls join the reply as calls of it, their tool messages after its own (§5.4).
                        let calls: Vec<ToolCall> = e
                            .get("call")
                            .and_then(Value::as_array)
                            .map(|c| c.iter().map(ToolCall::from_value).collect())
                            .unwrap_or_default();
                        if let Item::Message(Message::Assistant { tool_calls, .. }, _) = &mut st.items[at] {
                            tool_calls.extend(calls.iter().cloned());
                        }
                        let insert_at = at + 1 + own_slots.len();
                        let mut added = Vec::new();
                        for c in calls {
                            st.slots.push(Slot {
                                call_id: c.call_id.clone(),
                                tool: c.tool.clone(),
                                reply: seq,
                                ..Slot::default()
                            });
                            let i = st.slots.len() - 1;
                            slot_of.insert(c.call_id, i);
                            own_slots.push(i);
                            added.push(Item::Slot(i, None));
                        }
                        st.items.splice(insert_at..insert_at, added);
                        reply = Some((seq, own_slots.clone()));
                    }
                    if decision == "modify" {
                        // The listed calls, in that order, under their names; their tool messages likewise (§9.3).
                        let listed: Vec<Value> = e.get("calls").and_then(Value::as_array).cloned().unwrap_or_default();
                        let mut next_own = Vec::new();
                        let mut new_items = Vec::new();
                        if let Item::Message(Message::Assistant { tool_calls, text, .. }, flags) = &mut st.items[at] {
                            let old = std::mem::take(tool_calls);
                            for m in &listed {
                                let id = m.get_str("call_id").unwrap_or_default();
                                let tool = m.get_str("tool").unwrap_or_default().to_owned();
                                let transient = m.get_str("transient").map(str::to_owned);
                                if let Some(c) = old.iter().find(|c| c.call_id == id) {
                                    tool_calls.push(ToolCall { tool: tool.clone(), ..c.clone() });
                                }
                                if let Some(&i) = own_slots.iter().find(|&&i| st.slots[i].call_id == id) {
                                    st.slots[i].tool = tool;
                                    next_own.push(i);
                                    new_items.push(Item::Slot(i, transient.clone()));
                                }
                                if let Some(t) = transient {
                                    flags.transient_calls.push((id.to_owned(), t));
                                }
                            }
                            // A reply all of whose calls leave, leaves with them, when it has no text of its own.
                            let kinds: Vec<Option<&str>> = listed.iter().map(|m| m.get_str("transient")).collect();
                            if !kinds.is_empty()
                                && kinds.iter().all(|k| k.is_some() && *k == kinds[0])
                                && text.is_empty()
                            {
                                flags.transient = kinds[0].map(str::to_owned);
                            }
                        }
                        st.items.splice(at + 1..at + 1 + own_slots.len(), new_items);
                        reply = Some((seq, next_own));
                    } else if decision == "retry" {
                        let removed: Vec<Item> = st.items.drain(at..at + 1 + own_slots.len()).collect();
                        if let Some(rc) = e.get("replace_context").and_then(Value::as_object) {
                            let wrapped = || {
                                hook_wrapper(&event, &s(e, "hook"), "replace_context", rc.get_str("text").unwrap_or(""))
                            };
                            st.apply(rc, &mut system, &mut from_entry, wrapped, answered.as_deref());
                        }
                        if e.get("keep_reply") == Some(&Value::Bool(true)) {
                            let transient = e.get_str("transient").map(str::to_owned);
                            st.items.extend(removed.into_iter().map(|it| match (it, &transient) {
                                (Item::Message(m, f), Some(t)) => {
                                    Item::Message(m, Flags { transient: Some(t.clone()), ..f })
                                }
                                (Item::Slot(i, _), Some(t)) => Item::Slot(i, Some(t.clone())),
                                (it, None) => it,
                            }));
                        }
                        if e.get("text").is_some() {
                            st.items.push(if unwrapped {
                                own(e, wrapper)
                            } else {
                                Item::Message(Message::User { text: wrapper }, Flags::default())
                            });
                        }
                        reply = None;
                    }
                    continue;
                }
                let slot = e.get("call_id").and_then(Value::as_str).and_then(|id| slot_of.get(id)).copied();
                if let Some(i) = slot {
                    match decision.as_str() {
                        "modify" => st.slots[i].modifies.push(wrapper),
                        "deny" => {
                            st.slots[i].denied = Some(wrapper);
                            st.slots[i].failed = true;
                            st.finished(i);
                        }
                        "replace" => st.slots[i].replaced = Some(wrapper),
                        "add_context" => st.slots[i].contexts.push(wrapper),
                        _ => {}
                    }
                } else if event == "user_prompt" {
                    // A `replace` is in the `user` entry already.
                    match decision.as_str() {
                        "add_context" if unwrapped => user_contexts.push(own(e, wrapper)),
                        "add_context" => {
                            user_contexts.push(Item::Message(Message::User { text: wrapper }, Flags::default()))
                        }
                        "deny" => user_contexts.clear(),
                        _ => {}
                    }
                } else if event == "interrupt" {
                    match decision.as_str() {
                        "add_context" => interrupt_contexts.push(wrapper),
                        "deny" => interrupt_contexts.clear(),
                        _ => {}
                    }
                } else if event == "pre_request" && decision == "replace_context" {
                    // The newest `keep` messages stay as they were and the text replaces the ones before them; or the
                    // list.
                    st.apply(e, &mut system, &mut from_entry, || wrapper, None);
                } else if event == "pre_request" && decision == "rewrite" {
                    let transient = e.get("transient") == Some(&Value::Bool(true));
                    for r in e.get("results").and_then(Value::as_array).into_iter().flatten() {
                        let id = r.get_str("call_id").unwrap_or_default().to_owned();
                        let text = r.get_str("text").unwrap_or_default().to_owned();
                        if transient {
                            rewritten_once.insert(id, text);
                        } else {
                            rewritten_once.remove(&id);
                            rewritten.insert(id, text);
                        }
                    }
                } else if (event == "pre_request" || event == "stop")
                    && (decision == "add_context" || decision == "continue")
                {
                    st.items.push(if unwrapped {
                        own(e, wrapper)
                    } else {
                        Item::Message(Message::User { text: wrapper }, Flags::default())
                    });
                }
            }
            _ => {}
        }
    }

    // The context messages in front, a refreshed one filled again (§2.1); then the conversation.
    let hooks = harness.hooks();
    for c in &mut st.head {
        let texts: Vec<String> = c
            .parts
            .clone()
            .unwrap_or_else(|| vec![c.text.clone()])
            .into_iter()
            .enumerate()
            .map(|(i, text)| {
                let hook = c.hooks.get(i).and_then(|id| hooks.iter().find(|h| &h.id == id));
                match hook.filter(|h| h.refresh).and_then(|h| h.with.get_str("text")) {
                    Some(t) => fill_from(t, &values).unwrap_or(text),
                    None => text,
                }
            })
            .collect();
        if c.parts.is_some() {
            c.text = texts.join("\n\n");
            c.parts = Some(texts);
        } else {
            c.text = texts.into_iter().next().unwrap_or_default();
        }
    }
    let (in_front, leading, taken) = st.front();
    let count = in_front.len();
    let mut items = if taken { leading } else { Vec::new() };
    items.extend(st.items.iter().cloned());
    let conversation = messages_of(&items, &st.slots);
    let name = |n: &str| harness.shown_name(n);
    let messages = in_front
        .into_iter()
        .chain(conversation)
        .map(|(m, _)| match m {
            Message::Assistant { text, tool_calls, reasoning, reasoning_opaque } => Message::Assistant {
                text,
                tool_calls: tool_calls.into_iter().map(|c| ToolCall { tool: name(&c.tool), ..c }).collect(),
                reasoning,
                reasoning_opaque,
            },
            Message::Tool { call_id, tool, text, ok } => {
                let text = rewritten_once.get(&call_id).or_else(|| rewritten.get(&call_id)).cloned().unwrap_or(text);
                Message::Tool { tool: name(&tool), call_id, text, ok }
            }
            other => other,
        })
        .collect();
    let prompt = harness.prompt();
    if from_entry && is_live(&harness.0, prompt) && system.starts_with(prompt) {
        system = format!("{}{}", live(harness, prompt, &values), &system[prompt.len()..]);
    }
    let mut params = harness.0.get("request").and_then(Value::as_object).cloned().unwrap_or_default();
    for (k, v) in sticky.iter().chain(once.iter()) {
        params.insert(k.clone(), v.clone());
    }
    let only: Option<Vec<String>> = params
        .get("tools")
        .and_then(Value::as_array)
        .map(|t| t.iter().filter_map(Value::as_str).map(str::to_owned).collect());
    let order = if harness.option("tool_order") == Some("activation") {
        activation_order(harness, entries, scope)
    } else {
        harness.tool_ids()
    };
    let tools = order
        .iter()
        .filter_map(|name| harness.tool(name).map(|t| (name, t)))
        .filter(|(name, _)| offered(harness, name, &values) && only.as_ref().is_none_or(|o| o.contains(name)))
        .map(|(name, t)| {
            let (description, input) = shown_tool(name, t);
            ToolSpec { name: name.clone(), description: live(harness, &description, &values), input }
        })
        .collect();
    params.remove("tools");
    params.remove("reply_check"); // neither is sent (§9.5)
    let params = (!params.is_empty()).then_some(params);
    let mut front_groups: Vec<String> = Vec::new();
    for c in &st.head {
        if let Some(g) = &c.group {
            if !front_groups.contains(g) {
                front_groups.push(g.clone());
            }
        }
    }
    (Request { system, tools, messages, params }, count, front_groups)
}

/// Whether a tool is offered with these values (§9): not `offered: false`, and an `offered` string not "" filled.
fn offered(harness: &Harness, id: &str, values: &Map) -> bool {
    match harness.tool(id).and_then(|t| t.get("offered")) {
        Some(Value::Bool(false)) => false,
        Some(Value::String(o)) => !live(harness, o, values).is_empty(),
        _ => true,
    }
}

/// How tools offered at the same `values` entry are ordered (§9): by their filled `offered` text, shorter first (a
/// String's order is its code points').
fn activation_key(harness: &Harness, id: &str, values: &Map) -> (usize, String) {
    let text = match harness.tool(id).and_then(|t| t.get("offered")) {
        Some(Value::String(o)) => live(harness, o, values),
        _ => String::new(),
    };
    (text.chars().count(), text)
}

/// The order of the tools under `tool_order: activation` (§9): those offered when the run starts, a turn starts (a
/// `user` entry) or the harness is replaced, in member order; then each tool whose `offered` turns non-empty at a
/// `values` entry after those already offered (several at once by their filled `offered` texts, a shorter one first,
/// then by code points, else in member order: a host's counter gives the order it loaded them in); one that stops
/// being offered leaves the order. The tools never offered follow in member order (the request leaves them out).
pub fn activation_order(harness: &Harness, entries: &[Entry], scope: &Scope) -> Vec<String> {
    let ids = harness.tool_ids();
    let mut values = Map::new();
    let mut order: Vec<String> = Vec::new();
    for e in entries.iter().filter(|e| in_scope(e, scope)) {
        match kind(e) {
            "values" => {
                for (k, v) in e.get("values").and_then(Value::as_object).into_iter().flat_map(Map::iter) {
                    values.insert(k.clone(), v.clone());
                }
                let now: Vec<String> = ids.iter().filter(|t| offered(harness, t, &values)).cloned().collect();
                order.retain(|t| now.contains(t));
                let mut new: Vec<String> = now.into_iter().filter(|t| !order.contains(t)).collect();
                new.sort_by_cached_key(|t| activation_key(harness, t, &values)); // stable: member order between equals
                order.extend(new);
            }
            "run_start" | "user" | "harness_changed" => {
                order = ids.iter().filter(|t| offered(harness, t, &values)).cloned().collect();
            }
            _ => {}
        }
    }
    for t in ids {
        if !order.contains(&t) {
            order.push(t);
        }
    }
    order
}

/// A run's conversation as its next request would show it (§9.3): the messages after the context messages, as JSON
/// values. What a host hands a resumed run of a run that ended `deferred` (§13.3).
pub fn conversation(harness: &Harness, entries: &[Entry], scope: &Scope) -> Vec<Value> {
    let (request, head, _) = render_parts(harness, entries, scope);
    request.messages[head..].iter().map(Message::to_value).collect()
}

/// The next request's `reply_check` (§9.5, §14): the request's parameters as `params` are made (the file's `request`,
/// the sticky ones, the latest decision's after the last `assistant` entry), which adapters don't send.
pub fn reply_check(harness: &Harness, entries: &[Entry], scope: &Scope) -> Option<Value> {
    let mut sticky = Map::new();
    let mut once = Map::new();
    for e in entries.iter().filter(|e| in_scope(e, scope)) {
        match kind(e) {
            "assistant" => once = Map::new(),
            "hook" => {
                if let Some(Value::Object(r)) = e.get("request") {
                    if e.get("sticky") == Some(&Value::Bool(true)) {
                        for (k, v) in r.iter() {
                            sticky.insert(k.clone(), v.clone());
                        }
                    } else {
                        once = r.clone();
                    }
                }
            }
            _ => {}
        }
    }
    let mut params = harness.0.get("request").and_then(Value::as_object).cloned().unwrap_or_default();
    for (k, v) in sticky.iter().chain(once.iter()) {
        params.insert(k.clone(), v.clone());
    }
    params.get("reply_check").cloned()
}
