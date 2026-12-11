//! The replay host (spec §14): answers a run from a fixture's recorded files.

use crate::engine::{run, Host, HostError, Parallel, Request};
use crate::harness::Harness;
use crate::value::{canon, parse_json, Value};
use std::collections::VecDeque;
use std::path::Path;

/// A fixture's input files as text; the recorded ones are optional.
#[derive(Clone, Debug, Default)]
pub struct FixtureFiles {
    pub harness: String,
    pub model: Option<String>,
    pub tools: Option<String>,
    pub user: Option<String>,
    pub interrupts: Option<String>,
    pub reloads: Option<String>,
    /// `host_values.json`: the host's values when a hook fires (§2.1, §14).
    pub host_values: Option<String>,
    /// `host_values.jsonl`: `{step, values}`, values that hold from that step on (§2.1 `refresh`, §14).
    pub host_values_steps: Option<String>,
    /// `detached.jsonl`: `{step, id, text}`, results of detached runs (§13.2, §14).
    pub detached: Option<String>,
    /// `host_text.jsonl`: `{text}`, the host's part of each engine text that asks for one (§8.2, §14).
    pub host_text: Option<String>,
    /// `tokens.jsonl`: `{tokens, messages?}`, the host's token counts in order (§5.5, §14).
    pub tokens: Option<String>,
    /// `history.json`: the messages a launched run starts from (§13.1, §14).
    pub history: Option<String>,
    /// `session.json`: the session the run belongs to (§13.3, §14).
    pub session: Option<String>,
}

/// A recorded line: its value, or why it isn't JSON with a canonical form (a lone surrogate, §1), which the run meets
/// as a broken answer when it reads the line.
type Line = Result<Value, String>;

fn lines(text: Option<&str>) -> Result<VecDeque<Line>, String> {
    let mut out = VecDeque::new();
    for l in text.unwrap_or("").split('\n').filter(|l| !l.trim().is_empty()) {
        match parse_json(l) {
            Ok(v) => out.push_back(Ok(v)),
            Err(e) if e.0.contains("lone surrogate") => out.push_back(Err(e.0)),
            Err(e) => return Err(format!("a recorded line is not JSON: {e}")),
        }
    }
    Ok(out)
}

fn values(text: Option<&str>) -> Result<VecDeque<Value>, String> {
    lines(text)?.into_iter().collect::<Result<_, _>>()
}

/// The host that answers from a fixture's files, in order (§14).
pub struct ReplayHost {
    model: VecDeque<Line>,
    tools: VecDeque<Line>,
    user: VecDeque<Value>,
    pending: Vec<Value>,
    reloads: VecDeque<Value>,
    values: Option<crate::value::Map>,
    value_steps: Vec<Value>,
    detached: Vec<Value>,
    host_texts: VecDeque<Value>,
    counts: VecDeque<Value>,
    history: Option<Value>,
    session: Option<Value>,
    /// Every rendered request, one canonical line each.
    pub requests: String,
}

impl ReplayHost {
    pub fn new(files: &FixtureFiles) -> Result<Self, String> {
        Ok(ReplayHost {
            model: lines(files.model.as_deref())?,
            tools: lines(files.tools.as_deref())?,
            user: values(files.user.as_deref())?,
            pending: values(files.interrupts.as_deref())?.into(),
            reloads: values(files.reloads.as_deref())?,
            values: match files.host_values.as_deref() {
                None => None,
                Some(text) => Some(
                    parse_json(text)
                        .ok()
                        .and_then(|v| v.as_object().cloned())
                        .ok_or("host_values.json is not a JSON object")?,
                ),
            },
            value_steps: values(files.host_values_steps.as_deref())?.into(),
            detached: values(files.detached.as_deref())?.into(),
            host_texts: values(files.host_text.as_deref())?,
            counts: values(files.tokens.as_deref())?,
            history: match files.history.as_deref() {
                None => None,
                Some(text) => Some(parse_json(text).map_err(|e| format!("history.json is not JSON: {e}"))?),
            },
            session: match files.session.as_deref() {
                None => None,
                Some(text) => Some(parse_json(text).map_err(|e| format!("session.json is not JSON: {e}"))?),
            },
            requests: String::new(),
        })
    }

    /// The answer recorded next in tools.jsonl, which must be for `id`.
    fn answer(&mut self, id: &str) -> Result<Value, HostError> {
        let missing = || infra(format!("tools.jsonl has no answer for {id}"));
        let line = self.tools.pop_front().ok_or_else(missing)?.map_err(infra)?;
        if line.get_str("id") != Some(id) || line.get("unreachable") == Some(&Value::Bool(true)) {
            return Err(missing());
        }
        let mut answer = line.as_object().cloned().unwrap_or_default();
        answer.remove("id");
        Ok(Value::Object(answer))
    }

    /// A launched run's answer (§13.1, §14): a line `{id, ok: true, result}`.
    fn run_answer(&mut self, id: &str) -> Result<Value, HostError> {
        let line = self.answer(id)?;
        match line.as_object() {
            Some(m) if m.len() == 2 && m.get("ok") == Some(&Value::Bool(true)) && m.get("result").is_some() => {
                Ok(m.get("result").cloned().expect("a result"))
            }
            _ => Err(infra(format!("the launched run of {id} has no answer"))),
        }
    }

    /// The results of detached.jsonl whose step has come (all of them with `None`), without their step.
    fn due(&mut self, step: Option<u64>) -> Vec<Value> {
        let (due, rest): (Vec<Value>, Vec<Value>) = std::mem::take(&mut self.detached).into_iter().partition(|l| {
            step.is_none_or(|step| l.get("step").and_then(Value::as_f64).is_some_and(|s| s <= step as f64))
        });
        self.detached = rest;
        due.into_iter()
            .map(|l| {
                let mut m = l.as_object().cloned().unwrap_or_default();
                m.remove("step");
                Value::Object(m)
            })
            .collect()
    }
}

fn infra(message: impl Into<String>) -> HostError {
    HostError::Infra(message.into())
}

impl Host for ReplayHost {
    fn user(&mut self) -> Result<Option<String>, HostError> {
        let Some(line) = self.user.pop_front() else { return Ok(None) };
        if line.get("end") == Some(&Value::Bool(true)) {
            return Err(HostError::End("user.jsonl ends the run".into()));
        }
        match line.get_str("text") {
            Some(t) => Ok(Some(t.to_owned())),
            None => Err(infra("a user.jsonl line has no text")),
        }
    }

    fn model(&mut self, request: &Request) -> Result<Value, HostError> {
        self.requests.push_str(&canon(&request.to_value()));
        self.requests.push('\n');
        let line = self.model.pop_front().ok_or_else(|| infra("model.jsonl has no more responses"))?;
        let line = line.map_err(infra)?;
        if line.get("end") == Some(&Value::Bool(true)) {
            return Err(HostError::End("model.jsonl ends the run".into()));
        }
        if let Some(e) = line.get("error") {
            return Err(infra(format!("{e:?}")));
        }
        Ok(line)
    }

    fn call(&mut self, id: &str, _input: &Value) -> Result<Value, HostError> {
        self.answer(id)
    }

    fn launch(&mut self, request: &Value) -> Result<Value, HostError> {
        // One line per launched run, in task order (§13.1, §14).
        let id = request.get_str("id").unwrap_or_default().to_owned();
        let n = request.get("tasks").and_then(Value::as_array).map_or(0, Vec::len);
        (0..n).map(|_| self.run_answer(&id)).collect::<Result<Vec<_>, _>>().map(Value::Array)
    }

    fn call_parallel(&mut self, calls: &[Parallel]) -> Result<Vec<(usize, Value)>, HostError> {
        // The calls finish in the order of their lines: each line answers the first call of its id not answered; a
        // launch takes one line per run and finishes at its last.
        let mut open: Vec<(usize, String, Option<usize>, Vec<Value>)> = calls
            .iter()
            .enumerate()
            .map(|(i, c)| match c {
                Parallel::Call(id, _) => (i, id.clone(), None, Vec::new()),
                Parallel::Launch(r) => {
                    let n = r.get("tasks").and_then(Value::as_array).map_or(0, Vec::len);
                    (i, r.get_str("id").unwrap_or_default().to_owned(), Some(n), Vec::new())
                }
            })
            .collect();
        let mut out = Vec::new();
        while !open.is_empty() {
            let next =
                self.tools.front().and_then(|l| l.as_ref().ok()).and_then(|l| l.get_str("id")).map(str::to_owned);
            let at = next.and_then(|id| open.iter().position(|(_, c, _, _)| *c == id));
            let Some(at) = at else { return Err(infra("tools.jsonl has no answer for the parallel calls")) };
            let id = open[at].1.clone();
            match open[at].2 {
                None => {
                    let (i, ..) = open.remove(at);
                    out.push((i, self.answer(&id)?));
                }
                Some(n) => {
                    let a = self.run_answer(&id)?;
                    open[at].3.push(a);
                    if open[at].3.len() == n {
                        let (i, _, _, runs) = open.remove(at);
                        out.push((i, Value::Array(runs)));
                    }
                }
            }
        }
        Ok(out)
    }

    fn detached(&mut self, step: u64) -> Vec<Value> {
        self.due(Some(step))
    }

    fn wait_detached(&mut self) -> Vec<Value> {
        self.due(None)
    }

    fn host_text(&mut self, _text: &str, _tool: &str, _args: &str) -> Option<Value> {
        // The next line's text; none when the file has no more lines (the engine writes "").
        // A line without a text answers with something that isn't a string: an infrastructure failure.
        let line = self.host_texts.pop_front()?;
        Some(match line.get("text") {
            Some(t @ Value::String(_)) => t.clone(),
            _ => Value::Bool(false),
        })
    }

    fn tokens(&mut self, _input: &Value) -> Option<Value> {
        // The next count; none left is an infrastructure failure (the engine gets no count).
        self.counts.pop_front()
    }

    fn history(&mut self) -> Option<Value> {
        self.history.clone()
    }
    fn session(&mut self) -> Option<Value> {
        self.session.clone()
    }

    fn interrupts(&mut self, step: u64) -> Vec<Value> {
        let (due, rest): (Vec<Value>, Vec<Value>) = std::mem::take(&mut self.pending)
            .into_iter()
            .partition(|l| l.get("step").and_then(Value::as_f64).is_some_and(|s| s <= step as f64));
        self.pending = rest;
        due.into_iter()
            .map(|l| {
                let mut m = crate::value::Map::new();
                for k in ["source", "text"] {
                    if let Some(v) = l.get(k) {
                        m.insert(k, v.clone());
                    }
                }
                Value::Object(m)
            })
            .collect()
    }

    fn host_values(&mut self) -> Option<crate::value::Map> {
        // The values from host_values.json, then those of every host_values.jsonl line whose step has come.
        let step = self.requests.matches('\n').count() as f64;
        let mut now = self.values.clone();
        for line in &self.value_steps {
            if line.get("step").and_then(Value::as_f64).is_some_and(|s| s <= step) {
                let m = now.get_or_insert_with(crate::value::Map::new);
                for (k, v) in
                    line.get("values").and_then(Value::as_object).into_iter().flat_map(crate::value::Map::iter)
                {
                    m.insert(k.clone(), v.clone());
                }
            }
        }
        now
    }

    fn harness(&mut self, step: u64) -> Option<Value> {
        let line = self.reloads.front()?;
        if line.get("step").and_then(Value::as_f64).is_some_and(|s| s > step as f64) {
            return None;
        }
        let line = self.reloads.pop_front()?;
        line.get("harness").cloned()
    }
}

/// The output of a replay: the log and the rendered requests, as JSON Lines.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Replay {
    pub log: String,
    pub requests: String,
}

/// Replay a fixture's files (§14).
pub fn replay_files(files: &FixtureFiles) -> Result<Replay, String> {
    let harness = Harness::read(&files.harness).map_err(|e| format!("invalid harness: {e}"))?;
    let mut host = ReplayHost::new(files)?;
    let log = run(&harness, &mut host);
    Ok(Replay { log: log.text(), requests: host.requests })
}

/// Read a fixture directory's files.
pub fn read_fixture(dir: &Path) -> Result<FixtureFiles, String> {
    let read = |name: &str| std::fs::read_to_string(dir.join(name)).ok();
    Ok(FixtureFiles {
        harness: read("harness.json").ok_or_else(|| format!("{}: no harness.json", dir.display()))?,
        model: read("model.jsonl"),
        tools: read("tools.jsonl"),
        user: read("user.jsonl"),
        interrupts: read("interrupts.jsonl"),
        reloads: read("reloads.jsonl"),
        host_values: read("host_values.json"),
        host_values_steps: read("host_values.jsonl"),
        detached: read("detached.jsonl"),
        host_text: read("host_text.jsonl"),
        tokens: read("tokens.jsonl"),
        history: read("history.json"),
        session: read("session.json"),
    })
}

/// Replay a fixture directory.
pub fn replay_dir(dir: &Path) -> Result<Replay, String> {
    replay_files(&read_fixture(dir)?)
}
