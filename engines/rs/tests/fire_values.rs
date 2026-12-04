//! 0.7.2 (§2.1): a hook's `with` strings are filled with the host's values each time the hook fires, which a replay
//! fixture (one `host_values.json`) can't show changing.

mod common;

use common::json;
use fausth::engine::{Host, HostError, Request};
use fausth::value::{Map, Value};
use fausth::{run, Harness};

fn harness() -> Harness {
    Harness::new(json(
        r#"{"spec": "harness/0.7.4", "name": "n", "prompt": "p", "host_values": ["NOW"],
            "tools": {"t": {"description": "T.", "input": {"type": "object"}}},
            "hooks": [{"id": "clock", "on": "pre_request", "run": "core_context",
                       "with": {"text": "It is ${NOW} on ${DATE}.", "wrap": false}}]}"#,
    ))
}

struct Clock {
    replies: Vec<Value>,
    requests: Vec<Request>,
    asked: bool,
    minute: Option<u32>,
}

impl Host for Clock {
    fn user(&mut self) -> Result<Option<String>, HostError> {
        let first = !self.asked;
        self.asked = true;
        Ok(first.then(|| "Go.".to_owned()))
    }
    fn model(&mut self, request: &Request) -> Result<Value, HostError> {
        self.requests.push(request.clone());
        Ok(self.replies.remove(0))
    }
    fn call(&mut self, _id: &str, _input: &Value) -> Result<Value, HostError> {
        Ok(json(r#"{"ok": true, "result": "x"}"#))
    }
    fn host_values(&mut self) -> Option<Map> {
        let minute = self.minute.as_mut()?;
        let mut m = Map::new();
        m.insert("NOW", Value::from(format!("12:0{minute}")));
        m.insert("DATE", Value::from("2026-11-29"));
        *minute += 1;
        Some(m)
    }
}

fn clock(minute: Option<u32>) -> Clock {
    Clock {
        replies: vec![json(r#"{"tool_calls": [{"tool": "t", "args": {}}]}"#), json(r#"{"text": "Done."}"#)],
        requests: Vec::new(),
        asked: false,
        minute,
    }
}

fn last_text(r: &Request) -> String {
    r.messages.last().unwrap().to_value().get_str("text").unwrap().to_owned()
}

#[test]
fn with_strings_are_filled_when_the_hook_fires() {
    let mut host = clock(Some(0));
    let log = run(&harness(), &mut host);
    assert_eq!(log.entries.last().unwrap().get_str("reason"), Some("stop"));
    assert_eq!(last_text(&host.requests[0]), "It is 12:00 on 2026-11-29.");
    assert_eq!(last_text(&host.requests[1]), "It is 12:01 on 2026-11-29.");
    assert_eq!(host.requests[1].messages.len(), 5);
}

#[test]
fn a_host_without_values_cant_fill_them() {
    let mut host = clock(None);
    let log = run(&harness(), &mut host);
    assert_eq!(log.entries.last().unwrap().get_str("reason"), Some("infra_failure"));
}
