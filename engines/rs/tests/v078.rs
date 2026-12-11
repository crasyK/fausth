//! 0.7.8: deferred calls and their resume (§5.4, §8, §13.3), the launch family (§3.2, §13.1), `end` with a `result`,
//! `tool_order: activation` (§9). The fixtures `v078-*` show the runs; these are the failures a fixture can't show.

use fausth::log::kind;
use fausth::value::{canon, parse_json, Map, Value};
use fausth::{
    conversation, final_answer, harness_errors, run, Harness, Host, HostError, Launcher, Log, Request, Scope,
};
use std::collections::VecDeque;

const S: &str = "harness/0.7.8";

fn json(text: &str) -> Value {
    parse_json(text).unwrap()
}

type Launch = Box<dyn FnMut(&Value) -> Value>;
type Values = Box<dyn FnMut(usize) -> Map>;
type Reload = Box<dyn FnMut(u64) -> Option<Value>>;

/// A host with queued answers, model replies and users; an optional session, launch, host values and reload.
#[derive(Default)]
struct H {
    answers: VecDeque<Value>,
    replies: VecDeque<Value>,
    users: VecDeque<String>,
    session: Option<Value>,
    launch: Option<Launch>,
    values: Option<Values>,
    reload: Option<Reload>,
    requests: Vec<Request>,
    launches: Vec<Value>,
}

impl H {
    fn new(answers: &[&str], replies: &[&str]) -> H {
        let replies = if replies.is_empty() { vec![r#"{"text": "Done."}"#] } else { replies.to_vec() };
        H {
            answers: answers.iter().map(|a| json(a)).collect(),
            replies: replies.iter().map(|r| json(r)).collect(),
            users: VecDeque::from(["Go.".to_owned()]),
            ..H::default()
        }
    }
}

impl Host for H {
    fn user(&mut self) -> Result<Option<String>, HostError> {
        Ok(self.users.pop_front())
    }
    fn model(&mut self, request: &Request) -> Result<Value, HostError> {
        self.requests.push(request.clone());
        self.replies.pop_front().ok_or(HostError::Infra("no reply".into()))
    }
    fn call(&mut self, _id: &str, _input: &Value) -> Result<Value, HostError> {
        self.answers.pop_front().ok_or(HostError::Infra("no answer".into()))
    }
    fn session(&mut self) -> Option<Value> {
        self.session.clone()
    }
    fn launch(&mut self, request: &Value) -> Result<Value, HostError> {
        self.launches.push(request.clone());
        match &mut self.launch {
            Some(f) => Ok(f(request)),
            None => Err(HostError::Infra("the host launches no runs".into())),
        }
    }
    fn host_values(&mut self) -> Option<Map> {
        let n = self.requests.len();
        self.values.as_mut().map(|f| f(n))
    }
    fn harness(&mut self, step: u64) -> Option<Value> {
        self.reload.as_mut().and_then(|f| f(step))
    }
}

const TOOLS: &str = r#"{"send": {"description": "Send.", "input": {"type": "object"}},
                       "read": {"description": "Read.", "input": {"type": "object"}}}"#;
const SUB: &str = r#"{"spec": "harness/0.7.8", "name": "x", "prompt": "x"}"#;

/// A harness with the two tools and the extra members.
fn harness(extra: &str) -> Harness {
    let mut v = json(&format!(r#"{{"spec": "{S}", "name": "h", "prompt": "p", "tools": {TOOLS}}}"#));
    for (k, x) in json(extra).as_object().unwrap().iter() {
        v.as_object_mut().unwrap().insert(k.clone(), x.clone());
    }
    Harness::new(v)
}

fn reply(calls: &[&str]) -> String {
    let calls: Vec<String> = calls
        .iter()
        .enumerate()
        .map(|(i, t)| format!(r#"{{"tool": "{t}", "args": {{}}, "call_id": "call_{i}"}}"#))
        .collect();
    format!(r#"{{"tool_calls": [{}]}}"#, calls.join(","))
}

fn end(log: &Log) -> Value {
    Value::Object(log.entries.last().unwrap().clone())
}

fn reason(log: &Log) -> String {
    end(log).get_str("reason").unwrap().to_owned()
}

fn hook_decisions(log: &Log) -> Vec<String> {
    log.entries.iter().filter(|e| kind(e) == "hook").map(|e| e.get_str("decision").unwrap().to_owned()).collect()
}

#[test]
fn a_deferring_run_hands_its_conversation_to_the_resumed_run() {
    let h = harness(r#"{"hooks": [{"id": "ask", "on": "pre_tool", "match": "send", "run": "core_defer"}]}"#);
    let mut host = H::new(&[r#"{"ok": true, "result": "inbox"}"#], &[&reply(&["read", "send"])]);
    let log = run(&h, &mut host);
    assert_eq!(canon(&end(&log)), r#"{"deferred":["call_1"],"reason":"deferred","seq":7,"type":"run_end"}"#);
    let conv = conversation(&h, &log.entries, &Scope::TOP);
    let roles: Vec<&str> = conv.iter().map(|m| m.get_str("role").unwrap()).collect();
    assert_eq!(roles, ["user", "assistant", "tool"]);
    let mut resumed = H::new(&[], &[r#"{"text": "Sent."}"#]);
    resumed.users.clear();
    resumed.session = Some(json(&format!(
        r#"{{"id": "s", "position": 2, "resume": {{"conversation": {}, "answers": [{{"call_id": "call_1", "ok": true, "result": "ok"}}]}}}}"#,
        canon(&Value::Array(conv))
    )));
    let log2 = run(&h, &mut resumed);
    let kinds: Vec<&str> = log2.entries.iter().map(kind).collect();
    assert_eq!(kinds, ["run_start", "system", "resume", "tool_result", "assistant", "run_end"]);
    let last = resumed.requests[0].messages.last().unwrap().to_value();
    assert_eq!(canon(&last), r#"{"call_id":"call_1","role":"tool","text":"ok","tool":"send"}"#);
}

#[test]
fn every_deferred_call_needs_one_answer() {
    let conv = r#"[{"role": "user", "text": "Go."}, {"role": "assistant", "text": "", "tool_calls": [
        {"call_id": "a", "tool": "send", "args": {}}, {"call_id": "b", "tool": "send", "args": {}}]}]"#;
    for answers in [
        r#"[{"call_id": "a", "expired": true}]"#,
        r#"[{"call_id": "a", "expired": true}, {"call_id": "a", "expired": true}]"#,
        r#"[{"call_id": "a", "expired": true}, {"call_id": "b", "expired": true}, {"call_id": "c", "expired": true}]"#,
    ] {
        let mut host = H::new(&[], &[]);
        host.session = Some(json(&format!(
            r#"{{"id": "s", "position": 2, "resume": {{"conversation": {conv}, "answers": {answers}}}}}"#
        )));
        assert_eq!(reason(&run(&harness("{}"), &mut host)), "infra_failure", "{answers}");
    }
    // a malformed answer or conversation is a malformed session: no run
    for resume in [
        format!(r#"{{"conversation": {conv}, "answers": [{{"call_id": "a", "ok": true}}]}}"#),
        r#"{"conversation": [{"role": "nobody"}], "answers": []}"#.to_owned(),
        format!(r#"{{"conversation": {conv}}}"#),
    ] {
        let mut host = H::new(&[], &[]);
        host.session = Some(json(&format!(r#"{{"id": "s", "position": 2, "resume": {resume}}}"#)));
        let log = run(&harness("{}"), &mut host);
        assert_eq!(log.entries.iter().map(kind).collect::<Vec<_>>(), ["run_start", "run_end"]);
        assert_eq!(reason(&log), "infra_failure");
    }
}

#[test]
fn a_conversation_without_an_open_call_is_no_resume() {
    let mut host = H::new(&[], &[]);
    host.session = Some(json(
        r#"{"id": "s", "position": 2, "resume": {"answers": [], "conversation": [{"role": "user", "text": "Go."},
            {"role": "assistant", "text": "Done.", "tool_calls": []}]}}"#,
    ));
    assert_eq!(reason(&run(&harness("{}"), &mut host)), "infra_failure");
}

#[test]
fn a_child_run_does_not_defer() {
    let spawn = format!(
        r#"{{"tool_calls": [{{"tool": "core_spawn", "call_id": "s", "args": {{"task": "t", "harness":
            {{"spec": "{S}", "name": "c", "prompt": "c", "tools": {{"send": {{"description": "Send.", "input": {{"type": "object"}}}}}}}}}}}}]}}"#
    );
    let tools = r#"{"send": {"description": "Send.", "input": {"type": "object"}}, "core_spawn": {}}"#;
    // an inherited core_defer fails in the child: on_failure end, the whole run ends
    let h = harness(&format!(
        r#"{{"tools": {tools}, "hooks": [{{"id": "ask", "on": "pre_tool", "match": "send", "run": "core_defer"}}]}}"#
    ));
    let log = run(&h, &mut H::new(&[], &[&spawn, &reply(&["send"])]));
    assert!(hook_decisions(&log).contains(&"failed".to_owned()));
    assert_eq!(reason(&log), "infra_failure");
    // a binding that defers a child's call is an infrastructure failure
    let h = harness(&format!(r#"{{"tools": {tools}}}"#));
    let log = run(&h, &mut H::new(&[r#"{"deferred": true}"#], &[&spawn, &reply(&["send"])]));
    assert_eq!(reason(&log), "infra_failure");
}

#[test]
fn a_handler_does_not_answer_deferred_and_a_host_run_call_is_not_deferred() {
    let h =
        harness(r#"{"handlers": {"g": {}}, "hooks": [{"id": "g", "on": "pre_tool", "match": "send", "run": "g"}]}"#);
    assert_eq!(reason(&run(&h, &mut H::new(&[r#"{"deferred": true}"#], &[&reply(&["send"])]))), "infra_failure");
    let h = harness(r#"{"handlers": {"g": {}}, "hooks": [{"id": "g", "on": "post_response", "run": "g"}]}"#);
    let answers = [
        r#"{"ok": true, "result": {"decision": "allow", "call": {"tool": "read", "input": {}}}}"#,
        r#"{"deferred": true}"#,
    ];
    assert_eq!(reason(&run(&h, &mut H::new(&answers, &[]))), "infra_failure");
}

#[test]
fn defer_only_on_pre_tool() {
    let h =
        harness(r#"{"handlers": {"g": {}}, "hooks": [{"id": "g", "on": "post_tool", "match": "send", "run": "g"}]}"#);
    let answers = [r#"{"ok": true, "result": "x"}"#, r#"{"ok": true, "result": {"decision": "defer"}}"#];
    assert_eq!(reason(&run(&h, &mut H::new(&answers, &[&reply(&["send"])]))), "infra_failure");
}

#[test]
fn a_launch_needs_a_host_that_launches() {
    let h = harness(&format!(
        r#"{{"tools": {{"r": {{"description": "R.", "input": {{"type": "object"}}, "launch": {SUB}}}}}}}"#
    ));
    assert_eq!(reason(&run(&h, &mut H::new(&[], &[&reply(&["r"])]))), "infra_failure");
}

#[test]
fn a_task_path_that_leads_nowhere_and_each_that_is_no_list() {
    for decl in [r#""task": "topic""#, r#""each": "items", "join": "collect""#] {
        let h = harness(&format!(
            r#"{{"tools": {{"r": {{"description": "R.", "input": {{"type": "object"}}, "launch": {SUB}, {decl}}}}}}}"#
        ));
        let mut host = H::new(&[], &[r#"{"tool_calls": [{"tool": "r", "args": {"items": "no"}, "call_id": "c"}]}"#]);
        host.launch = Some(Box::new(|_| json(r#"["x"]"#)));
        assert_eq!(reason(&run(&h, &mut host)), "infra_failure", "{decl}");
    }
}

#[test]
fn a_launch_answer_of_the_wrong_length_fails_a_handler_hook() {
    let h = harness(&format!(
        r#"{{"handlers": {{"v": {{"launch": {SUB}, "each": "call.args.to", "join": "all_allow"}}}},
            "hooks": [{{"id": "v", "on": "pre_tool", "match": "send", "run": "v", "on_failure": "skip"}}]}}"#
    ));
    let mut host = H::new(
        &[r#"{"ok": true, "result": "sent"}"#],
        &[r#"{"tool_calls": [{"tool": "send", "args": {"to": [1, 2]}, "call_id": "c"}]}"#, r#"{"text": "Done."}"#],
    );
    host.launch = Some(Box::new(|_| json(r#"["only one"]"#)));
    let log = run(&h, &mut host);
    assert_eq!(hook_decisions(&log), ["failed"]);
    assert!(log.entries.iter().any(|e| kind(e) == "tool_result" && e.get("ok") == Some(&Value::Bool(true))));
}

#[test]
fn votes_over_no_items_allow_and_tasks_are_strings_or_canonical_json() {
    let h = harness(&format!(
        r#"{{"handlers": {{"v": {{"launch": {SUB}, "each": "call.args.to", "join": "majority"}}}},
            "hooks": [{{"id": "v", "on": "pre_tool", "match": "send", "run": "v"}}]}}"#
    ));
    let mut host = H::new(
        &[r#"{"ok": true, "result": "sent"}"#],
        &[r#"{"tool_calls": [{"tool": "send", "args": {"to": []}, "call_id": "c"}]}"#, r#"{"text": "Done."}"#],
    );
    host.launch = Some(Box::new(|_| json("[]")));
    let log = run(&h, &mut host);
    assert!(host.launches.is_empty());
    assert_eq!(hook_decisions(&log), ["allow"]);
    let mut host = H::new(
        &[r#"{"ok": true, "result": "sent"}"#],
        &[
            r#"{"tool_calls": [{"tool": "send", "args": {"to": ["a", {"z": 1, "a": [2]}]}, "call_id": "c"}]}"#,
            r#"{"text": "Done."}"#,
        ],
    );
    host.launch = Some(Box::new(|r| {
        Value::Array(r.get("tasks").and_then(Value::as_array).unwrap().iter().map(|_| Value::from("ok")).collect())
    }));
    run(&h, &mut host);
    assert_eq!(canon(host.launches[0].get("tasks").unwrap()), r#"["a","{\"a\":[2],\"z\":1}"]"#);
}

#[test]
fn a_judge_decides_a_hook() {
    let judge = format!(r#"{{"spec": "{S}", "name": "j", "prompt": "j"}}"#);
    let h = harness(&format!(
        r#"{{"handlers": {{"v": {{"launch": {SUB}, "each": "call.args.to", "join": {{"launch": {judge}}}}}}},
            "hooks": [{{"id": "v", "on": "pre_tool", "match": "send", "run": "v"}}]}}"#
    ));
    let mut host = H::new(
        &[],
        &[r#"{"tool_calls": [{"tool": "send", "args": {"to": ["a", "b"]}, "call_id": "c"}]}"#, r#"{"text": "Done."}"#],
    );
    let mut answers = VecDeque::from([
        json(r#"["yes", {"decision": "allow"}]"#),
        json(r#"[{"decision": "deny", "text": "judged no"}]"#),
    ]);
    host.launch = Some(Box::new(move |_| answers.pop_front().unwrap()));
    let log = run(&h, &mut host);
    assert_eq!(canon(host.launches[1].get("tasks").unwrap()), r#"["[\"yes\",{\"decision\":\"allow\"}]"]"#);
    assert_eq!(canon(host.launches[1].get("harness").unwrap()), canon(&json(&judge)));
    let texts: Vec<&str> = log.entries.iter().filter(|e| kind(e) == "hook").filter_map(|e| e.get_str("text")).collect();
    assert_eq!(texts, ["judged no"]);
}

#[test]
fn end_with_a_result_is_the_answer_of_a_launched_run() {
    let sub = format!(
        r#"{{"spec": "{S}", "name": "x", "prompt": "x", "handlers": {{"f": {{}}}}, "hooks": [{{"id": "f", "on": "stop", "run": "f"}}]}}"#
    );
    let host =
        H::new(&[r#"{"ok": true, "result": {"decision": "end", "result": {"n": 1}}}"#], &[r#"{"text": "last words"}"#]);
    let mut launcher = Launcher::new(host, None, None);
    let request = json(&format!(r#"{{"id": "r", "harness": {sub}, "tasks": ["t"]}}"#));
    assert_eq!(canon(&launcher.launch(&request).unwrap()), r#"[{"n":1}]"#);
    // without a result, the last text
    let mut host = H::new(&[r#"{"ok": true, "result": {"decision": "end"}}"#], &[r#"{"text": "last words"}"#]);
    let log = run(&Harness::new(json(&sub)), &mut host);
    assert_eq!(final_answer(&log), Value::from("last words"));
    assert!(end(&log).get("result").is_none());
}

#[test]
fn a_result_is_logged_only_when_the_end_ends_the_run() {
    let h = harness(r#"{"handlers": {"f": {}}, "hooks": [{"id": "f", "on": "stop", "run": "f"}]}"#);
    let log = run(
        &h,
        &mut H::new(&[r#"{"ok": true, "result": {"decision": "end", "text": "why", "result": "answer"}}"#], &[]),
    );
    assert_eq!(canon(&end(&log)), r#"{"reason":"harness_end","result":"answer","seq":6,"type":"run_end"}"#);
    let log = run(&h, &mut H::new(&[r#"{"ok": true, "result": {"decision": "end", "result": 1, "other": 2}}"#], &[]));
    assert_eq!(reason(&log), "infra_failure");
}

#[test]
fn tool_order_activation_after_a_reload_starts_again() {
    let v = json(&format!(
        r#"{{"spec": "{S}", "name": "h", "prompt": "p", "tool_order": "activation",
            "host_values": [{{"name": "ON", "refresh": "request"}}],
            "tools": {{"a": {{"description": "A.", "input": {{"type": "object"}}, "offered": "${{ON}}"}},
                      "b": {{"description": "B.", "input": {{"type": "object"}}}}}}}}"#
    ));
    let mut again = v.clone();
    again.as_object_mut().unwrap().insert("name", Value::from("again"));
    let mut host = H::new(
        &[r#"{"ok": true, "result": "x"}"#, r#"{"ok": true, "result": "x"}"#],
        &[&reply(&["b"]), &reply(&["b"]), r#"{"text": "Done."}"#],
    );
    host.values = Some(Box::new(|n| {
        let mut m = Map::new();
        m.insert("ON", Value::from(if n == 0 { "" } else { "1" }));
        m
    }));
    host.reload = Some(Box::new(move |step| (step == 2).then(|| again.clone())));
    run(&Harness::new(v), &mut host);
    let names: Vec<Vec<String>> =
        host.requests.iter().map(|r| r.tools.iter().map(|t| t.name.clone()).collect()).collect();
    assert_eq!(names, [vec!["b"], vec!["b", "a"], vec!["a", "b"]]);
}

#[test]
fn the_v078_harness_files_check() {
    let bad = harness(&format!(
        r#"{{"handlers": {{"h": {{"launch": {SUB}, "history": {{"last": 1}}}}}}, "hooks": [{{"id": "h", "on": "user_prompt", "run": "h"}}]}}"#
    ));
    assert!(!harness_errors(&bad.0).is_empty());
    let good = harness(r#"{"hooks": [{"id": "e", "on": "stop", "run": "core_end"}]}"#);
    assert!(harness_errors(&good.0).is_empty());
}

#[test]
fn the_inbox_example_checks() {
    let path = std::path::Path::new(env!("CARGO_MANIFEST_DIR")).join("../../examples/inbox/harness.yaml");
    let inbox = fausth::harness::read_harness_file(&path).unwrap();
    assert!(harness_errors(&inbox).is_empty(), "{:?}", harness_errors(&inbox));
}
