//! A `tokens` count's bounds (§5.5): numbers, window bounds and lists of them, with and without the host's window
//! (`conformance/bounds.json`).
mod common;

use common::fixtures;
use fausth::conditions::tokens_in_range;
use fausth::value::parse_json;

#[test]
fn bounds() {
    let text = std::fs::read_to_string(fixtures().join("../bounds.json")).unwrap();
    let doc = parse_json(&text).unwrap();
    let vectors = doc.get("vectors").and_then(|v| v.as_array()).unwrap();
    assert!(!vectors.is_empty());
    for v in vectors {
        let name = v.get("name").and_then(|n| n.as_str()).unwrap();
        let counted = v.get("counted").unwrap();
        let tokens = counted.get("tokens").and_then(|t| t.as_f64()).unwrap() as u64;
        let window = counted.get("window").and_then(|w| w.as_f64()).unwrap_or(0.0) as u64;
        let holds = v.get("holds").and_then(|h| h.as_bool()).unwrap();
        assert_eq!(tokens_in_range(tokens, window, v.get("condition").unwrap()), holds, "{name}");
    }
}
