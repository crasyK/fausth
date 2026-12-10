//! Conditions on hooks (spec §5.5), the cut of a compaction (§5.6) and a launched run's history (§13.1).

use crate::log::{in_scope, kind, Entry, Scope};
use crate::value::{canon, Map, Value};

/// A hook's `when` as a list (§5.5): one condition or a list of them.
pub fn conditions(when: Option<&Value>) -> Vec<Value> {
    match when {
        None => Vec::new(),
        Some(Value::Array(list)) => list.clone(),
        Some(c) => vec![c.clone()],
    }
}

/// When a condition is checked (§5.5): 0 the log's, 1 `messages`, 2 `tokens`, 3 `changed`.
pub fn stage(c: &Value) -> u8 {
    // `changed` (0.7.6): checked between the log's and `messages`, once the hook's `with` is filled.
    if c.get("changed").is_some() {
        return 3;
    }
    match c.get_str("count") {
        Some("messages") => 1,
        Some("tokens") => 2,
        _ => 0,
    }
}

/// Whether a hook's `when` or `cut` counts tokens.
pub fn needs_tokens(when: &[Value], cut: Option<&Value>) -> bool {
    when.iter().any(|c| c.get_str("count") == Some("tokens")) || cut.is_some_and(|c| c.get("tokens").is_some())
}

/// A call for streaks (§5.5): finished ones carry the `seq` of the entry that finished them, `ok` and the result
/// or error.
#[derive(Clone)]
pub struct Item {
    pub tool: String,
    pub args: Value,
    pub malformed: bool,
    pub step: u64,
    pub seq: u64,
    /// `None` for a call that hasn't run; else `ok` and the result or error.
    pub done: Option<(bool, Value)>,
}

fn num(e: &Entry, name: &str) -> u64 {
    e.get(name).and_then(Value::as_f64).unwrap_or(0.0) as u64
}

/// The run's finished calls in the order they finished (§5.3), each with the tool it ran as and the arguments it ran
/// with.
pub fn finished_calls(entries: &[Entry], scope: &Scope, resolve: &dyn Fn(&str) -> String) -> Vec<Item> {
    let mut calls: Vec<(String, Item)> = Vec::new();
    let mut out = Vec::new();
    let find = |calls: &mut Vec<(String, Item)>, id: &str| calls.iter().position(|(c, _)| c == id);
    let mut step = 0;
    for e in entries.iter().filter(|e| in_scope(e, scope)) {
        match kind(e) {
            "assistant" => {
                step = num(e, "step");
                for c in e.get("tool_calls").and_then(Value::as_array).into_iter().flatten() {
                    let item = Item {
                        tool: resolve(c.get_str("tool").unwrap_or_default()),
                        args: c.get("args").cloned().unwrap_or(Value::Null),
                        malformed: c.get("malformed").is_some(),
                        step: num(e, "step"),
                        seq: 0,
                        done: None,
                    };
                    calls.push((c.get_str("call_id").unwrap_or_default().to_owned(), item));
                }
            }
            "hook" if e.get("call").is_some() => {
                // A `post_response` decision's host-run calls (§5.4), of the reply's step.
                for c in e.get("call").and_then(Value::as_array).into_iter().flatten() {
                    let item = Item {
                        tool: resolve(c.get_str("tool").unwrap_or_default()),
                        args: c.get("args").cloned().unwrap_or(Value::Null),
                        malformed: false,
                        step,
                        seq: 0,
                        done: None,
                    };
                    calls.push((c.get_str("call_id").unwrap_or_default().to_owned(), item));
                }
            }
            "hook" if e.get_str("event") == Some("post_response") && e.get_str("decision") == Some("modify") => {
                for c in e.get("calls").and_then(Value::as_array).into_iter().flatten() {
                    if let Some(i) = find(&mut calls, c.get_str("call_id").unwrap_or_default()) {
                        calls[i].1.tool = resolve(c.get_str("tool").unwrap_or_default());
                    }
                }
            }
            "hook" if e.get("call_id").is_some() => {
                let Some(i) = find(&mut calls, e.get_str("call_id").unwrap_or_default()) else { continue };
                match e.get_str("decision") {
                    Some("modify") => calls[i].1.args = e.get("args").cloned().unwrap_or(Value::Null),
                    Some("deny") => out.push(Item {
                        seq: num(e, "seq"),
                        done: Some((false, e.get("text").cloned().unwrap_or(Value::Null))),
                        ..calls[i].1.clone()
                    }),
                    _ => {}
                }
            }
            "tool_result" => {
                let Some(i) = find(&mut calls, e.get_str("call_id").unwrap_or_default()) else { continue };
                let ok = e.get("ok").and_then(Value::as_bool) == Some(true);
                let value = e.get(if ok { "result" } else { "error" }).cloned().unwrap_or(Value::Null);
                out.push(Item { seq: num(e, "seq"), done: Some((ok, value)), ..calls[i].1.clone() });
            }
            _ => {}
        }
    }
    out
}

/// The `seq` after which a count or a streak counts (§5.5): the latest of the marks the log has, else 0.
pub fn mark_seq(entries: &[Entry], scope: &Scope, hook_id: &str, since: Option<&Value>) -> u64 {
    let marks: Vec<&str> = match since {
        None => return 0,
        Some(Value::Array(list)) => list.iter().filter_map(Value::as_str).collect(),
        Some(m) => m.as_str().into_iter().collect(),
    };
    let fired =
        |e: &Entry| e.get_str("hook") == Some(hook_id) && !matches!(e.get_str("decision"), Some("allow" | "failed"));
    let mut best = 0;
    for e in entries.iter().filter(|e| in_scope(e, scope)) {
        let t = kind(e);
        for m in &marks {
            let hit = match *m {
                "@turn" => t == "user",
                "@reply" => t == "assistant",
                "@fired" => t == "hook" && fired(e),
                "@compaction" => {
                    t == "hook"
                        && (e.get_str("decision") == Some("replace_context")
                            || (e.get_str("decision") == Some("retry") && e.get("replace_context").is_some()))
                }
                tool => {
                    t == "tool_result"
                        && e.get_str("tool") == Some(tool)
                        && e.get("ok").and_then(Value::as_bool) == Some(true)
                }
            };
            if hit {
                best = best.max(num(e, "seq"));
            }
        }
    }
    best
}

/// A log unit's count after the mark (§5.5).
pub fn count(c: &Value, entries: &[Entry], scope: &Scope, hook_id: &str, calls: &[Item]) -> u64 {
    let after = mark_seq(entries, scope, hook_id, c.get("since"));
    let unit = c.get_str("count").unwrap_or_default();
    if unit == "calls" || unit == "failed_calls" {
        return calls.iter().filter(|x| x.seq > after && (unit == "calls" || matches!(x.done, Some((false, _))))).count()
            as u64;
    }
    let mut n = 0;
    for e in entries.iter().filter(|e| in_scope(e, scope) && num(e, "seq") > after) {
        let t = kind(e);
        let has_calls = e.get("tool_calls").and_then(Value::as_array).is_some_and(|c| !c.is_empty());
        let counted = match unit {
            "steps" => t == "assistant",
            "replies" => t == "assistant" && (e.get_str("text") != Some("") || has_calls),
            "fired" => {
                t == "hook"
                    && e.get_str("hook") == Some(hook_id)
                    && !matches!(e.get_str("decision"), Some("allow" | "failed"))
            }
            _ => false,
        };
        if counted {
            n += 1;
        }
    }
    n
}

/// A `tokens` count's bounds (§5.5): numbers, `{window, less}` relative to the host's window, or a non-empty list of
/// them; `min` holds at the list's smallest bound, `max` at its largest. A window bound without a positive window drops
/// out of its list, and a bound (or list) left with none doesn't hold.
pub fn tokens_in_range(tokens: u64, window: u64, c: &Value) -> bool {
    let bound = |b: &Value| -> Option<f64> {
        match b {
            Value::Object(o) => {
                let less = o.get("less").and_then(Value::as_f64).unwrap_or(0.0);
                (window > 0).then(|| o.get("window").and_then(Value::as_f64).unwrap_or(0.0) * window as f64 - less)
            }
            other => other.as_f64(),
        }
    };
    let n = tokens as f64;
    for k in ["min", "max"] {
        let Some(given) = c.get(k) else { continue };
        let bounds: Vec<f64> = match given {
            Value::Array(list) => list.iter().filter_map(bound).collect(),
            one => bound(one).into_iter().collect(),
        };
        let held = if k == "min" {
            bounds.iter().copied().reduce(f64::min).is_some_and(|b| n >= b)
        } else {
            bounds.iter().copied().reduce(f64::max).is_some_and(|b| n <= b)
        };
        if !held {
            return false;
        }
    }
    true
}

/// Whether a count is within the condition's `min` and `max`.
pub fn in_range(n: u64, c: &Value) -> bool {
    let n = n as f64;
    c.get("min").and_then(Value::as_f64).is_none_or(|m| n >= m)
        && c.get("max").and_then(Value::as_f64).is_none_or(|m| n <= m)
}

fn result_text(v: &Value) -> String {
    match v {
        Value::String(s) => s.clone(),
        other => canon(other),
    }
}

/// A call predicate (§5.5); a call that hasn't run satisfies neither `ok` nor `matches`.
fn satisfies(item: &Item, w: &Value) -> bool {
    if let Some(tools) = w.get("tool") {
        let listed = match tools {
            Value::Array(ids) => ids.iter().any(|t| t.as_str() == Some(item.tool.as_str())),
            t => t.as_str() == Some(item.tool.as_str()),
        };
        if !listed {
            return false;
        }
    }
    if let Some(ok) = w.get("ok").and_then(Value::as_bool) {
        if !matches!(&item.done, Some((o, _)) if *o == ok) {
            return false;
        }
    }
    if let Some(m) = w.get("malformed").and_then(Value::as_bool) {
        if item.malformed != m {
            return false;
        }
    }
    if let Some(p) = w.get_str("matches") {
        match &item.done {
            Some((_, v)) if ecma_regex(p).is_some_and(|r| r.is_match(&result_text(v)).unwrap_or(false)) => {}
            _ => return false,
        }
    }
    true
}

fn key(item: &Item, same: &str) -> Option<String> {
    let mut k = vec![Value::from(item.tool.as_str()), Value::from(canon(&item.args))];
    if same == "result" {
        let (ok, v) = item.done.as_ref()?; // never the same by result
        k.push(Value::from(*ok));
        k.push(Value::from(canon(v)));
    }
    Some(canon(&Value::Array(k)))
}

/// The length of the streak that ends with the newest item (§5.5). `pending` are the calls that haven't run (the
/// reply's on `post_response`, the call being checked on `pre_check` and `pre_tool`); `current_step` the step that is
/// no item yet (on tool events).
pub fn streak(
    c: &Value,
    entries: &[Entry],
    scope: &Scope,
    hook_id: &str,
    calls: &[Item],
    pending: &[Item],
    current_step: Option<u64>,
) -> u64 {
    let after = mark_seq(entries, scope, hook_id, c.get("since"));
    let done: Vec<&Item> = calls.iter().filter(|x| x.seq > after).collect();
    let mut items: Vec<Vec<&Item>> = Vec::new();
    if c.get_str("streak") == Some("calls") {
        items.extend(done.iter().map(|x| vec![*x]));
        items.extend(pending.iter().map(|p| vec![p]));
    } else {
        let mut steps: Vec<(u64, Vec<&Item>)> = Vec::new();
        for x in done.iter().filter(|x| Some(x.step) != current_step) {
            match steps.iter_mut().find(|(s, _)| *s == x.step) {
                Some((_, list)) => list.push(x),
                None => steps.push((x.step, vec![x])),
            }
        }
        steps.sort_by_key(|(s, _)| *s);
        items.extend(steps.into_iter().map(|(_, list)| list));
        if !pending.is_empty() {
            items.push(pending.iter().collect());
        }
    }
    let Some(newest) = items.last() else { return 0 };
    let same = c.get_str("same");
    let newest_keys: Option<Vec<Option<String>>> = same.map(|s| newest.iter().map(|x| key(x, s)).collect());
    let mut n = 0;
    for it in items.iter().rev() {
        if let Some(w) = c.get("where") {
            if !it.iter().all(|x| satisfies(x, w)) {
                break;
            }
        }
        if let (Some(s), Some(nk)) = (same, &newest_keys) {
            let keys: Vec<Option<String>> = it.iter().map(|x| key(x, s)).collect();
            if nk.iter().any(Option::is_none) || keys != *nk {
                break;
            }
        }
        n += 1;
    }
    n
}

/// The hook input's `cut` (§5.6): the first kept message's index in `context`, how many are kept, and where its turn
/// starts when the cut splits one.
pub fn cut_point(cut: &Value, context: &[Value], head: usize, sizes: Option<&[u64]>) -> Value {
    let at = cut.get_str("at").unwrap_or("turn");
    let n = context.len();
    let role = |i: usize| context[i].get_str("role").unwrap_or_default();
    let point = |i: usize| match at {
        "turn" => role(i) != "tool",
        "user" => role(i) == "user",
        _ => true,
    };
    let points: Vec<usize> = (head..n).filter(|i| point(*i)).collect();
    let budget = cut.get("tokens").or_else(|| cut.get("messages")).and_then(Value::as_f64).unwrap_or(1.0) as u64;
    let mut index = head;
    if let Some(first) = points.first() {
        index = *first;
        let mut acc = 0;
        for i in (head..n).rev() {
            acc += sizes.map_or(1, |s| s[i - head]);
            if acc >= budget {
                index = points.iter().copied().find(|p| *p >= i).unwrap_or(*points.last().expect("points"));
                break;
            }
        }
    }
    let mut out = Map::new();
    out.insert("index", Value::from(index));
    out.insert("keep", Value::from(n - index));
    if index < n && role(index) != "user" {
        if let Some(j) = (head..index).rev().find(|j| role(*j) == "user") {
            out.insert("turn_start", Value::from(j));
        }
    }
    Value::Object(out)
}

/// ECMAScript's white space and line terminators (`String.prototype.trim`, `\s`).
const JS_SPACE: &str =
    "\\t\\n\\x0B\\x0C\\r \\u{A0}\\u{1680}\\u{2000}-\\u{200A}\\u{2028}\\u{2029}\\u{202F}\\u{205F}\\u{3000}\\u{FEFF}";

fn is_js_space(c: char) -> bool {
    matches!(
        c,
        '\t' | '\n' | '\u{0B}' | '\u{0C}' | '\r' | ' ' | '\u{A0}' | '\u{1680}' | '\u{2000}'
            ..='\u{200A}' | '\u{2028}' | '\u{2029}' | '\u{202F}' | '\u{205F}' | '\u{3000}' | '\u{FEFF}'
    )
}

/// An ECMA-262 pattern (`u` flag, §3.2) as a regular expression with the same matches: `\d` `\w` `\b` ASCII, `\s`
/// ECMAScript's white space, `.` without line terminators, `$` the end of input. `None` if it doesn't compile.
pub fn ecma_regex(pattern: &str) -> Option<fancy_regex::Regex> {
    const W: &str = "A-Za-z0-9_";
    let mut out = String::new();
    let mut chars = pattern.chars().peekable();
    let mut in_class = false;
    while let Some(c) = chars.next() {
        match c {
            '\\' => match chars.next() {
                Some('d') => out.push_str(if in_class { "0-9" } else { "[0-9]" }),
                Some('D') if !in_class => out.push_str("[^0-9]"),
                Some('w') => out.push_str(&if in_class { W.to_owned() } else { format!("[{W}]") }),
                Some('W') if !in_class => out.push_str(&format!("[^{W}]")),
                Some('s') => out.push_str(&if in_class { JS_SPACE.to_owned() } else { format!("[{JS_SPACE}]") }),
                Some('S') if !in_class => out.push_str(&format!("[^{JS_SPACE}]")),
                Some('b') if !in_class => out.push_str(&format!("(?:(?<=[{W}])(?![{W}])|(?<![{W}])(?=[{W}]))")),
                Some('B') if !in_class => out.push_str(&format!("(?:(?<=[{W}])(?=[{W}])|(?<![{W}])(?![{W}]))")),
                Some('b') => out.push_str("\\x08"),
                Some('0') if !chars.peek().is_some_and(char::is_ascii_digit) => out.push_str("\\x00"),
                Some(e) => {
                    out.push('\\');
                    out.push(e);
                }
                None => out.push('\\'),
            },
            '[' if !in_class => {
                let rest: String = chars.clone().take(2).collect();
                if rest.starts_with(']') {
                    chars.next();
                    out.push_str("(?!)");
                } else if rest == "^]" {
                    chars.next();
                    chars.next();
                    out.push_str("[\\s\\S]");
                } else {
                    in_class = true;
                    out.push(c);
                }
            }
            ']' if in_class => {
                in_class = false;
                out.push(c);
            }
            '.' if !in_class => out.push_str("[^\\n\\r\\u{2028}\\u{2029}]"),
            '$' if !in_class => out.push_str("\\z"),
            c => out.push(c),
        }
    }
    fancy_regex::Regex::new(&out).ok()
}

fn trim_js(s: &str) -> String {
    s.trim_matches(is_js_space).to_owned()
}

/// The messages a launched run starts from (§13.1): the caller's `context` selected by the handler's `history`.
pub fn select_history(context: &[Value], decl: &Value) -> Vec<Value> {
    let role = |m: &Value| m.get_str("role").unwrap_or_default().to_owned();
    let mut msgs: Vec<Value> = context.to_vec();
    if let Some(last) = decl.get("last").and_then(Value::as_f64) {
        let (mut i, mut k) = (msgs.len(), 0.0);
        while i > 0 && k < last {
            if role(&msgs[i - 1]) == "tool" {
                while i > 0 && role(&msgs[i - 1]) == "tool" {
                    i -= 1;
                }
            } else {
                i -= 1;
            }
            k += 1.0;
        }
        msgs = msgs.split_off(i);
    }
    if decl.get("reasoning").and_then(Value::as_bool) == Some(false) {
        for m in msgs.iter_mut().filter(|m| m.get_str("role") == Some("assistant")) {
            if let Some(o) = m.as_object_mut() {
                o.remove("reasoning");
                o.remove("reasoning_opaque");
            }
        }
    }
    if let Some(pattern) = decl.get_str("strip") {
        let re = ecma_regex(pattern).expect("a valid harness's patterns compile");
        let strip = |t: &str| trim_js(&re.replace_all(t, ""));
        let mut kept = Vec::new();
        for mut m in msgs {
            if role(&m) == "tool" {
                kept.push(m);
                continue;
            }
            let o = m.as_object_mut().expect("a message");
            if let Some(Value::Array(parts)) = o.get("parts").cloned() {
                let parts: Vec<Value> = parts
                    .iter()
                    .map(|p| strip(p.as_str().unwrap_or_default()))
                    .filter(|p| !p.is_empty())
                    .map(Value::from)
                    .collect();
                if parts.is_empty() {
                    o.remove("parts");
                    o.insert("text", Value::from(""));
                } else {
                    let text = parts.iter().filter_map(Value::as_str).collect::<Vec<_>>().join("\n\n");
                    o.insert("parts", Value::Array(parts));
                    o.insert("text", Value::from(text));
                }
            } else {
                let text = strip(o.get_str("text").unwrap_or_default());
                o.insert("text", Value::from(text));
            }
            let has_calls = o.get("tool_calls").and_then(Value::as_array).is_some_and(|c| !c.is_empty());
            if o.get_str("text") == Some("") && !has_calls {
                continue;
            }
            kept.push(m);
        }
        msgs = kept;
    }
    let Some(last) = msgs.last().cloned() else { return msgs };
    if let Some(text) = decl.get_str("open_result") {
        if role(&last) == "assistant" {
            for c in last.get("tool_calls").and_then(Value::as_array).into_iter().flatten() {
                let mut t = Map::new();
                t.insert("role", Value::from("tool"));
                t.insert("call_id", c.get("call_id").cloned().unwrap_or(Value::Null));
                t.insert("tool", c.get("tool").cloned().unwrap_or(Value::Null));
                t.insert("text", Value::from(text));
                msgs.push(Value::Object(t));
            }
        }
    }
    if let Some(text) = decl.get_str("ack") {
        if msgs.last().map(role).as_deref() != Some("assistant") {
            let mut a = Map::new();
            a.insert("role", Value::from("assistant"));
            a.insert("text", Value::from(text));
            a.insert("tool_calls", Value::Array(Vec::new()));
            msgs.push(Value::Object(a));
        }
    }
    msgs
}

/// The messages a run starts from, its session's earlier runs (§13.3): the newest `last` runs, each its task as a user
/// message and its answer as an assistant message (those `each` names), with `strip` applied as §13.1's step 3 but no
/// message dropped.
pub fn session_history(runs: &[Value], decl: &Value) -> Vec<Value> {
    let chosen = match decl.get("last").and_then(Value::as_f64) {
        Some(last) => &runs[runs.len().saturating_sub(last as usize)..],
        None => runs,
    };
    let each: Vec<String> = match decl.get("each").and_then(Value::as_array) {
        Some(a) => a.iter().filter_map(|v| v.as_str().map(str::to_owned)).collect(),
        None => vec!["task".into(), "answer".into()],
    };
    let re = decl.get_str("strip").map(|p| ecma_regex(p).expect("a valid harness's patterns compile"));
    let text = |t: &str| match &re {
        Some(re) => trim_js(&re.replace_all(t, "")),
        None => t.to_owned(),
    };
    let mut msgs = Vec::new();
    for r in chosen {
        if each.iter().any(|k| k == "task") {
            let mut m = Map::new();
            m.insert("role", Value::from("user"));
            m.insert("text", Value::from(text(r.get_str("task").unwrap_or_default()).as_str()));
            msgs.push(Value::Object(m));
        }
        if each.iter().any(|k| k == "answer") {
            let mut m = Map::new();
            m.insert("role", Value::from("assistant"));
            m.insert("text", Value::from(text(r.get_str("answer").unwrap_or_default()).as_str()));
            m.insert("tool_calls", Value::Array(vec![]));
            msgs.push(Value::Object(m));
        }
    }
    msgs
}

/// A message of the neutral request (§9), as a launched run's history may hold it.
pub fn is_message(m: &Value) -> bool {
    let Some(o) = m.as_object() else { return false };
    let only = |o: &Map, allowed: &[&str]| o.keys().all(|k| allowed.contains(&k.as_str()));
    if o.get_str("text").is_none() {
        return false;
    }
    if let Some(p) = o.get("parts") {
        let fine = p.as_array().is_some_and(|p| !p.is_empty() && p.iter().all(|x| x.as_str().is_some()));
        if !fine {
            return false;
        }
    }
    match o.get_str("role") {
        Some("user" | "developer" | "system") => only(o, &["role", "text", "parts"]),
        Some("assistant") => {
            only(o, &["role", "text", "tool_calls", "reasoning", "reasoning_opaque"])
                && o.get("tool_calls").and_then(Value::as_array).is_some_and(|calls| {
                    calls.iter().all(|c| {
                        c.as_object().is_some_and(|c| {
                            c.get_str("call_id").is_some()
                                && c.get_str("tool").is_some()
                                && c.get("args").is_some()
                                && only(c, &["call_id", "tool", "args", "args_text"])
                        })
                    })
                })
                && o.get("reasoning").is_none_or(|r| r.as_str().is_some())
        }
        Some("tool") => {
            only(o, &["role", "text", "call_id", "tool", "ok"])
                && o.get_str("call_id").is_some()
                && o.get_str("tool").is_some()
                && o.get("ok").is_none_or(|v| *v == Value::Bool(false))
        }
        _ => false,
    }
}
