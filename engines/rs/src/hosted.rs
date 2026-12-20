//! A hosted run (spec §15): another harness (Claude Code, pi) owns the loop and the model call; the engine runs the
//! harness file beside it and decides at the host's events. The engine's run is unchanged: this module is a [`Host`]
//! whose answers come from the host's events, and a set of methods that tell the host what the engine decided.
//!
//! The engine runs on a thread of its own and waits whenever it asks the host something. The host's side (the
//! methods of [`HostedRun`]) reads the engine's events only while the engine waits or has ended, so what it sees
//! doesn't depend on timing; a question the engine can't answer without the host panics instead of waiting for ever.

use crate::engine::{run, Host, HostError, Request};
use crate::harness::Harness;
use crate::log::{Entry, Log, Scope};
use crate::render::{render, Message};
use crate::replay::FixtureFiles;
use crate::value::{argument_text, Map, Value};
use std::panic::{catch_unwind, AssertUnwindSafe};
use std::sync::{Arc, Condvar, Mutex, MutexGuard};
use std::thread::JoinHandle;

/// The text the host shows for a call the engine dropped (a `post_response` `modify` left it out): the model reads
/// that it did not run.
pub const NOT_RUN: &str = "This call was not run.";

/// What the engine does next, as the host meets it.
#[derive(Clone, Debug, PartialEq)]
pub enum Action {
    Request(Request),
    User,
    Ended(String),
}

/// The engine's word on one of the reply's calls: run it (with these arguments), or answer it with this text.
#[derive(Clone, Debug, PartialEq)]
pub enum Verdict {
    Run { tool: String, args: Value },
    Text(String),
}

/// What a reply came to once its `post_response` hooks ran.
#[derive(Clone, Debug, PartialEq)]
pub enum Reaction {
    Go,
    Retry(Request),
    Ended(String),
}

type Values = Box<dyn FnMut() -> Map + Send>;
type OnEntry = Box<dyn FnMut(&Entry) + Send>;
type HostText = Box<dyn FnMut(&str, &str, &str) -> Option<String> + Send>;
type Handler = Box<dyn FnMut(&str, &Value) -> Result<Value, HostError> + Send>;

/// What the host gives the engine besides its events.
#[derive(Default)]
pub struct HostedOptions {
    /// The host's values (§2.1), read when a hook fires and before every request.
    pub values: Option<Values>,
    /// Hears every log entry as it is appended.
    pub on_entry: Option<OnEntry>,
    /// The host's part of an engine text (§8.2): from the text's name, the tool and the argument text.
    pub host_text: Option<HostText>,
    /// The bindings of handlers (§3.2): a hook that runs a handler waits for its answer here.
    pub handler: Option<Handler>,
}

enum Kind {
    Entry(Entry),
    User,
    Request(Request),
    Call { call_id: String, tool: String, args: Value },
    Ended(String),
}

struct Event {
    kind: Kind,
    /// The engine waits for this event's answer.
    waits: bool,
    answered: bool,
    answer: Option<Result<Value, HostError>>,
}

impl Event {
    fn open(&self) -> bool {
        self.waits && !self.answered
    }
    fn entry(&self) -> Option<&Entry> {
        match &self.kind {
            Kind::Entry(e) => Some(e),
            _ => None,
        }
    }
    fn is_ended(&self) -> bool {
        matches!(self.kind, Kind::Ended(_))
    }
    fn call_id(&self) -> Option<&str> {
        match &self.kind {
            Kind::Call { call_id, .. } => Some(call_id),
            _ => None,
        }
    }
}

fn entry_is(e: &Entry, kind: &str) -> bool {
    e.get_str("type") == Some(kind)
}

/// What the host gave the engine, as a fixture's files record it (§14).
#[derive(Default)]
struct Recorded {
    model: Vec<Value>,
    tools: Vec<Value>,
    user: Vec<Value>,
    host_text: Vec<Value>,
    values: Option<Map>,
}

struct State {
    events: Vec<Event>,
    entries: Vec<Entry>,
    /// The engine runs (it doesn't wait for the host).
    busy: bool,
    closed: bool,
    aborted: bool,
    reason: Option<String>,
    log: Option<Log>,
    recorded: Recorded,
}

struct Shared {
    state: Mutex<State>,
    cv: Condvar,
}

impl Shared {
    fn lock(&self) -> MutexGuard<'_, State> {
        self.state.lock().unwrap_or_else(|e| e.into_inner())
    }

    /// With the lock held: wait until the engine waits for the host or has ended.
    fn settle<'a>(&'a self, mut st: MutexGuard<'a, State>) -> MutexGuard<'a, State> {
        while st.busy {
            st = self.cv.wait(st).unwrap_or_else(|e| e.into_inner());
        }
        st
    }

    fn push(&self, st: &mut State, kind: Kind, waits: bool) -> usize {
        st.events.push(Event { kind, waits, answered: false, answer: None });
        self.cv.notify_all();
        st.events.len() - 1
    }

    /// With the lock held: answer event `i`; the engine runs again.
    fn answer(&self, st: &mut State, i: usize, answer: Result<Value, HostError>) {
        let e = &mut st.events[i];
        e.answered = true;
        e.answer = Some(answer);
        st.busy = true;
        self.cv.notify_all();
    }

    fn end(&self, st: &mut State, reason: String) {
        if st.reason.is_none() {
            st.reason = Some(reason.clone());
            self.push(st, Kind::Ended(reason), false);
        }
        st.busy = false;
        self.cv.notify_all();
    }

    /// Called by the engine's thread: push an event and wait for its answer.
    fn wait(&self, kind: Kind) -> Result<Value, HostError> {
        let mut st = self.lock();
        let i = self.push(&mut st, kind, true);
        st.busy = false;
        self.cv.notify_all();
        loop {
            if let Some(a) = st.events[i].answer.take() {
                return a;
            }
            st = self.cv.wait(st).unwrap_or_else(|e| e.into_inner());
        }
    }
}

fn ended() -> HostError {
    HostError::End("the host ended the run".into())
}

/// The engine's run of a harness, driven by a host.
pub struct HostedRun {
    shared: Arc<Shared>,
    harness: Harness,
    thread: Option<JoinHandle<()>>,
}

impl HostedRun {
    /// Start the run: the engine runs until it first asks the host.
    pub fn new(harness: Harness, options: HostedOptions) -> Self {
        let shared = Arc::new(Shared {
            state: Mutex::new(State {
                events: Vec::new(),
                entries: Vec::new(),
                busy: true,
                closed: false,
                aborted: false,
                reason: None,
                log: None,
                recorded: Recorded::default(),
            }),
            cv: Condvar::new(),
        });
        let (s, h) = (shared.clone(), harness.clone());
        let thread = std::thread::Builder::new()
            .name("fausth-hosted".into())
            .spawn(move || {
                let mut host = Side { shared: s.clone(), options };
                let result = catch_unwind(AssertUnwindSafe(|| run(&h, &mut host)));
                let mut st = s.lock();
                match result {
                    Ok(log) => {
                        let reason = log.entries.last().and_then(|e| e.get_str("reason")).unwrap_or("stop").to_owned();
                        st.log = Some(log);
                        s.end(&mut st, reason);
                    }
                    Err(_) => s.end(&mut st, "infra_failure".into()),
                }
            })
            .expect("a thread for the engine");
        HostedRun { shared, harness, thread: Some(thread) }
    }

    /// The first event at or after `from` that `pick` takes, once the engine waits for the host or has ended.
    fn find(&self, from: usize, pick: impl Fn(&Event) -> bool) -> usize {
        let st = self.shared.settle(self.shared.lock());
        (from..st.events.len()).find(|&i| pick(&st.events[i])).unwrap_or_else(|| {
            panic!("hosted: the engine waits for the host, and nothing the host was asked about happened")
        })
    }

    fn reason(&self) -> String {
        self.shared.lock().reason.clone().unwrap_or_else(|| "stop".into())
    }

    /// The log's entries so far.
    pub fn entries(&self) -> Vec<Entry> {
        self.shared.settle(self.shared.lock()).entries.clone()
    }

    /// The engine's next action that the host has not answered: a request to send, a user message to give, or the
    /// run's end.
    pub fn next(&self) -> Action {
        let i = self.find(0, |e| (e.open() && matches!(e.kind, Kind::Request(_) | Kind::User)) || e.is_ended());
        match &self.shared.lock().events[i].kind {
            Kind::Request(r) => Action::Request(r.clone()),
            Kind::User => Action::User,
            Kind::Ended(r) => Action::Ended(r.clone()),
            _ => unreachable!(),
        }
    }

    /// The user's message: the engine's next action once its `user_prompt` and `session_start` hooks ran. A `User`
    /// action means the message was denied (its text is `denial()`).
    pub fn submit(&self, text: &str) -> Result<Action, String> {
        let pending = self.next();
        if pending != Action::User {
            return Err(format!("the engine waits for no user message ({pending:?})"));
        }
        self.answer_user(Some(text));
        Ok(self.next())
    }

    fn answer_user(&self, text: Option<&str>) {
        let sh = &self.shared;
        let mut st = sh.settle(sh.lock());
        let Some(i) = st.events.iter().rposition(|e| matches!(e.kind, Kind::User) && e.open()) else { return };
        let value = match text {
            Some(t) => {
                let mut line = Map::new();
                line.insert("text", Value::from(t));
                st.recorded.user.push(Value::Object(line));
                Value::from(t)
            }
            None => Value::Null,
        };
        sh.answer(&mut st, i, Ok(value));
    }

    /// The text of the latest denial of a user message (`user_prompt` `deny`), for a host that drops the prompt.
    pub fn denial(&self) -> String {
        let st = self.shared.lock();
        st.entries
            .iter()
            .rev()
            .find(|e| {
                entry_is(e, "hook")
                    && e.get_str("event") == Some("user_prompt")
                    && e.get_str("decision") == Some("deny")
            })
            .and_then(|e| e.get_str("text"))
            .unwrap_or("")
            .to_owned()
    }

    /// The host's model answered the pending request; returns once the reply's `post_response` hooks ran.
    pub fn respond(&self, response: Value) -> Result<Reaction, String> {
        let i = {
            let sh = &self.shared;
            let mut st = sh.settle(sh.lock());
            let i = st
                .events
                .iter()
                .position(|e| matches!(e.kind, Kind::Request(_)) && e.open())
                .ok_or("no request is waiting for a response")?;
            st.recorded.model.push(response.clone());
            sh.answer(&mut st, i, Ok(response));
            i
        };
        // The reply's assistant entry, then its post_response hooks; the first event past them ends the chain.
        let a = self.find(i + 1, |e| {
            e.entry().is_some_and(|x| entry_is(x, "assistant") && x.get("depth").is_none()) || e.is_ended()
        });
        if self.shared.lock().events[a].is_ended() {
            return Ok(Reaction::Ended(self.reason()));
        }
        let past = self.find(a + 1, |e| {
            !e.entry().is_some_and(|x| entry_is(x, "hook") && x.get_str("event") == Some("post_response"))
        });
        let decisions: Vec<String> = self.shared.lock().events[a + 1..past]
            .iter()
            .filter_map(|e| e.entry().and_then(|x| x.get_str("decision")).map(str::to_owned))
            .collect();
        if decisions.iter().any(|d| d == "end") {
            self.find(past, Event::is_ended);
            return Ok(Reaction::Ended(self.reason()));
        }
        if decisions.iter().any(|d| d == "retry") {
            return Ok(match self.next() {
                Action::Request(r) => Reaction::Retry(r),
                _ => Reaction::Ended(self.reason()),
            });
        }
        Ok(Reaction::Go)
    }

    /// Whether the engine runs the reply's call `call_id`, and with what arguments; or the text the model reads in
    /// its place (a deny, an unknown tool, failed arguments, a call a `post_response` `modify` dropped).
    pub fn verdict(&self, call_id: &str) -> Verdict {
        let about = |e: &Event| {
            e.call_id() == Some(call_id) || e.entry().is_some_and(|x| x.get_str("call_id") == Some(call_id))
        };
        let past = |e: &Event| matches!(e.kind, Kind::Request(_) | Kind::User | Kind::Ended(_));
        let start = self.reply_start(call_id);
        let order: Vec<String> = {
            let st = self.shared.lock();
            let Some(e) = st.events[start].entry() else { return Verdict::Text(NOT_RUN.into()) };
            e.get("tool_calls")
                .and_then(Value::as_array)
                .map(|cs| cs.iter().filter_map(|c| c.get_str("call_id").map(str::to_owned)).collect())
                .unwrap_or_default()
        };
        let rank = |id: &str| order.iter().position(|c| c == id);
        // The engine asks for a later call of the reply first: a `post_response` `modify` reordered the calls, and a
        // host that runs them in the model's order would wait for ever. The run fails (§15: the host's order holds).
        let reordered = |e: &Event| {
            e.open() && e.call_id().is_some_and(|c| matches!((rank(c), rank(call_id)), (Some(a), Some(b)) if a > b))
        };
        let first = self.find(start + 1, |e| about(e) || past(e) || reordered(e));
        {
            let sh = &self.shared;
            let mut st = sh.lock();
            if let Some(other) = st.events[first].call_id().filter(|c| *c != call_id).map(str::to_owned) {
                let message = format!("hosted: the harness reordered the reply's calls ({other} before {call_id})");
                sh.answer(&mut st, first, Err(HostError::Infra(message)));
                return Verdict::Text(NOT_RUN.into());
            }
            if past(&st.events[first]) {
                return Verdict::Text(NOT_RUN.into());
            }
        }
        let decided = self.find(first, |e| e.call_id() == Some(call_id) || !about(e));
        {
            let st = self.shared.lock();
            let e = &st.events[decided];
            if let Kind::Call { call_id: c, tool, args } = &e.kind {
                if c == call_id {
                    if e.answered {
                        return Verdict::Text(NOT_RUN.into());
                    }
                    return Verdict::Run { tool: tool.clone(), args: args.clone() };
                }
            }
        }
        Verdict::Text(self.shown_text(call_id))
    }

    /// The host ran the call: its answer (`{ok: true, result}` or `{ok: false, error}`) goes to the engine.
    pub fn ran(&self, call_id: &str, answer: Value) -> Result<(), String> {
        let sh = &self.shared;
        let mut st = sh.settle(sh.lock());
        let i = st
            .events
            .iter()
            .position(|e| e.call_id() == Some(call_id) && e.open())
            .ok_or_else(|| format!("no call {call_id} is waiting for its answer"))?;
        let Kind::Call { tool, .. } = &st.events[i].kind else { unreachable!() };
        let mut line = Map::new();
        line.insert("id", Value::from(tool.as_str()));
        for (k, v) in answer.as_object().map(Map::iter).into_iter().flatten() {
            line.insert(k.clone(), v.clone());
        }
        st.recorded.tools.push(Value::Object(line));
        sh.answer(&mut st, i, Ok(answer));
        Ok(())
    }

    /// What the model reads of call `call_id`, once the engine is done with it (its result checked, its `post_tool`
    /// hooks run).
    pub fn shown(&self, call_id: &str) -> String {
        let at = self.find(0, |e| e.call_id() == Some(call_id) || e.is_ended());
        if !self.shared.lock().events[at].is_ended() {
            self.find(at + 1, |e| e.entry().is_none_or(|x| x.get_str("call_id") != Some(call_id)));
        }
        self.shown_text(call_id)
    }

    /// The texts a request carries after its latest assistant message besides tool results: the contexts the engine
    /// added after the calls (`post_tool`, `pre_request`, `stop` `add_context` and `continue`), for a host that can
    /// only attach text to its own next request.
    pub fn contexts(request: &Request) -> Vec<String> {
        let last = request.messages.iter().rposition(|m| matches!(m, Message::Assistant { .. }));
        request.messages[last.map_or(0, |i| i + 1)..]
            .iter()
            .filter_map(|m| match m {
                Message::Context { text, .. } | Message::User { text } => Some(text.clone()),
                _ => None,
            })
            .collect()
    }

    /// The run as a fixture's input files (§14): replaying them with the engine's own run gives this run's log. A run
    /// the host aborted records the model's end.
    pub fn fixture(&self) -> FixtureFiles {
        // in their own member order: an argument text follows the model's (§9.4), the tool order is part of the run
        // (§2 `harness_hash`)
        let text = |v: &Value| argument_text(v, false).expect("a recorded value has a canonical form");
        let jsonl = |xs: &[Value]| xs.iter().map(|x| format!("{}\n", text(x))).collect::<String>();
        let st = self.shared.lock();
        let r = &st.recorded;
        FixtureFiles {
            harness: text(&self.harness.0),
            model: Some(jsonl(&r.model)),
            tools: Some(jsonl(&r.tools)),
            user: Some(jsonl(&r.user)),
            host_values: r.values.clone().map(|v| text(&Value::Object(v))),
            host_text: (!r.host_text.is_empty()).then(|| jsonl(&r.host_text)),
            ..FixtureFiles::default()
        }
    }

    /// The host's conversation is over: the engine's next `user()` gets `None` and the run ends.
    pub fn close(&self) {
        self.shared.lock().closed = true;
        self.answer_user(None);
    }

    /// The host can't send the pending request as the engine rendered it (§15: what a host can't carry fails the
    /// run): the run ends as an infrastructure failure.
    pub fn fail(&self, message: &str) -> Result<(), String> {
        let sh = &self.shared;
        let mut st = sh.settle(sh.lock());
        let i = st
            .events
            .iter()
            .position(|e| matches!(e.kind, Kind::Request(_)) && e.open())
            .ok_or("no request is waiting for a response")?;
        let mut line = Map::new();
        line.insert("error", Value::from(message));
        st.recorded.model.push(Value::Object(line));
        sh.answer(&mut st, i, Err(HostError::Infra(message.to_owned())));
        Ok(())
    }

    /// Stop the run from the host's side (`host_end`).
    pub fn abort(&self) {
        let sh = &self.shared;
        let mut st = sh.settle(sh.lock());
        st.closed = true;
        st.aborted = true;
        let end = || {
            let mut line = Map::new();
            line.insert("end", Value::Bool(true));
            Value::Object(line)
        };
        if st.events.iter().any(|e| matches!(e.kind, Kind::Request(_)) && e.open()) {
            st.recorded.model.push(end());
        }
        for i in 0..st.events.len() {
            if st.events[i].open() && matches!(st.events[i].kind, Kind::Request(_) | Kind::Call { .. }) {
                sh.answer(&mut st, i, Err(ended()));
            }
        }
        if let Some(i) = st.events.iter().rposition(|e| matches!(e.kind, Kind::User) && e.open()) {
            st.recorded.user.push(end());
            sh.answer(&mut st, i, Err(ended()));
        }
    }

    /// The run's log once it ended (waits for the end).
    pub fn done(mut self) -> Result<Log, String> {
        if let Some(t) = self.thread.take() {
            t.join().map_err(|_| "the engine's thread panicked".to_owned())?;
        }
        let log = self.shared.lock().log.take();
        log.ok_or_else(|| "the engine's run failed".into())
    }

    /// Index of the assistant entry whose reply holds `call_id`, or of the run's end.
    fn reply_start(&self, call_id: &str) -> usize {
        self.find(0, |e| {
            e.is_ended()
                || e.entry().is_some_and(|x| {
                    entry_is(x, "assistant")
                        && x.get("tool_calls")
                            .and_then(Value::as_array)
                            .is_some_and(|cs| cs.iter().any(|c| c.get_str("call_id") == Some(call_id)))
                })
        })
    }

    fn shown_text(&self, call_id: &str) -> String {
        let entries = self.shared.lock().entries.clone();
        let request = render(&self.harness, &entries, &Scope::TOP);
        request
            .messages
            .iter()
            .find_map(|m| match m {
                Message::Tool { call_id: c, text, .. } if c == call_id => Some(text.clone()),
                _ => None,
            })
            .unwrap_or_else(|| NOT_RUN.into())
    }
}

impl Drop for HostedRun {
    /// A run the host lets go of ends as the host's (`host_end`).
    fn drop(&mut self) {
        if let Some(t) = self.thread.take() {
            self.abort();
            let _ = t.join();
        }
    }
}

/// The engine's host in a hosted run: every answer waits for the host's events.
struct Side {
    shared: Arc<Shared>,
    options: HostedOptions,
}

impl Host for Side {
    fn user(&mut self) -> Result<Option<String>, HostError> {
        {
            let st = self.shared.lock();
            if st.aborted {
                return Err(ended());
            }
            if st.closed {
                return Ok(None);
            }
        }
        Ok(self.shared.wait(Kind::User)?.as_str().map(str::to_owned))
    }

    fn model(&mut self, request: &Request) -> Result<Value, HostError> {
        self.shared.wait(Kind::Request(request.clone()))
    }

    /// A handler's binding (a tool's call comes through `call_tool`).
    fn call(&mut self, id: &str, input: &Value) -> Result<Value, HostError> {
        let Some(handler) = self.options.handler.as_mut() else {
            return Err(HostError::Infra(format!("{id}: the host binds no handlers")));
        };
        let answer = handler(id, input);
        let mut line = Map::new();
        line.insert("id", Value::from(id));
        match &answer {
            Ok(a) => {
                for (k, v) in a.as_object().map(Map::iter).into_iter().flatten() {
                    line.insert(k.clone(), v.clone());
                }
            }
            Err(_) => line.insert("unreachable", Value::Bool(true)),
        }
        self.shared.lock().recorded.tools.push(Value::Object(line));
        answer
    }

    fn call_tool(&mut self, id: &str, input: &Value, call_id: &str) -> Result<Value, HostError> {
        self.shared.wait(Kind::Call { call_id: call_id.to_owned(), tool: id.to_owned(), args: input.clone() })
    }

    fn host_values(&mut self) -> Option<Map> {
        let values = self.options.values.as_mut()?;
        if let Some(v) = self.shared.lock().recorded.values.clone() {
            return Some(v);
        }
        let v = values();
        self.shared.lock().recorded.values = Some(v.clone());
        Some(v)
    }

    fn host_text(&mut self, text: &str, tool: &str, args: &str) -> Option<Value> {
        let f = self.options.host_text.as_mut()?;
        let t = f(text, tool, args);
        let mut line = Map::new();
        line.insert("text", t.clone().map_or(Value::Null, Value::String));
        self.shared.lock().recorded.host_text.push(Value::Object(line));
        t.map(Value::String)
    }

    fn entry(&mut self, entry: &Entry) {
        {
            let mut st = self.shared.lock();
            st.entries.push(entry.clone());
            self.shared.push(&mut st, Kind::Entry(entry.clone()), false);
        }
        if let Some(f) = self.options.on_entry.as_mut() {
            f(entry);
        }
    }
}
