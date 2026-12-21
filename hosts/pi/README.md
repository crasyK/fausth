# Fausth on pi

A pi extension that runs a Fausth harness file on pi's own loop (spec §15, hosted runs). pi keeps its model call,
its providers and its tools; the file's prompt, tools and hooks decide at pi's events, and the run is written as a
Fausth log. Every request pi sends is the engine's own: the system prompt, the tools with the harness's schemas, and
the conversation as the engine renders it. TypeScript engine; pi 1.10.0 or later.

## Install

```
pi install git:github.com/crasyK/fausth
```

Pin a release with `@v0.7.8.2`. For one run only: `pi -e git:github.com/crasyK/fausth`. Without `FAUSTH_HARNESS`
the extension does nothing, so it can stay installed.

## Run a harness

```bash
FAUSTH_HARNESS=agent/harness.yaml FAUSTH_DEPLOYMENT=agent/deployment.yaml pi -p "Check this repository."
```

| Variable | |
|---|---|
| `FAUSTH_HARNESS` | the harness file (`spec: harness/0.7.8`), YAML or JSON, `$include`s resolved |
| `FAUSTH_DEPLOYMENT` | optional: the bindings (below) |
| `FAUSTH_LOG` | optional: where the run's log goes; default `.fausth/runs/<session id>.log.jsonl` |
| `FAUSTH_FIXTURE` | optional: a folder where the run is also kept as a conformance fixture that replays to its log |

Paths are relative to the working folder. The model is the one pi is set to (`--model`); the harness's prompt and
tools are the only ones it sees.

**Bindings.** A declared tool is pi's built-in of the same name (`read`, `bash`, `edit`, `write`, `grep`, `find`,
`ls`), or of the name its `host` binding gives, unless the deployment binds it to a command; every handler needs a
command. A command gets the input as canonical JSON on stdin; a tool's result is its stdout, a handler's decision its
stdout as JSON; a non-zero exit is an error with stderr's text. A command's `cwd` is relative to the deployment file.

```yaml
bindings:
  Bash: {host: bash}                                   # a harness written for Claude Code's tool names
  deliver: {command: [python3, bindings.py, deliver]}
  guard: {command: [python3, bindings.py, guard], cwd: tools}
```

A declared tool that neither a command nor pi provides, or a handler without a command, stops the prompt with a
message on stderr, before any request and before the run starts.

## What carries over

Everything the engine renders, since pi sends the engine's request whole (`context_with_system`): contexts at start,
on the prompt and after calls, `pre_check` and `pre_tool` (deny, modify), `post_tool` (contexts, replace, end),
`post_response` (allow, any `retry`, `end`), `stop` (continue), `replace_context`, transient and refreshed messages,
tool lists that change, and the request parameters `temperature`, `top_p` and `max_tokens`. `test/pi.test.mjs`
replays each run's recording with the plain engine and requires the same log byte for byte, and requires every
request pi sent to equal the engine's, field for field.

**Limits** (spec §15). pi hands over parsed arguments, not the model's text (`argument_text: as_sent` writes the
parsed ones). Other request parameters (`n`, `response_format`, `tool_choice`, `reasoning_effort`) end the run with
`infra_failure` before anything is sent. Not hosted yet: interrupts, reloads, `core_spawn`, launched and detached
runs, token counts, sessions, `tool_concurrency: parallel`. pi's own compaction would change the conversation the
engine keeps; the engine's own (`replace_context`) is the one to use.

**Broken tool names.** A call the model named outside `^[a-zA-Z0-9_-]{1,64}$` (a path, markup, its own thoughts) goes
back to the provider as `invalid-tool`, with its id and the engine's result unchanged, since a provider refuses every
later request for it; the log keeps the model's name.

**Failed requests.** A model request that breaks (a reset connection, a 503, a body timeout) is pi's to retry, by
pi's own rule and `retry` settings (by default 3 retries, 2, 4 and 8 s apart): the extension holds the failure, and a
retry sends the engine's request again (`fausth: pi retries the model request (<error>)` on stderr). Only a failure
pi gives up on reaches the engine, where a `post_response` hook may still answer it; the log shows no retried attempt.

When the run ends, pi says why on stderr (`fausth: the run ended (<reason>)`, with the cause of an `infra_failure`
the extension knows, such as `the model request failed: <error>`); the log has the rest.

## Develop

```bash
pnpm install
pnpm -C hosts/pi test     # build, then headless scenarios against a scripted model (../shared/stub.py)
pi -e hosts/pi/extension/fausth.js -p "..."
```

`build.mjs` bundles the extension with the engine into `extension/fausth.js` (committed: an install runs no build);
pi's own packages stay external, as pi supplies them. Rebuild and commit it after any engine change.
