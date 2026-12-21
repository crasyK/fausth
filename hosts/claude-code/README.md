# Fausth on Claude Code

A Claude Code mod that runs a Fausth harness file on Claude Code's own loop (spec §15, hosted runs). Claude Code keeps
its model call and its tools; the file's prompt, tools and hooks decide at Claude Code's events, and the run is written
as a Fausth log. One harness file, written once, then runs on Claude Code headless (`claude -p`) as well as on the
engines' own loops. TypeScript engine; Claude Code 2.1.353 or later.

## Install

```
/plugin install fausth --marketplace crasyK/fausth
```

From a shell: `claude plugin install fausth --marketplace crasyK/fausth`. Without `FAUSTH_HARNESS` the mod does
nothing, so it can stay installed.

## Run a harness

```bash
FAUSTH_HARNESS=agent/harness.yaml FAUSTH_DEPLOYMENT=agent/deployment.yaml \
  claude -p "Check this repository." --permission-mode bypassPermissions --output-format json
```

| Variable | |
|---|---|
| `FAUSTH_HARNESS` | the harness file (`spec: harness/0.7.8`), YAML or JSON, `$include`s resolved |
| `FAUSTH_DEPLOYMENT` | optional: the bindings (below) |
| `FAUSTH_LOG` | optional: where the run's log goes; default `.fausth/runs/<session id>.log.jsonl` |
| `FAUSTH_FIXTURE` | optional: a folder where the run is also kept as a conformance fixture that replays to its log |

Paths are relative to the working folder. The harness's prompt replaces Claude Code's system prompt (Claude Code's
two fixed lines stay before it), and the model is offered the declared tools only.

**Bindings.** Each declared tool is Claude Code's own tool of that name (`Bash`, `Read`, `Edit`, …) unless the
deployment binds it to a command; every handler needs a command. A command gets the input as canonical JSON on stdin; a
tool's result is its stdout, a handler's decision its stdout as JSON (`{"decision": "deny", "text": "..."}`); a
non-zero exit is an error with stderr's text. A command's `cwd` is relative to the deployment file.

```yaml
bindings:
  Bash: {host: true}                                    # the default for a declared tool
  deliver: {command: [python3, bindings.py, deliver]}
  guard: {command: [python3, bindings.py, guard], cwd: tools}
```

A declared tool that neither a command nor Claude Code provides, or a handler without a command, drops the prompt
with a message saying so, before any request.

## What carries over

Everything in the engine's run reaches the model as the engine renders it: the system prompt, the user message with
its `session_start` and `user_prompt` contexts, `pre_check` and `pre_tool` (deny, modify), the tool result after
`post_tool` (contexts, replace), contexts after the calls, `post_response` (allow, a plain `retry`, `end`), `stop`
(continue). The run's log is the engine's own: `test/smoke.test.mjs` replays each run's recording with the plain
engine and compares the logs byte for byte, and compares every request Claude Code sent with the engine's.

**Limits** (spec §15). Claude Code keeps the conversation itself and only adds to it, and resends a step unchanged:
a request that changes an earlier message (`replace_context`, compaction, transient or refreshed messages) or a
`retry` that changes the conversation ends the run with `infra_failure`, before anything is sent. So does a
`post_response` `modify` that reorders the reply's calls. Not hosted yet: interrupts, reloads, `core_spawn`, launched
and detached runs, token counts, sessions, `tool_concurrency: parallel`. Claude Code's own additions stay outside the
log: its environment note, the reminder wrapper around texts after tool results and at a stop, `<tool_use_error>`
around an error result, and its own answer to a call of a tool it doesn't have (`No such tool available`). Claude
Code's subagents run as Claude Code's, outside the run.

**Failed steps and broken names.** Claude Code retries a failed model request itself; a step that still fails reaches
the engine as the response's `failure` (`infra_failure` unless a `post_response` hook answers it). A call the model
named outside `^[a-zA-Z0-9_-]{1,64}$` (a path, markup, its own thoughts) is kept in Claude Code's conversation as
`invalid-tool`, so the provider doesn't refuse every later request; the log keeps the model's name.

When the run has ended, Claude Code's next step answers `fausth: the run ended (<reason>)` in place of the model.

## Develop

```bash
pnpm install
pnpm -C hosts/claude-code test    # build, parity (138 fixtures), headless scenarios against a scripted model
claude --plugin-dir hosts/claude-code/plugin -p "..."
```

`build.mjs` bundles the engine into `plugin/hooks/fausth.js` (committed: an install runs no build). The mod's sandbox
runs no generated code, so Ajv is replaced by `@cfworker/json-schema` and the harness schema check is compiled ahead
(`src/ajv-shim.ts`); `test/parity.test.mjs` replays every conformance fixture through that bundle. Rebuild and commit
`fausth.js` after any engine change. The headless scenarios (`test/<name>/`: harness, deployment, a script of model
replies) run `claude -p` against `test/stub.py` and are skipped where `claude` is missing.
