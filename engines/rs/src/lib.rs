//! Rust engine for the Fausth harness spec v0.7 (`docs/spec-v0.7.md`); it runs only `harness/0.7.8` files.
//!
//! The twin of `engines/ts` and `engines/py`: for every conformance fixture the three produce byte-identical logs
//! and requests. A host implements [`Host`] and calls [`run`] with a checked [`Harness`]; [`replay`] answers a run
//! from a fixture's files; [`hosted`] drives the run from another harness's loop (§15); [`launch`] binds a tool or handler to another run (§13.1); [`openai`] maps the neutral
//! request to Chat Completions and back.

pub mod conditions;
pub mod engine;
pub mod harness;
pub mod hosted;
pub mod launch;
pub mod log;
pub mod openai;
pub mod render;
pub mod replay;
pub mod schema;
pub mod value;
mod yaml;

pub use engine::{run, Host, HostError, Parallel, Reason};
pub use harness::{harness_errors, read_harness, Harness, SPEC};
pub use hosted::HostedRun;
pub use launch::{final_answer, harness_binding, HarnessBinding, LaunchOptions, Launcher};
pub use log::{Log, Scope};
pub use render::{conversation, Message, Request, ToolCall, ToolSpec};
pub use value::{canonical, parse_json, Map, Value};
