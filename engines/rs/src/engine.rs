//! The run loop (spec §8), hooks (§5, §6) and child runs (§10).

use crate::harness::{
    fill, fill_with, harness_errors, live_names, refresh_names, spawn_input, with_has_placeholders, Event, Harness,
    Hook, TEXTS, TURN,
};
use crate::log::{call_id, in_scope, kind, view_resolved, Entry, Log, Scope};
use crate::render::{render_parts, reply_check, values_of, ToolCall};
use crate::schema::{argument_reasons, compile_schema, required_reasons, Check};
use crate::value::{
    argument_text, canon, canonical, excerpt, is_json, lenient_read, parse_json, python_dumps_text, sorted_ascii_text,
    ArgumentForm, Map, Value, REPAIRS,
};
use std::collections::{HashMap, HashSet};

pub use crate::render::Request;

/// Why a host can't answer (§8, §12.2): an infrastructure failure, or the host ends the run (`host_end`).
#[derive(Clone, Debug, PartialEq, Eq)]
pub enum HostError {
    /// The model, a binding or the host failed: the run ends with `infra_failure` (§3.3, §12.2).
    Infra(String),
    /// The host ends the run (its user left, `timeout_ms` passed): `host_end` (§12.2).
    End(String),
}

impl std::fmt::Display for HostError {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        match self {
            HostError::Infra(m) => write!(f, "infrastructure failure: {m}"),
            HostError::End(m) => write!(f, "host end: {m}"),
        }
    }
}

impl std::error::Error for HostError {}

/// What the engine needs from a host (§13). The engine checks every answer: a model response, a binding's answer
/// and an interrupt are JSON values whose shape is part of the interface (§3.3, §11, §14).
pub trait Host {
    /// The next user message, or `None` when the conversation is over.
    fn user(&mut self) -> Result<Option<String>, HostError>;
    /// The model's response to a request (§14 shape).
    fn model(&mut self, request: &Request) -> Result<Value, HostError>;
    /// Call the binding of a tool or handler; the answer (`{ok, result}` / `{ok, error}`) is checked by the engine.
    fn call(&mut self, id: &str, input: &Value) -> Result<Value, HostError>;
    /// Call the binding of a tool for the model's call `call_id`, its id in the log (§7), which a host that runs the
    /// model's calls itself (a hosted run, §15) matches its own to. By default `call`.
    fn call_tool(&mut self, id: &str, input: &Value, _call_id: &str) -> Result<Value, HostError> {
        self.call(id, input)
    }
    /// Hears every log entry as it is appended, children's included (a hosted run reads the log as it grows).
    fn entry(&mut self, _entry: &Entry) {}
    /// Interrupts (`{source, text}`) queued for delivery at this step boundary, in arrival order (§11).
    fn interrupts(&mut self, _step: u64) -> Vec<Value> {
        Vec::new()
    }
    /// A replacement harness to take at this step boundary (§12.3).
    fn harness(&mut self, _step: u64) -> Option<Value> {
        None
    }
    /// The reasons text for arguments that failed a tool's input schema, from the host's own validator; `None` or
    /// `null` for the engine's (§8.1). Anything else but a string is an infrastructure failure. After a `pre_check`
    /// `modify`, `args` are the modified ones.
    fn reasons(&mut self, _tool: &str, _args: &Value) -> Option<Value> {
        None
    }
    /// The host's values at this moment, for the strings of a hook's `with` when the hook fires and for the refreshed
    /// names before every request (§2.1); `None` for a host without any.
    fn host_values(&mut self) -> Option<Map> {
        None
    }
    /// The host's part of an engine text, `{host}` (§8.2): for `unknown_tool`, from the name the model called and its
    /// argument text; `None` or `null` for "", anything else but a string an infrastructure failure.
    fn host_text(&mut self, _text: &str, _tool: &str, _args: &str) -> Option<Value> {
        None
    }
    /// Results of detached runs (§13.2) that finished since the last call, `{id, text}` in the order they finished.
    /// Asked at every top-level step boundary and before the next user message.
    fn detached(&mut self, _step: u64) -> Vec<Value> {
        Vec::new()
    }
    /// Asked when the conversation has no user message left: wait for the detached runs still running whose results
    /// go to the next turn, and return their results (none when none runs).
    fn wait_detached(&mut self) -> Vec<Value> {
        Vec::new()
    }
    /// Run a reply's calls together (`tool_concurrency: parallel`, §8): the answers with the index of their call, in
    /// the order they finished; a launch's answer is the list `launch` would give. By default one after another.
    fn call_parallel(&mut self, calls: &[Parallel]) -> Result<Vec<(usize, Value)>, HostError> {
        calls
            .iter()
            .enumerate()
            .map(|(i, c)| {
                match c {
                    Parallel::Call(id, input) => self.call(id, input),
                    Parallel::Launch(request) => self.launch(request),
                }
                .map(|a| (i, a))
            })
            .collect()
    }
    /// Run the launched runs of a tool or handler with `launch` (§3.2, §13.1): `request` is `{id, harness, tasks,
    /// history?, max_concurrent?}`; the answer is a list, one per task in task order, each the run's answer (its
    /// `end`'s `result`, else its last assistant text). A run without an answer is an infrastructure failure. By
    /// default the host launches no runs.
    fn launch(&mut self, _request: &Value) -> Result<Value, HostError> {
        Err(HostError::Infra("the host launches no runs".into()))
    }
    /// The host's count of a hook's request (§5.5), `{tokens}` or `{tokens, messages}`, for a hook whose `when` or
    /// `cut` counts tokens; `input` is the hook input without `view`. `None` for a host that counts none.
    fn tokens(&mut self, _input: &Value) -> Option<Value> {
        None
    }
    /// The messages a launched run starts from (§13.1), or `None`; asked once, at the run's start.
    fn history(&mut self) -> Option<Value> {
        None
    }
    /// The session a top-level run belongs to (§13.3), `{id, position, runs?, carry?, resume?}`, or `None`; asked
    /// once, before `run_start`.
    fn session(&mut self) -> Option<Value> {
        None
    }
}

/// A call of a reply that runs with the others (`tool_concurrency: parallel`, §8): a binding's `(id, input)`, or the
/// launch request of a tool with `launch` (§13.1).
#[derive(Clone, Debug, PartialEq)]
pub enum Parallel {
    Call(String, Value),
    Launch(Value),
}

impl<H: Host + ?Sized> Host for &mut H {
    fn user(&mut self) -> Result<Option<String>, HostError> {
        (**self).user()
    }
    fn model(&mut self, request: &Request) -> Result<Value, HostError> {
        (**self).model(request)
    }
    fn call(&mut self, id: &str, input: &Value) -> Result<Value, HostError> {
        (**self).call(id, input)
    }
    fn call_tool(&mut self, id: &str, input: &Value, call_id: &str) -> Result<Value, HostError> {
        (**self).call_tool(id, input, call_id)
    }
    fn entry(&mut self, entry: &Entry) {
        (**self).entry(entry)
    }
    fn interrupts(&mut self, step: u64) -> Vec<Value> {
        (**self).interrupts(step)
    }
    fn harness(&mut self, step: u64) -> Option<Value> {
        (**self).harness(step)
    }
    fn host_values(&mut self) -> Option<Map> {
        (**self).host_values()
    }
    fn reasons(&mut self, tool: &str, args: &Value) -> Option<Value> {
        (**self).reasons(tool, args)
    }
    fn host_text(&mut self, text: &str, tool: &str, args: &str) -> Option<Value> {
        (**self).host_text(text, tool, args)
    }
    fn detached(&mut self, step: u64) -> Vec<Value> {
        (**self).detached(step)
    }
    fn wait_detached(&mut self) -> Vec<Value> {
        (**self).wait_detached()
    }
    fn call_parallel(&mut self, calls: &[Parallel]) -> Result<Vec<(usize, Value)>, HostError> {
        (**self).call_parallel(calls)
    }
    fn launch(&mut self, request: &Value) -> Result<Value, HostError> {
        (**self).launch(request)
    }
    fn tokens(&mut self, input: &Value) -> Option<Value> {
        (**self).tokens(input)
    }
    fn history(&mut self) -> Option<Value> {
        (**self).history()
    }
    fn session(&mut self) -> Option<Value> {
        (**self).session()
    }
}

impl<H: Host + ?Sized> Host for Box<H> {
    fn user(&mut self) -> Result<Option<String>, HostError> {
        (**self).user()
    }
    fn model(&mut self, request: &Request) -> Result<Value, HostError> {
        (**self).model(request)
    }
    fn call(&mut self, id: &str, input: &Value) -> Result<Value, HostError> {
        (**self).call(id, input)
    }
    fn call_tool(&mut self, id: &str, input: &Value, call_id: &str) -> Result<Value, HostError> {
        (**self).call_tool(id, input, call_id)
    }
    fn entry(&mut self, entry: &Entry) {
        (**self).entry(entry)
    }
    fn interrupts(&mut self, step: u64) -> Vec<Value> {
        (**self).interrupts(step)
    }
    fn harness(&mut self, step: u64) -> Option<Value> {
        (**self).harness(step)
    }
    fn host_values(&mut self) -> Option<Map> {
        (**self).host_values()
    }
    fn reasons(&mut self, tool: &str, args: &Value) -> Option<Value> {
        (**self).reasons(tool, args)
    }
    fn host_text(&mut self, text: &str, tool: &str, args: &str) -> Option<Value> {
        (**self).host_text(text, tool, args)
    }
    fn detached(&mut self, step: u64) -> Vec<Value> {
        (**self).detached(step)
    }
    fn wait_detached(&mut self) -> Vec<Value> {
        (**self).wait_detached()
    }
    fn call_parallel(&mut self, calls: &[Parallel]) -> Result<Vec<(usize, Value)>, HostError> {
        (**self).call_parallel(calls)
    }
    fn launch(&mut self, request: &Value) -> Result<Value, HostError> {
        (**self).launch(request)
    }
    fn tokens(&mut self, input: &Value) -> Option<Value> {
        (**self).tokens(input)
    }
    fn history(&mut self) -> Option<Value> {
        (**self).history()
    }
    fn session(&mut self) -> Option<Value> {
        (**self).session()
    }
}

/// How a run ended (§12.2).
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Reason {
    Stop,
    Limit,
    InfraFailure,
    HostEnd,
    HarnessEnd,
    Deferred,
}

impl Reason {
    pub fn name(self) -> &'static str {
        match self {
            Reason::Stop => "stop",
            Reason::Limit => "limit",
            Reason::InfraFailure => "infra_failure",
            Reason::HostEnd => "host_end",
            Reason::HarnessEnd => "harness_end",
            Reason::Deferred => "deferred",
        }
    }
}

/// Why the run loop stops: the run ends with `stop` or `limit`, an infrastructure failure, or the host's end.
enum Halt {
    Ended(Reason),
    Infra,
    HostEnd,
}

impl From<HostError> for Halt {
    fn from(e: HostError) -> Self {
        match e {
            HostError::Infra(_) => Halt::Infra,
            HostError::End(_) => Halt::HostEnd,
        }
    }
}

type Step<T> = Result<T, Halt>;

const LIMITS: [&str; 6] =
    ["max_steps", "max_tool_calls", "max_depth", "max_continues", "max_hook_text", "max_context_text"];
/// The defaults (§12.1); `max_context_text`'s is the run's `max_hook_text`.
const DEFAULTS: [f64; 6] = [1000.0, 1000.0, 1.0, 3.0, 4000.0, 4000.0];

/// The limits a run has (§12.1), in the order of `LIMITS`.
#[derive(Clone, Copy, Debug)]
struct Limits([f64; 6]);

impl Limits {
    fn top(harness: &Harness) -> Limits {
        let mut l = DEFAULTS;
        for (i, name) in LIMITS.iter().enumerate() {
            if let Some(v) = harness.limit(name) {
                l[i] = v;
            }
        }
        if harness.limit("max_context_text").is_none() {
            l[5] = l[4];
        }
        Limits(l)
    }

    fn context_text(&self) -> usize {
        self.get("max_context_text") as usize
    }

    fn get(&self, name: &str) -> f64 {
        self.0[LIMITS.iter().position(|n| *n == name).expect("a limit")]
    }

    fn hook_text(&self) -> usize {
        self.get("max_hook_text") as usize
    }
}

/// Decisions each event allows besides `allow` (§4).
fn allowed(event: Event) -> &'static [&'static str] {
    match event {
        Event::SessionStart => &["add_context"],
        Event::UserPrompt => &["deny", "replace", "add_context"],
        Event::PreRequest => &["replace_context", "add_context", "rewrite", "end"],
        Event::PostResponse => &["modify", "retry", "end"],
        Event::PreCheck => &["modify", "reject"],
        Event::PreTool => &["deny", "modify", "add_context", "defer"],
        Event::PostTool => &["replace", "add_context", "end"],
        Event::Stop => &["continue", "add_context", "end"],
        Event::Interrupt => &["deny", "add_context"],
    }
}

/// What a failed built-in check becomes (§6).
fn push_back(event: Event) -> &'static str {
    match event {
        Event::PreTool | Event::UserPrompt | Event::Interrupt => "deny",
        Event::Stop => "continue",
        Event::PostTool => "add_context",
        Event::SessionStart | Event::PreRequest | Event::PostResponse | Event::PreCheck => "allow",
    }
}

const ENDS_CHAIN: [&str; 6] = ["deny", "continue", "retry", "end", "reject", "defer"];
/// The placement members of an unwrapped text (§5.4): its role, how it joins a neighbour, how long it stays.
const PLACEMENT: [&str; 4] = ["role", "join", "lead", "transient"];
/// What the response says beyond its text and calls, logged in the `assistant` entry as given (§7, §14).
const RESPONSE_EXTRAS: [&str; 6] = ["reasoning", "reasoning_opaque", "usage", "finish", "failure", "cached"];
/// The decisions that take `wrap: false` beside their `text` on one event (§5.4, 0.7.6): the text is the tool message.
const WRAPPED_RESULTS: [(Event, &str); 2] = [(Event::PreTool, "deny"), (Event::PostTool, "replace")];

/// A hook's decision (§5.4).
#[derive(Clone, Debug)]
struct Decision {
    hook: String,
    decision: String,
    text: Option<String>,
    args: Option<Value>,
    keep: Option<f64>,
    wrap: Option<bool>,
    /// `pre_check` `modify` (§5.4): which text later requests show, the text logged, and the hook's own text.
    shown: Option<String>,
    args_text: Option<String>,
    given: Option<String>,
    /// `post_response` `modify`: the calls that run.
    calls: Option<Value>,
    /// `retry`.
    keep_reply: Option<bool>,
    replace_context: Option<Value>,
    /// `session_start` `add_context`: the context message (§5.4); `replace_context`: the list and the system prompt.
    message: Option<Value>,
    messages: Option<Value>,
    system: Option<String>,
    /// 0.7.3's members, logged as given: `role`, `join`, `lead`, `transient`, `request`, `sticky`, `results`; 0.7.7's
    /// `render` and `carry`.
    extra: Map,
    /// A `post_response` decision's host-run calls (§5.4): each tool and its arguments.
    host_calls: Option<Vec<(String, Value)>>,
}

impl Decision {
    fn new(hook: &Hook, decision: &str, text: Option<String>) -> Self {
        Decision {
            hook: hook.id.clone(),
            decision: decision.into(),
            text,
            args: None,
            keep: None,
            wrap: None,
            shown: None,
            args_text: None,
            given: None,
            calls: None,
            keep_reply: None,
            replace_context: None,
            message: None,
            messages: None,
            system: None,
            extra: Map::new(),
            host_calls: None,
        }
    }

    /// A `replace_context` decision from its members (`replacement`).
    fn replacing(hook: &Hook, rc: Map) -> Self {
        let mut d = Decision::new(hook, "replace_context", rc.get_str("text").map(str::to_owned));
        d.keep = rc.get("keep").and_then(Value::as_f64);
        d.wrap = rc.get("wrap").and_then(Value::as_bool);
        d.messages = rc.get("messages").cloned();
        d.system = rc.get_str("system").map(str::to_owned);
        d
    }
}

/// What a handler's decision adds beside its own members (§5.4, §13.3): host-run calls, and `render` or `carry`.
type More = (Option<Vec<(String, Value)>>, Map);

/// The events whose `add_context` takes `wrap` (§5.4); `continue` takes it too.
const WRAPS: [Event; 3] = [Event::UserPrompt, Event::PreRequest, Event::Stop];

/// The event's members of a hook input (§5.3).
#[derive(Default)]
struct Members {
    call: Option<(String, Value)>,
    /// `pre_check`: the model's argument text, and its text when it wasn't JSON.
    raw: Option<String>,
    malformed: Option<String>,
    result: Option<Value>,
    message: Option<String>,
    interrupt: Option<(String, String)>,
    continued: Option<u64>,
    /// `post_response`: the reply and the messages of the request it answers.
    reply: Option<Value>,
    context: Option<Value>,
    /// How many of `context`'s first messages are context messages (§9.3), and their groups.
    head: usize,
    groups: Vec<String>,
}

/// One run: the top level or a child (§10). Runs are kept on a stack; a child's ancestors are below it.
struct Run {
    harness: Harness,
    scope: Scope,
    limits: Limits,
    /// Requests and tool calls of this run and its children (§8, §10).
    steps_used: u64,
    tool_calls_used: u64,
    last_text: String,
    /// The step at which this run's latest user message was admitted (§5.3).
    turn: u64,
    schemas: HashMap<String, Check>,
    /// The parent's hooks, each with the index of the run whose harness declared it (§10).
    inherited: Vec<(Hook, usize)>,
    /// Detached results to deliver as the next user messages (§13.2), `(id, text)` in the order they finished.
    held: Vec<(String, String)>,
    /// The current reply as logged and modified, for `post_tool` hooks (§5.3).
    reply: Option<Value>,
    /// Each hook's latest firing (§5.5 `changed`): its seq and filled `with`.
    fired: HashMap<String, (usize, Value)>,
    /// The reply's calls beyond their tool's `max_per_reply` (§8).
    over: HashSet<String>,
    /// Compiled response formats' schemas, by canonical form (§5.3).
    formats: HashMap<String, Check>,
    /// The latest `carry` of this run's `stop` hooks, for its `run_end` (§13.3).
    carried: Option<String>,
    /// The `result` of the `end` that ended the run, for its `run_end` (§13.1).
    ended: Option<Value>,
    /// The reply's deferred calls (§8), in the order the reply's calls run.
    deferred: Vec<String>,
}

fn compile(harness: &Harness) -> HashMap<String, Check> {
    let mut schemas = HashMap::new();
    let mut put = |key: String, schema: &Value| {
        schemas.insert(key, compile_schema(schema).expect("a valid harness's schemas compile"));
    };
    for (id, t) in harness.tools().into_iter().flat_map(Map::iter) {
        if id == "core_spawn" {
            put("tools.core_spawn.input".into(), spawn_input());
        }
        if let Some(s) = t.get("input") {
            put(format!("tools.{id}.input"), s);
        }
        if let Some(s) = t.get("output") {
            put(format!("tools.{id}.output"), s);
        }
    }
    for (id, h) in harness.handlers().into_iter().flat_map(Map::iter) {
        if let Some(s) = h.get("input") {
            put(format!("handlers.{id}.input"), s);
        }
    }
    schemas
}

impl Run {
    fn new(harness: Harness, scope: Scope, limits: Limits, inherited: Vec<(Hook, usize)>) -> Run {
        let schemas = compile(&harness);
        Run {
            harness,
            scope,
            limits,
            steps_used: 0,
            tool_calls_used: 0,
            last_text: String::new(),
            turn: 0,
            schemas,
            inherited,
            held: Vec::new(),
            reply: None,
            fired: HashMap::new(),
            over: HashSet::new(),
            formats: HashMap::new(),
            carried: None,
            ended: None,
            deferred: Vec::new(),
        }
    }

    /// A call's argument text in this run's harness's form (§9.4), compact or indented.
    fn argument_text(&self, args: &Value, raw: Option<&str>, indented: bool) -> String {
        // An empty `raw` reads as {} (§14): only `as_sent` keeps it.
        let model = raw.filter(|r| !r.is_empty());
        let own = || argument_text(args, false).expect("checked arguments");
        match self.harness.argument_form() {
            ArgumentForm::ModelOrder => argument_text(args, indented).expect("checked arguments"),
            ArgumentForm::SortedAscii => {
                let raw = model.map_or_else(own, str::to_owned);
                sorted_ascii_text(&raw, indented).expect("checked arguments")
            }
            ArgumentForm::PythonDumps(ascii) => {
                let raw = model.map_or_else(own, str::to_owned);
                python_dumps_text(&raw, indented, ascii).expect("checked arguments")
            }
            ArgumentForm::AsSent => match raw {
                Some(r) if !indented => r.to_owned(),
                _ => argument_text(args, indented).expect("checked arguments"),
            },
        }
    }

    /// The argument text of arguments a `pre_check` hook modified (§5.4, §9.4): the hook's `args_text`, else the
    /// arguments written as for a call without `raw`.
    fn modified_text(&self, args: &Value, given: Option<&str>, indented: bool) -> String {
        match given {
            None => self.argument_text(args, None, indented),
            Some(g) if !indented => g.to_owned(),
            Some(g) => self.argument_text(args, Some(g), true),
        }
    }

    /// One of the engine's texts (§8.2): the harness's wording, else the default.
    fn text(&self, name: &str, values: &[(&str, &str)]) -> String {
        let default = TEXTS.iter().find(|(n, _, _)| *n == name).and_then(|(_, _, d)| *d).unwrap_or("");
        fill(self.harness.text(name).unwrap_or(default), values)
    }
}

/// A call ready to run: the tool it resolves to, its arguments; `spawn`, the answer of a `core_spawn` call.
struct Ready {
    call: Call,
    id: String,
    args: Value,
    spawn: Option<(bool, Value)>,
}

/// A tool call of the response as the log holds it (§7), with what the response gave for it.
#[derive(Clone)]
struct Call {
    logged: Value,
    id: String,
    tool: String,
    args: Value,
    args_text: Option<String>,
    malformed: Option<String>,
    raw: Option<String>,
    parse_error: String,
}

struct Engine<'h> {
    host: &'h mut dyn Host,
    log: Log,
    /// The current step (§8), shared by every run in the log.
    step: u64,
    runs: Vec<Run>,
    /// The session the top-level run belongs to (§13.3), and `${CARRY}`, what its previous run handed on.
    session: Option<Value>,
    carry: String,
}

/// Run a valid harness to its end on a host and return the log (§8).
pub fn run(harness: &Harness, host: &mut dyn Host) -> Log {
    let mut engine = Engine { host, log: Log::new(), step: 0, runs: Vec::new(), session: None, carry: String::new() };
    engine.runs.push(Run::new(harness.clone(), Scope::TOP, Limits::top(harness), Vec::new()));
    engine.run(None);
    engine.log
}

/// The source of an interrupt: an id as in §3.1.
fn is_source(s: &str) -> bool {
    (1..=64).contains(&s.len()) && s.bytes().all(|b| b.is_ascii_alphanumeric() || b == b'_' || b == b'-')
}

/// The form of the engine's own call ids (§7), which a provider's id may not take.
fn is_engine_id(s: &str) -> bool {
    let Some(rest) = s.strip_prefix('c') else { return false };
    let Some((a, b)) = rest.split_once('-') else { return false };
    !a.is_empty() && !b.is_empty() && a.bytes().all(|c| c.is_ascii_digit()) && b.bytes().all(|c| c.is_ascii_digit())
}

fn obj(members: Vec<(&str, Value)>) -> Map {
    let mut m = Map::new();
    for (k, v) in members {
        m.insert(k, v);
    }
    m
}

impl Engine<'_> {
    fn cur(&self) -> &Run {
        self.runs.last().expect("a run")
    }

    fn cur_mut(&mut self) -> &mut Run {
        self.runs.last_mut().expect("a run")
    }

    fn is_child(&self) -> bool {
        self.runs.len() > 1
    }

    fn append(&mut self, kind: &str, members: Map) {
        let scope = self.cur().scope.clone();
        let entry = self.log.append(&scope, kind, members);
        self.host.entry(entry);
    }

    /// The hooks of the current run: inherited ones first (§10), each with the run that declared it.
    fn hooks(&self) -> Vec<(Hook, usize)> {
        let index = self.runs.len() - 1;
        let run = self.cur();
        run.inherited.iter().cloned().chain(run.harness.hooks().into_iter().map(|h| (h, index))).collect()
    }

    /// Run the current run to its end. A child's only user message is its task; the top level asks the host.
    fn run(&mut self, task: Option<String>) -> Reason {
        let mut members = obj(vec![
            ("harness_hash", Value::from(self.cur().harness.hash())),
            ("depth", Value::from(self.cur().scope.depth)),
        ]);
        let mut failed = false;
        if !self.is_child() {
            match check_session(self.host.session()) {
                Ok(s) => self.session = s,
                Err(()) => failed = true,
            }
            if let Some(s) = &self.session {
                self.carry = s.get_str("carry").unwrap_or_default().to_owned();
                let mut shown = obj(vec![("id", s.get("id").cloned().unwrap_or(Value::Null))]);
                shown.insert("position", s.get("position").cloned().unwrap_or(Value::Null));
                if !self.carry.is_empty() {
                    shown.insert("carry", Value::from(self.carry.clone()));
                }
                members.insert("session", Value::Object(shown));
            }
        }
        self.append("run_start", members);
        let body = if failed { Err(Halt::Infra) } else { self.body(task) };
        let reason = match body {
            Err(Halt::Ended(r)) => r,
            Err(Halt::Infra) => Reason::InfraFailure,
            Err(Halt::HostEnd) => Reason::HostEnd,
            Ok(()) => unreachable!("a run ends by a halt"),
        };
        let mut end = obj(vec![("reason", Value::from(reason.name()))]);
        if reason == Reason::Deferred {
            end.insert("deferred", Value::Array(self.cur().deferred.iter().cloned().map(Value::from).collect()));
        }
        if let Some(c) = self.cur().carried.clone() {
            end.insert("carry", Value::from(c));
        }
        if let Some(r) = self.cur().ended.clone().filter(|_| reason == Reason::HarnessEnd) {
            end.insert("result", r);
        }
        self.append("run_end", end);
        reason
    }

    fn body(&mut self, task: Option<String>) -> Step<()> {
        if !self.is_child() {
            self.refresh(true)?;
        }
        self.start()?;
        let resume = if self.is_child() { None } else { self.session.as_ref().and_then(|s| s.get("resume")).cloned() };
        if let Some(r) = &resume {
            self.resume(r)?;
        } else if !self.is_child() {
            self.history()?;
        }
        if resume.is_some() || (!self.is_child() && self.cur().harness.option("start") == Some("request")) {
            self.take_turn()?; // the first turn has no user message (§8 step 2, §13.3)
        }
        let mut pending = task;
        loop {
            let mut source = None;
            let text = if self.is_child() {
                pending.take()
            } else {
                // Detached results for the next turn come first (§13.2); then the user; then the runs still running.
                let results = self.host.detached(self.step);
                self.take_detached(results)?;
                let mut text = None;
                if self.cur().held.is_empty() {
                    text = self.host.user()?;
                    if text.is_none() {
                        let results = self.host.wait_detached();
                        self.take_detached(results)?;
                    }
                }
                if text.is_none() && !self.cur().held.is_empty() {
                    let (id, held) = self.cur_mut().held.remove(0);
                    source = Some(id);
                    text = Some(held);
                }
                text
            };
            let Some(text) = text else { return Err(Halt::Ended(Reason::Stop)) };
            let decisions =
                self.chain(Event::UserPrompt, Members { message: Some(text.clone()), ..Members::default() }, None)?;
            if decisions.iter().any(|d| d.decision == "deny") {
                continue;
            }
            let replaced = decisions.iter().rev().find(|d| d.decision == "replace").and_then(|d| d.text.clone());
            let mut members = obj(vec![("text", Value::from(replaced.unwrap_or(text)))]);
            if let Some(id) = source {
                members.insert("detached", Value::from(id));
            }
            self.append("user", members);
            let step = self.step;
            self.cur_mut().turn = step;
            self.take_turn()?;
        }
    }

    /// A launched run's first messages, the caller's history its binding hands over (§13.1): logged once, after the
    /// `system` entry, when there are any.
    fn history(&mut self) -> Step<()> {
        // The session's earlier runs as the file's `session.history` selects them (§13.3), first.
        let mut all = Vec::new();
        if let (Some(decl), Some(session)) =
            (self.cur().harness.0.get("session").and_then(|s| s.get("history")), &self.session)
        {
            let runs = session.get("runs").and_then(Value::as_array).cloned().unwrap_or_default();
            all = crate::conditions::session_history(&runs, decl);
        }
        if let Some(messages) = self.host.history().filter(|v| !v.is_null()) {
            let fine =
                messages.as_array().is_some_and(|m| m.iter().all(crate::conditions::is_message)) && is_json(&messages);
            if !fine {
                return Err(Halt::Infra);
            }
            all.extend(messages.as_array().cloned().unwrap_or_default());
        }
        if !all.is_empty() {
            self.append("history", obj(vec![("messages", Value::Array(all))]));
        }
        Ok(())
    }

    /// A run that resumes a deferring run's conversation (§13.3): the `resume` entry, then each deferred call's answer
    /// as its `tool_result`, in the order of the calls; no hooks run for them, and they are no calls of this run.
    fn resume(&mut self, resume: &Value) -> Step<()> {
        let conv = resume.get("conversation").and_then(Value::as_array).cloned().unwrap_or_default();
        let answers = resume.get("answers").and_then(Value::as_array).cloned().unwrap_or_default();
        let open: Vec<Value> = match conv.iter().rposition(|m| m.get_str("role") == Some("assistant")) {
            None => Vec::new(),
            Some(last) => {
                let answered: HashSet<&str> = conv[last + 1..]
                    .iter()
                    .filter(|m| m.get_str("role") == Some("tool"))
                    .filter_map(|m| m.get_str("call_id"))
                    .collect();
                let calls = conv[last].get("tool_calls").and_then(Value::as_array).cloned().unwrap_or_default();
                calls.into_iter().filter(|c| !c.get_str("call_id").is_some_and(|id| answered.contains(id))).collect()
            }
        };
        let given: HashSet<&str> = answers.iter().filter_map(|a| a.get_str("call_id")).collect();
        let open_ids: HashSet<&str> = open.iter().filter_map(|c| c.get_str("call_id")).collect();
        if open.is_empty() || given.len() != answers.len() || given != open_ids {
            return Err(Halt::Infra);
        }
        self.append("resume", obj(vec![("messages", Value::Array(conv.clone()))]));
        for c in &open {
            let cid = c.get_str("call_id").unwrap_or_default();
            let a = answers.iter().find(|a| a.get_str("call_id") == Some(cid)).expect("an answer");
            let tool = c.get_str("tool").unwrap_or_default();
            let id = self.cur().harness.resolve_tool(tool);
            let (ok, value) = if a.get("expired") == Some(&Value::Bool(true)) {
                let name = self.cur().harness.shown_name(tool);
                (false, Value::from(self.cur().text("deferred_expired", &[("tool", &name)])))
            } else if a.get("ok") == Some(&Value::Bool(true)) {
                let answer =
                    obj(vec![("ok", true.into()), ("result", a.get("result").cloned().unwrap_or(Value::Null))]);
                let schema = id.as_ref().and_then(|i| self.cur().schemas.get(&format!("tools.{i}.output")));
                check_answer(Value::Object(answer), schema)?
            } else {
                (false, a.get("text").cloned().unwrap_or(Value::Null))
            };
            let call = Call {
                logged: Value::Null,
                id: cid.to_owned(),
                tool: tool.to_owned(),
                args: Value::Null,
                args_text: None,
                malformed: None,
                raw: None,
                parse_error: String::new(),
            };
            self.result(&call, id.as_deref().unwrap_or(tool), ok, value);
        }
        Ok(())
    }

    /// Run the `session_start` hooks and log the assembled system prompt (§9.1).
    fn start(&mut self) -> Step<()> {
        let contexts = self.chain(Event::SessionStart, Members::default(), None)?;
        let mut system = self.cur().harness.prompt().to_owned();
        // Contexts with `message` are context messages, not part of the system prompt (§9.1).
        for d in contexts.into_iter().filter(|d| d.message.is_none()) {
            system.push_str("\n\n");
            system.push_str(&crate::render::hook_wrapper(
                "session_start",
                &d.hook,
                &d.decision,
                d.text.as_deref().unwrap_or(""),
            ));
        }
        self.append("system", obj(vec![("text", Value::from(system))]));
        Ok(())
    }

    /// The top-level step boundary (§8 step 3.1): a replacement harness, then queued interrupts.
    fn boundary(&mut self) -> Step<()> {
        if let Some(next) = self.host.harness(self.step).filter(|v| !v.is_null()) {
            if !harness_errors(&next).is_empty() {
                return Err(Halt::Infra);
            }
            let harness = Harness::new(next);
            let run = self.cur_mut();
            run.limits = Limits::top(&harness);
            run.schemas = compile(&harness);
            run.harness = harness;
            let hash = self.cur().harness.hash();
            self.append("harness_changed", obj(vec![("harness_hash", Value::from(hash))]));
            self.refresh(true)?;
            self.start()?;
            if self.cur().steps_used as f64 >= self.cur().limits.get("max_steps") {
                return Err(Halt::Ended(Reason::Limit));
            }
        }
        for interrupt in self.host.interrupts(self.step) {
            let source = interrupt.get_str("source").filter(|s| is_source(s));
            let text = interrupt.get_str("text");
            let (Some(source), Some(text), Value::Object(_)) = (source, text, &interrupt) else {
                return Err(Halt::Infra);
            };
            let (source, text) = (source.to_owned(), text.to_owned());
            let members = Members { interrupt: Some((source.clone(), text.clone())), ..Members::default() };
            let decisions = self.chain(Event::Interrupt, members, None)?;
            if decisions.iter().any(|d| d.decision == "deny") {
                continue;
            }
            let step = self.step;
            self.append(
                "interrupt",
                obj(vec![("source", source.into()), ("text", text.into()), ("step", step.into())]),
            );
        }
        let results = self.host.detached(self.step);
        self.take_detached(results)
    }

    /// Results of detached runs (§13.2): a `pending` one is logged now (and in the view from then on), a `next_turn`
    /// one waits for the next user message. Anything else than `{id, text}` of a detached tool or handler of this
    /// harness is an infrastructure failure.
    fn take_detached(&mut self, results: Vec<Value>) -> Step<()> {
        for r in results {
            let (Some(m), Some(id), Some(text)) = (r.as_object(), r.get_str("id"), r.get_str("text")) else {
                return Err(Halt::Infra);
            };
            let harness = &self.cur().harness;
            let declared = harness.tool(id).or_else(|| harness.handlers().and_then(|h| h.get(id)));
            let Some(declared) = declared.filter(|d| d.get("detach") == Some(&Value::Bool(true))) else {
                return Err(Halt::Infra);
            };
            if m.len() != 2 {
                return Err(Halt::Infra);
            }
            let (id, text) = (id.to_owned(), text.to_owned());
            if declared.get_str("deliver") == Some("pending") {
                let step = self.step;
                self.append("detached", obj(vec![("id", id.into()), ("text", text.into()), ("step", step.into())]));
            } else {
                self.cur_mut().held.push((id, text));
            }
        }
        Ok(())
    }

    /// The values of the refreshed names (§2.1): at the start, every name the live texts use; before each request,
    /// the refreshed ones whose values changed, each logged in a `values` entry.
    fn refresh(&mut self, start: bool) -> Step<()> {
        let harness = &self.cur().harness.0;
        let names = if start { live_names(harness) } else { refresh_names(harness) };
        if names.is_empty() {
            return Ok(());
        }
        let now = self.host.host_values().unwrap_or_default();
        let known = values_of(&self.log.entries, &self.cur().scope);
        let mut changed = Map::new();
        for name in names {
            let Some(Value::String(v)) = now.get(&name) else { return Err(Halt::Infra) };
            if known.get(&name) != Some(&Value::String(v.clone())) {
                changed.insert(name.clone(), Value::String(v.clone()));
            }
        }
        if !changed.is_empty() {
            self.append("values", obj(vec![("values", Value::Object(changed))]));
        }
        Ok(())
    }

    fn take_turn(&mut self) -> Step<()> {
        let mut continued = 0u64;
        loop {
            if self.cur().steps_used as f64 >= self.cur().limits.get("max_steps") {
                return Err(Halt::Ended(Reason::Limit));
            }
            if !self.is_child() {
                self.boundary()?;
                self.refresh(false)?;
            }
            let pre = self.chain(Event::PreRequest, Members::default(), None)?;
            if pre.iter().any(|d| d.decision == "end") {
                return Err(Halt::Ended(Reason::HarnessEnd));
            }
            let (request, head, groups) = render_parts(&self.cur().harness, &self.log.entries, &self.cur().scope);
            let check = reply_check(&self.cur().harness, &self.log.entries, &self.cur().scope);
            let response = check_response(self.host.model(&request)?)?;
            let response_format = request.params.as_ref().and_then(|p| p.get("response_format")).cloned();
            self.step += 1;
            for run in &mut self.runs {
                run.steps_used += 1;
            }
            for a in response.get("attempts").and_then(Value::as_array).cloned().unwrap_or_default() {
                let step = self.step;
                self.append("attempt", obj(vec![("step", step.into()), ("text", a)]));
            }
            let calls = self.logged_calls(&response);
            let text = response.get_str("text").unwrap_or("").to_owned();
            self.cur_mut().last_text = text.clone();
            let mut members = obj(vec![
                ("step", Value::from(self.step)),
                ("text", Value::from(text.clone())),
                ("tool_calls", Value::Array(calls.iter().map(|c| c.logged.clone()).collect())),
            ]);
            for k in RESPONSE_EXTRAS {
                if let Some(v) = response.get(k) {
                    members.insert(k, v.clone());
                }
            }
            self.append("assistant", members);
            // The reply as logged, each call with the model's `raw` text (§5.3); the request it answers.
            let reply_calls = calls
                .iter()
                .map(|c| {
                    let mut m = c.logged.as_object().cloned().unwrap_or_default();
                    if let Some(r) = &c.raw {
                        m.insert("raw", r.clone().into());
                    }
                    Value::Object(m)
                })
                .collect();
            let mut reply = obj(vec![("text", Value::from(text.clone())), ("tool_calls", Value::Array(reply_calls))]);
            for k in RESPONSE_EXTRAS.into_iter().filter(|k| *k != "usage") {
                if let Some(v) = response.get(k) {
                    reply.insert(k, v.clone());
                }
            }
            if response.get("failure").is_none() {
                let read = match (&check, &response_format) {
                    (Some(check), format) => {
                        let schema = check.get("schema").or_else(|| format.as_ref().and_then(|f| f.get("schema")));
                        let lenient = check.get("lenient").cloned().unwrap_or(Value::Bool(false));
                        Some(self.read_output(schema.cloned().as_ref(), &text, &lenient))
                    }
                    (None, Some(format)) => Some(self.read_output(format.get("schema"), &text, &Value::Bool(false))),
                    (None, None) => None,
                };
                for (k, v) in read.iter().flat_map(Map::iter) {
                    reply.insert(k.clone(), v.clone());
                }
            }
            let context = Value::Array(request.messages.iter().map(|m| m.to_value()).collect());
            let reply = Value::Object(reply);
            let members =
                Members { reply: Some(reply.clone()), context: Some(context), head, groups, ..Members::default() };
            let decisions = self.chain(Event::PostResponse, members, None)?;
            if decisions.iter().any(|d| d.decision == "end") {
                return Err(Halt::Ended(Reason::HarnessEnd));
            }
            if decisions.iter().any(|d| d.decision == "retry") {
                continue;
            }
            if response.get("failure").is_some() {
                return Err(Halt::Infra); // a failed response no post_response hook answered
            }
            let mut calls = calls;
            self.cur_mut().reply = Some(reply.clone());
            if let Some(listed) = decisions.iter().rev().find(|d| d.decision == "modify").and_then(|d| d.calls.clone())
            {
                let originals = reply.get("tool_calls").and_then(Value::as_array).cloned().unwrap_or_default();
                let modified: Vec<Value> = listed
                    .as_array()
                    .into_iter()
                    .flatten()
                    .filter_map(|m| {
                        let id = m.get_str("call_id")?;
                        let mut c = originals.iter().find(|c| c.get_str("call_id") == Some(id))?.clone();
                        c.as_object_mut()?.insert("tool", m.get("tool")?.clone());
                        Some(c)
                    })
                    .collect();
                let mut r = reply.as_object().cloned().unwrap_or_default();
                r.insert("tool_calls", Value::Array(modified));
                self.cur_mut().reply = Some(Value::Object(r));
                // Only the listed calls run, in that order, under their names (§5.4).
                let mut by_id: HashMap<String, Call> = calls.into_iter().map(|c| (c.id.clone(), c)).collect();
                calls = listed
                    .as_array()
                    .into_iter()
                    .flatten()
                    .filter_map(|m| {
                        let mut c = by_id.remove(m.get_str("call_id").unwrap_or_default())?;
                        c.tool = m.get_str("tool").unwrap_or_default().to_owned();
                        Some(c)
                    })
                    .collect();
            }
            let had_calls = !calls.is_empty();
            let order: Vec<String> = calls.iter().map(|c| c.id.clone()).collect();
            let over = self.over_limit(&calls);
            self.cur_mut().over = over;
            if self.cur().harness.option("tool_concurrency") == Some("parallel") {
                self.parallel(calls)?;
            } else {
                for call in calls {
                    self.tool_call(call)?;
                }
            }
            if !self.cur().deferred.is_empty() {
                // The run waits for the deferred calls' answers (§8, §13.3).
                self.cur_mut().deferred.sort_by_key(|id| order.iter().position(|o| o == id));
                return Err(Halt::Ended(Reason::Deferred));
            }
            if had_calls {
                continue;
            }
            if (continued as f64) < self.cur().limits.get("max_continues") {
                let members = Members { message: Some(text), continued: Some(continued), ..Members::default() };
                let decisions = self.chain(Event::Stop, members, None)?;
                if decisions.iter().any(|d| d.decision == "end") {
                    return Err(Halt::Ended(Reason::HarnessEnd));
                }
                if decisions.iter().any(|d| d.decision == "continue") {
                    continued += 1;
                    continue;
                }
            }
            return Ok(());
        }
    }

    /// The engine's reading of a structured reply (§5.3, §14): `output`, the text read as JSON (with a lenient check,
    /// after its repairs, and `output_text`, the value written back) when it is valid against the schema, else
    /// `invalid_output: true`.
    fn read_output(&mut self, schema: Option<&Value>, text: &str, lenient: &Value) -> Map {
        let mut out = Map::new();
        let repairs: Option<Vec<&str>> = match lenient {
            Value::Bool(true) => Some(REPAIRS.to_vec()),
            Value::Array(a) => Some(a.iter().filter_map(Value::as_str).collect()),
            _ => None,
        };
        let raw = match &repairs {
            Some(r) => lenient_read(text, r),
            None => Some(text.to_owned()),
        };
        let value = raw.as_deref().and_then(|r| parse_json(r).ok()).filter(|v| canonical(v).is_ok());
        let valid = match (&value, schema) {
            (None, _) => false,
            (Some(_), None) => true,
            (Some(v), Some(schema)) => {
                let key = canon(schema);
                let run = self.cur_mut();
                let check = run
                    .formats
                    .entry(key)
                    .or_insert_with(|| compile_schema(schema).expect("a checked schema compiles"));
                check.is_valid(v)
            }
        };
        match value {
            Some(v) if valid => {
                out.insert("output", v);
                if repairs.is_some() {
                    let text = python_dumps_text(raw.as_deref().unwrap_or_default(), false, true);
                    out.insert("output_text", Value::from(text.unwrap_or_default()));
                }
            }
            _ => out.insert("invalid_output", Value::Bool(true)),
        }
        out
    }

    /// The calls of a reply beyond their tool's `max_per_reply` (§3.2, §8): each tool's later calls, in run order.
    fn over_limit(&self, calls: &[Call]) -> HashSet<String> {
        let harness = &self.cur().harness;
        let mut seen: HashMap<String, f64> = HashMap::new();
        let mut over = HashSet::new();
        for call in calls {
            let Some(id) = harness.resolve_tool(&call.tool) else { continue };
            let max =
                harness.tools().and_then(|t| t.get(&id)).and_then(|t| t.get("max_per_reply")).and_then(Value::as_f64);
            let Some(max) = max else { continue };
            let n = seen.entry(id).or_insert(0.0);
            *n += 1.0;
            if *n > max {
                over.insert(call.id.clone());
            }
        }
        over
    }

    /// The response's calls as the log holds them (§7): ids, argument texts, malformed texts.
    fn logged_calls(&self, response: &Value) -> Vec<Call> {
        let seq = self.log.entries.len() + 1;
        let mut used: HashSet<String> = HashSet::new();
        for e in self.log.entries.iter().filter(|e| kind(e) == "assistant") {
            for c in e.get("tool_calls").and_then(Value::as_array).into_iter().flatten() {
                if let Some(id) = c.get_str("call_id") {
                    used.insert(id.to_owned());
                }
            }
        }
        let run = self.cur();
        let calls = response.get("tool_calls").and_then(Value::as_array).cloned().unwrap_or_default();
        calls
            .iter()
            .enumerate()
            .map(|(i, c)| {
                // The provider's id, unless it is empty, taken, or of the engine's form (§7).
                let id = match c.get_str("call_id") {
                    Some(given) if !given.is_empty() && !used.contains(given) && !is_engine_id(given) => {
                        given.to_owned()
                    }
                    _ => call_id(seq, i),
                };
                used.insert(id.clone());
                let tool = c.get_str("tool").unwrap_or_default().to_owned();
                let parse_error = c.get_str("parse_error").unwrap_or("").to_owned();
                if let Some(malformed) = c.get_str("malformed") {
                    // Its arguments go back as {} (§9.4), or with `as_sent` as the model wrote them.
                    let mut logged = obj(vec![
                        ("call_id", id.clone().into()),
                        ("tool", tool.clone().into()),
                        ("args", Value::Object(Map::new())),
                        ("malformed", malformed.into()),
                    ]);
                    let as_sent = run.harness.argument_form() == ArgumentForm::AsSent;
                    if as_sent {
                        logged.insert("args_text", malformed.into());
                    }
                    return Call {
                        logged: Value::Object(logged),
                        id,
                        tool,
                        args: Value::Object(Map::new()),
                        args_text: as_sent.then(|| malformed.to_owned()),
                        malformed: Some(malformed.to_owned()),
                        raw: None,
                        parse_error,
                    };
                }
                let args = c.get("args").cloned().unwrap_or(Value::Null);
                let raw = c.get_str("raw").map(str::to_owned);
                // Written now, in the form of the harness that runs the call (§9.4).
                let text = run.argument_text(&args, raw.as_deref(), false);
                let args_text = (text != canon(&args)).then_some(text);
                let mut logged =
                    obj(vec![("call_id", id.clone().into()), ("tool", tool.clone().into()), ("args", args.clone())]);
                if let Some(t) = &args_text {
                    logged.insert("args_text", t.clone().into());
                }
                Call { logged: Value::Object(logged), id, tool, args, args_text, malformed: None, raw, parse_error }
            })
            .collect()
    }

    fn tool_call(&mut self, call: Call) -> Step<()> {
        let Some(ready) = self.prepare(call)? else { return Ok(()) };
        if let Some(a) = ready.spawn.clone() {
            return self.finish(ready, a);
        }
        let answer = if self.cur().harness.tool(&ready.id).is_some_and(|t| t.get("launch").is_some()) {
            self.tool_launch(&ready.id, &ready.args, None)?
        } else {
            self.host.call_tool(&ready.id, &ready.args, &ready.call.id)?
        };
        self.answered(ready, answer)
    }

    /// A call's binding answered: deferred (§3.3), or its result checked, logged and its `post_tool` hooks run.
    fn answered(&mut self, p: Ready, answer: Value) -> Step<()> {
        if answer.as_object().is_some_and(|m| m.len() == 1 && m.get("deferred") == Some(&Value::Bool(true))) {
            if self.is_child() {
                return Err(Halt::Infra); // a binding deferred a call of a child run
            }
            self.cur_mut().deferred.push(p.call.id.clone());
            return Ok(());
        }
        let answer = check_answer(answer, self.cur().schemas.get(&format!("tools.{}.output", p.id)))?;
        self.finish(p, answer)
    }

    /// A tool bound to launched runs (§13.1): the run's answer, a fan-out's list (`collect`), or its judge's answer as
    /// the result.
    fn tool_launch(&mut self, id: &str, args: &Value, answers: Option<Vec<Value>>) -> Result<Value, HostError> {
        let decl = self.cur().harness.tool(id).cloned().unwrap_or(Value::Null);
        let mut answers = match answers {
            Some(a) => a,
            None => {
                let request = self.launch_request(id, &decl, args, None)?;
                self.launched(id, &request)?
            }
        };
        if let Some(judge) = decl.get("join").and_then(|j| j.get("launch")) {
            answers = self.launched(id, &judge_request(id, judge, answers))?;
        }
        let result = if decl.get_str("join") == Some("collect") {
            Value::Array(answers)
        } else {
            answers.into_iter().next().unwrap_or(Value::Null)
        };
        Ok(Value::Object(obj(vec![("ok", true.into()), ("result", result)])))
    }

    /// What the host launches for a tool or handler with `launch` (§13.1): a task for the input or for each item of
    /// the list at `each`, and the caller's history for a handler that takes it.
    fn launch_request(
        &self,
        id: &str,
        decl: &Value,
        input: &Value,
        context: Option<&Value>,
    ) -> Result<Value, HostError> {
        let items: Vec<Value> = match decl.get_str("each") {
            Some(path) => match at(input, path) {
                Some(Value::Array(items)) => items.clone(),
                _ => return Err(HostError::Infra(format!("{id}: each does not give a list"))),
            },
            None => vec![input.clone()],
        };
        let mut tasks = Vec::new();
        for item in &items {
            let v = match decl.get_str("task") {
                Some(path) => at(item, path),
                None => Some(item),
            };
            let Some(v) = v else { return Err(HostError::Infra(format!("{id}: the task's path leads nowhere"))) };
            tasks.push(match v {
                Value::String(s) => Value::String(s.clone()),
                v => Value::from(canon(v)),
            });
        }
        let harness = decl.get("launch").cloned().unwrap_or(Value::Null);
        let mut request = obj(vec![("id", id.into()), ("harness", harness), ("tasks", Value::Array(tasks))]);
        if let Some(history) = decl.get("history") {
            let Some(Value::Array(context)) = context else {
                return Err(HostError::Infra(format!("{id}: no context for the history")));
            };
            request.insert("history", Value::Array(crate::conditions::select_history(context, history)));
        }
        if let Some(m) = decl.get("max_concurrent") {
            request.insert("max_concurrent", m.clone());
        }
        Ok(Value::Object(request))
    }

    /// The host's answers to a launch request: one JSON value per task, in task order (§13.1).
    fn launched(&mut self, id: &str, request: &Value) -> Result<Vec<Value>, HostError> {
        let n = request.get("tasks").and_then(Value::as_array).map_or(0, Vec::len);
        if n == 0 {
            return Ok(Vec::new());
        }
        let answers = self.host.launch(request)?;
        launch_answers(id, n, answers)
    }

    /// A handler's answer (§3.3): its binding's, or for a handler with `launch` the decision its runs give (§13.1): a
    /// run's answer that is an object with `decision` is that decision, any other answer `allow`; a vote holds or gives
    /// the first answer in item order that isn't `allow`; a judge's answer is the decision.
    fn handler_answer(&mut self, hid: &str, input: &Value) -> Result<Value, HostError> {
        let decl = self.cur().harness.handlers().and_then(|h| h.get(hid)).cloned();
        let Some(decl) = decl.filter(|d| d.get("launch").is_some()) else { return self.host.call(hid, input) };
        let request = self.launch_request(hid, &decl, input, input.get("context"))?;
        let answers = self.launched(hid, &request)?;
        let allow = || Value::Object(obj(vec![("decision", "allow".into())]));
        let as_decision = |a: &Value| if a.get("decision").is_some() { a.clone() } else { allow() };
        let answered = |result: Value| Value::Object(obj(vec![("ok", true.into()), ("result", result)]));
        let join = decl.get("join");
        if let Some(judge) = join.and_then(|j| j.get("launch")) {
            let judged = self.launched(hid, &judge_request(hid, judge, answers))?;
            return Ok(answered(as_decision(&judged[0])));
        }
        let decisions: Vec<Value> = answers.iter().map(as_decision).collect();
        let Some(join) = join else { return Ok(answered(decisions.into_iter().next().unwrap_or_else(allow))) };
        let allows = decisions.iter().filter(|a| a.get_str("decision") == Some("allow")).count();
        let n = decisions.len();
        let holds = n == 0
            || match join {
                Value::String(j) if j == "all_allow" => allows == n,
                Value::String(j) if j == "any_allow" => allows > 0,
                Value::String(j) if j == "majority" => 2 * allows > n,
                j => j.get("quorum").and_then(Value::as_f64).is_some_and(|q| allows as f64 >= q.min(n as f64)),
            };
        if holds {
            return Ok(answered(allow()));
        }
        let first = decisions.into_iter().find(|a| a.get_str("decision") != Some("allow")).expect("a non-allow");
        Ok(answered(first))
    }

    /// A reply's calls run together (`tool_concurrency: parallel`, §8): each call up to its execution in order, then
    /// the bindings together, their results logged in the order they finished, each followed by its `post_tool` hooks.
    fn parallel(&mut self, calls: Vec<Call>) -> Step<()> {
        let mut ready = Vec::new();
        for call in calls {
            let Some(p) = self.prepare(call)? else { continue };
            match p.spawn.clone() {
                Some(a) => self.finish(p, a)?,
                None => ready.push(p),
            }
        }
        if ready.is_empty() {
            return Ok(());
        }
        let mut inputs = Vec::new();
        let mut kept = Vec::new();
        for p in ready {
            let decl = self.cur().harness.tool(&p.id).cloned().unwrap_or(Value::Null);
            if decl.get("launch").is_none() {
                inputs.push(Parallel::Call(p.id.clone(), p.args.clone()));
                kept.push(p);
                continue;
            }
            let request = self.launch_request(&p.id, &decl, &p.args, None)?;
            if request.get("tasks").and_then(Value::as_array).is_some_and(Vec::is_empty) {
                // A fan-out over no items launches nothing: its answer is there now.
                let answer = self.tool_launch(&p.id, &p.args, Some(Vec::new()))?;
                self.answered(p, answer)?;
                continue;
            }
            inputs.push(Parallel::Launch(request));
            kept.push(p);
        }
        let ready = kept;
        if ready.is_empty() {
            return Ok(());
        }
        let answers = self.host.call_parallel(&inputs)?;
        if answers.len() != ready.len() {
            return Err(Halt::Infra);
        }
        let mut seen = Vec::new();
        let mut slots: Vec<Option<Ready>> = ready.into_iter().map(Some).collect();
        for (i, answer) in answers {
            if i >= slots.len() || seen.contains(&i) {
                return Err(Halt::Infra);
            }
            seen.push(i);
            let p = slots[i].take().expect("a call");
            let answer = match &inputs[i] {
                Parallel::Launch(request) => {
                    let n = request.get("tasks").and_then(Value::as_array).map_or(0, Vec::len);
                    let runs = launch_answers(&p.id, n, answer)?;
                    self.tool_launch(&p.id, &p.args, Some(runs))?
                }
                Parallel::Call(..) => answer,
            };
            self.answered(p, answer)?;
        }
        Ok(())
    }

    /// A call up to its execution (§8 step 5): the limit, the tool it resolves to, `pre_check`, the argument check,
    /// `pre_tool`. `None` when the call is over (its result or deny is logged); a `core_spawn` call has run.
    fn prepare(&mut self, call: Call) -> Step<Option<Ready>> {
        if self.cur().tool_calls_used as f64 >= self.cur().limits.get("max_tool_calls") {
            return Err(Halt::Ended(Reason::Limit));
        }
        for run in &mut self.runs {
            run.tool_calls_used += 1;
        }
        // The tool as the model named it (or as a post_response `modify` renamed it), shown as §8.3 says.
        let run = self.cur();
        let name = run.harness.shown_name(&call.tool);
        let mut shown_args = ToolCall {
            call_id: call.id.clone(),
            tool: call.tool.clone(),
            args: call.args.clone(),
            args_text: call.args_text.clone(),
        }
        .text();
        let mut indented = run.argument_text(&call.args, call.raw.as_deref(), true);
        let Some(id) = run.harness.resolve_tool(&call.tool) else {
            let host = match self.host.host_text("unknown_tool", &call.tool, &shown_args) {
                None | Some(Value::Null) => String::new(),
                Some(Value::String(t)) => t,
                Some(_) => return Err(Halt::Infra),
            };
            let error = self.cur().text(
                "unknown_tool",
                &[("tool", &name), ("args", &shown_args), ("args_indented", &indented), ("host", &host)],
            );
            self.result(&call, &call.tool, false, Value::from(error));
            return Ok(None);
        };
        if self.cur().over.contains(&call.id) {
            // Beyond the tool's `max_per_reply`: answered without running, no hooks (§8).
            let max = self.cur().harness.tools().and_then(|t| t.get(&id)).and_then(|t| t.get("max_per_reply")).cloned();
            let max = canon(&max.unwrap_or(Value::Null));
            let error = self.cur().text("over_reply_limit", &[("tool", &name), ("max", &max)]);
            self.result(&call, &id, false, Value::from(error));
            return Ok(None);
        }
        // Repair before the check (§5.4): the hooks see the model's text; the last `modify` gives the arguments.
        let members = Members {
            call: Some((id.clone(), call.args.clone())),
            raw: call.raw.clone(),
            malformed: call.malformed.clone(),
            ..Members::default()
        };
        let checks = self.chain(Event::PreCheck, members, Some(&call.id))?;
        if let Some(d) = checks.iter().find(|d| d.decision == "reject") {
            self.result(&call, &id, false, Value::from(d.text.clone().unwrap_or_default()));
            return Ok(None);
        }
        let repair = checks.into_iter().rev().find(|d| d.decision == "modify");
        let mut args = call.args.clone();
        if let Some(d) = &repair {
            // The texts show the checked arguments, as `shown: modified` would (§8.2).
            args = d.args.clone().unwrap_or(Value::Null);
            let run = self.cur();
            shown_args = run.modified_text(&args, d.given.as_deref(), false);
            indented = run.modified_text(&args, d.given.as_deref(), true);
        } else if let Some(malformed) = &call.malformed {
            let error = self.cur().text(
                "malformed_arguments",
                &[("tool", &name), ("text", malformed), ("parse_error", &call.parse_error)],
            );
            self.result(&call, &id, false, Value::from(error));
            return Ok(None);
        }
        let run = self.cur();
        let schema = if id == "core_spawn" {
            spawn_input().clone()
        } else {
            run.harness.tool(&id).and_then(|t| t.get("input")).cloned().unwrap_or(Value::Null)
        };
        let level = if id == "core_spawn" {
            "schema".to_owned()
        } else {
            run.harness
                .tool(&id)
                .and_then(|t| t.get_str("check_arguments"))
                .or_else(|| run.harness.option("check_arguments"))
                .unwrap_or("schema")
                .to_owned()
        };
        let fails = match level.as_str() {
            "schema" => !run.schemas[&format!("tools.{id}.input")].is_valid(&args),
            "required" => !required_reasons(&schema, &args).is_empty(),
            _ => false,
        };
        if fails {
            let reasons = match self.host.reasons(&id, &args) {
                None | Some(Value::Null) if level == "schema" => argument_reasons(&schema, &args),
                None | Some(Value::Null) => required_reasons(&schema, &args).join("; "),
                Some(Value::String(own)) => own,
                Some(_) => return Err(Halt::Infra),
            };
            let run = self.cur();
            let error = run.text(
                "invalid_arguments",
                &[("tool", &name), ("args", &shown_args), ("args_indented", &indented), ("reasons", &reasons)],
            );
            self.result(&call, &id, false, Value::from(error));
            return Ok(None);
        }
        let members = Members { call: Some((id.clone(), args.clone())), ..Members::default() };
        let pre = self.chain(Event::PreTool, members, Some(&call.id))?;
        if pre.iter().any(|d| d.decision == "deny") {
            return Ok(None);
        }
        if pre.iter().any(|d| d.decision == "defer") {
            self.cur_mut().deferred.push(call.id.clone()); // it waits for the host's answer in a later run (§8, §13.3)
            return Ok(None);
        }
        let args = pre.iter().rev().find(|d| d.decision == "modify").and_then(|d| d.args.clone()).unwrap_or(args);
        if id == "core_spawn" {
            return Ok(self.spawn(&call, &args)?.map(|a| Ready { call, id, args, spawn: Some(a) }));
        }
        Ok(Some(Ready { call, id, args, spawn: None }))
    }

    /// A call's answer logged, then its `post_tool` hooks (§8 step 5).
    fn finish(&mut self, p: Ready, answer: (bool, Value)) -> Step<()> {
        let (ok, value) = answer;
        self.result(&p.call, &p.id, ok, value.clone());
        let result = if ok {
            Value::Object(obj(vec![("ok", true.into()), ("result", value)]))
        } else {
            Value::Object(obj(vec![("ok", false.into()), ("error", value)]))
        };
        let members = Members { call: Some((p.id.clone(), p.args)), result: Some(result), ..Members::default() };
        let post = self.chain(Event::PostTool, members, Some(&p.call.id))?;
        if post.iter().any(|d| d.decision == "end") {
            return Err(Halt::Ended(Reason::HarnessEnd)); // the reply's later calls don't run (§5.4)
        }
        Ok(())
    }

    fn result(&mut self, call: &Call, tool: &str, ok: bool, value: Value) {
        let members = obj(vec![
            ("call_id", call.id.clone().into()),
            ("tool", tool.into()),
            ("ok", ok.into()),
            (if ok { "result" } else { "error" }, value),
        ]);
        self.append("tool_result", members);
    }

    /// `core_spawn` (§10): the narrowing check, then the child run. `None` if the check denied it.
    fn spawn(&mut self, call: &Call, args: &Value) -> Step<Option<(bool, Value)>> {
        let child = args.get("harness").cloned().unwrap_or(Value::Null);
        if let Some(denial) = self.narrowing(&child) {
            let text = excerpt(&denial, self.cur().limits.hook_text());
            let members = obj(vec![
                ("hook", "core_spawn".into()),
                ("event", "pre_tool".into()),
                ("decision", "deny".into()),
                ("text", text.into()),
                ("call_id", call.id.clone().into()),
            ]);
            self.append("hook", members);
            return Ok(None);
        }
        let child = Harness::new(child);
        let mut limits = [0.0; 6];
        for (i, name) in LIMITS.iter().enumerate() {
            limits[i] = child.limit(name).unwrap_or_else(|| self.allowance(name));
        }
        let scope = Scope { depth: self.cur().scope.depth + 1, parent_call: Some(call.id.clone()) };
        let inherited = self.hooks();
        let task = args.get_str("task").unwrap_or_default().to_owned();
        self.runs.push(Run::new(child, scope, Limits(limits), inherited));
        let reason = self.run(Some(task));
        let child = self.runs.pop().expect("the child run");
        match reason {
            Reason::InfraFailure => Err(Halt::Infra),
            Reason::HostEnd => Err(Halt::HostEnd),
            Reason::Deferred => Err(Halt::Infra), // a child run doesn't defer (§8)
            Reason::Stop | Reason::Limit | Reason::HarnessEnd => {
                let result = obj(vec![
                    ("text", child.last_text.into()),
                    ("steps", child.steps_used.into()),
                    ("tool_calls", child.tool_calls_used.into()),
                ]);
                Ok(Some((true, Value::Object(result))))
            }
        }
    }

    /// How much of a limit a child may have: what is left of a budget, else the limit itself.
    fn allowance(&self, name: &str) -> f64 {
        let run = self.cur();
        match name {
            "max_steps" => run.limits.get(name) - run.steps_used as f64,
            "max_tool_calls" => run.limits.get(name) - run.tool_calls_used as f64,
            _ => run.limits.get(name),
        }
    }

    /// The first failed narrowing check's text (§10), or `None` if the child may run.
    fn narrowing(&self, child: &Value) -> Option<String> {
        if !harness_errors(child).is_empty() {
            return Some("child harness is not valid".into());
        }
        let parent = &self.cur().harness;
        let child = Harness::new(child.clone());
        let empty = Map::new();
        let tools = parent.tools().unwrap_or(&empty);
        let child_tools = child.tools().unwrap_or(&empty);
        let mut ids: Vec<&String> = child_tools.keys().collect();
        ids.sort_by(|a, b| crate::value::utf16_order(a, b));
        for id in ids {
            let Some(theirs) = tools.get(id) else { return Some(format!("child tool {id} is not a parent tool")) };
            let input = |t: &Value| canon(t.get("input").unwrap_or(&Value::Null));
            if input(child_tools.get(id).expect("a tool")) != input(theirs) {
                return Some(format!("child tool {id} has a different input schema"));
            }
        }
        let handlers = parent.handlers().unwrap_or(&empty);
        let mut ids: Vec<&String> = child.handlers().unwrap_or(&empty).keys().collect();
        ids.sort_by(|a, b| crate::value::utf16_order(a, b));
        for id in ids {
            if !handlers.contains_key(id) {
                return Some(format!("child handler {id} is not a parent handler"));
            }
        }
        for name in LIMITS {
            if let Some(declared) = child.limit(name) {
                let allowance = self.allowance(name);
                if declared > allowance {
                    return Some(format!(
                        "child limit {name} exceeds the parent's {}",
                        canon(&Value::Number(allowance))
                    ));
                }
            }
        }
        let depth = self.cur().scope.depth;
        if child_tools.contains_key("core_spawn") && (depth + 1) as f64 >= self.cur().limits.get("max_depth") {
            return Some(format!("child at depth {} may not spawn", depth + 1));
        }
        None
    }

    /// Run the hooks of an event in order (§5.2), log each decision, and return the ones that act.
    /// A `changed` condition (§5.5): whether the member's filled text differs from its text at the latest firing of
    /// this hook or of a hook `of` names, in this run; true when none of them has fired.
    fn changed(&self, c: &Value, hook: &Hook, with: &Value) -> bool {
        let member = c.get_str("changed").unwrap_or_default();
        let mut ids = vec![hook.id.clone()];
        match c.get("of") {
            Some(Value::Array(of)) => ids.extend(of.iter().filter_map(Value::as_str).map(str::to_owned)),
            Some(Value::String(of)) => ids.push(of.clone()),
            _ => {}
        }
        let fired = &self.cur().fired;
        match ids.iter().filter_map(|id| fired.get(id)).max_by_key(|(seq, _)| *seq) {
            None => true,
            Some((_, before)) => before.get(member) != with.get(member),
        }
    }

    fn chain(&mut self, event: Event, members: Members, call_id: Option<&str>) -> Step<Vec<Decision>> {
        let mut acting = Vec::new();
        let mut current = members.call.clone();
        let mut malformed = members.malformed.clone();
        let mut replaced: Option<String> = None;
        let mut message = members.message.clone();
        let mut reply = members.reply.clone();
        let ids: Vec<String> = members
            .reply
            .as_ref()
            .and_then(|r| r.get("tool_calls"))
            .and_then(Value::as_array)
            .into_iter()
            .flatten()
            .filter_map(|c| c.get_str("call_id").map(str::to_owned))
            .collect();
        let key = members
            .call
            .as_ref()
            .map(|(t, _)| t.clone())
            .or_else(|| members.interrupt.as_ref().map(|(s, _)| s.clone()));
        for (hook, owner) in self.hooks() {
            if hook.on != event || !hook.matches.matches(key.as_deref()) {
                continue;
            }
            // The hook's conditions (§5.5): first those that read only the log.
            let logged: Vec<Value> = hook.when.iter().filter(|c| crate::conditions::stage(c) == 0).cloned().collect();
            if !self.holds(&logged, &hook, event, current.as_ref(), call_id, reply.as_ref()) {
                continue;
            }
            // The strings of `with`, filled with the host's values now (§2.1).
            let with = if with_has_placeholders(Some(&hook.with)) {
                let mut values = self.host.host_values().unwrap_or_default();
                // `${CARRY}` is the session's (§13.3), whatever the host's values say.
                values.insert("CARRY", Value::from(self.carry.clone()));
                match fill_with(&self.runs[owner].harness.0, &hook.with, &values) {
                    Ok(w) => w,
                    Err(_) => return Err(Halt::Infra),
                }
            } else {
                hook.with.clone()
            };
            // `changed` (§5.5): the filled member against its text at the latest firing of this hook or those `of` names.
            if !hook.when.iter().filter(|c| crate::conditions::stage(c) == 3).all(|c| self.changed(c, &hook, &with)) {
                continue;
            }
            let run = self.cur();
            let resolve = |n: &str| run.harness.resolve_tool(n).unwrap_or_else(|| n.to_owned());
            let mut input = obj(vec![
                ("event", event.name().into()),
                ("hook", hook.id.clone().into()),
                ("with", with.clone()),
                ("step", self.step.into()),
                ("turn", run.turn.into()),
                ("view", Value::Array(view_resolved(&self.log.entries, &run.scope, &resolve))),
            ]);
            if let Some((tool, args)) = &current {
                let mut c = obj(vec![("tool", tool.clone().into()), ("args", args.clone())]);
                if let Some(r) = &members.raw {
                    c.insert("raw", r.clone().into());
                }
                if let Some(m) = &malformed {
                    c.insert("malformed", m.clone().into());
                }
                input.insert("call", Value::Object(c));
            }
            if let Some(r) = &members.result {
                input.insert("result", r.clone());
            }
            if let Some(r) = &replaced {
                input.insert("replaced", r.clone().into());
            }
            if let Some(m) = &message {
                input.insert("message", m.clone().into());
            }
            if let Some(r) = &reply {
                input.insert("reply", r.clone());
            }
            if event == Event::PostTool {
                if let Some(r) = &run.reply {
                    input.insert("reply", r.clone());
                }
            }
            if let Some((source, text)) = &members.interrupt {
                input.insert(
                    "interrupt",
                    Value::Object(obj(vec![("source", source.clone().into()), ("text", text.clone().into())])),
                );
            }
            if let Some(c) = members.continued {
                input.insert("continued", c.into());
            }
            // The request's messages as they would be rendered now (§5.3), on pre_request with its system prompt and
            // tools; on post_response, the request the response answers.
            let mut head = members.head;
            let mut groups = members.groups.clone();
            if matches!(event, Event::PreRequest | Event::Stop | Event::PostTool) {
                let (request, count, front) = render_parts(&run.harness, &self.log.entries, &run.scope);
                head = count;
                groups = front;
                if event == Event::PreRequest {
                    let whole = request.to_value();
                    input.insert("system", whole.get("system").cloned().unwrap_or(Value::Null));
                    input.insert("tools", whole.get("tools").cloned().unwrap_or(Value::Null));
                }
                input.insert("context", Value::Array(request.messages.iter().map(|m| m.to_value()).collect()));
            }
            if let Some(c) = &members.context {
                input.insert("context", c.clone());
            }
            // The usage the run's last response reported (§5.3).
            if matches!(event, Event::PreRequest | Event::Stop | Event::PostResponse) {
                let last = self.log.entries.iter().rev().find(|e| kind(e) == "assistant" && in_scope(e, &run.scope));
                if let Some(usage) = last.and_then(|e| e.get("usage")) {
                    input.insert("usage", usage.clone());
                }
            }
            // Then `messages` and the host's token count (§5.5), and the cut (§5.6).
            if !hook.when.is_empty() || hook.cut.is_some() {
                let context: Vec<Value> = input.get("context").and_then(Value::as_array).cloned().unwrap_or_default();
                let conversation = context.len().saturating_sub(head) as u64;
                let stage = |n: u8| hook.when.iter().filter(move |c| crate::conditions::stage(c) == n);
                if !stage(1).all(|c| crate::conditions::in_range(conversation, c)) {
                    continue;
                }
                let per_message = hook.cut.as_ref().is_some_and(|c| c.get("tokens").is_some());
                let counted = if crate::conditions::needs_tokens(&hook.when, hook.cut.as_ref()) {
                    let mut ask = input.clone();
                    ask.remove("view");
                    Some(count_tokens(self.host.tokens(&Value::Object(ask)), conversation, per_message)?)
                } else {
                    None
                };
                if !stage(2)
                    .all(|c| counted.as_ref().is_some_and(|(t, w, _)| crate::conditions::tokens_in_range(*t, *w, c)))
                {
                    continue;
                }
                if let Some((t, _, _)) = &counted {
                    input.insert("tokens", Value::from(*t));
                }
                if let Some(cut) = &hook.cut {
                    let sizes = counted.as_ref().and_then(|(_, _, m)| m.as_deref());
                    input.insert("cut", crate::conditions::cut_point(cut, &context, head, sizes));
                }
            }
            let input = Value::Object(input);
            let tool = current.as_ref().map(|(t, _)| t.clone());
            let decision = self.decide(&hook, owner, event, &input, &with, (head, &groups), tool.as_deref(), &ids)?;
            let mut entry = obj(vec![("hook", hook.id.clone().into()), ("event", event.name().into())]);
            let Some(d) = decision else {
                entry.insert("decision", "failed".into());
                if let Some(id) = call_id {
                    entry.insert("call_id", id.into());
                }
                self.append("hook", entry);
                if !hook.skip_on_failure {
                    return Err(Halt::Infra);
                }
                continue;
            };
            entry.insert("decision", d.decision.clone().into());
            if let Some(t) = &d.text {
                entry.insert("text", t.clone().into());
            }
            if let Some(a) = &d.args {
                entry.insert("args", a.clone());
            }
            if let Some(s) = &d.shown {
                entry.insert("shown", s.clone().into());
            }
            if let Some(t) = &d.args_text {
                entry.insert("args_text", t.clone().into());
            }
            if let Some(c) = &d.calls {
                entry.insert("calls", c.clone());
            }
            if let Some(k) = d.keep {
                entry.insert("keep", k.into());
            }
            if let Some(w) = d.wrap {
                entry.insert("wrap", w.into());
            }
            if let Some(m) = &d.message {
                entry.insert("message", m.clone());
            }
            if let Some(m) = &d.messages {
                entry.insert("messages", m.clone());
            }
            if let Some(s) = &d.system {
                entry.insert("system", s.clone().into());
            }
            if let Some(k) = d.keep_reply {
                entry.insert("keep_reply", k.into());
            }
            if let Some(r) = &d.replace_context {
                entry.insert("replace_context", r.clone());
            }
            for (k, v) in d.extra.iter() {
                entry.insert(k.clone(), v.clone());
            }
            // The host's calls get ids of the engine's form, from this entry's `seq` (§5.4, §7).
            let host_calls: Vec<(String, String, Value)> = d
                .host_calls
                .iter()
                .flatten()
                .enumerate()
                .map(|(i, (tool, args))| {
                    (crate::log::call_id(self.log.entries.len() + 1, i), tool.clone(), args.clone())
                })
                .collect();
            if d.host_calls.is_some() {
                let logged = host_calls
                    .iter()
                    .map(|(id, tool, args)| {
                        let mut m = obj(vec![("call_id", id.clone().into()), ("tool", tool.clone().into())]);
                        m.insert("args", args.clone());
                        let text = self.cur().argument_text(args, None, false);
                        if text != canon(args) {
                            m.insert("args_text", text.into());
                        }
                        Value::Object(m)
                    })
                    .collect();
                entry.insert("call", Value::Array(logged));
            }
            if let Some(id) = call_id {
                entry.insert("call_id", id.into());
            }
            self.append("hook", entry);
            if let Some(c) = d.extra.get_str("carry") {
                self.cur_mut().carried = Some(c.to_owned());
            }
            if let Some(r) = d.extra.get("result") {
                self.cur_mut().ended = Some(r.clone());
            }
            self.host_calls(host_calls)?;
            if d.decision == "allow" {
                continue;
            }
            let seq = self.log.entries.len();
            self.cur_mut().fired.insert(hook.id.clone(), (seq, with.clone()));
            if d.decision == "modify" && event == Event::PostResponse {
                let originals = members.reply.as_ref().and_then(|r| r.get("tool_calls")).and_then(Value::as_array);
                let listed = d.calls.as_ref().and_then(Value::as_array).cloned().unwrap_or_default();
                let modified = listed
                    .iter()
                    .filter_map(|m| {
                        let id = m.get_str("call_id")?;
                        let mut c = originals?.iter().find(|c| c.get_str("call_id") == Some(id))?.clone();
                        c.as_object_mut()?.insert("tool", m.get("tool")?.clone());
                        Some(c)
                    })
                    .collect();
                if let Some(Value::Object(r)) = &mut reply {
                    r.insert("tool_calls", Value::Array(modified));
                }
            } else if d.decision == "modify" {
                current = current.map(|(t, _)| (t, d.args.clone().unwrap_or(Value::Null)));
                malformed = None;
            }
            if d.decision == "replace" && event == Event::UserPrompt {
                message = d.text.clone();
            } else if d.decision == "replace" {
                replaced = d.text.clone();
            }
            let ends = ENDS_CHAIN.contains(&d.decision.as_str());
            acting.push(d);
            if ends {
                break;
            }
        }
        Ok(acting)
    }

    /// Whether the conditions that read only the log hold (§5.5), in order.
    fn holds(
        &self,
        when: &[Value],
        hook: &Hook,
        event: Event,
        current: Option<&(String, Value)>,
        call_id: Option<&str>,
        reply: Option<&Value>,
    ) -> bool {
        use crate::conditions as cond;
        if when.is_empty() {
            return true;
        }
        let run = self.cur();
        let resolve = |n: &str| run.harness.resolve_tool(n).unwrap_or_else(|| n.to_owned());
        let calls = cond::finished_calls(&self.log.entries, &run.scope, &resolve);
        let unrun = |tool: String, args: Value, malformed: bool| cond::Item {
            tool,
            args,
            malformed,
            step: 0,
            seq: 0,
            done: None,
        };
        let mut pending = Vec::new();
        if event == Event::PostResponse {
            for c in reply.and_then(|r| r.get("tool_calls")).and_then(Value::as_array).into_iter().flatten() {
                let args = c.get("args").cloned().unwrap_or(Value::Null);
                pending.push(unrun(resolve(c.get_str("tool").unwrap_or_default()), args, c.get("malformed").is_some()));
            }
        } else if matches!(event, Event::PreCheck | Event::PreTool) {
            if let Some((tool, args)) = current {
                // Whether the call as logged had a text that wasn't JSON (§14).
                let malformed = self.log.entries.iter().filter(|e| kind(e) == "assistant").any(|e| {
                    e.get("tool_calls")
                        .and_then(Value::as_array)
                        .into_iter()
                        .flatten()
                        .any(|c| c.get_str("call_id") == call_id && c.get("malformed").is_some())
                });
                pending.push(unrun(tool.clone(), args.clone(), malformed));
            }
        }
        let current_step = matches!(event, Event::PreCheck | Event::PreTool | Event::PostTool).then_some(self.step);
        when.iter().all(|c| {
            if c.get("count").is_some() {
                cond::in_range(cond::count(c, &self.log.entries, &run.scope, &hook.id, &calls), c)
            } else {
                let min = c.get("min").and_then(Value::as_f64).unwrap_or(1.0) as u64;
                cond::streak(c, &self.log.entries, &run.scope, &hook.id, &calls, &pending, current_step) >= min
            }
        })
    }

    /// One hook's decision (§5.4), or `None` if the hook failed. Only the host's end escapes as an error. `head` is
    /// how many of the context's first messages are context messages, and their groups.
    #[allow(clippy::too_many_arguments)]
    fn decide(
        &mut self,
        hook: &Hook,
        owner: usize,
        event: Event,
        input: &Value,
        w: &Value,
        head: (usize, &[String]),
        tool: Option<&str>,
        ids: &[String],
    ) -> Step<Option<Decision>> {
        let mut more = None;
        let d = self.decide_core(hook, owner, event, input, w, head, tool, ids, &mut more)?;
        Ok(d.map(|mut d| {
            if let Some((calls, extra)) = more {
                d.host_calls = calls;
                for (k, v) in extra.iter() {
                    d.extra.insert(k.clone(), v.clone());
                }
            }
            d
        }))
    }

    /// A `post_response` decision's calls (§5.4): each counted as a call, run by its tool's binding, its answer logged
    /// as its `tool_result`; no hooks run for them.
    fn host_calls(&mut self, calls: Vec<(String, String, Value)>) -> Step<()> {
        for (id, tool, args) in calls {
            if self.cur().tool_calls_used as f64 >= self.cur().limits.get("max_tool_calls") {
                return Err(Halt::Ended(Reason::Limit));
            }
            for run in &mut self.runs {
                run.tool_calls_used += 1;
            }
            let answer = self.host.call(&tool, &args)?;
            let (ok, value) = check_answer(answer, self.cur().schemas.get(&format!("tools.{tool}.output")))?;
            let call = Call {
                logged: Value::Null,
                id,
                tool: tool.clone(),
                args,
                args_text: None,
                malformed: None,
                raw: None,
                parse_error: String::new(),
            };
            self.result(&call, &tool, ok, value);
        }
        Ok(())
    }

    /// A decision's `call`: one `{tool, input}` or a non-empty list of them, each `tool` a declared tool and its `input`
    /// passing the tool's check (§8); `render` a boolean. `None` if they are wrong.
    fn calls_of(&self, out: &Map) -> Option<Vec<(String, Value)>> {
        if out.get("render").is_some_and(|r| r.as_bool().is_none()) {
            return None;
        }
        let given = out.get("call")?;
        let items = match given {
            Value::Array(a) => a.clone(),
            other => vec![other.clone()],
        };
        if items.is_empty() || !items.iter().all(is_json) {
            return None;
        }
        let harness = &self.cur().harness;
        let mut calls = Vec::new();
        for c in items {
            let o = c.as_object()?;
            if o.len() != 2 || !o.contains_key("input") {
                return None;
            }
            let tool = o.get_str("tool")?;
            let t = harness.tool(tool).filter(|_| tool != "core_spawn")?;
            let input = o.get("input")?;
            let level = t.get_str("check_arguments").or(harness.option("check_arguments")).unwrap_or("schema");
            if level == "schema"
                && !self.cur().schemas.get(&format!("tools.{tool}.input")).is_some_and(|s| s.is_valid(input))
            {
                return None;
            }
            if level == "required" && !required_reasons(t.get("input").unwrap_or(&Value::Null), input).is_empty() {
                return None;
            }
            calls.push((tool.to_owned(), input.clone()));
        }
        Some(calls)
    }

    #[allow(clippy::too_many_arguments)]
    fn decide_core(
        &mut self,
        hook: &Hook,
        owner: usize,
        event: Event,
        input: &Value,
        w: &Value,
        head: (usize, &[String]),
        tool: Option<&str>,
        ids: &[String],
        more: &mut Option<More>,
    ) -> Step<Option<Decision>> {
        let max = self.cur().limits.hook_text();
        let max_context = self.cur().limits.context_text();
        let cap = |t: &str| excerpt(t, max);
        let cap_context = |t: &str| excerpt(t, max_context);
        if hook.run.starts_with("core_") {
            if hook.run == "core_defer" {
                if self.is_child() {
                    return Ok(None); // a child run doesn't defer (§8)
                }
                return Ok(Some(Decision::new(hook, "defer", w.get_str("text").map(cap))));
            }
            if hook.run == "core_end" {
                return Ok(Some(Decision::new(hook, "end", w.get_str("text").map(cap))));
            }
            if hook.run == "core_context" {
                // An unwrapped text or a context message is whole (§5.4).
                let text = w.get_str("text").unwrap_or_default();
                let wrap = w.get("wrap").and_then(Value::as_bool);
                let message = w.get("message").cloned();
                let whole = wrap == Some(false) || message.is_some();
                let mut d =
                    Decision::new(hook, "add_context", Some(if whole { text.to_owned() } else { cap_context(text) }));
                d.wrap = wrap;
                d.message = message;
                for k in PLACEMENT.into_iter().chain(["before"]) {
                    if let Some(v) = w.get(k) {
                        d.extra.insert(k, v.clone());
                    }
                }
                return Ok(Some(d));
            }
            if hook.run == "core_replace" {
                // The admitted message, whole (§5.4).
                return Ok(Some(Decision::new(hook, "replace", w.get_str("text").map(str::to_owned))));
            }
            let run = self.cur();
            let entries = input.get("view").and_then(Value::as_array).cloned().unwrap_or_default();
            return Ok(Some(match check(&hook.run, w, self.step, run.turn, &entries) {
                None => Decision::new(hook, "allow", None),
                Some(failure) => Decision::new(hook, push_back(event), Some(cap(&failure))),
            }));
        }
        if let Some(schema) = self.runs[owner].schemas.get(&format!("handlers.{}.input", hook.run)) {
            if !schema.is_valid(input) {
                return Ok(None);
            }
        }
        let answer = match self.handler_answer(&hook.run, input) {
            Ok(a) => a,
            Err(HostError::Infra(_)) => return Ok(None),
            Err(HostError::End(_)) => return Err(Halt::HostEnd),
        };
        let Some(answer) = answer.as_object() else { return Ok(None) };
        if answer.get("ok") != Some(&Value::Bool(true)) || answer.len() != 2 {
            return Ok(None);
        }
        let Some(out) = answer.get("result").and_then(Value::as_object) else { return Ok(None) };
        let Some(decision) = out.get("decision").and_then(Value::as_str) else { return Ok(None) };
        if decision != "allow" && !allowed(event).contains(&decision) {
            return Ok(None);
        }
        // A `post_response` decision's host-run calls (§5.4), a `stop` decision's carry (§13.3).
        let mut stripped = out.clone();
        let decision = decision.to_owned();
        let decision = decision.as_str();
        if event == Event::PostResponse && (out.contains_key("call") || out.contains_key("render")) {
            if !matches!(decision, "allow" | "retry" | "end") {
                return Ok(None);
            }
            let Some(calls) = self.calls_of(out) else { return Ok(None) };
            let mut extra = Map::new();
            if let Some(r) = out.get("render") {
                extra.insert("render", r.clone());
            }
            *more = Some((Some(calls), extra));
            stripped.remove("call");
            stripped.remove("render");
        }
        if event == Event::Stop && out.contains_key("carry") {
            let Some(c) = out.get("carry").filter(|c| c.as_str().is_some() && is_json(c)) else { return Ok(None) };
            *more = Some((None, obj(vec![("carry", c.clone())])));
            stripped.remove("carry");
        }
        let out = &stripped;
        let mut names: Vec<&String> = out.keys().filter(|k| *k != "decision").collect();
        names.sort();
        let members = names.iter().map(|s| s.as_str()).collect::<Vec<_>>().join(",");
        let text = out.get("text");
        let context = input.get("context").and_then(Value::as_array);
        let harness = self.cur().harness.clone();
        if decision == "allow" {
            return Ok((members.is_empty()).then(|| Decision::new(hook, "allow", None)));
        }
        if decision == "modify" && event == Event::PreCheck {
            return Ok(self.repair(hook, out, &members));
        }
        if decision == "modify" && event == Event::PostResponse {
            return Ok(changed_calls(hook, out, &members, ids));
        }
        if decision == "retry" {
            return Ok(retry(hook, out, context.map_or(0, Vec::len), head, &cap, &harness));
        }
        if decision == "end" {
            if !names.iter().all(|n| *n == "text" || *n == "result") {
                return Ok(None);
            }
            let mut d = match text {
                None => Decision::new(hook, "end", None),
                Some(Value::String(t)) => Decision::new(hook, "end", Some(cap(t))),
                Some(_) => return Ok(None),
            };
            if let Some(r) = out.get("result") {
                if !is_json(r) {
                    return Ok(None);
                }
                d.extra.insert("result", r.clone());
            }
            return Ok(Some(d));
        }
        if decision == "defer" {
            // A call that waits for the host (§5.4); its `text` is the host's, not the model's.
            if self.is_child() || (!members.is_empty() && members != "text") {
                return Ok(None);
            }
            return Ok(match text {
                None => Some(Decision::new(hook, "defer", None)),
                Some(Value::String(t)) => Some(Decision::new(hook, "defer", Some(cap(t)))),
                Some(_) => None,
            });
        }
        if decision == "reject" {
            // The call's result, whole (§5.4).
            return Ok(match text {
                Some(Value::String(t)) if members == "text" => Some(Decision::new(hook, "reject", Some(t.clone()))),
                _ => None,
            });
        }
        if decision == "rewrite" {
            return Ok(rewrite(hook, out, &names, context.map_or(&[][..], Vec::as_slice)));
        }
        if decision == "replace" && event == Event::UserPrompt {
            // The admitted message, whole (§5.4).
            return Ok(match text {
                Some(Value::String(t)) if members == "text" => Some(Decision::new(hook, "replace", Some(t.clone()))),
                _ => None,
            });
        }
        if decision == "modify" {
            if members != "args" && members != "args,text" {
                return Ok(None);
            }
            if text.is_some_and(|t| t.as_str().is_none()) {
                return Ok(None);
            }
            let args = out.get("args").expect("a member");
            let schema = tool.and_then(|t| self.cur().schemas.get(&format!("tools.{t}.input")));
            if !is_json(args) || !schema.is_some_and(|s| s.is_valid(args)) {
                return Ok(None);
            }
            let mut d = Decision::new(hook, "modify", text.and_then(Value::as_str).map(cap));
            d.args = Some(args.clone());
            return Ok(Some(d));
        }
        if decision == "replace_context" {
            return Ok(
                replacement(out, context.map_or(0, Vec::len), head, &cap).map(|rc| Decision::replacing(hook, rc))
            );
        }
        if decision == "add_context" || decision == "continue" {
            // Optional `wrap` where the event takes it, `message` on session_start (§5.4); those texts are whole. An
            // unwrapped text takes its placement (`role`, `join`, `lead`, `transient`), a `continue` request parameters.
            let allowed = |n: &str| {
                matches!(n, "text" | "wrap" | "message")
                    || PLACEMENT.contains(&n)
                    || (decision == "continue" && matches!(n, "request" | "sticky"))
                    || (decision == "add_context" && event == Event::UserPrompt && n == "before")
            };
            if !names.iter().any(|n| *n == "text") || names.iter().any(|n| !allowed(n)) {
                return Ok(None);
            }
            let Some(text) = text.and_then(Value::as_str) else { return Ok(None) };
            let wrap = match out.get("wrap") {
                None => None,
                Some(Value::Bool(b)) if decision == "continue" || WRAPS.contains(&event) => Some(*b),
                Some(_) => return Ok(None),
            };
            let message = out.get("message");
            if message.is_some_and(|m| event != Event::SessionStart || !is_context_message(m)) {
                return Ok(None);
            }
            let Some(mut extra) = placement(out, wrap == Some(false)) else { return Ok(None) };
            let Some(params) = params(out, &harness) else { return Ok(None) };
            for (k, v) in params.iter() {
                extra.insert(k.clone(), v.clone());
            }
            if let Some(before) = out.get("before") {
                // A message of its own in front of the user's (§5.4): unwrapped, neither joining nor leading.
                if !matches!(before, Value::Bool(_))
                    || wrap != Some(false)
                    || out.contains_key("join")
                    || out.contains_key("lead")
                {
                    return Ok(None);
                }
                extra.insert("before", before.clone());
            }
            let whole = wrap == Some(false) || message.is_some();
            let text = if whole {
                text.to_owned()
            } else if decision == "add_context" {
                cap_context(text)
            } else {
                cap(text)
            };
            let mut d = Decision::new(hook, decision, Some(text));
            d.wrap = wrap;
            d.message = message.cloned();
            d.extra = extra;
            return Ok(Some(d));
        }
        if WRAPPED_RESULTS.contains(&(event, decision)) && members == "text,wrap" {
            // The tool message is the text itself (§5.4, 0.7.6), logged whole.
            let (Some(Value::String(t)), Some(Value::Bool(wrap))) = (text, out.get("wrap")) else { return Ok(None) };
            let mut d = Decision::new(hook, decision, Some(if *wrap { cap(t) } else { t.clone() }));
            d.wrap = Some(*wrap);
            return Ok(Some(d));
        }
        match text {
            Some(Value::String(t)) if members == "text" => Ok(Some(Decision::new(hook, decision, Some(cap(t))))),
            _ => Ok(None),
        }
    }

    /// A `pre_check` `modify` (§5.4): `args`, `shown` and, with `shown: modified`, an optional `args_text` that reads
    /// as `args`. The arguments are checked against the schema afterwards, as any call's.
    fn repair(&self, hook: &Hook, out: &Map, members: &str) -> Option<Decision> {
        if members != "args,shown" && members != "args,args_text,shown" {
            return None;
        }
        let shown = out.get_str("shown")?;
        if shown != "model" && shown != "modified" {
            return None;
        }
        let args = out.get("args")?;
        if !is_json(args) {
            return None;
        }
        let given = match out.get("args_text") {
            None => None,
            Some(Value::String(g)) if shown == "modified" && reads(g, args) => Some(g.clone()),
            Some(_) => return None,
        };
        let mut d = Decision::new(hook, "modify", None);
        d.args = Some(args.clone());
        d.shown = Some(shown.to_owned());
        if shown == "modified" {
            let text = self.cur().modified_text(args, given.as_deref(), false);
            if text != canon(args) {
                d.args_text = Some(text);
            }
        }
        d.given = given;
        Some(d)
    }
}

/// A `post_response` `modify` (§5.4): `calls`, a list of `{call_id, tool}` (optional `transient`) naming the reply's
/// calls, none twice.
/// The host's token count for a hook's request (§5.5): the total and, with a cut that counts tokens, one count for
/// each message of the conversation.
type Counted = (u64, u64, Option<Vec<u64>>);
fn count_tokens(answer: Option<Value>, conversation: u64, per_message: bool) -> Step<Counted> {
    let count = |v: &Value| v.as_f64().filter(|n| *n >= 0.0 && n.fract() == 0.0).map(|n| n as u64);
    let Some(Value::Object(a)) = answer else { return Err(Halt::Infra) };
    if !a.keys().all(|k| k == "tokens" || k == "messages" || k == "window") {
        return Err(Halt::Infra);
    }
    let Some(tokens) = a.get("tokens").and_then(count) else { return Err(Halt::Infra) };
    let window = match a.get("window") {
        None => 0,
        Some(w) => count(w).ok_or(Halt::Infra)?,
    };
    let messages = match a.get("messages") {
        None => None,
        Some(Value::Array(list)) => Some(list.iter().map(count).collect::<Option<Vec<u64>>>().ok_or(Halt::Infra)?),
        Some(_) => return Err(Halt::Infra),
    };
    if per_message && messages.as_ref().map(|m| m.len() as u64) != Some(conversation) {
        return Err(Halt::Infra);
    }
    Ok((tokens, window, messages))
}

fn changed_calls(hook: &Hook, out: &Map, members: &str, ids: &[String]) -> Option<Decision> {
    let calls = out.get("calls")?.as_array()?;
    if members != "calls" {
        return None;
    }
    let mut seen: Vec<&str> = Vec::new();
    let mut listed = Vec::new();
    for c in calls {
        let m = c.as_object()?;
        let (id, tool) = (m.get_str("call_id")?, m.get_str("tool")?);
        let transient = match m.get("transient") {
            None => None,
            Some(Value::String(t)) if t == "request" || t == "until_tool" => Some(t.clone()),
            Some(_) => return None,
        };
        let size = 2 + usize::from(transient.is_some());
        if m.len() != size || !ids.iter().any(|i| i == id) || seen.contains(&id) || !is_json(c) {
            return None;
        }
        seen.push(id);
        let mut item = obj(vec![("call_id", id.into()), ("tool", tool.into())]);
        if let Some(t) = transient {
            item.insert("transient", t.into());
        }
        listed.push(Value::Object(item));
    }
    let mut d = Decision::new(hook, "modify", None);
    d.calls = Some(Value::Array(listed));
    Some(d)
}

/// The placement members of a decision's text (§5.4): `role` (user, developer, system), `join` ("parts" or a
/// separator), `lead` and `transient` (request, until_tool), only on an unwrapped text; `transient` neither with
/// `join` nor with `lead`. `None` if they are wrong.
fn placement(out: &Map, unwrapped: bool) -> Option<Map> {
    let mut d = Map::new();
    if PLACEMENT.iter().all(|k| out.get(k).is_none()) {
        return Some(d);
    }
    if !unwrapped {
        return None;
    }
    if let Some(r) = out.get("role") {
        d.insert("role", Value::from(r.as_str().filter(|r| matches!(*r, "user" | "developer" | "system"))?));
    }
    if let Some(j) = out.get("join") {
        d.insert("join", Value::from(j.as_str()?));
    }
    if let Some(l) = out.get("lead") {
        d.insert("lead", Value::Bool(l.as_bool()?));
    }
    if let Some(t) = out.get("transient") {
        let t = t.as_str().filter(|t| matches!(*t, "request" | "until_tool"))?;
        if out.get("join").is_some() || out.get("lead").is_some() {
            return None;
        }
        d.insert("transient", Value::from(t));
    }
    Some(d)
}

/// A decision's request parameters (§9.5): `request` and `sticky`. `None` if they are wrong.
fn params(out: &Map, harness: &Harness) -> Option<Map> {
    let mut d = Map::new();
    let Some(request) = out.get("request") else {
        return out.get("sticky").is_none().then_some(d);
    };
    d.insert("request", request_params(request, harness)?);
    if let Some(s) = out.get("sticky") {
        d.insert("sticky", Value::Bool(s.as_bool()?));
    }
    Some(d)
}

/// Request parameters (§9.5): `max_tokens` (a non-negative integer), `reasoning_effort` (a string), `tool_choice`
/// (`auto`, `none`, `required`) and `tools` (distinct declared tool ids). `None` if they are wrong.
pub fn request_params(v: &Value, harness: &Harness) -> Option<Value> {
    let m = v.as_object()?;
    for (k, x) in m.iter() {
        let ok = match k.as_str() {
            "max_tokens" => x.as_f64().is_some_and(|n| n >= 0.0 && n.fract() == 0.0),
            "reasoning_effort" => x.as_str().is_some(),
            "tool_choice" => matches!(x.as_str(), Some("auto" | "none" | "required")),
            "tools" => x.as_array().is_some_and(|ids| {
                ids.iter()
                    .enumerate()
                    .all(|(i, t)| t.as_str().is_some_and(|t| harness.tool(t).is_some()) && !ids[..i].contains(t))
            }),
            "temperature" | "top_p" => matches!(x, Value::Number(n) if *n >= 0.0),
            "n" => x.as_f64().is_some_and(|n| n >= 1.0 && n.fract() == 0.0),
            "response_format" => is_response_format(x),
            "reply_check" => is_reply_check(x),
            _ => false,
        };
        if !ok {
            return None;
        }
    }
    Some(v.clone())
}

/// A `reply_check` (§9.5, §14, 0.7.7): an optional JSON Schema object `schema` that compiles, and `lenient`, a boolean
/// or a non-empty list of distinct repairs.
fn is_reply_check(v: &Value) -> bool {
    let Some(m) = v.as_object() else { return false };
    if !m.keys().all(|k| k == "schema" || k == "lenient") {
        return false;
    }
    let lenient_ok = match m.get("lenient") {
        None | Some(Value::Bool(_)) => true,
        Some(Value::Array(a)) => {
            !a.is_empty()
                && a.iter()
                    .enumerate()
                    .all(|(i, r)| r.as_str().is_some_and(|r| REPAIRS.contains(&r)) && !a[..i].contains(r))
        }
        _ => false,
    };
    if !lenient_ok {
        return false;
    }
    match m.get("schema") {
        None => true,
        Some(schema @ Value::Object(_)) => compile_schema(schema).is_ok(),
        _ => false,
    }
}

/// The host's session (§13.3): `None`, or `{id, position}` with optional `runs` (each `{task, answer}`, strings) and
/// `carry` (a string). Anything else is an infrastructure failure (`Err`).
fn check_session(v: Option<Value>) -> Result<Option<Value>, ()> {
    let Some(v) = v.filter(|v| !v.is_null()) else { return Ok(None) };
    let Some(m) = v.as_object() else { return Err(()) };
    let ok = m.keys().all(|k| ["id", "position", "runs", "carry", "resume"].contains(&k.as_str()))
        && m.get("resume").is_none_or(is_resume)
        && m.get_str("id").is_some_and(|id| !id.is_empty())
        && m.get("position").and_then(Value::as_f64).is_some_and(|p| p >= 1.0 && p.fract() == 0.0)
        && m.get("carry").is_none_or(|c| c.as_str().is_some())
        && m.get("runs").is_none_or(|r| {
            r.as_array().is_some_and(|runs| {
                runs.iter().all(|r| {
                    r.as_object()
                        .is_some_and(|o| o.len() == 2 && o.get_str("task").is_some() && o.get_str("answer").is_some())
                })
            })
        })
        && is_json(&v);
    if ok {
        Ok(Some(v))
    } else {
        Err(())
    }
}

/// A session's `resume` (§13.3): `conversation`, a list of neutral messages, and `answers`, each `{call_id, ok: true,
/// result}`, `{call_id, ok: false, text}` or `{call_id, expired: true}`.
fn is_resume(v: &Value) -> bool {
    let Some(m) = v.as_object().filter(|m| m.len() == 2) else { return false };
    let (Some(Value::Array(conv)), Some(Value::Array(answers))) = (m.get("conversation"), m.get("answers")) else {
        return false;
    };
    conv.iter().all(crate::conditions::is_message)
        && answers.iter().all(|a| {
            let Some(a) = a.as_object().filter(|a| a.get_str("call_id").is_some()) else { return false };
            let mut keys: Vec<&str> = a.keys().map(String::as_str).filter(|k| *k != "call_id").collect();
            keys.sort_unstable();
            match keys.as_slice() {
                ["expired"] => a.get("expired") == Some(&Value::Bool(true)),
                ["ok", "result"] => a.get("ok") == Some(&Value::Bool(true)),
                ["ok", "text"] => a.get("ok") == Some(&Value::Bool(false)) && a.get_str("text").is_some(),
                _ => false,
            }
        })
}

/// A judge's launch request (§13.1): its harness, and one task, the canonical JSON of the answers in item order.
fn judge_request(id: &str, judge: &Value, answers: Vec<Value>) -> Value {
    let task = Value::from(canon(&Value::Array(answers)));
    Value::Object(obj(vec![("id", id.into()), ("harness", judge.clone()), ("tasks", Value::Array(vec![task]))]))
}

/// A launch's answers (§13.1): a list of JSON values, one per task.
fn launch_answers(id: &str, n: usize, answers: Value) -> Result<Vec<Value>, HostError> {
    match answers {
        Value::Array(a) if a.len() == n && a.iter().all(is_json) => Ok(a),
        _ => Err(HostError::Infra(format!("{id}: malformed launch answers"))),
    }
}

/// A `rewrite` (§5.4, `pre_request`): `results`, a non-empty list of `{call_id, text}` naming tool messages of the
/// hook input's `context`, none twice; optional `transient: true`.
fn rewrite(hook: &Hook, out: &Map, names: &[&String], context: &[Value]) -> Option<Decision> {
    if !names.iter().any(|n| *n == "results") || names.iter().any(|n| *n != "results" && *n != "transient") {
        return None;
    }
    let transient = match out.get("transient") {
        None => None,
        Some(Value::Bool(b)) => Some(*b),
        Some(_) => return None,
    };
    let results = out.get("results")?.as_array()?;
    if results.is_empty() {
        return None;
    }
    let tools: Vec<&str> =
        context.iter().filter(|m| m.get_str("role") == Some("tool")).filter_map(|m| m.get_str("call_id")).collect();
    let mut seen: Vec<&str> = Vec::new();
    let mut listed = Vec::new();
    for r in results {
        let m = r.as_object()?;
        let (id, text) = (m.get_str("call_id")?, m.get_str("text")?);
        if m.len() != 2 || !tools.contains(&id) || seen.contains(&id) {
            return None;
        }
        seen.push(id);
        listed.push(Value::Object(obj(vec![("call_id", id.into()), ("text", text.into())])));
    }
    let mut d = Decision::new(hook, "rewrite", None);
    d.extra.insert("results", Value::Array(listed));
    if let Some(t) = transient {
        d.extra.insert("transient", Value::Bool(t));
    }
    Some(d)
}

/// A `retry` (§5.4): optional `text`, `wrap`, `keep_reply`, a `replace_context` in that decision's shape, the
/// placement of its text (its `transient` also for the kept reply) and request parameters.
fn retry(
    hook: &Hook,
    out: &Map,
    context: usize,
    head: (usize, &[String]),
    cap: &dyn Fn(&str) -> String,
    harness: &Harness,
) -> Option<Decision> {
    let known = |k: &str| {
        matches!(k, "decision" | "text" | "wrap" | "keep_reply" | "replace_context" | "request" | "sticky")
            || PLACEMENT.contains(&k)
    };
    if out.keys().any(|k| !known(k)) {
        return None;
    }
    let flag = |k: &str| match out.get(k) {
        None => Some(None),
        Some(Value::Bool(b)) => Some(Some(*b)),
        Some(_) => None,
    };
    let (wrap, keep_reply) = (flag("wrap")?, flag("keep_reply")?);
    let text = match out.get("text") {
        None => None,
        Some(Value::String(t)) => Some(if wrap == Some(false) { t.clone() } else { cap(t) }),
        Some(_) => return None,
    };
    // Without a text, only `transient` applies (to the kept reply); with one, the text must be unwrapped.
    let unwrapped = if text.is_none() {
        PLACEMENT.iter().all(|k| *k == "transient" || out.get(k).is_none())
    } else {
        wrap == Some(false)
    };
    let mut extra = placement(out, unwrapped)?;
    for (k, v) in params(out, harness)?.iter() {
        extra.insert(k.clone(), v.clone());
    }
    let mut d = Decision::new(hook, "retry", text);
    d.wrap = wrap;
    d.keep_reply = keep_reply;
    d.extra = extra;
    if let Some(rc) = out.get("replace_context") {
        d.replace_context = Some(Value::Object(replacement(rc.as_object()?, context, head, cap)?));
    }
    Some(d)
}

/// A `replace_context`'s members (§5.4), on `pre_request` or inside a `retry`: `text` with optional `keep` (at most
/// the conversation's messages) and `wrap`, or a `messages` list; either with an optional `system`. `context` is the
/// number of the hook input's context messages, `head` how many of them are context messages and their groups.
/// Unwrapped texts, the list's and `system` are whole.
fn replacement(out: &Map, context: usize, head: (usize, &[String]), cap: &dyn Fn(&str) -> String) -> Option<Map> {
    let (head, groups) = head;
    let names: Vec<&str> = out.keys().map(String::as_str).filter(|k| *k != "decision").collect();
    if names.iter().any(|k| !matches!(*k, "text" | "keep" | "wrap" | "messages" | "system")) {
        return None;
    }
    let mut next = Map::new();
    if let Some(list) = out.get("messages") {
        if names.iter().any(|k| matches!(*k, "text" | "keep" | "wrap")) {
            return None;
        }
        let mut seen: Vec<usize> = Vec::new();
        let mut named: Vec<&str> = Vec::new();
        let mut items = Vec::new();
        for m in list.as_array()? {
            let m = m.as_object()?;
            let mut keys: Vec<&str> = m.keys().map(String::as_str).collect();
            keys.sort();
            if keys == ["keep"] {
                let i =
                    m.get("keep")?.as_f64().filter(|i| i.fract() == 0.0 && *i >= head as f64 && *i < context as f64)?;
                if seen.contains(&(i as usize)) {
                    return None;
                }
                seen.push(i as usize);
                items.push(Value::Object(obj(vec![("keep", i.into())])));
            } else if keys == ["context"] {
                // A group of context messages moves here (§5.4).
                let g = m.get_str("context").filter(|g| groups.iter().any(|x| x == g) && !named.contains(g))?;
                named.push(g);
                items.push(Value::Object(obj(vec![("context", g.into())])));
            } else {
                if !keys.contains(&"role") || !keys.contains(&"text") {
                    return None;
                }
                if keys.iter().any(|k| !matches!(*k, "role" | "text") && !PLACEMENT.contains(k)) {
                    return None;
                }
                let role = m.get_str("role").filter(|r| matches!(*r, "user" | "assistant" | "developer" | "system"))?;
                let text = m.get_str("text")?;
                let mut rest = m.clone();
                rest.remove("role");
                let place = placement(&rest, true)?;
                if role == "assistant" && (m.get("join").is_some() || m.get("lead").is_some()) {
                    return None;
                }
                let mut item = obj(vec![("role", role.into()), ("text", text.into())]);
                for (k, v) in place.iter() {
                    item.insert(k.clone(), v.clone());
                }
                items.push(Value::Object(item));
            }
        }
        next.insert("messages", Value::Array(items));
    } else {
        let text = out.get_str("text")?;
        if let Some(k) = out.get("keep") {
            let k = k.as_f64().filter(|k| k.fract() == 0.0 && *k >= 0.0 && *k <= (context - head) as f64)?;
            next.insert("keep", k.into());
        }
        let wrap = match out.get("wrap") {
            None => None,
            Some(Value::Bool(b)) => Some(*b),
            Some(_) => return None,
        };
        next.insert("text", Value::from(if wrap == Some(false) { text.to_owned() } else { cap(text) }));
        if let Some(w) = wrap {
            next.insert("wrap", w.into());
        }
    }
    match out.get("system") {
        None => {}
        Some(Value::String(s)) => next.insert("system", s.clone().into()),
        Some(_) => return None,
    }
    Some(next)
}

/// A context message's `message` (§5.4): `role` system, developer or user, an optional string `group` and an optional
/// boolean `lead`.
/// A `response_format` (§9.5): `name`, a JSON Schema object `schema` that compiles, an optional boolean `strict`.
fn is_response_format(v: &Value) -> bool {
    let Some(m) = v.as_object() else { return false };
    let name_ok = m.get_str("name").is_some_and(|n| {
        (1..=64).contains(&n.len()) && n.bytes().all(|b| b.is_ascii_alphanumeric() || b == b'_' || b == b'-')
    });
    name_ok
        && m.keys().all(|k| matches!(k.as_str(), "name" | "schema" | "strict"))
        && m.get("schema").is_some_and(|s| s.as_object().is_some() && compile_schema(s).is_ok())
        && m.get("strict").is_none_or(|s| s.as_bool().is_some())
}

/// A context message's `message` (§5.4): `role` system, developer, user or assistant (without `group` and `lead`),
/// an optional string `group` and an optional boolean `lead`.
fn is_context_message(m: &Value) -> bool {
    let Some(m) = m.as_object() else { return false };
    if m.get_str("role") == Some("assistant") {
        return m.len() == 1;
    }
    matches!(m.get_str("role"), Some("system" | "developer" | "user"))
        && m.iter().all(|(k, v)| {
            k == "role" || (k == "group" && v.as_str().is_some()) || (k == "lead" && v.as_bool().is_some())
        })
}

/// A built-in check (§6): `None` if it passes, else the failure text.
fn check(run: &str, w: &Value, step: u64, turn: u64, entries: &[Value]) -> Option<String> {
    let calls: Vec<&Value> = entries.iter().filter(|e| e.get("tool").is_some()).collect();
    let step_of = |e: &Value| e.get("step").and_then(Value::as_f64).unwrap_or(0.0);
    let successful = |e: &Value, tool: &Value| e.get("tool") == Some(tool) && e.get("ok") == Some(&Value::Bool(true));
    let seen = |e: &Value| step_of(e) < step as f64;
    let tool = w.get("tool").cloned().unwrap_or(Value::Null);
    match run {
        "core_called_since" => {
            let tools = match &tool {
                Value::Array(ids) => ids.clone(),
                t => vec![t.clone()],
            };
            let named = tools.iter().map(|t| t.as_str().unwrap_or_default()).collect::<Vec<_>>().join(" or ");
            let any_tool = |e: &Value| tools.iter().any(|t| successful(e, t));
            if w.get_str("since") == Some(TURN) {
                if calls.iter().any(|e| any_tool(e) && seen(e) && step_of(e) > turn as f64) {
                    return None;
                }
                return Some(format!("{named} not called this turn"));
            }
            let since = w.get("since");
            let last = since.and_then(|s| calls.iter().rposition(|e| successful(e, s)));
            let after = last.map_or(0, |i| i + 1);
            if calls[after..].iter().any(|e| any_tool(e) && seen(e)) {
                return None;
            }
            Some(match last {
                Some(_) => {
                    format!("{named} not called since the last {}", since.and_then(Value::as_str).unwrap_or_default())
                }
                None => format!("{named} not called yet"),
            })
        }
        "core_last_result" => {
            let name = tool.as_str().unwrap_or_default();
            let Some(last) = calls.iter().rev().find(|e| successful(e, &tool) && seen(e)) else {
                return Some(format!("{name} has no successful call yet"));
            };
            let path = w.get_str("path").unwrap_or_default();
            let eq = w.get("eq").cloned().unwrap_or(Value::Null);
            match at(last.get("result").unwrap_or(&Value::Null), path) {
                Some(v) if canon(v) == canon(&eq) => None,
                _ => Some(format!("last {name} result {path} is not {}", canon(&eq))),
            }
        }
        "core_count" => {
            let max = w.get("max").and_then(Value::as_f64).unwrap_or(0.0);
            let n = calls.iter().filter(|e| successful(e, &tool)).count();
            if (n as f64) < max {
                None
            } else {
                Some(format!("{} limit reached ({})", tool.as_str().unwrap_or_default(), canon(&Value::Number(max))))
            }
        }
        _ => Some(w.get_str("text").unwrap_or_default().to_owned()), // core_deny
    }
}

/// The value at a `.`-separated path of member names and array indexes (§6); `None` if none.
fn at<'v>(value: &'v Value, path: &str) -> Option<&'v Value> {
    if path.is_empty() {
        return Some(value);
    }
    let mut v = value;
    for segment in path.split('.') {
        let index = !segment.is_empty()
            && segment.bytes().all(|b| b.is_ascii_digit())
            && (segment == "0" || !segment.starts_with('0'));
        v = match v {
            Value::Array(items) if index => items.get(segment.parse::<usize>().ok()?)?,
            Value::Object(m) => m.get(segment)?,
            _ => return None,
        };
    }
    Some(v)
}

/// A tool call of a model response (§14): `args` with an optional `raw`, or `malformed` text with an optional
/// `parse_error`; an optional id.
fn is_response_call(c: &Value) -> bool {
    let Some(m) = c.as_object() else { return false };
    if m.get("tool").and_then(Value::as_str).is_none() || m.contains_key("args") == m.contains_key("malformed") {
        return false;
    }
    if m.get("call_id").is_some_and(|i| i.as_str().is_none()) {
        return false;
    }
    let parse_error = m.get("parse_error");
    if m.contains_key("malformed") {
        return m.get("malformed").and_then(Value::as_str).is_some()
            && parse_error.is_none_or(|p| p.as_str().is_some())
            && !m.contains_key("raw");
    }
    // An empty `raw` is an argument text a provider reads as no arguments: `args` is {} (§14).
    let args = m.get("args").expect("args");
    parse_error.is_none()
        && match m.get("raw") {
            None => true,
            Some(Value::String(raw)) if raw.is_empty() => args.as_object().is_some_and(Map::is_empty),
            Some(Value::String(raw)) => reads(raw, args),
            Some(_) => false,
        }
}

/// `raw` is JSON text whose value (read as §1 reads numbers) is `args`.
fn reads(raw: &str, args: &Value) -> bool {
    match (parse_json(raw).ok().and_then(|v| canonical(&v).ok()), canonical(args)) {
        (Some(a), Ok(b)) => a == b,
        _ => false,
    }
}

/// A model response as the transport delivered it; anything else breaks the interface (§14).
fn check_response(v: Value) -> Step<Value> {
    let ok = v.as_object().is_some_and(|m| {
        let opt_str = |k: &str| m.get(k).is_none_or(|x| x.as_str().is_some());
        opt_str("text")
            && opt_str("reasoning")
            && m.get("reasoning_opaque").is_none_or(|o| {
                o.as_object().is_some_and(|o| {
                    o.len() == 2 && o.get("provider").and_then(Value::as_str).is_some() && o.contains_key("data")
                })
            })
            && m.get("usage").is_none_or(|u| u.as_object().is_some())
            && opt_str("finish")
            && opt_str("failure")
            && m.get("cached").is_none_or(|c| c.as_bool().is_some())
            && m.get("tool_calls").is_none_or(|c| c.as_array().is_some_and(|c| c.iter().all(is_response_call)))
            && m.get("attempts").is_none_or(|a| a.as_array().is_some_and(|a| a.iter().all(|x| x.as_str().is_some())))
    });
    if !ok || !is_json(&v) {
        return Err(Halt::Infra);
    }
    Ok(v)
}

/// A binding's answer (§3.3): `{ok: true, result}` or `{ok: false, error}`, nothing else.
fn check_answer(v: Value, output: Option<&Check>) -> Step<(bool, Value)> {
    let Some(m) = v.as_object() else { return Err(Halt::Infra) };
    if m.len() == 2 && m.get("ok") == Some(&Value::Bool(true)) {
        if let Some(result) = m.get("result").filter(|r| is_json(r)) {
            if output.is_some_and(|o| !o.is_valid(result)) {
                return Err(Halt::Infra);
            }
            return Ok((true, result.clone()));
        }
    }
    if m.len() == 2 && m.get("ok") == Some(&Value::Bool(false)) {
        if let Some(Value::String(e)) = m.get("error") {
            return Ok((false, Value::String(e.clone())));
        }
    }
    Err(Halt::Infra)
}
