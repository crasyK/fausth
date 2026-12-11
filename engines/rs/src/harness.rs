//! The harness file (spec §2, §2.1, §3, §5.1, §6, §8.2): checking it, its hash, filling its host values, and
//! reading its parts.
//!
//! A harness stays the JSON value it was read as (the resolved harness, §2), so its hash sees every member; the
//! accessors read its parts.

use crate::schema::{compile_schema, structure};
use crate::value::{canonical, hash, json_escaped, parse_json, ArgumentForm, Map, Value};
use std::sync::OnceLock;

pub use crate::yaml::read_harness;

/// The only spec value this engine runs: a 0.7 engine runs only `harness/0.7.8` files (spec, Versions).
pub const SPEC: &str = "harness/0.7.8";

/// The engine's texts (§8.2): each one's name, placeholders and default (`tool_error` has none: §9.3).
pub const TEXTS: [(&str, &[&str], Option<&str>); 6] = [
    ("unknown_tool", &["tool", "args", "args_indented", "host"], Some("invalid arguments: unknown tool")),
    ("invalid_arguments", &["tool", "args", "args_indented", "reasons"], Some("invalid arguments: {reasons}")),
    (
        "malformed_arguments",
        &["tool", "text", "parse_error"],
        Some("invalid arguments: the arguments must be a JSON object"),
    ),
    ("tool_error", &["error"], None),
    ("over_reply_limit", &["tool", "max"], Some("{tool} was not run: at most {max} calls of it per reply")),
    ("deferred_expired", &["tool"], Some("{tool} was not run: no answer came in time")),
];

/// The `{name}` and `{name:json}` placeholders of a template (§8.2), in order, with their byte ranges and whether
/// they are of the `:json` form.
fn placeholders(template: &str) -> Vec<(std::ops::Range<usize>, &str, bool)> {
    let bytes = template.as_bytes();
    let mut out = Vec::new();
    let mut i = 0;
    while i < bytes.len() {
        if bytes[i] == b'{' {
            let mut j = i + 1;
            while j < bytes.len() && (bytes[j].is_ascii_lowercase() || bytes[j] == b'_') {
                j += 1;
            }
            let json = template[j..].starts_with(":json}");
            if j > i + 1 && (json || (j < bytes.len() && bytes[j] == b'}')) {
                let end = if json { j + ":json}".len() } else { j + 1 };
                out.push((i..end, &template[i + 1..j], json));
                i = end;
                continue;
            }
        }
        i += 1;
    }
    out
}

/// A text of `texts` (or its default) with its placeholders filled in (§8.2); values are not escaped, except in the
/// form `{name:json}`, which writes the value as inside a JSON string, and not read again; a placeholder without a
/// value stays as written.
pub fn fill(template: &str, values: &[(&str, &str)]) -> String {
    let mut out = String::with_capacity(template.len());
    let mut at = 0;
    for (range, name, json) in placeholders(template) {
        if let Some((_, v)) = values.iter().find(|(k, _)| *k == name) {
            out.push_str(&template[at..range.start]);
            if json {
                out.push_str(&json_escaped(v));
            } else {
                out.push_str(v);
            }
            at = range.end;
        }
    }
    out.push_str(&template[at..]);
    out
}

/// A name for comparison under `name_match: normalized` (§8.3): ASCII letters in lower case, `_` left out.
pub fn normalized_name(name: &str) -> String {
    name.chars().filter(|c| *c != '_').map(|c| c.to_ascii_lowercase()).collect()
}

pub const BUILT_INS: [&str; 8] = [
    "core_called_since",
    "core_last_result",
    "core_count",
    "core_deny",
    "core_context",
    "core_end",
    "core_replace",
    "core_defer",
];
/// The joins of a fan-out that vote (§13.1): each run's answer read as a decision.
pub const VOTES: [&str; 3] = ["all_allow", "any_allow", "majority"];
/// `core_called_since`'s `since` for "since the current turn began" (§6); `@` can't occur in a tool id (§3.1).
pub const TURN: &str = "@turn";

/// The built-in tool `core_spawn` as the model sees it (§10).
pub const SPAWN_DESCRIPTION: &str = "Run a child agent on a subtask. harness: the child's complete harness; it may use only tools and handlers you have. task: its first user message. Returns the child's final text.";

/// `core_spawn`'s fixed input schema (§10).
pub fn spawn_input() -> &'static Value {
    static INPUT: OnceLock<Value> = OnceLock::new();
    INPUT.get_or_init(|| {
        parse_json(r#"{"type":"object","required":["harness","task"],"additionalProperties":false,"properties":{"harness":{"type":"object"},"task":{"type":"string"}}}"#)
            .expect("JSON")
    })
}

/// The events of §4.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Hash)]
pub enum Event {
    SessionStart,
    UserPrompt,
    PreRequest,
    PostResponse,
    PreCheck,
    PreTool,
    PostTool,
    Stop,
    Interrupt,
}

impl Event {
    pub fn parse(s: &str) -> Option<Self> {
        Some(match s {
            "session_start" => Self::SessionStart,
            "user_prompt" => Self::UserPrompt,
            "pre_request" => Self::PreRequest,
            "post_response" => Self::PostResponse,
            "pre_check" => Self::PreCheck,
            "pre_tool" => Self::PreTool,
            "post_tool" => Self::PostTool,
            "stop" => Self::Stop,
            "interrupt" => Self::Interrupt,
            _ => return None,
        })
    }

    pub fn name(self) -> &'static str {
        match self {
            Self::SessionStart => "session_start",
            Self::UserPrompt => "user_prompt",
            Self::PreRequest => "pre_request",
            Self::PostResponse => "post_response",
            Self::PreCheck => "pre_check",
            Self::PreTool => "pre_tool",
            Self::PostTool => "post_tool",
            Self::Stop => "stop",
            Self::Interrupt => "interrupt",
        }
    }
}

/// A hook's `match` (§5.1).
#[derive(Clone, Debug, PartialEq)]
pub enum Match {
    Any,
    One(String),
    List(Vec<String>),
}

impl Match {
    pub fn matches(&self, key: Option<&str>) -> bool {
        match self {
            Match::Any => true,
            Match::One(id) => key == Some(id.as_str()),
            Match::List(ids) => key.is_some_and(|k| ids.iter().any(|id| id == k)),
        }
    }
}

/// A hook of a valid harness (§5.1).
#[derive(Clone, Debug)]
pub struct Hook {
    pub id: String,
    pub on: Event,
    pub matches: Match,
    pub run: String,
    /// `with`, `{}` when the hook has none.
    pub with: Value,
    pub skip_on_failure: bool,
    /// `refresh: request` (§2.1): a `session_start` context message filled again before every request.
    pub refresh: bool,
    /// The conditions under which the hook runs (§5.5), as a list.
    pub when: Vec<Value>,
    /// The cut point of a compaction (§5.6).
    pub cut: Option<Value>,
}

/// A harness: the resolved harness document (§2), checked or not.
#[derive(Clone, Debug, PartialEq)]
pub struct Harness(pub Value);

impl Harness {
    /// A harness from its document; `harness_errors` says whether it is valid.
    pub fn new(value: Value) -> Self {
        Harness(value)
    }

    /// Read and check harness text (§2); the reasons if it is invalid.
    pub fn read(text: &str) -> Result<Self, String> {
        let value = read_harness(text)?;
        let errors = harness_errors(&value);
        if errors.is_empty() {
            Ok(Harness(value))
        } else {
            Err(errors.join("; "))
        }
    }

    pub fn value(&self) -> &Value {
        &self.0
    }

    pub fn prompt(&self) -> &str {
        self.0.get_str("prompt").unwrap_or("")
    }

    /// `tools`, in member order (§1).
    pub fn tools(&self) -> Option<&Map> {
        self.0.get("tools").and_then(Value::as_object)
    }

    pub fn tool(&self, id: &str) -> Option<&Value> {
        self.tools().and_then(|t| t.get(id))
    }

    pub fn handlers(&self) -> Option<&Map> {
        self.0.get("handlers").and_then(Value::as_object)
    }

    /// The ids of `tools` in the order the model is offered them (§9): member order (§1).
    pub fn tool_ids(&self) -> Vec<String> {
        self.tools().map(|t| t.keys().cloned().collect()).unwrap_or_default()
    }

    /// The hooks of a valid harness, in declaration order.
    pub fn hooks(&self) -> Vec<Hook> {
        let Some(Value::Array(hooks)) = self.0.get("hooks") else { return Vec::new() };
        hooks
            .iter()
            .map(|h| Hook {
                id: h.get_str("id").unwrap_or_default().to_owned(),
                on: h.get_str("on").and_then(Event::parse).unwrap_or(Event::Stop),
                matches: match h.get("match") {
                    Some(Value::String(s)) if s != "*" => Match::One(s.clone()),
                    Some(Value::Array(ids)) => {
                        Match::List(ids.iter().filter_map(Value::as_str).map(str::to_owned).collect())
                    }
                    _ => Match::Any,
                },
                run: h.get_str("run").unwrap_or_default().to_owned(),
                with: h.get("with").cloned().unwrap_or(Value::Object(Map::new())),
                skip_on_failure: h.get_str("on_failure") == Some("skip"),
                refresh: h.get_str("refresh") == Some("request"),
                when: crate::conditions::conditions(h.get("when")),
                cut: h.get("cut").cloned(),
            })
            .collect()
    }

    /// A declared limit (§12.1), if the harness sets it.
    pub fn limit(&self, name: &str) -> Option<f64> {
        self.0.get("limits").and_then(|l| l.get(name)).and_then(Value::as_f64)
    }

    /// The harness's wording of one of the engine's texts (§8.2), if it has one.
    pub fn text(&self, name: &str) -> Option<&str> {
        self.0.get("texts").and_then(|t| t.get_str(name))
    }

    /// How a call's arguments go back to the model (§9.4); `model_order` when absent.
    pub fn argument_form(&self) -> ArgumentForm {
        if let Some(form) = self.0.get("argument_text").filter(|f| f.as_str().is_none()) {
            // `{form: python_dumps, ascii}` (§9.4, 0.7.6)
            return ArgumentForm::PythonDumps(form.get("ascii") != Some(&Value::Bool(false)));
        }
        match self.0.get_str("argument_text") {
            Some("sorted_ascii") => ArgumentForm::SortedAscii,
            Some("as_sent") => ArgumentForm::AsSent,
            Some("python_dumps") => ArgumentForm::PythonDumps(true),
            _ => ArgumentForm::ModelOrder,
        }
    }

    /// A top-level member that is a string, such as `name_shown` or `tool_concurrency`.
    pub fn option(&self, name: &str) -> Option<&str> {
        self.0.get_str(name)
    }

    /// The declared tool a call's name resolves to (§8.3): the id itself, else a tool with that alias, else (with
    /// `name_match: normalized`) the first tool in member order whose id or an alias normalizes alike.
    pub fn resolve_tool(&self, name: &str) -> Option<String> {
        let tools = self.tools()?;
        if tools.contains_key(name) {
            return Some(name.to_owned());
        }
        let aliases = |t: &Value| -> Vec<String> {
            t.get("aliases")
                .and_then(Value::as_array)
                .into_iter()
                .flatten()
                .filter_map(Value::as_str)
                .map(String::from)
                .collect()
        };
        for (id, t) in tools.iter() {
            if aliases(t).iter().any(|a| a == name) {
                return Some(id.clone());
            }
        }
        if self.option("name_match") == Some("normalized") {
            let n = normalized_name(name);
            for (id, t) in tools.iter() {
                if std::iter::once(id.clone()).chain(aliases(t)).any(|x| normalized_name(&x) == n) {
                    return Some(id.clone());
                }
            }
        }
        None
    }

    /// The name a call shows (§8.3): the model's, or with `name_shown: resolved` (the default) the tool it resolves to.
    pub fn shown_name(&self, name: &str) -> String {
        if self.option("name_shown") == Some("model") {
            return name.to_owned();
        }
        self.resolve_tool(name).unwrap_or_else(|| name.to_owned())
    }

    /// `harness_hash` (§2): the hash of the resolved harness with its tool order.
    pub fn hash(&self) -> String {
        harness_hash(&self.0)
    }
}

/// `harness_hash` (§2): `hash([<resolved harness>, <the ids of its tools in member order>])`.
pub fn harness_hash(value: &Value) -> String {
    let ids = Harness(value.clone()).tool_ids().into_iter().map(Value::String).collect();
    hash(&Value::Array(vec![value.clone(), Value::Array(ids)])).expect("a harness with a canonical form")
}

/// A declared tool as the model sees it: `core_spawn` gets its fixed schema and default description.
pub fn shown_tool(id: &str, tool: &Value) -> (String, Value) {
    if id == "core_spawn" {
        return (tool.get_str("description").unwrap_or(SPAWN_DESCRIPTION).to_owned(), spawn_input().clone());
    }
    (
        tool.get_str("description").unwrap_or("").to_owned(),
        tool.get("input").cloned().unwrap_or(Value::Object(Map::new())),
    )
}

/// What is wrong with a harness; empty if it is valid (§2, §3, §5.1, §6, §8.2).
pub fn harness_errors(value: &Value) -> Vec<String> {
    if let Err(e) = canonical(value) {
        return vec![format!("no canonical form (§1): {e}")];
    }
    if !structure().is_valid(value) {
        return structure().errors(value);
    }
    let h = Harness(value.clone());
    let empty = Map::new();
    let tools = h.tools().unwrap_or(&empty);
    let handlers = h.handlers().unwrap_or(&empty);
    let mut errors = Vec::new();

    for (id, x) in tools.iter() {
        errors.extend(launch_errors(&format!("tools.{id}"), x, true));
    }
    for (id, x) in handlers.iter() {
        errors.extend(launch_errors(&format!("handlers.{id}"), x, false));
    }
    for (id, x) in handlers.iter() {
        if tools.contains_key(id) {
            errors.push(format!("{id}: declared as a tool and as a handler"));
        }
        if let Some(strip) = x.get("history").and_then(|h| h.get_str("strip")) {
            if crate::conditions::ecma_regex(strip).is_none() {
                errors.push(format!("handlers.{id}.history.strip: not a valid regular expression"));
            }
        }
    }
    let mut schemas: Vec<(String, &Value)> = Vec::new();
    for (id, t) in tools.iter() {
        for k in ["input", "output"] {
            if let Some(s) = t.get(k) {
                schemas.push((format!("tools.{id}.{k}"), s));
            }
        }
    }
    for (id, x) in handlers.iter() {
        if let Some(s) = x.get("input") {
            schemas.push((format!("handlers.{id}.input"), s));
        }
    }
    for (place, schema) in schemas {
        if let Err(e) = compile_schema(schema) {
            errors.push(format!("{place}: {e}"));
        }
    }

    let mut hook_ids: Vec<&str> = Vec::new();
    let Some(Value::Array(hooks)) = value.get("hooks") else {
        return errors_with_texts(&h, errors);
    };
    for hook in hooks {
        let id = hook.get_str("id").unwrap_or_default();
        let run = hook.get_str("run").unwrap_or_default();
        if hook_ids.contains(&id) {
            errors.push(format!("hook {id}: id is not unique"));
        }
        hook_ids.push(id);
        let built_in = BUILT_INS.contains(&run);
        if !built_in && !handlers.contains_key(run) {
            errors.push(format!("hook {id}: {run} is not a declared handler or a built-in"));
        }
        let mut refs: Vec<&Value> = Vec::new();
        if matches!(hook.get_str("on"), Some("pre_check" | "pre_tool" | "post_tool")) {
            match hook.get("match") {
                Some(Value::String(s)) if s == "*" => {}
                Some(Value::Array(ids)) => refs.extend(ids),
                Some(m) => refs.push(m),
                None => {}
            }
        }
        if built_in {
            let with = hook.get("with");
            match with.and_then(|w| w.get("tool")) {
                Some(Value::Array(ids)) => refs.extend(ids),
                Some(t) => refs.push(t),
                None => {}
            }
            if let Some(since) = with.and_then(|w| w.get("since")) {
                if since.as_str() != Some(TURN) {
                    refs.push(since);
                }
            }
        }
        // A hook's conditions (§5.5): tool ids as marks and in `where`, patterns that compile.
        for c in crate::conditions::conditions(hook.get("when")) {
            // A `changed` condition (§5.5): a string member of this hook's `with` and of each hook `of` names.
            if let Some(member) = c.get_str("changed") {
                let of: Vec<&Value> = match c.get("of") {
                    Some(Value::Array(ids)) => ids.iter().collect(),
                    Some(x) => vec![x],
                    None => Vec::new(),
                };
                let others = std::iter::once(Some(hook))
                    .chain(of.iter().map(|x| hooks.iter().find(|h| h.get("id") == Some(*x))));
                for other in others {
                    match other {
                        None => errors.push(format!("hook {id}: when: of names no hook")),
                        Some(o) if o.get("with").and_then(|w| w.get_str(member)).is_none() => errors.push(format!(
                            "hook {id}: when: changed: {member} is not a string member of hook {}'s with",
                            o.get_str("id").unwrap_or_default()
                        )),
                        Some(_) => {}
                    }
                }
            }
            let mut named: Vec<Value> = match c.get("since") {
                Some(Value::Array(marks)) => marks.clone(),
                Some(m) => vec![m.clone()],
                None => Vec::new(),
            };
            named.retain(|m| !m.as_str().is_some_and(|s| s.starts_with('@')));
            if let Some(w) = c.get("where") {
                match w.get("tool") {
                    Some(Value::Array(ids)) => named.extend(ids.iter().cloned()),
                    Some(t) => named.push(t.clone()),
                    None => {}
                }
                if let Some(p) = w.get_str("matches") {
                    if crate::conditions::ecma_regex(p).is_none() {
                        errors.push(format!("hook {id}: when: {p:?} is not a valid regular expression"));
                    }
                }
            }
            for tid in named.iter().filter_map(Value::as_str) {
                if !tools.contains_key(tid) {
                    errors.push(format!("hook {id}: {tid} is not a declared tool"));
                }
            }
        }
        // A handler whose launched run starts from the caller's history needs a hook input with `context` (§13.1).
        let on = hook.get_str("on").unwrap_or_default();
        if handlers.get(run).and_then(|h| h.get("history")).is_some()
            && !matches!(on, "pre_request" | "post_response" | "post_tool" | "stop")
        {
            errors.push(format!("hook {id}: {run} takes the caller's history, which {on} has no context for"));
        }
        for r in refs {
            if let Some(tid) = r.as_str() {
                if !tools.contains_key(tid) {
                    errors.push(format!("hook {id}: {tid} is not a declared tool"));
                }
            }
        }
    }
    errors_with_texts(&h, errors)
}

/// A tool's or handler's `launch` (§3.2, §13.1): a valid harness, and a join that fits: votes on a handler only,
/// `collect` on a tool only, a judge's harness valid.
fn launch_errors(place: &str, d: &Value, tool: bool) -> Vec<String> {
    let mut errors = Vec::new();
    if let Some(l) = d.get("launch") {
        errors.extend(harness_errors(l).into_iter().map(|e| format!("{place}.launch: {e}")));
    }
    match d.get("join") {
        Some(j) if j.get("launch").is_some() => {
            errors.extend(
                harness_errors(j.get("launch").unwrap()).into_iter().map(|e| format!("{place}.join.launch: {e}")),
            );
        }
        Some(Value::String(j)) if j == "collect" && !tool => {
            errors.push(format!("{place}.join: collect gives a list, not a hook decision"));
        }
        Some(j) if tool && (matches!(j, Value::Object(_)) || j.as_str().is_some_and(|s| VOTES.contains(&s))) => {
            errors.push(format!("{place}.join: a vote decides a hook, not a tool's result"));
        }
        _ => {}
    }
    errors
}

/// The standard host values (§2.1); a file declares any other name it uses in `host_values`.
pub const STANDARD_VALUES: [&str; 9] = ["CWD", "HOME", "DATE", "YEAR", "TIMEZONE", "OS", "MODEL", "PROVIDER", "CARRY"];

/// A placeholder's form (§2.1): `${NAME}`, `${NAME:json}` or `${NAME:keep}` (no slot, 0.7.6).
#[derive(Clone, Copy, PartialEq, Eq)]
enum Form {
    Plain,
    Json,
    Keep,
}

/// `${NAME}`, `${NAME:json}` or `${NAME:keep}` at byte `i` of `text` (which starts there with `${`): the name, the
/// end of the placeholder and its form.
fn placeholder_at(text: &str, i: usize) -> Option<(&str, usize, Form)> {
    let rest = text.get(i + 2..)?;
    let bytes = rest.as_bytes();
    if !bytes.first().is_some_and(u8::is_ascii_uppercase) {
        return None;
    }
    let mut j = 1;
    while j < bytes.len() && (bytes[j].is_ascii_uppercase() || bytes[j].is_ascii_digit() || bytes[j] == b'_') {
        j += 1;
    }
    for (suffix, form) in [(":json}", Form::Json), (":keep}", Form::Keep)] {
        if rest[j..].starts_with(suffix) {
            return Some((&rest[..j], i + 2 + j + suffix.len(), form));
        }
    }
    (bytes.get(j) == Some(&b'}')).then(|| (&rest[..j], i + 2 + j + 1, Form::Plain))
}

/// Whether a paragraph ends at byte `i`: the text ends there, or a blank line follows.
fn paragraph_ends(text: &str, i: usize) -> bool {
    i == text.len() || text[i..].starts_with("\n\n")
}

/// A line `${if NAME}` or `${if !NAME}`: the name and whether it is negated.
fn line_if(line: &str) -> Option<(&str, bool)> {
    let rest = line.strip_prefix("${if ")?.strip_suffix('}')?;
    let (name, negated) = match rest.strip_prefix('!') {
        Some(n) => (n, true),
        None => (rest, false),
    };
    let b = name.as_bytes();
    (b.first().is_some_and(u8::is_ascii_uppercase)
        && b.iter().all(|c| c.is_ascii_uppercase() || c.is_ascii_digit() || *c == b'_'))
    .then_some((name, negated))
}

/// Whether a block's condition holds: the value isn't "" (`${if NAME}`), or is (`${if !NAME}`).
fn holds(negated: bool, value: &str) -> bool {
    value.is_empty() == negated
}

/// The index of a block's `${else}` line among `lines`, skipping the line blocks inside it, or `None`.
fn else_line(lines: &[&str]) -> Option<usize> {
    let mut i = 0;
    while i < lines.len() {
        if lines[i] == "${else}" {
            return Some(i);
        }
        if line_if(lines[i]).is_some() {
            if let Some(k) = lines[i + 1..].iter().position(|l| *l == "${end}") {
                i += 1 + k;
            }
        }
        i += 1;
    }
    None
}

/// Line blocks (§2.1 step 2): a line `${if NAME}` (or `${if !NAME}`), the lines after it up to the next line
/// `${end}`, and that line; an `${else}` line among them splits them in two. The marker lines go; the lines before
/// `${else}` stay when the condition holds, the lines after it when it doesn't.
fn line_blocks(text: &str, value: &dyn Fn(&str) -> Result<String, String>) -> Result<String, String> {
    let lines: Vec<&str> = text.split('\n').collect();
    let mut out: Vec<&str> = Vec::new();
    let mut i = 0;
    while i < lines.len() {
        let line = lines[i];
        let cond = line_if(line);
        let end = cond.and_then(|_| lines[i + 1..].iter().position(|l| *l == "${end}").map(|k| i + 1 + k));
        match (cond, end) {
            (Some((name, negated)), Some(end)) => {
                let body = &lines[i + 1..end];
                let (yes, no): (&[&str], &[&str]) = match body.iter().position(|l| *l == "${else}") {
                    Some(e) => (&body[..e], &body[e + 1..]),
                    None => (body, &[]),
                };
                out.extend(if holds(negated, &value(name)?) { yes } else { no });
                i = end + 1;
            }
            _ => {
                out.push(line);
                i += 1;
            }
        }
    }
    Ok(out.join("\n"))
}

/// One text filled in the four steps of §2.1. `value` gives a name's value or an error.
pub fn fill_text(text: &str, value: &dyn Fn(&str) -> Result<String, String>) -> Result<String, String> {
    // 1. Blocks: `\n\n${if NAME}\n` (or `${if !NAME}`) body `\n${end}` at the end of a paragraph, the shortest body;
    // an `${else}` line in the body (not one of its line blocks') splits it in two.
    let mut out = String::new();
    let (mut copied, mut i) = (0, 0);
    while let Some(off) = text[i..].find("\n\n${if ") {
        let start = i + off;
        let mut name_at = start + "\n\n${if ".len();
        let negated = text[name_at..].starts_with('!');
        if negated {
            name_at += 1;
        }
        let name_len = text[name_at..]
            .bytes()
            .enumerate()
            .take_while(|(k, b)| {
                if *k == 0 {
                    b.is_ascii_uppercase()
                } else {
                    b.is_ascii_uppercase() || b.is_ascii_digit() || *b == b'_'
                }
            })
            .count();
        let body_at = name_at + name_len + 2;
        if name_len == 0 || !text[name_at + name_len..].starts_with("}\n") {
            i = start + 1;
            continue;
        }
        let mut end = None;
        let mut k = body_at;
        while let Some(off) = text.get(k..).and_then(|t| t.find("\n${end}")) {
            let j = k + off;
            if paragraph_ends(text, j + "\n${end}".len()) {
                end = Some(j);
                break;
            }
            k = j + 1;
        }
        let Some(j) = end else {
            i = start + 1;
            continue;
        };
        out.push_str(&text[copied..start]);
        let body = &text[body_at..j];
        let lines: Vec<&str> = body.split('\n').collect();
        let (yes, no) = match else_line(&lines) {
            Some(e) => (lines[..e].join("\n"), Some(lines[e + 1..].join("\n"))),
            None => (body.to_owned(), None),
        };
        let kept = if holds(negated, &value(&text[name_at..name_at + name_len])?) { Some(yes) } else { no };
        if let Some(kept) = kept {
            out.push_str("\n\n");
            out.push_str(&kept);
        }
        copied = j + "\n${end}".len();
        i = copied;
    }
    out.push_str(&text[copied..]);
    // 2. Line blocks.
    let out = line_blocks(&out, value)?;
    // 3. Slots: a paragraph that is only `${NAME}` disappears when its value is empty.
    let text = out;
    let mut out = String::new();
    let (mut copied, mut i) = (0, 0);
    while let Some(off) = text[i..].find("\n\n${") {
        let start = i + off;
        match placeholder_at(&text, start + 2) {
            Some((name, end, Form::Plain)) if paragraph_ends(&text, end) => {
                if value(name)?.is_empty() {
                    out.push_str(&text[copied..start]);
                    copied = end;
                }
                i = end;
            }
            _ => i = start + 1,
        }
    }
    out.push_str(&text[copied..]);
    // 4. Placeholders, and `$${` as `${`, in one pass from left to right; values are not read again.
    let text = out;
    let mut out = String::new();
    let mut i = 0;
    while i < text.len() {
        let rest = &text[i..];
        if rest.starts_with("$${") {
            out.push_str("${");
            i += 3;
            continue;
        }
        if rest.starts_with("${") {
            if let Some((name, end, form)) = placeholder_at(&text, i) {
                let v = value(name)?;
                out.push_str(&if form == Form::Json { json_escaped(&v) } else { v });
                i = end;
                continue;
            }
            if rest.starts_with("${if ") || rest.starts_with("${end}") || rest.starts_with("${else}") {
                return Err("${if …}, ${else} or ${end} outside a block".into());
            }
        }
        let c = rest.chars().next().expect("a character");
        out.push(c);
        i += c.len_utf8();
    }
    Ok(out)
}

/// The names a text uses (§2.1): in placeholders and block markers.
pub fn names_in(text: &str) -> Vec<String> {
    let mut names: Vec<String> = Vec::new();
    let b = text.as_bytes();
    let mut i = 0;
    while let Some(off) = text[i..].find("${") {
        let at = i + off;
        i = at + 2;
        if at > 0 && b[at - 1] == b'$' && (at < 2 || b[at - 2] != b'$') {
            continue;
        }
        let mut k = at + 2;
        if text[k..].starts_with("if ") {
            k += 3;
            if text[k..].starts_with('!') {
                k += 1;
            }
        }
        let n = text[k..].bytes().take_while(|c| c.is_ascii_uppercase() || c.is_ascii_digit() || *c == b'_').count();
        if n == 0 || !b[k].is_ascii_uppercase() {
            continue;
        }
        let tail = &text[k + n..];
        if tail.starts_with('}') || tail.starts_with(":json}") || tail.starts_with(":keep}") {
            let name = text[k..k + n].to_owned();
            if !names.contains(&name) {
                names.push(name);
            }
        }
    }
    names
}

/// The names a file declares in `host_values` (§2.1), each with whether it is refreshed (`refresh: request`).
fn declared_names(harness: &Value) -> Vec<(String, bool)> {
    harness
        .get("host_values")
        .and_then(Value::as_array)
        .into_iter()
        .flatten()
        .filter_map(|n| match n {
            Value::String(s) => Some((s.clone(), false)),
            Value::Object(m) => m.get_str("name").map(|s| (s.to_owned(), m.get_str("refresh") == Some("request"))),
            _ => None,
        })
        .collect()
}

/// The declared names whose values the host gives again before every request (`refresh: request`, §2.1).
pub fn refresh_names(harness: &Value) -> Vec<String> {
    let mut names: Vec<String> = declared_names(harness).into_iter().filter(|(_, r)| *r).map(|(n, _)| n).collect();
    names.sort();
    names
}

/// Whether a text uses a refreshed name: a live text, filled before every request instead of at load (§2.1).
pub fn is_live(harness: &Value, text: &str) -> bool {
    let refresh = refresh_names(harness);
    !refresh.is_empty() && names_in(text).iter().any(|n| refresh.contains(n))
}

/// The live texts of a harness (§2.1): `prompt`, tools' `description` and `offered` strings that use a refreshed name,
/// and the `with.text` of `session_start` hooks with `refresh: request`.
pub fn live_texts(harness: &Value) -> Vec<String> {
    if refresh_names(harness).is_empty() {
        return Vec::new();
    }
    let mut texts = Vec::new();
    if let Some(p) = harness.get_str("prompt").filter(|p| is_live(harness, p)) {
        texts.push(p.to_owned());
    }
    for (_, t) in harness.get("tools").and_then(Value::as_object).into_iter().flat_map(Map::iter) {
        for k in ["description", "offered"] {
            if let Some(x) = t.get_str(k).filter(|x| is_live(harness, x)) {
                texts.push(x.to_owned());
            }
        }
    }
    for hook in harness.get("hooks").and_then(Value::as_array).into_iter().flatten() {
        if hook.get_str("refresh") == Some("request") {
            if let Some(t) = hook.get("with").and_then(|w| w.get_str("text")) {
                texts.push(t.to_owned());
            }
        }
    }
    texts
}

/// The names whose values a run with live texts logs (§2.1, §7 `values`): every name its live texts use, sorted.
pub fn live_names(harness: &Value) -> Vec<String> {
    let mut names: Vec<String> = Vec::new();
    for t in live_texts(harness) {
        for n in names_in(&t) {
            if !names.contains(&n) {
                names.push(n);
            }
        }
    }
    names.sort();
    names
}

/// A text filled with a map of values; a missing name or a value that isn't a string fails (§2.1).
pub fn fill_from(text: &str, values: &Map) -> Result<String, String> {
    fill_text(text, &|name: &str| match values.get(name) {
        Some(Value::String(v)) => Ok(v.clone()),
        _ => Err(format!("no value for ${{{name}}}")),
    })
}

/// The names a harness may use (§2.1): the standard ones and those it declares.
fn known_names(harness: &Value) -> Vec<String> {
    STANDARD_VALUES.iter().map(|s| s.to_string()).chain(declared_names(harness).into_iter().map(|(n, _)| n)).collect()
}

/// A name's value from a host's map (§2.1), or a load error.
fn value_of<'a>(known: &'a [String], values: &'a Map) -> impl Fn(&str) -> Result<String, String> + 'a {
    move |name: &str| {
        if !known.iter().any(|k| k == name) {
            return Err(format!("${{{name}}} is neither a standard host value nor declared in host_values"));
        }
        match values.get(name) {
            None => Err(format!("no value for ${{{name}}}")),
            Some(Value::String(v)) => Ok(v.clone()),
            Some(_) => Err(format!("the value of ${{{name}}} is not a string")),
        }
    }
}

/// Whether a hook's `with` has a string the host's values fill (§2.1).
pub fn with_has_placeholders(with: Option<&Value>) -> bool {
    with.and_then(Value::as_object).is_some_and(|w| w.iter().any(|(_, v)| v.as_str().is_some_and(|s| s.contains("${"))))
}

/// The strings of a hook's `with` filled with the host's values when the hook fires (§2.1): its members whose values
/// are strings; deeper strings stay as written. Fails when a value is missing or isn't a string.
pub fn fill_with(harness: &Value, with: &Value, values: &Map) -> Result<Value, String> {
    let known = known_names(harness);
    let value = value_of(&known, values);
    let Some(w) = with.as_object() else { return Ok(with.clone()) };
    let mut out = Map::new();
    for (k, v) in w.iter() {
        let filled = match v {
            Value::String(s) => Value::String(fill_text(s, &value)?),
            other => other.clone(),
        };
        out.insert(k.clone(), filled);
    }
    Ok(Value::Object(out))
}

/// The strings of every hook's `with` (§2.1), as `(hook id, member, text)`.
fn with_strings(harness: &Value) -> Vec<(String, String, String)> {
    let mut out = Vec::new();
    for hook in harness.get("hooks").and_then(Value::as_array).into_iter().flatten() {
        let id = hook.get_str("id").unwrap_or("").to_string();
        if let Some(w) = hook.get("with").and_then(Value::as_object) {
            for (member, v) in w.iter() {
                if let Some(text) = v.as_str() {
                    out.push((id.clone(), member.clone(), text.to_string()));
                }
            }
        }
    }
    out
}

/// The harness with its host values filled in (§2.1): `prompt` and every tool's `description`. Fails for a load
/// error: a name neither standard nor declared, a name without a value, a value that isn't a string, or `${if …}` /
/// `${end}` outside a block, in those texts or in hooks' `with` strings, which are checked here and filled when the
/// hook fires (`fill_with`). The harness itself is checked by `harness_errors`, not here.
pub fn fill_host_values(harness: &Value, values: &Map) -> Result<Value, String> {
    let known = known_names(harness);
    let value = value_of(&known, values);
    for (_, _, text) in with_strings(harness) {
        fill_text(&text, &value)?;
    }
    // A live text (one that uses a refreshed name) stays as written, its values checked.
    let filled = |text: &str| -> Result<String, String> {
        let out = fill_text(text, &value)?;
        Ok(if is_live(harness, text) { text.to_owned() } else { out })
    };
    let mut out = harness.clone();
    let Some(m) = out.as_object_mut() else { return Ok(out) };
    if let Some(Value::String(prompt)) = m.get("prompt") {
        let f = filled(prompt)?;
        m.insert("prompt", Value::String(f));
    }
    if let Some(Value::Object(tools)) = m.get_mut("tools") {
        let ids: Vec<String> = tools.keys().cloned().collect();
        for id in ids {
            if let Some(Value::Object(t)) = tools.get_mut(&id) {
                for k in ["description", "offered"] {
                    if let Some(Value::String(d)) = t.get(k) {
                        let f = filled(d)?;
                        t.insert(k, Value::String(f));
                    }
                }
            }
        }
    }
    Ok(out)
}

fn errors_with_texts(h: &Harness, mut errors: Vec<String>) -> Vec<String> {
    // The placeholders of hooks' `with` strings (§2.1): names standard or declared, blocks well formed.
    let known = known_names(&h.0);
    let checked = |name: &str| -> Result<String, String> {
        if known.iter().any(|k| k == name) {
            Ok("x".into())
        } else {
            Err(format!("${{{name}}} is neither a standard host value nor declared in host_values"))
        }
    };
    for (id, member, text) in with_strings(&h.0) {
        if let Err(e) = fill_text(&text, &checked) {
            errors.push(format!("hook {id}: with.{member}: {e}"));
        }
    }
    // Names a call may use (§8.3): the ids and aliases, none twice; a request's `tools` names declared tools.
    let empty = Map::new();
    let tools = h.tools().unwrap_or(&empty);
    let mut names: Vec<String> = tools.keys().cloned().collect();
    for (id, t) in tools.iter() {
        for alias in t.get("aliases").and_then(Value::as_array).into_iter().flatten().filter_map(Value::as_str) {
            if names.iter().any(|n| n == alias) {
                errors.push(format!("tools.{id}.aliases: {alias} names another tool or alias"));
            }
            names.push(alias.to_owned());
        }
    }
    for id in h.0.get("request").and_then(|r| r.get("tools")).and_then(Value::as_array).into_iter().flatten() {
        if let Some(id) = id.as_str().filter(|id| !tools.contains_key(id)) {
            errors.push(format!("request.tools: {id} is not a declared tool"));
        }
    }
    if let Some(schema) = h.0.get("request").and_then(|r| r.get("response_format")).and_then(|f| f.get("schema")) {
        if let Err(e) = compile_schema(schema) {
            errors.push(format!("request.response_format.schema: {e}"));
        }
    }
    if let Some(schema) = h.0.get("request").and_then(|r| r.get("reply_check")).and_then(|f| f.get("schema")) {
        if let Err(e) = compile_schema(schema) {
            errors.push(format!("request.reply_check.schema: {e}"));
        }
    }
    if let Some(strip) = h.0.get("session").and_then(|s| s.get("history")).and_then(|x| x.get_str("strip")) {
        if crate::conditions::ecma_regex(strip).is_none() {
            errors.push("session.history.strip: not a valid regular expression".to_owned());
        }
    }
    let mut declared: Vec<String> = Vec::new();
    for (n, _) in declared_names(&h.0) {
        if declared.contains(&n) {
            errors.push(format!("host_values: {n} is declared twice"));
        }
        declared.push(n);
    }
    if let Some(Value::Object(texts)) = h.0.get("texts") {
        for (name, template) in texts.iter() {
            let allowed = TEXTS.iter().find(|(n, _, _)| n == name).map_or(&[][..], |(_, p, _)| p);
            for (_, placeholder, _) in placeholders(template.as_str().unwrap_or("")) {
                if !allowed.contains(&placeholder) {
                    errors.push(format!("texts.{name}: {{{placeholder}}} is not one of its placeholders"));
                }
            }
        }
    }
    errors
}

/// A harness file with its includes resolved (§2): every object that is exactly `{$include: <path>}` is the document
/// at that path, relative to the including file, read as a harness file and resolved the same way. A file that
/// includes itself (directly or through others) or can't be read fails.
pub fn read_harness_file(path: &std::path::Path) -> Result<Value, String> {
    read_included(path, &[])
}

fn read_included(path: &std::path::Path, seen: &[std::path::PathBuf]) -> Result<Value, String> {
    let full = std::fs::canonicalize(path).map_err(|e| format!("{}: {e}", path.display()))?;
    if seen.contains(&full) {
        return Err(format!("{} includes itself", path.display()));
    }
    let text = std::fs::read_to_string(&full).map_err(|e| format!("{}: {e}", path.display()))?;
    let mut chain = seen.to_vec();
    chain.push(full.clone());
    let base = full.parent().map(std::path::Path::to_path_buf).unwrap_or_default();
    resolve_includes(read_harness(&text)?, &base, &chain)
}

fn resolve_includes(v: Value, base: &std::path::Path, seen: &[std::path::PathBuf]) -> Result<Value, String> {
    Ok(match v {
        Value::Array(items) => {
            Value::Array(items.into_iter().map(|x| resolve_includes(x, base, seen)).collect::<Result<_, _>>()?)
        }
        Value::Object(m) => {
            if m.len() == 1 {
                if let Some(Value::String(p)) = m.get("$include") {
                    return read_included(&base.join(p), seen);
                }
            }
            let mut out = Map::new();
            for (k, x) in m.iter() {
                out.insert(k.clone(), resolve_includes(x.clone(), base, seen)?);
            }
            Value::Object(out)
        }
        other => other,
    })
}
