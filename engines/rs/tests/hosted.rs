//! A hosted run must log what the engine's own run logs (spec §15): each fixture that a hosted run can carry is driven
//! the way a host drives one (the host asks the model, runs the calls the engine lets through, gives the user's
//! messages) and its log must equal the fixture's expected log byte for byte.

use fausth::harness::{harness_errors, Harness};
use fausth::hosted::{Action, HostedOptions, HostedRun, Reaction, Verdict};
use fausth::replay::{replay_files, FixtureFiles};
use fausth::value::{canon, parse_json, Map, Value};
use std::collections::VecDeque;
use std::path::{Path, PathBuf};
use std::sync::{Arc, Mutex};

fn root() -> PathBuf {
    Path::new(env!("CARGO_MANIFEST_DIR")).join("../../conformance/fixtures")
}

/// Fixtures whose run a host that runs the reply's calls in the model's order can't carry: their `post_response`
/// `modify` reorders the calls (§15).
const REORDERS: &[&str] = &["v07-post-response-modify"];
/// Files a hosted run has no counterpart of yet: interrupts, reloads, detached runs, token counts, histories, sessions.
const UNHOSTED: &[&str] = &[
    "interrupts.jsonl",
    "reloads.jsonl",
    "detached.jsonl",
    "tokens.jsonl",
    "history.json",
    "session.json",
    "host_values.jsonl",
    "host_text.jsonl",
];

fn lines(path: &Path) -> VecDeque<Value> {
    std::fs::read_to_string(path)
        .unwrap_or_default()
        .split('\n')
        .filter(|l| !l.trim().is_empty())
        .map(|l| parse_json(l).unwrap())
        .collect()
}

fn hostable(dir: &Path, h: &Harness) -> bool {
    if UNHOSTED.iter().any(|f| dir.join(f).exists()) {
        return false;
    }
    let name = dir.file_name().unwrap().to_str().unwrap();
    if name.starts_with("infra-") || REORDERS.contains(&name) {
        return false; // infrastructure failures are the host's own
    }
    let text = canon(&h.0);
    if text.contains("\"core_spawn\"")
        || text.contains("\"launch\"")
        || h.0.get_str("tool_concurrency") == Some("parallel")
    {
        return false;
    }
    // a run that ends with an infrastructure failure or a host's end is the host's own business
    let ends = |l: &Value| l.get("end").and_then(Value::as_bool) == Some(true);
    if lines(&dir.join("model.jsonl")).iter().any(|l| ends(l) || l.get("error").is_some()) {
        return false;
    }
    if lines(&dir.join("user.jsonl")).iter().any(ends) {
        return false;
    }
    dir.join("expected.log.jsonl").exists()
}

type Tools = Arc<Mutex<VecDeque<Value>>>;

fn answer(tools: &Tools, id: &str) -> Result<Value, String> {
    let line = tools.lock().unwrap().pop_front();
    let Some(line) = line.filter(|l| l.get_str("id") == Some(id)) else {
        return Err(format!("tools.jsonl has no answer for {id}"));
    };
    let rest: Map =
        line.as_object().unwrap().iter().filter(|(k, _)| *k != "id").map(|(k, v)| (k.clone(), v.clone())).collect();
    Ok(Value::Object(rest))
}

fn harness_of(dir: &Path) -> Harness {
    Harness::read(&std::fs::read_to_string(dir.join("harness.json")).unwrap()).unwrap()
}

fn drive(dir: &Path, harness: Harness) -> (String, FixtureFiles) {
    let mut model = lines(&dir.join("model.jsonl"));
    let mut user = lines(&dir.join("user.jsonl"));
    let tools: Tools = Arc::new(Mutex::new(lines(&dir.join("tools.jsonl"))));
    let values = std::fs::read_to_string(dir.join("host_values.json")).ok().map(|t| parse_json(&t).unwrap());
    let handler_tools = tools.clone();
    let options = HostedOptions {
        values: values.map(|v| {
            let m = v.as_object().unwrap().clone();
            Box::new(move || m.clone()) as Box<dyn FnMut() -> Map + Send>
        }),
        handler: Some(Box::new(move |id, _input| answer(&handler_tools, id).map_err(fausth::HostError::Infra))),
        ..HostedOptions::default()
    };
    let run = HostedRun::new(harness, options);
    loop {
        match run.next() {
            Action::Ended(_) => break,
            Action::User => {
                match user.pop_front() {
                    None => run.close(),
                    Some(line) => {
                        run.submit(line.get_str("text").unwrap()).unwrap();
                    }
                }
                continue;
            }
            Action::Request(_) => {}
        }
        let line = model.pop_front().expect("model.jsonl has no more responses");
        if run.respond(line).unwrap() != Reaction::Go {
            continue;
        }
        // the reply's calls, as the host holds them: the ids of the logged reply
        let entries = run.entries();
        let reply =
            entries.iter().rev().find(|e| e.get_str("type") == Some("assistant") && e.get("depth").is_none()).unwrap();
        let ids: Vec<String> = reply
            .get("tool_calls")
            .and_then(Value::as_array)
            .unwrap()
            .iter()
            .map(|c| c.get_str("call_id").unwrap().to_owned())
            .collect();
        for id in ids {
            let Verdict::Run { tool, .. } = run.verdict(&id) else { continue };
            run.ran(&id, answer(&tools, &tool).unwrap()).unwrap();
            run.shown(&id);
        }
    }
    let files = run.fixture();
    (run.done().unwrap().text(), files)
}

fn last_reason(log: &str) -> String {
    let last = log.trim_end().rsplit('\n').next().unwrap();
    parse_json(last).unwrap().get_str("reason").unwrap().to_owned()
}

#[test]
fn hosted_fixtures() {
    let mut dirs: Vec<PathBuf> = std::fs::read_dir(root()).unwrap().map(|e| e.unwrap().path()).collect();
    dirs.sort();
    let (mut total, mut failed) = (0, Vec::new());
    for dir in dirs {
        let harness = harness_of(&dir);
        if !harness_errors(&harness.0).is_empty() || !hostable(&dir, &harness) {
            continue;
        }
        total += 1;
        let expected = std::fs::read_to_string(dir.join("expected.log.jsonl")).unwrap();
        let (log, files) = drive(&dir, harness);
        let name = dir.file_name().unwrap().to_string_lossy().into_owned();
        if log != expected {
            failed.push(format!("{name}: log differs"));
        } else if replay_files(&files).map(|r| r.log) != Ok(expected) {
            // what the run recorded replays to the same log
            failed.push(format!("{name}: the recording replays to a different log"));
        }
    }
    assert!(failed.is_empty(), "{} of {total} failed:\n{}", failed.len(), failed.join("\n"));
    // the TypeScript and Python engines' hosted tests drive the same fixtures
    assert_eq!(total, 82);
}

#[test]
fn a_reordering_modify_ends_the_run_as_an_infrastructure_failure() {
    let dir = root().join(REORDERS[0]);
    let (log, _) = drive(&dir, harness_of(&dir));
    assert_eq!(last_reason(&log), "infra_failure");
}

const BRIEF: &str = r#"{"spec": "harness/0.7.8", "name": "brief", "prompt": "Be brief."}"#;

#[test]
fn a_request_the_host_cant_carry_fails_the_run_and_replays() {
    let run = HostedRun::new(Harness::read(BRIEF).unwrap(), HostedOptions::default());
    assert_eq!(run.next(), Action::User);
    assert!(matches!(run.submit("Hi.").unwrap(), Action::Request(_)));
    run.fail("hosted: the host can't send this request").unwrap();
    assert_eq!(run.next(), Action::Ended("infra_failure".into()));
    let files = run.fixture();
    let log = run.done().unwrap().text();
    assert_eq!(replay_files(&files).unwrap().log, log);
}

#[test]
fn an_abort_while_the_engine_waits_for_the_user_ends_as_the_hosts_and_replays() {
    let run = HostedRun::new(Harness::read(BRIEF).unwrap(), HostedOptions::default());
    assert_eq!(run.next(), Action::User);
    run.abort();
    assert_eq!(run.next(), Action::Ended("host_end".into()));
    let files = run.fixture();
    let log = run.done().unwrap().text();
    assert_eq!(replay_files(&files).unwrap().log, log);
}

#[test]
fn a_dropped_run_ends() {
    let run = HostedRun::new(Harness::read(BRIEF).unwrap(), HostedOptions::default());
    assert_eq!(run.next(), Action::User);
    drop(run); // joins the engine's thread: it must not wait for ever
}
