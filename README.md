# Faust Harness (`fausth`)

A harness file declares what a model sees: the prompt, the tools, and the hooks that check
every step. Three small engines (TypeScript, Python and Rust) run the same file and must produce
byte-identical logs and model requests.

**Status:** release 0.7.8 implements [`docs/spec-v0.7.md`](docs/spec-v0.7.md), the normative
spec: all three engines reproduce every fixture in [`conformance/`](conformance/) byte for byte.
0.7.8.1 adds hosted runs (spec §15): the TypeScript engine on Claude Code's loop, [`hosts/claude-code/`](hosts/claude-code/);
0.7.8.2 on pi's, [`hosts/pi/`](hosts/pi/); 0.7.8.3 gives the Python and Rust engines the same bridge
(`fausth.hosted`, `fausth::hosted`); 0.7.8.4 fixes pi with thinking models; on 0.7.8.5 pi retries a failed model request; on 0.7.8.6 both hosts keep a broken tool name from failing the run.
Built along [`docs/archive/build-plan-v0.4.md`](docs/archive/build-plan-v0.4.md) (0.5.0) and changed per the [CHANGELOG](CHANGELOG.md). Not production-safe.

**Versions.** Until the spec is declared stable, each version may break files of the previous one,
and an engine runs only files of its own version: a 0.7.8 engine runs `spec: harness/0.7.8` and
rejects `harness/0.7.7`, `harness/0.7.6`, `harness/0.7.5`, `harness/0.7.4`, `harness/0.7.3`, `harness/0.7.2`, `harness/0.7` and `harness/0.6`. Backwards compatibility starts once the spec is declared stable. A host pins
a release tag and moves its files when it moves the tag; the CHANGELOG says how for each version.

The previous system (spec v0.1–v0.3, release `v0.4.0-alpha`) is retired. Its code stays
reachable through the [`v0.4.0-alpha`](https://github.com/crasyK/fausth/releases/tag/v0.4.0-alpha)
tag; its documents are in [`docs/archive/`](docs/archive/).

## Layout

```
docs/          spec-v0.7.md (normative), build plan, design notes, archive (spec v0.6 and older)
engines/ts/    TypeScript engine (+ OpenAI-compatible adapter)
engines/py/    Python engine (+ adapter, command-line host)
engines/rs/    Rust engine (+ Chat Completions mapping, `fausth replay`); see its README
conformance/   shared vectors and recorded fixtures every engine must reproduce
examples/      the notes harness (spec §2) with its tools and a deployment
hosts/         hosted runs (spec §15): claude-code/ (a Claude Code mod) and pi/ (a pi extension) run a harness file on
               those programs' own loops; shared/ holds their tests' scripted model
```

## Quick start

```bash
corepack enable && pnpm install   # Node 22+
pnpm test                         # TypeScript engine
pip install -e "engines/py[dev]" && pytest engines/py/tests -q
cargo test --manifest-path engines/rs/Cargo.toml   # Rust engine (stable Rust 1.85+)
```

## Run the example (Python host)

```bash
pip install -e engines/py
export OPENROUTER_API_KEY=...        # the key stays in the environment
python -m fausth run examples/notes/harness.yaml --deployment examples/notes/deployment.yaml \
  --user "Add eggs to my shopping list." --log run.log.jsonl
```

`examples/notes/harness.yaml` is the spec's §2 harness: a notes keeper that must list and read before it
writes. The deployment binds its tools to `examples/notes/notes_tools.py` (a script binding's module may sit
next to the deployment file) and names the model; see `engines/py/fausth/host.py` for the binding kinds
(`script`, `recorded`, `model`). `engines/py/tests/test_host.py` runs it on the command line against a local
stand-in endpoint. A binding that launches another Fausth run, the harness it is handed, with its own log
(spec §13.1), is a helper in both engines for hosts that build their own: `fausth.launch.harness_binding` and
`harnessBinding` in `engines/ts/src/launch.ts`.

## Run a harness on Claude Code (hosted)

```
/plugin install fausth --marketplace crasyK/fausth
```

Then `FAUSTH_HARNESS=harness.yaml claude -p "..."` runs the file on Claude Code's own loop: Claude Code calls the model
and runs its tools, the file's hooks decide, and the run is logged as a Fausth log (spec §15). Bindings, limits and
tests in [`hosts/claude-code/`](hosts/claude-code/README.md).

## Run a harness on pi (hosted)

```
pi install git:github.com/crasyK/fausth
```

Then `FAUSTH_HARNESS=harness.yaml pi -p "..."` runs the file on pi's own loop, with every request the engine's own
(spec §15). Bindings, limits and tests in [`hosts/pi/`](hosts/pi/README.md).

The game-playing harness, its tools and the browser host that earlier releases carried are a Mouseion entry since the
user's decision 44 (2026-12-10); they are in this repository up to tag `v0.7.7`.

## License

Apache-2.0 — `LICENSE` · `NOTICE`
