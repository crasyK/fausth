//! 0.7.3 (§2): `$include`, resolved by the file reader; the same cases as the TypeScript and Python engines'.

use fausth::harness::{harness_errors, read_harness_file};
use fausth::value::canon;
use std::path::PathBuf;

fn dir() -> PathBuf {
    PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("../../conformance/includes")
}

#[test]
fn includes_resolve_relative_to_the_including_file() {
    let got = read_harness_file(&dir().join("main.yaml")).unwrap();
    let want = std::fs::read_to_string(dir().join("main.yaml.expected")).unwrap();
    assert_eq!(canon(&got), want.trim_end());
}

#[test]
fn a_cycle_or_a_missing_file_fails() {
    assert!(read_harness_file(&dir().join("cycle-a.yaml")).is_err());
    assert!(read_harness_file(&dir().join("missing.yaml")).is_err());
}

#[test]
fn an_include_that_is_not_a_string_is_an_ordinary_member() {
    assert!(!harness_errors(&read_harness_file(&dir().join("not-a-path.yaml")).unwrap()).is_empty());
}
