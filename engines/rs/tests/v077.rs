//! 0.7.7: sessions of runs (§13.3), a `post_response` decision's host-run calls (§5.4), the lenient reply check (§14).
//! The fixtures `v077-*` show the runs; these are the vectors and the failures a fixture can't show.

use fausth::conditions::session_history;
use fausth::log::kind;
use fausth::value::{canon, lenient_read, parse_json, python_dumps_text, Map, Value};
use fausth::{run, Harness, Host, HostError, Log, Request};
use std::collections::VecDeque;
use std::path::Path;

fn json(text: &str) -> Value {
    parse_json(text).unwrap()
}

fn vectors(name: &str) -> Vec<Value> {
    let path = Path::new(env!("CARGO_MANIFEST_DIR")).join("../../conformance").join(name);
    json(&std::fs::read_to_string(path).unwrap()).get("cases").and_then(Value::as_array).unwrap().clone()
}

#[test]
fn the_lenient_vectors() {
    let cases = vectors("lenient.json");
    for c in &cases {
        let repairs: Vec<&str> =
            c.get("repairs").and_then(Value::as_array).unwrap().iter().filter_map(Value::as_str).collect();
        let raw = lenient_read(c.get_str("text").unwrap(), &repairs);
        assert_eq!(raw.as_deref(), c.get_str("read"), "{}", c.get_str("name").unwrap());
        if let Some(raw) = raw {
            assert_eq!(python_dumps_text(&raw, false, true).unwrap(), c.get_str("output_text").unwrap());
        }
    }
    assert!(!cases.is_empty());
}

#[test]
fn the_session_vectors() {
    for c in vectors("session.json") {
        let runs = c.get("runs").and_then(Value::as_array).unwrap();
        let got = Value::Array(session_history(runs, c.get("history").unwrap()));
        assert_eq!(canon(&got), canon(c.get("messages").unwrap()), "{}", c.get_str("name").unwrap());
    }
}

type Answer = Box<dyn FnMut(&Value) -> Value>;

/// A host with queued answers, model replies, an optional session and host values; it records each call's input.
struct H {
    answers: VecDeque<Value>,
    replies: VecDeque<Value>,
    asked: bool,
    session: Option<Value>,
    values: Option<Map>,
    inputs: Vec<(String, Value)>,
    answer: Option<Answer>,
}

impl H {
    fn new(answers: Vec<Value>) -> H {
        H {
            answers: answers.into(),
            replies: VecDeque::from([json(r#"{"text": "Done."}"#)]),
            asked: false,
            session: None,
            values: None,
            inputs: Vec::new(),
            answer: None,
        }
    }
}

impl Host for H {
    fn user(&mut self) -> Result<Option<String>, HostError> {
        if self.asked {
            return Ok(None);
        }
        self.asked = true;
        Ok(Some("Go.".into()))
    }
    fn model(&mut self, _: &Request) -> Result<Value, HostError> {
        self.replies.pop_front().ok_or(HostError::Infra("no reply".into()))
    }
    fn call(&mut self, id: &str, input: &Value) -> Result<Value, HostError> {
        self.inputs.push((id.to_owned(), input.clone()));
        if let Some(f) = &mut self.answer {
            return Ok(f(input));
        }
        self.answers.pop_front().ok_or(HostError::Infra("no answer".into()))
    }
    fn host_values(&mut self) -> Option<Map> {
        self.values.clone()
    }
    fn session(&mut self) -> Option<Value> {
        self.session.clone()
    }
}

fn harness() -> Value {
    json(
        r#"{"spec": "harness/0.7.7", "name": "h", "prompt": "p",
            "tools": {"act": {"description": "Act.", "offered": false,
                              "input": {"type": "object", "required": ["a"], "properties": {"a": {"type": "string"}}}}},
            "handlers": {"reply": {}}, "hooks": [{"id": "reply", "on": "post_response", "run": "reply"}]}"#,
    )
}

fn ok(result: &str) -> Value {
    json(&format!(r#"{{"ok": true, "result": {result}}}"#))
}

fn reason(log: &Log) -> String {
    log.entries.last().unwrap().get_str("reason").unwrap().to_owned()
}

#[test]
fn a_wrong_call_or_carry_fails_the_hook() {
    for result in [
        r#"{"decision": "allow", "call": {"tool": "nope", "input": {"a": "x"}}}"#,
        r#"{"decision": "allow", "call": {"tool": "act", "input": {"a": 1}}}"#,
        r#"{"decision": "allow", "call": []}"#,
        r#"{"decision": "allow", "call": {"tool": "act", "input": {"a": "x"}, "x": 1}}"#,
        r#"{"decision": "allow", "call": {"tool": "act", "input": {"a": "x"}}, "render": "yes"}"#,
        r#"{"decision": "allow", "render": true}"#,
        r#"{"decision": "modify", "calls": [], "call": {"tool": "act", "input": {"a": "x"}}}"#,
        r#"{"decision": "allow", "carry": "notes"}"#,
    ] {
        let mut h = H::new(vec![ok(result), ok(r#""acted""#)]);
        let log = run(&Harness::new(harness()), &mut h);
        let hook = log.entries.iter().find(|e| kind(e) == "hook").unwrap();
        assert_eq!(hook.get_str("decision"), Some("failed"), "{result}");
        assert_eq!(reason(&log), "infra_failure");
        assert_eq!(h.inputs.iter().map(|(id, _)| id.as_str()).collect::<Vec<_>>(), ["reply"]);
    }
}

#[test]
fn host_calls_count_toward_max_tool_calls_and_are_in_the_view() {
    let mut v = harness();
    let o = v.as_object_mut().unwrap();
    o.insert("limits", json(r#"{"max_tool_calls": 1}"#));
    o.insert("handlers", json(r#"{"reply": {}, "look": {}}"#));
    o.insert(
        "hooks",
        json(
            r#"[{"id": "reply", "on": "post_response", "run": "reply"}, {"id": "look", "on": "stop", "run": "look"}]"#,
        ),
    );
    let h1 = Harness::new(v);
    let mut h = H::new(vec![
        ok(r#"{"decision": "allow", "call": {"tool": "act", "input": {"a": "x"}}}"#),
        ok(r#""acted""#),
        ok(r#"{"decision": "allow"}"#),
    ]);
    let log = run(&h1, &mut h);
    let view = h.inputs.last().unwrap().1.get("view").unwrap().clone();
    assert_eq!(
        canon(&view),
        canon(&json(r#"[{"step": 1, "tool": "act", "args": {"a": "x"}, "ok": true, "result": "acted"}]"#))
    );
    assert_eq!(reason(&log), "stop");
    let mut h = H::new(vec![
        ok(
            r#"{"decision": "allow", "call": [{"tool": "act", "input": {"a": "x"}}, {"tool": "act", "input": {"a": "x"}}]}"#,
        ),
        ok(r#""acted""#),
    ]);
    assert_eq!(reason(&run(&h1, &mut h)), "limit");
}

#[test]
fn a_malformed_session_is_an_infrastructure_failure() {
    for bad in [
        r#"{"id": "", "position": 1}"#,
        r#"{"id": "s", "position": 0}"#,
        r#"{"id": "s", "position": 1, "runs": [{"task": "t"}]}"#,
        r#"{"id": "s", "position": 1, "carry": 3}"#,
        r#"{"id": "s", "position": 1, "x": 1}"#,
        r#""s""#,
    ] {
        let mut h = H::new(vec![]);
        h.session = Some(json(bad));
        let log = run(&Harness::new(harness()), &mut h);
        assert_eq!(log.entries.iter().map(kind).collect::<Vec<_>>(), ["run_start", "run_end"], "{bad}");
        assert!(log.entries[0].get("session").is_none());
        assert_eq!(reason(&log), "infra_failure");
    }
}

#[test]
fn carry_fills_carry_over_the_hosts_values_and_a_bad_carry_fails() {
    let h1 = Harness::new(json(
        r#"{"spec": "harness/0.7.7", "name": "h", "prompt": "p", "handlers": {"notes": {}},
            "hooks": [{"id": "in", "on": "user_prompt", "run": "core_context", "with": {"text": "[${CARRY}]"}},
                      {"id": "notes", "on": "stop", "run": "notes"}]}"#,
    ));
    let mut h = H::new(vec![ok(r#"{"decision": "allow", "carry": ""}"#)]);
    h.session = Some(json(r#"{"id": "s", "position": 1}"#));
    let mut values = Map::new();
    values.insert("CARRY", Value::from("the host's"));
    h.values = Some(values);
    let log = run(&h1, &mut h);
    assert_eq!(canon(log.entries[0].get("session").unwrap()), canon(&json(r#"{"id": "s", "position": 1}"#)));
    let hook = log.entries.iter().find(|e| e.get_str("hook") == Some("in")).unwrap();
    assert_eq!(hook.get_str("text"), Some("[]"));
    let end = log.entries.last().unwrap();
    assert_eq!((end.get_str("reason"), end.get_str("carry")), (Some("stop"), Some("")));
    let mut h = H::new(vec![ok(r#"{"decision": "allow", "carry": ["x"]}"#)]);
    assert_eq!(reason(&run(&h1, &mut h)), "infra_failure");
}

#[test]
fn a_session_without_history_in_the_file_logs_no_history() {
    let session = json(r#"{"id": "s", "position": 2, "runs": [{"task": "t", "answer": "a"}]}"#);
    let mut h = H::new(vec![]);
    h.session = Some(session.clone());
    let log = run(&Harness::new(json(r#"{"spec": "harness/0.7.7", "name": "h", "prompt": "p"}"#)), &mut h);
    assert!(!log.entries.iter().any(|e| kind(e) == "history"));
    let mut h = H::new(vec![]);
    h.session = Some(session);
    let declared = json(r#"{"spec": "harness/0.7.7", "name": "h", "prompt": "p", "session": {"history": {}}}"#);
    let log = run(&Harness::new(declared), &mut h);
    let history = log.entries.iter().find(|e| kind(e) == "history").unwrap();
    assert_eq!(
        canon(history.get("messages").unwrap()),
        canon(&json(r#"[{"role": "user", "text": "t"}, {"role": "assistant", "text": "a", "tool_calls": []}]"#))
    );
}

#[test]
fn reply_check_without_lenient_reads_strictly_and_lenient_gives_output_text() {
    let base = r#"{"spec": "harness/0.7.7", "name": "h", "prompt": "p", "handlers": {"check": {}},
                   "hooks": [{"id": "check", "on": "post_response", "run": "check"}], "request": {"reply_check": REPLY}}"#;
    let mut seen = Vec::new();
    for (check, text) in [
        ("{}", "```json\n{\"a\": 1}\n```"),
        (r#"{"lenient": true}"#, "```json\n{\"a\": 1}\n```"),
        ("{}", r#"{"b": 2}"#),
    ] {
        let mut h = H::new(vec![]);
        h.replies = VecDeque::from([Value::Object({
            let mut m = Map::new();
            m.insert("text", Value::from(text));
            m
        })]);
        h.answer = Some(Box::new(|_| ok(r#"{"decision": "allow"}"#)));
        run(&Harness::new(json(&base.replace("REPLY", check))), &mut h);
        let reply = h.inputs[0].1.get("reply").unwrap().as_object().unwrap().clone();
        let mut m = Map::new();
        for k in ["output", "invalid_output", "output_text"] {
            if let Some(v) = reply.get(k) {
                m.insert(k, v.clone());
            }
        }
        seen.push(Value::Object(m));
    }
    assert_eq!(
        canon(&Value::Array(seen)),
        canon(&json(
            r#"[{"invalid_output": true}, {"output": {"a": 1}, "output_text": "{\"a\": 1}"}, {"output": {"b": 2}}]"#
        ))
    );
}
