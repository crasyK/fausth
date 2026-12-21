# Changelog

## 0.7.8.6 — 2026-12-21 (not tagged)

A host patch for both hosts (the user's request of 2026-12-21, after Werki's replay RPL-20). Files stay
`spec: harness/0.7.8`; the engines are unchanged.

### Hosts
- Broken tool names: a model wrote a call whose name held a path, markup and its own thoughts. The engine answered it
  correctly (`invalid arguments: unknown tool`), but the next request carried the name, the gateway refused it (400,
  "Function name must be a-z, A-Z, 0-9, or contain underscores and dashes, with a maximum length of 64"), and since
  a 400 is no transient error the run ended with `infra_failure`. Both hosts now send such a name (outside
  `^[a-zA-Z0-9_-]{1,64}$`) as `invalid-tool`, with the call's id and its result unchanged; the log keeps the model's
  name. pi renames it in the request it sends; Claude Code keeps the renamed call in its conversation.
- `hosts/claude-code/`: a step that failed (Claude Code gives no reply after its own retries) reached the engine as an
  empty reply, and the run ended with `stop`; it is now the response's `failure`, and the run ends with
  `infra_failure` unless a `post_response` hook answers it. A call of a tool Claude Code doesn't have gets Claude
  Code's own answer (`No such tool available`), named now in the profile. Plugin `0.7.8+hosted.3`; pi extension
  `0.7.8+hosted.5`.
- Tests: a `badname` scenario on each host (a call named `Read "a/b.ts"} junk`, then a reply) ends `stop`, the second
  request carries `invalid-tool` with the call's id, and the log keeps the name; on Claude Code a `refused` scenario
  (only 400s) ends `infra_failure` with the failure logged. The shared stub refuses (400) a request with such a name
  in its history, as the gateway did; both new scenarios fail on the previous hosts.

## 0.7.8.5 — 2026-12-21 (not tagged)

A pi host patch (the user's request of 2026-12-21). Files stay `spec: harness/0.7.8`; the engines and the Claude Code
mod are unchanged.

### Hosts
- `hosts/pi/`: a model request that broke on the network (`Connection error.: read ECONNRESET`, a body timeout,
  a 503) ended the hosted run with `infra_failure`, where plain pi retries it. The extension now holds a failed reply
  until pi decides: pi's own retry (its rule of transient errors, its `retry` settings, by default 3 retries 2, 4 and
  8 s apart) sends the engine's request again, and only a failure pi gives up on reaches the engine (spec §5.4:
  retrying is the host's job before it reports a failure). The log shows no retried attempt. Extension
  `0.7.8+hosted.4`.
- The run's end on stderr names the cause the extension knows:
  `fausth: the run ended (infra_failure: the model request failed: <error>)`. Writing the cause into the log's
  `run_end` waits for the next spec change, in all three engines (the user's decision of 2026-12-21).
- Tests: a `flaky` scenario (a 503, a reset connection, a reset in the middle of the body, then the reply) ends
  `stop` with no failure in the log, each failed request the engine's; a `broken` scenario (only 503s) ends
  `infra_failure` after pi's 3 retries, and stderr names the cause. The shared stub takes `{"fail": "status:<code>"}`,
  `"reset"` and `"cut"` turns; a scenario's `settings.json` is pi's settings (a short backoff in the tests).

## 0.7.8.4 — 2026-12-20 (not tagged)

A pi hotfix (the user's request of 2026-12-20). Files stay `spec: harness/0.7.8`; the engines and the Claude Code mod
are unchanged.

### Hosts
- `hosts/pi/`: with a thinking model (an Anthropic-style stream with a `signature_delta`), every hosted run ended with
  `infra_failure` after the first reply, before any tool ran: the extension handed the signature to the engine as a
  plain string, and the engine takes `reasoning_opaque` only as `{provider, data}` (§14). The signature is now
  `{provider: "pi", data}`, and goes back to pi as the thinking block's signature with its turn. Extension `0.7.8+hosted.3`.
- Tests: a `thinking` scenario (the scripted model streams thinking with a signature and a tool call, then thinking
  and text): the run ends `stop`, the tool's result is ok, and the second request carries the first signature. The
  shared stub takes a turn's `signature`; a script with thinking runs on a reasoning model.

## 0.7.8.3 — 2026-12-20 (not tagged)

Hosted runs in the Python and Rust engines (spec §15, "Changes in 0.7.8.3"), the user's word of 2026-12-20 after
0.7.8.2. Files stay `spec: harness/0.7.8`; every fixture and `harness_hash` is as in 0.7.8; the hosts are unchanged.

### Python engine
- `fausth.hosted.HostedRun`: the engine's run on a thread of its own, with the host's methods of the TypeScript
  bridge (`next`, `submit`, `denial`, `respond`, `verdict`, `ran`, `shown`, `contexts`, `fixture`, `close`, `fail`,
  `abort`) and `done()` for the log. The host's side reads the engine's events only while the engine waits for it,
  and raises instead of waiting for ever. `tests/test_hosted.py` drives the 82 fixtures a host can carry and the
  three cases of the TypeScript tests.
- The host interface: an optional `call_tool(id, input, call_id)` for a tool call (else `call`), and an optional
  `entry(entry)` observer; `Log(on_entry)`.
- `fausth.replay.replay_files(files)` replays a fixture from its files' texts (`read_fixture(dir)` reads them);
  `replay(dir)` is unchanged.

### Rust engine
- `fausth::hosted::HostedRun` (`src/hosted.rs`): the same bridge, with `Action`, `Verdict` and `Reaction` enums,
  `HostedOptions` (values, entry observer, host texts, handlers) and `done()`; a run dropped before its end ends as
  the host's. `tests/hosted.rs` drives the 82 fixtures and the three cases, and a dropped run.
- `Host::call_tool(id, input, call_id)` (default: `call`) for a tool call, and `Host::entry(&Entry)`.

## 0.7.8.2 — 2026-12-20 (not tagged)

pi hosts a harness file (spec §15, "Changes in 0.7.8.2"), the user's decision of 2026-12-20 after 0.7.8.1. Files stay
`spec: harness/0.7.8`; the engine is unchanged.

### Hosts
- `hosts/pi/`: an extension for pi 1.10.0 (`hosts/pi/extension/fausth.js`, installed with `pi install
  git:github.com/crasyK/fausth`; the root `package.json` names it for pi). Every request pi sends is the engine's
  own (`context_with_system`), so pi carries changes to earlier messages, any `retry`, tool lists that change, and
  `temperature`, `top_p`, `max_tokens`. Each declared tool is the extension's (a pi built-in wrapped, or a command)
  and runs one call at a time. Tests: five headless `pi -p` scenarios against the scripted model, each checking that
  the log equals the replay of its recording and that every request pi sent equals the engine's, field for field.
- `hosts/claude-code/`: `reasoning_effort` sets the step's effort; other request parameters and a tool list that
  changes end the run with `infra_failure` (before, they went unsent). Plugin `0.7.8+hosted.2`.
- `hosts/shared/`: the scripted model and the bindings script both hosts' tests use.

## 0.7.8.1 — 2026-12-20 (not tagged)

Hosted runs (spec §15, "Changes in 0.7.8.1" in its header), the user's decisions of 2026-12-20: a program that owns
its loop (Claude Code, later pi) carries a harness file, and the engine decides at its events; Claude Code first,
TypeScript engine only, the Python and Rust engines and other hosts later. The file format is unchanged: files stay
`spec: harness/0.7.8`, and every fixture and `harness_hash` is as in 0.7.8.

### Spec
- **Hosted runs** (§15): the engine's run is the authority and its log the run's log; the host runs a reply's calls in
  the reply's order (a reorder ends the run with `infra_failure`); a request the host can't send as rendered ends the
  run with `infra_failure`, unsent; binding kinds `host: true` and `command: [argv]`; a hosted run records itself as a
  §14 fixture that replays to its log. Claude Code's profile: what each event maps to, and what it can't carry
  (changes to earlier messages, retries that change the conversation; compaction stays Claude Code's).

### TypeScript engine
- `HostedRun` (`engines/ts/src/hosted.ts`): a `Host` whose answers come from the host's events, with awaitables for
  the host (`next`, `submit`, `respond`, `verdict`, `ran`, `shown`, `contexts`, `fail`, `close`, `abort`) and
  `fixture()`, the run as a fixture's files. `hosted.test.ts` drives every fixture a host can carry (82) through it,
  as a host would, and requires the expected log and the same log from the recording's replay.
- `Host.call` gets a tool call's id (`meta.call_id`); `Host.entry` hears each log entry as it is appended.

### Hosts
- `hosts/claude-code/`: the Claude Code mod (`plugin/`, installed from this repository's marketplace,
  `.claude-plugin/marketplace.json`), its engine bundle with a validator that runs in the mod's sandbox (parity on all
  138 fixtures), and headless scenarios against a scripted model (`pnpm test:hosts`).

## 0.7.8 — 2026-12-11 (not tagged)

Spec v0.7, changed in place (`docs/spec-v0.7.md`, "Changes in 0.7.8" in its header). The user's decision 45 of
2026-12-11 (Mouseion's brief `docs/briefs/fausth-0.7.8.md`): review 8, from Kabinett, the always-on personal agents
(each bot a harness, one run per wake-up in a session of runs). Four items: deferred calls with their resume, the
launch family, `tool_order: activation` and a note on secrets. Not in 0.7.8 (decision 45): events and schedules,
delivery, a permissions table, memory across runs, compaction changes, side requests in the log, two requests of one
run in flight, token budgets.

### Moving a file from 0.7.7 to 0.7.8
- **In the file:** change `spec: harness/0.7.7` to `spec: harness/0.7.8`. A 0.7.8 engine rejects `harness/0.7.7`.
- **What may change in the tokens:** for a file that uses none of the new forms, nothing but `harness_hash` (the spec
  value). Every 0.7.7 conformance fixture changed in `harness_hash` only.
- **New file member forms:** `defer` on a `pre_tool` decision and the built-in `core_defer`; `launch`, `task`,
  `each`, `max_concurrent` and `join` on tools and handlers; `result` on an `end`; `end` (and `core_end`) on `stop`;
  top-level `tool_order`; `texts.deferred_expired`. A file without them is valid as before; `core_end` on `stop`, an
  error before, is now valid.
- **Hosts:** a tool's binding may answer a reply's call `{deferred: true}`; a run may end `deferred`
  (`run_end.deferred` lists the calls); `session()` may carry `resume: {conversation, answers}` to resume one (the
  engines' `conversation(harness, log)` gives the conversation); a host that runs files with `launch` gives
  `launch(request)` (the engines' `launcher(host)` is one) and, under `tool_concurrency: parallel`, takes launch items
  in `call_parallel`. Rust: `Host::call_parallel` takes `&[Parallel]` (`Call(id, input)` or `Launch(request)`), and
  `Host::launch` is new.

### Spec
- **Deferred calls** (§3.3, §4, §5.4, §6, §7, §8, §8.2, §9.3, §12.2, §13.3). A `pre_tool` decision `defer` (optional
  `text` for the host, never shown), `core_defer` (on `pre_tool` only) and a binding's `{deferred: true}` defer a call
  of the reply: no `tool_result`, no `post_tool`, not in the view. After the reply's calls the run ends `deferred`,
  `run_end.deferred` the ids in call order. Only a top-level run defers (a child's `defer` fails its hook, a binding's
  is an infrastructure failure, and so is `{deferred: true}` from a handler or for a host-run call). The session's
  `resume: {conversation, answers}` resumes: `conversation` the deferring run's messages after the context messages,
  `answers` one per open call (`{call_id, ok: true, result}`, `{call_id, ok: false, text}`, `{call_id, expired:
  true}`), every open call exactly once; the engine logs a `resume` entry (in place of `history`), the answers as
  `tool_result`s without hooks, and starts a turn without a user message, `pre_request` first (a resumed run may
  compact). New text `deferred_expired` (`{tool} was not run: no answer came in time`).
- **The launch family** (§3.2, §5.4, §6, §13.1). `launch: <harness>` (usually `{$include: <file>}`) on a tool or
  handler binds it to launched runs of that harness; `task` (a §6 path into the input or item), `each` (a path to a
  list: one run per item), `max_concurrent` (the host's to honour) and `join`: on a handler `all_allow`, `any_allow`,
  `majority`, `{quorum: n}`, on a tool `collect`, on either a judge `{launch: <harness>}` (its task the answers'
  canonical JSON). A run's answer is the `result` of the `end` that ended it, else its last text; a handler reads an
  answer with `decision` as that decision and any other as `allow`; a vote that fails gives the first non-`allow`
  decision in item order; no items launch nothing (a vote holds, `collect` gives `[]`). A run without an answer fails
  the launch. `first` is not a join (timing). `end` takes `result` (hook entry, `run_end` when it ends the run) and is
  allowed on `stop`, as is `core_end`.
- **`tool_order: activation`** (§2, §9): tools in the order they became offered, reset to member order at
  `run_start`, each `user` entry and `harness_changed`; a tool whose `offered` turns non-empty at a `values` entry
  goes last; several at once by their filled `offered` texts (shorter first, then code points; a host's load counter
  gives its loading order), else in member order. `offered: false` tools are untouched.
- **Secrets** (§13, non-normative): credentials live in bindings, never in host values, hook texts, results or a
  deferred call's text or answer.
- Appendix A.10 (the inbox example), Appendix B (the choices made while building).

### Engines (Python, TypeScript, Rust)
- Defer, the `deferred` run end, `resume` with its checks, `conversation(harness, log)`; `launch` on tools and
  handlers with every join, the host's `launch`, launch items in parallel calls, `launcher(host)` and
  `final_answer(log)`; `end` with `result`; `tool_order: activation` (`activation_order`). The launch binding
  (`harness_binding`) answers with a run's `result` when it has one and treats a `deferred` run as one without an
  answer.
- Fixed: a launched run asked its launching host for a session in Python (`_OneTask` passed `session()` through); a
  launched run belongs to no session.
- Tests: `test_v078.py`, `v078.test.ts`, `tests/v078.rs` (the failures a fixture can't show, and `examples/inbox/`).

### Conformance
- Every file on `harness/0.7.8` (expected files changed in `harness_hash` only); 11 `v078-*` fixtures (defer by hook,
  by binding, two in one parallel reply; resume approve, deny and expire, resume that compacts; launched tools,
  launched runs among parallel calls, launched votes, `end` with `result`, `tool_order: activation`);
  `valid/v078-features.yaml` and 16 `invalid/v078-*` files; `invalid/v074-core-end-on-stop.yaml` became
  `v074-core-end-on-user-prompt.yaml`.

### Examples
- `examples/inbox/`: an inbox bot whose `send` passes three curator runs (`each` recipient, `all_allow`) and then
  waits for the owner (`core_defer`); README with the host's part.

### Also in 0.7.8: chess leaves Fausth

The user's decision 44 of 2026-12-10: Fausth keeps the spec, the three engines and conformance; the chess harness,
its tools and the browser host move to Mouseion as one entry (`chess-legal-first`), taken from tag `v0.7.7`. No
normative change.

#### Spec
- **§2's worked example** is a notes harness (`notes_list`, `notes_read`, `notes_write`; hooks `list-first` and
  `read-before-write` on `core_called_since`; limits) with the deployment's bindings, in place of the chess harness
  from `cb-ability-v1`. The examples of §5.3 (hook input), §6 (seen results, a list of ids) and §8.1 (argument
  reasons) use its tools. Appendix B's note on the first hosts says where they went. "Also in 0.7.8" note in the header.

#### Removed
- `examples/chess/` (the harness and its KIT deployment), `engines/py/fausth/chess_tools.py`,
  `engines/py/tests/test_chess_tools.py`, the `chess` extra and python-chess in `dev`; `hosts/web/` (the browser
  host with chess.js tools; its workspace entry, `test:web`/`build:web` scripts, CI job and lockfile entries);
  `conformance/chess-tools.json`.
- `docs/build-plan-v0.4.md` moved to `docs/archive/` (release 0.5.0's finished plan, which names those hosts).

#### Added
- `examples/notes/`: §2's harness, `deployment.yaml` (any Chat Completions endpoint; OpenRouter as written) and
  `notes_tools.py`, the tools as script bindings that keep the notes in the run's state.
- Python host: a script binding's module may be a file `<module>.py` next to the deployment file (an example's own
  tools); otherwise it is imported as before.
- `conformance/harnesses/valid/notes.yaml`, §2's harness, accepted by all three engines. The chess-themed fixtures
  stay as plain test data (`conformance/fixtures/chess/`, `conformance/harnesses/valid/chess.yaml` and the
  `board_*` tools of other fixtures).
- `engines/py/tests/test_host.py` runs the notes example with a scripted model and, end to end, with
  `python -m fausth run` against a local stand-in endpoint.

## 0.7.7 — 2026-12-10 (not tagged)

Spec v0.7, changed in place (`docs/spec-v0.7.md`, "Changes in 0.7.7" in its header). The user's decision 41 of
2026-12-10 (Mouseion's brief `docs/briefs/fausth-0.7.7.md`): review 7, over Mouseion's specialized round 3 (Skyvern,
R&D-Agent, DeerFlow, DB-GPT) and the rows of earlier rounds they share: sessions of runs (reversing decision 37's
sentence that they stay the host's), calls the host runs from a reply, and a lenient reply check. Not in 0.7.7 (the
same brief): `not` on `changed`, request parameters from `pre_request`, two requests of one run in flight, the retry
count in `post_response`'s input, program-chosen templates, embeddings.

### Moving a file from 0.7.6 to 0.7.7
- **In the file:** change `spec: harness/0.7.6` to `spec: harness/0.7.7`. A 0.7.7 engine rejects `harness/0.7.6`.
- **What may change in the tokens:** for a file that uses none of the new forms, nothing but `harness_hash` (the spec
  value). Every 0.7.6 conformance fixture changed in `harness_hash` only; all 53 Mouseion entries moved (the Rust
  entries' `Cargo.lock` pins too), and 634 of 634 recordings replay as before.
- **New file member forms:** `session: {history: {each?, last?, strip?}}`; `call: {tool, input}` (or a list) and
  `render` on a `post_response` `allow`, `retry` or `end`; `carry` on a `stop` decision; the standard host value
  `${CARRY}`; `request.reply_check: {schema?, lenient?}`. A file without them is valid as before.
- **Hosts:** a host may answer `session()` with `{id, position, runs?, carry?}` before a top-level run (none: the run
  has no session, as before); the bindings of tools named in `call` answer as tool bindings do; the hooks after a
  request with a `reply_check` see `reply.output` and `reply.output_text`, or `reply.invalid_output`.

### Spec
- **Sessions of runs** (§2, §2.1, §7, §8, §9.3, new §13.3), three layers. (1) The host may hand a top-level run its
  session, `{id, position}` (and the session's earlier runs, `runs: [{task, answer}]`, and `carry`); `run_start`
  logs `session: {id, position, carry?}`. A malformed answer is an infrastructure failure after `run_start`. (2)
  `session: {history: {each, last, strip}}` in the file renders the earlier runs as the run's first messages: `each`
  picks the members of a run (`task`, `answer`), `last` how many runs (the latest), `strip` is accepted for symmetry
  with §13.1 and drops nothing here; they are logged as one `history` entry, before a launched run's own history.
  (3) `carry`, a string on any `stop` decision, is logged in the hook entry and in `run_end`, and the session's next
  run reads it as `${CARRY}` (engine-filled in `with`, over the host's map; a launched run inherits it).
- **Calls the host runs from a reply** (§5.4, §7, §8, §9.3): `call` on a `post_response` `allow`, `retry` or `end`,
  one `{tool, input}` or a non-empty list; the tool declared (an `offered: false` one too, not `core_spawn`), the
  input checked by its schema (`check_arguments`). The engine runs them right after the hook's entry, in order, with
  no hooks: they count toward `max_tool_calls`, their results are logged as `tool_result`s, the hook entry logs
  `call: [{call_id, tool, args, args_text?}]` with ids `c<seq of the hook entry>-<index>`, and they are calls of the
  reply's step for views, counts and streaks. Not rendered by default; `render: true` appends them to the reply's
  assistant message and their tool messages after its own (while the reply stays rendered).
- **A lenient reply check** (§5.3, §9.5, §14): `request.reply_check: {schema?, lenient?}`, never sent and not in
  `params`. Under it the engine reads the reply's text as JSON (against `schema`, else `response_format`'s, else
  any JSON); `lenient` is `true` or a list of repairs: `fence` (the first ```` ```json ```` block, else the first
  ```` ``` ```` block), `prose` (the value the text begins with, trailing text dropped), `literals`
  (`True`/`False`/`None`), `quotes` (single-quoted strings), `commas` (trailing commas). §14 gives the steps
  precisely (candidates, reading, one left-to-right repair pass). `output_text` is the value written back in
  `python_dumps` form (`", "`, `": "`, member order kept, `ensure_ascii`); the conversation keeps the reply's text.
- §13's introduction no longer says sessions are the host's; Appendix B lists what 0.7.7 resolves.

### Engines
- Python, TypeScript and Rust: `Host.session()` and the session's `run_start`/`history`/`run_end` entries; `carry` and
  `${CARRY}`; `call`/`render` on `post_response` (the decision split from its calls, the calls' entries, `max_tool_calls`,
  the view); `reply_check` excluded from `params` and read after each answered request (the lenient reader with its
  five repairs and `output_text`); load-time checks for `session` and `reply_check`. `replay` reads a fixture's
  `session.json`.
- Conformance: every fixture moved to `harness/0.7.7` (only `harness_hash` changed); 6 new fixtures (`v077-*`:
  session-linked, session-history, carry, post-response-call, post-response-call-render, reply-check-lenient);
  `valid/v077-features.yaml` and 11 `invalid/v077-*` files (with a 0.7.6 file); `lenient.json` (31 vectors: each
  repair, their combinations, and the written-back form) and `session.json` (6 vectors of §13.3's selection).
  Python 726 tests, TypeScript 693, Rust 49 groups (127 of 127 fixtures), all pass.

### Mouseion (the entries that use the new forms, each in its own commit)
Vanna (each question's run gets its session `{id, position}`), DB-GPT (a question's earlier turns as
`session.history`, kept with `replace_context` `{keep}`; the ToolPack's native and text-ReAct calls as `call` on the
reply's `retry`), AgentLab (the `<action>` as a call of `act`, `offered: false`; the next step's hook ends the run),
GPT-Researcher (the sub-queries' searches as calls of the queries run's reply), R&D-Agent (JSONParser as
`reply_check {lenient: [fence, prose, literals]}`, `output_text`), Skyvern (each action Skyvern runs as a call of
the reply after which it runs, 51 of 51; the reply's JSON by `reply_check {lenient: true}`). PR-Agent unchanged (YAML
is not in the lenient check). Verify 634 of 634.

### What didn't fit, and choices for the user
1. **`session.history` takes `task` and `answer` only.** §13.1's reasoning, open results and acknowledgements don't
   apply to a session's runs; `strip` is accepted and drops nothing.
2. **No built-in `carry`.** A `stop` handler writes it; the engine only logs it and fills `${CARRY}`.
3. **`call` is a `post_response` decision only.** GPT-Researcher's first search comes before any reply and stays host
   code; DeerFlow's and DB-GPT's other host steps likewise.
4. **The lenient check reads JSON only.** PR-Agent's YAML repair is left for a later item. json_repair's further
   repairs (closing a reply cut at the length limit, unquoted strings) are outside the five: Skyvern's 4 such replies
   keep Skyvern's parse.
5. **The reading replaces nothing in the conversation.** `output_text` is for the hooks; the reply's text stays as
   sent (the brief's "where the harness says" form is not taken: no entry needed it).
6. **`reply_check` is a request parameter**, so a file sets it for every request; R&D-Agent's non-JSON calls ignore
   the reading. Setting it per request from `pre_request` stays out with request parameters from `pre_request`.
7. **R&D-Agent's reading differs from JSONParser's in edge cases** (a bare ```` ``` ```` block, leading white space
   before a value with trailing text), none in the recordings (85 of 85 JSON replies read the same value). The joined
   parts of a reply cut at the length limit and pydantic's lax types stay host code.

## 0.7.6 — 2026-12-10 (not tagged)

Spec v0.7, changed in place (`docs/spec-v0.7.md`, "Changes in 0.7.6" in its header; schema `schema/harness.v0.7.json`
likewise). The user's decision 37 of 2026-12-10 (Mouseion's `plan-automation.md` §4): review 6 is 0.7.6, over
Mouseion's specialized pilot and round 2 (AIDE ML, browser-use, pine, Open Deep Research, Nod, little-coder, Vanna,
AgentLab, PR-Agent, Stagehand, STORM, GPT-Researcher, DR Tulu 2, ChatDev, Prospero): the needs two harnesses share
(sampling parameters, structured output, a result without the wrapper, a context message only when it changed) and
nine small forms. Not in 0.7.6 (the same decision): GPT-Researcher's sub-query fallback with another model, Stagehand's
schema from the user's script, request parameters from a `pre_request` hook, and sessions of runs, workflow graphs and
call pipelines (the host's, §13 now says so).

### Moving a file from 0.7.5 to 0.7.6
- **In the file:** change `spec: harness/0.7.5` to `spec: harness/0.7.6`. A 0.7.6 engine rejects `harness/0.7.5`.
- **What may change in the tokens:** for a file that uses none of the new forms, nothing but `harness_hash` (the spec
  value). Every 0.7.5 conformance fixture changed in `harness_hash` only; all 49 Mouseion entries moved (the Rust
  entries' `Cargo.lock` pins too), and 588 of 588 recordings replay as before.
- **New file member forms:** `request.temperature`, `top_p`, `n`, `response_format`; `wrap: false` on a `pre_tool`
  `deny` and a `post_tool` `replace`; `when: {changed: <member>, of: <hook id or list>}`; `lead` and `before` on an
  unwrapped `user_prompt` `add_context`; `start: request`; `message: {role: assistant}` on a context message;
  the built-in `core_replace`; `argument_text: {form: python_dumps, ascii: false}`; a tool's `max_per_reply` and the
  text `over_reply_limit`; `${NAME:keep}`; a `key` member on the built-ins (read only by `changed`). A file without them
  is valid as before.
- **Hosts:** a response may say `cached: true` (logged); an adapter renders `temperature`, `top_p`, `n` and
  `response_format` in its provider's form; the hooks after a request with a `response_format` see `reply.output` or
  `reply.invalid_output`; a request the adapter fails on its own deadline is a failure like any other (§14).

### Spec
- **Sampling parameters** (§9.5): `temperature` and `top_p` (non-negative numbers) and `n` (a positive integer) in
  `request`, in the file and on a `retry` or a `continue` (STORM's extension request: `n: 1`, `temperature: 0.0`).
- **Structured output** (§5.3, §9.5, §14): `request.response_format: {name, schema, strict?}` (`name` matches
  `^[a-zA-Z0-9_-]{1,64}$`; `schema` a JSON Schema the engine compiles). The engine reads the reply's text as JSON (§1)
  against it: `reply.output` when it reads and is valid, else `reply.invalid_output` (the reasons); neither on a failed
  request or one without a format. Chat Completions: `{"type": "json_schema", "json_schema": {name, schema, strict}}`.
- **The result itself** (§5.4, §9.3): `wrap: false` on a `pre_tool` `deny` and a `post_tool` `replace`: the tool
  message is the text as given, logged whole.
- **Only when changed** (§5.5): `{changed: <member>, of?}` compares the hook's filled `with` member with its value at
  the latest firing (not `allow`, not failed) of this hook or of the hooks `of` names, in this run; it holds when none
  has fired. It is checked after the log conditions and before `messages` and `tokens`.
- **The user's message** (§5.4): on an unwrapped `user_prompt` `add_context`, `lead` (the text leads the user's message,
  joined with `join`) and `before` (a message of its own in front of it). Order: `before` items, `lead` items, the
  user's message, the rest.
- **Small ones:** `start: request` (§2, §8: a top-level run's first turn has no user message); an assistant context
  message (§5.4: no group, no lead; rendered with no calls); no system message for an empty system prompt (§9); the
  built-in `core_replace` (§6: `with {text, key?}` on `user_prompt`, the text whole); `argument_text: {form:
  python_dumps, ascii: false}` (§9.4); `max_per_reply` (§3.2, §8: checked after the unknown-tool check, with no hooks;
  default text `{tool} was not run: at most {max} calls of it per reply`); `${NAME:keep}` (§2.1: no slot);
  `cached: true` (§7, §14); a note that an adapter may fail a request on its own deadline (§14); and a sentence that
  sessions, workflow graphs and call pipelines are the host's (§13).

### Engines
- Python, TypeScript and Rust: the request parameters and `response_format` (schema compiled at load, the reply read
  after each answered request: `output` / `invalid_output`, not logged); `wrap: false` on the two decisions
  (`WRAPPED_RESULTS`); the `changed` condition (each run keeps the latest filled value per hook); `lead` and `before`
  in the renderer; `start: request`; the assistant context message; `core_replace`; `python_dumps_text(raw, indented,
  ascii)`; `max_per_reply` before the argument check; the `:keep` placeholder form; `cached` among the response extras.
  The Chat Completions adapter (`to_chat` / `toChat` / `to_chat`) writes `response_format` in its json_schema form.
- Conformance: every fixture moved to `harness/0.7.6` (only `harness_hash` changed); 10 new fixtures (`v076-*`:
  request-sampling, response-format, wrap-results, changed, start-request, assistant-context, core-replace,
  python-dumps-unicode, max-per-reply, cached); harness files `valid/v076-features.yaml` and `invalid/v076-*` (17, with
  a 0.7.5 file); value vectors for `python_dumps` with `ascii: false`; adapter vectors for the new parameters (with
  their key order). Python 658 tests, TypeScript 625, Rust 41 groups (121 of 121 fixtures), all pass.

### Mouseion (the entries that use the new forms, each in its own commit)
GPT-Researcher (`temperature` in its three files), STORM (`temperature`/`top_p` in the file, `n`/`temperature` on the
extension's `retry`, `cached`), ChatDev (`temperature` in each node file), Open Deep Research (`response_format`,
`python_dumps` with `ascii: false`, `max_per_reply`), little-coder (the write guard as a `pre_tool` `deny`, `wrap:
false`), DR Tulu 2 (the budget notices as a `post_tool` `replace`, `wrap: false`), pine (the acknowledgement as an
assistant context message, the note with `changed`, `lead` and `join`, the judge's `core_replace`), Nod (the changed
owner context with `before` and `changed`), AIDE (`start: request`), AgentLab (`${AXTREE:keep}`). Each runner's
stand-in for the form is gone; verify 588 of 588.

### What didn't fit, and choices for the user
1. **Only the Chat Completions adapter is in the engines.** `response_format` and the sampling parameters are rendered
   for Chat Completions; the Responses and Messages forms stay with the Mouseion wires that need them (none of 0.7.6's
   users does).
2. **`changed` compares with the latest firing, not the latest evaluation.** A hook that didn't fire leaves the value
   it compares against unchanged; that is what pine's note and Nod's owner context need ("what the conversation was
   last told"). `of` lets two hooks share it (Nod's first copy and its updates).
3. **`before` only on an unwrapped `user_prompt` `add_context`, not with `join` or `lead`**; an assistant context
   message only without `group` or `lead`.
4. **pine's introduction alone** (the note isn't due, but the owner writes for the first time) stays a small handler:
   no condition says "not changed". A `{changed: …, not: true}` form would take it.
5. **`reply.output` is not logged** (the log holds the reply's text, from which it is read again); `max_per_reply` runs
   no hooks for the calls it refuses (ODR writes no hook there).
6. **Open Deep Research's check is the schema's**: pydantic would accept extra members that `additionalProperties:
   false` refuses. No recording has one; the stricter check is the format's own meaning.
7. **Stagehand keeps its stand-ins:** its schema comes from the user's script and each primitive's first request would
   need `response_format` from a `pre_request` hook (request parameters there are not in 0.7.6); zod's member order is
   the host's. GPT-Researcher's sub-query fallback (G2) still needs a model change.

## 0.7.5 — 2026-12-09 (not tagged)

Spec v0.7, changed in place (`docs/spec-v0.7.md`, "Changes in 0.7.5" in its header; schema `schema/harness.v0.7.json`
likewise). The user's decision 29 of 2026-12-09 (Mouseion's `plan-automation.md` §4): review 5 is 0.7.5, the last loop
review before the cross-harness study, after Mouseion's compaction proof (the copies' `when` triggers held on the same
request as every compaction of six rebuilt harnesses). Two changes: a `tokens` bound may be a list, and a `pre_request`
chain goes on after `replace_context`. Not in 0.7.5 (the same decision): MiMo Code's ladder of thresholds, Continue
CLI's reuse of a provider's call ids and Claude Code's order of its count requests stay the host's.

### Moving a file from 0.7.4 to 0.7.5
- **In the file:** change `spec: harness/0.7.4` to `spec: harness/0.7.5`. A 0.7.5 engine rejects `harness/0.7.4`.
- **What may change in the tokens:** for a file without a `pre_request` hook after one that can answer
  `replace_context`, nothing but `harness_hash` (the spec value). Such a later hook now runs in a compaction's request,
  on the replaced context: a hook that relied on not running there needs a `when` that says so (`{count: steps,
  since: "@compaction", min: 1}` leaves it out of a compaction's request), and a handler that added a later hook's
  messages itself no longer needs to. Every conformance fixture changed in `harness_hash` only (none had such a hook);
  all 34 Mouseion entries moved, and 413 of 413 recordings replay as before, every replay report byte-identical.
- **New file member forms:** a list of bounds as a `tokens` count's `min` or `max`. A file without one is valid as
  before.
- **Hosts:** nothing new. The host's token count (with `window`) is asked once per hook as before, however many
  `tokens` conditions or bounds the hook has.

### Spec
- **Lists of bounds** (§5.5). A `tokens` count's `min` or `max` may be a non-empty list of bounds, each a number or
  `{window, less}`: `min` holds when the count reaches the smallest bound of the list, `max` when it is at most the
  largest. A window bound drops out of its list when the host's answer has no `window` (or `0`); a list with no bound
  left doesn't hold. A bound is compared as a number, `f × window − n` in double precision, without rounding. A
  threshold that is the larger of several bounds is several conditions (all must hold). Covers Codex (min(limit,
  0.9 W): `[N, {window: 0.9}]`), Claude Code with its percentage override (min(⌊(W − 20,000) × p⌋, W − 33,000):
  `[{window: p, less: 20,000 p}, {window: 1, less: 33000}]`), MiniMax Code (min(automatic, configured), each + 1 as it
  compares with `>`) and Continue CLI (the largest of 0.3 W, 0.65 W − 15,000 and W − 79,000: three conditions).
- **A `pre_request` chain goes on after `replace_context`** (§5.2). The later hooks run on the replaced context: their
  input (`context`, `system`, `tokens`, `cut`) and their conditions (`messages`, `tokens`, `@compaction`) show it. A
  later `replace_context` replaces that context again (its `keep` and indexes count in its own input's `context`); an
  `add_context` or `rewrite` after it applies to the replaced context; an `end` ends the run before the request is sent,
  the replacement staying in the log. The first `deny`, `continue`, `retry`, `end` or `reject` still ends a chain.

### Engines
- Python, TypeScript and Rust: `tokens_in_range` / `tokensInRange` take lists of bounds; the schema's `tokens_bound`
  (an integer, a window bound, or a non-empty list of them, only for `tokens`); `replace_context` left `ENDS_CHAIN`
  (each later hook's input is already rendered from the log as it stands).
- Conformance: every fixture moved to `harness/0.7.5` (only `harness_hash` changed); 3 new fixtures (`v075-bound-lists`,
  `v075-chain-after-replace`, `v075-chain-end`); vectors `conformance/bounds.json` (23), run by `test_bounds.py`,
  `bounds.test.ts` and `tests/bounds.rs`; harness files `valid/v075-features.yaml` and `invalid/v075-*` (5, with a
  0.7.4 file). Python 609 tests, TypeScript 576, Rust 38 groups (111 of 111 fixtures), all pass.

### What didn't fit, and choices for the user
1. **Compared as a number, no `floor`.** The four harnesses round their thresholds (Codex ⌊0.9 W⌋, Claude Code
   ⌊(W − 20,000) × p⌋, Continue CLI ⌈0.35 W⌉); at every window they were recorded with (272,000, 200,000, 40,000) the
   rounded term is whole, so the file's bound is the original's exactly, and the spec stays without a rounding member.
   At other windows a file's condition can hold one or two tokens later than the original's. In double precision
   p × 200,000 lands just above the whole number for p = 0.07, 0.14, 0.28, 0.55 and 0.56 (e.g. 14,000.000000000002), so
   Claude Code at those override percentages would compact one token later (not recorded; 22 % is exact). A `floor`
   member, or comparing with a tolerance, would close both; neither was needed for the four.
2. **`less` stays a whole number.** Claude Code's `less` is 200 × p (the copy refuses a percentage whose 200 p isn't
   whole) and MiniMax Code's automatic trigger would need `less: 15564.8` (0.95 × 16,384) as a window bound, so its
   automatic trigger stays an absolute number in its file (the copy's window is fixed; MiniMax compares with `>`, so
   each bound is the trigger + 1).
3. **A largest of several bounds is several conditions**, not a second list form: Continue CLI's three pieces are three
   `tokens` conditions in one `when` (the host is still asked once).
4. **What a hook after a compaction sees** is the replaced context rendered from the log, so it needs no new input
   member; `@compaction` already marks the replacement, which is how a hook leaves a compaction's request out (Kimi
   Code's date-change reminder).

## 0.7.4 — 2026-12-04 (not tagged)

Spec v0.7, changed in place (`docs/spec-v0.7.md`, "Changes in 0.7.4" in its header; schema `schema/harness.v0.7.json`
likewise). The user's decision 24 of 2026-12-04 (Mouseion's `plan-automation.md` §4): review 4 is 0.7.4, with the five
candidates of Mouseion's runner anatomy (`docs/runner-anatomy.md`, "Review-4 candidates"), so that the patterns that
recur across the 34 rebuilt harnesses' runners and differ only in their parameters move into the file: compaction
triggers and cut points (24 harnesses, reopened from review 3; the host supplies only the token count), reminders on a
schedule (13; counter- and step-based, clock-based ones stay the host's), repeat guards (10), launched runs that start
from the caller's history (Qwen Code, MiMo Code, Prime Agent) and end rules (8). Not in 0.7.4 (the same decision): the
single-row items (Continue CLI's per-request omission, Junie's number tokens, Cline's shown text, Goose's malformed
names, Aider's turn-ending error) stay custom; the library's phase 2 comes after.

### Moving a file from 0.7.3 to 0.7.4
- **In the file:** change `spec: harness/0.7.3` to `spec: harness/0.7.4`. A 0.7.4 engine rejects `harness/0.7.3`.
- **What may change in the tokens:** nothing, for a file that uses none of the new members: requests and logs are the
  same but for `harness_hash`, which changes for every file (the spec value). Every conformance fixture moved so, and
  so did every Mouseion entry (385 of 385 recordings replay as before, the entries changed in the spec value only).
- **New file members:** hooks' `when` and `cut`, a handler's `history`, the built-in `core_end`. A file that used none
  is valid as before.
- **Hook inputs:** a hook with `cut` gets `cut`, one whose `when` or `cut` counts tokens gets `tokens`; a handler whose
  `input` schema forbids other members fails until its schema allows them (only with the new members).
- **The log:** a new entry type `history` (only in a launched run handed the caller's history). A hook whose `when`
  doesn't hold writes no `hook` entry.
- **Hosts:** two new optional host methods, each with a default that changes nothing: `tokens` (the host's count for a
  hook that counts tokens; without it such a hook is an infrastructure failure) and `history` (a launched run's first
  messages). The launch helpers (`harness_binding`, `harnessBinding`, `HarnessBinding`) take the bound handler's
  `history` and select it from the hook input's `context`. Replay reads `tokens.jsonl` and `history.json`. Rust: the
  `Hook` struct gains `when` and `cut`, `LaunchOptions` gains `history`; the crate depends on `fancy-regex` (already in
  the tree through `jsonschema`) for the patterns of `matches` and `strip`.

### Spec
- **Conditions on hooks** (§0 principle 2, §5.1, §5.2, §5.5). `when`: one condition or a list, all of which must hold
  for the hook to run (else it is left out of its chain: no input, no binding, no entry). Two forms. *Counts*
  `{count, since, min, max}` of `steps`, `replies` (not reasoning-only), `calls` (finished), `failed_calls`, `fired`
  (this hook's acting decisions), `messages` (the context's conversation) and `tokens` (the host's count), after a mark:
  `@turn`, `@reply`, `@fired`, `@compaction` or a tool id (its latest successful result), the latest of a list, the
  run's start without one. *Streaks* `{streak: calls | steps, where, same, since, min}`: the newest items in an unbroken
  run that satisfy `where` (`tool`, `ok`, `malformed`, `matches`: an ECMA-262 pattern over the result text) and, with
  `same: call | result`, equal the newest; on `post_response` the reply's calls and on `pre_check` / `pre_tool` the
  call being checked are items that haven't run. Checked in order: the log's, then `messages`, then `tokens` (the host
  is asked last, once). Principle 2 now names this closed set as its one exception. (Reminders: ZCode, Claude Code,
  MiniMax, Kimi, OpenClaw, fx, omp, Gemini, Prime, Goose; repeat guards: Cline, MiMo, MiniMax, dsh, Crush, Gemini,
  OpenHands; end rules: Cline, SWE-agent, fx, Goose, Continue, OpenClaw, Crush; triggers: the compactions below.)
- **The host's token count** (§5.3, §5.5, §14). `{tokens, messages?, window?}` for the hook input as built (without
  `view`): the harness's estimate stays the host's. A `tokens` bound may be relative to the window,
  `{window: f, less: n}` = f × window − n (no window, or 0: the condition doesn't hold). Fixtures: `tokens.jsonl`.
- **The cut point** (§5.6). `cut: {tokens | messages, at: turn | user | any}` on `pre_request`, `post_response` and
  `stop` hooks: walking back from the newest message, at the message where the sizes reach the budget the cut is the
  first cut point at or after it (else the last one; never reached: the first); the hook input's `cut: {index, keep,
  turn_start?}`, `keep` usable as `replace_context`'s. (pi, Prime Agent, Code Puppy, Factory Droid.)
- **`core_end`** (§5.1, §6): `end` with an optional `text`, on `pre_request`, `post_response` (the only built-in
  there) and `post_tool`.
- **A launched run from the caller's history** (§3.2, §7, §8, §9.3, §13.1). `history: {last, reasoning, strip,
  open_result, ack}` on a handler bound to a launched run (its hooks on events with `context`): the hook input's
  `context`, its newest `last` messages (a run of tool messages counting as one), without reasoning, with `strip`'s
  matches removed and trimmed (empty parts and messages dropped), open calls answered with `open_result`, and `ack`
  as an assistant message when it doesn't end with one; logged as the launched run's `history` entry after `system`,
  rendered first, each message of its own, in no view or count. Vectors: `conformance/history.json`. (Qwen Code.)

### Engines
- Python, TypeScript and Rust: a `conditions` module each (`fausth/conditions.py`, `src/conditions.ts`,
  `src/conditions.rs`): finished calls with their positions, marks, counts, streaks, bounds, the cut, the history
  selection and its message check; the chain checks `when` and adds `tokens` and `cut`; `core_end`; the `history`
  entry and its rendering; the harness checks (tool ids in `since` and `where.tool`, patterns that compile, `history`
  only on events with `context`); replay of `tokens.jsonl` and `history.json`; the launch helpers' `history`.
- Conformance: every fixture moved to `harness/0.7.4` (only `harness_hash` changed); 11 new fixtures `v074-*`; harness
  files `valid/v074-features.yaml`, `invalid/v074-*` (23, with a 0.7.3 file); `history.json`; launch tests with history
  in each engine. Python 577 tests, TypeScript 544, Rust 37 groups (108 of 108 fixtures), all pass.

### Choices for the user
Where the forms left a detail open, 0.7.4 took the simplest form that covers every harness cited. Each can be
overturned:
1. **One mechanism, not five blocks.** Trigger, schedule, guard and end rule are all `when` on an ordinary hook, with
   `core_context` (a reminder), `core_deny` (a refused call), `core_end` (an end) or a handler (a compaction, a text
   that depends on state, as ZCode's todo list); there is no `compaction:` or `reminders:` block. Principle 2 names
   the closed set of conditions as its one exception.
2. **A hook whose `when` doesn't hold leaves no trace** in the log (the log keeps decisions, and "the hook didn't
   run" is a function of the log anyway).
3. **Marks:** a tool id marks its latest *successful* result (ZCode's count restarts at a reply that called TodoWrite
   at all; its recordings and scenarios didn't tell the two apart); no mark in the log counts from the run's start (so
   "since a successful submit" needs a second condition: Cline's `[{count: calls, since: "@reply", min: 1}, {count:
   steps, since: submit_and_exit, max: 0}]`); a list takes the latest; `@compaction` is any `replace_context`.
4. **Counted units:** `replies` leave out reasoning-only replies (ZCode); `calls` are counted where they finished, a
   denied call included; `fired` counts acting decisions (not `allow`).
5. **Streak items:** steps without calls are no items and break no streak (Cline's mistakes, MiMo's repeated steps);
   on tool events the current step isn't an item; `same: call` compares a finished call's arguments as it ran (after
   `modify`) and a pending call's as logged (Cline compares its own normalised input: no recording or scenario hit the
   difference); `matches` searches the result text unanchored (a string as it is, other values in canonical form, the
   error for a failed call).
6. **The host's count:** asked once per hook and only when every other condition held; not logged; `window` comes
   with the count, not as a host value; relative bounds are `f × window − n`, without a window the condition fails.
   Kimi Code's either-or threshold takes two hooks; its `lastCompacted` guard stays in its handler.
7. **The cut:** one budget (tokens or messages); `at` is `turn`, `user` or `any`; pi's "first cut point at or after"
   rule; `turn_start` is the newest user message before a cut at a non-user message (pi skips its own summary there,
   in its handler); allowed on `stop` too (pi's summary after the last reply). Kimi's user-message selection, Codex's
   user messages before its summary and Qwen's fractional split are not suffix cuts and stay in their handlers.
8. **`core_end`** takes only `text`; it is the only built-in allowed on `post_response`.
9. **History:** only on handlers (a tool's input has no `context`); the steps' order is fixed (`last`, `reasoning`,
   `strip`, `open_result`, `ack`); `last` counts a run of tool messages as one message (Gemini's contents also merge a
   user message into the results before it: Qwen's 40 entries held on all its recordings and scenarios); `strip` trims
   ECMAScript white space; an empty selection gets no `ack` and no entry; the selection is the launch helpers' (the
   deployment's), tested by vectors, and the engine logs and renders what it is handed. MiMo Code's checkpoint writer
   (a token-sized prefix of the history), Prime Agent's refiner and Grok Build's title (texts made from the history)
   don't fit it and keep their code.
10. **Clock-based reminders** (ZCode's silent turn, Kimi's date change) stay the host's, as decided.

## 0.7.3 — 2026-12-03 (not tagged)

Spec v0.7, changed in place (`docs/spec-v0.7.md`, "Changes in 0.7.3" in its header; schema `schema/harness.v0.7.json`
likewise). The user's decision 19 of 2026-12-03 (Mouseion's `plan-automation.md` §4): review 3 is one release with
all twelve candidates of Mouseion's `docs/review-3.md`, in the forms recommended there, so that the patterns that
recur across the 34 rebuilt harnesses move from the rebuilds' runners into the file; and an `attempt` log entry for
each abandoned or retried request, the policy staying the host's. Not in 0.7.3 (the same decision): the single-harness
items the review kept custom, and what is host-side by nature (retries, timeouts, resends, wall-clock reminders, the
wire's encoding, random call ids, probes, environment verdicts, compaction triggers).

### Moving a file from 0.7.2 to 0.7.3
- **In the file:** change `spec: harness/0.7.2` to `spec: harness/0.7.3`. A 0.7.3 engine rejects `harness/0.7.2`.
- **What may change in the tokens:** for a file that uses none of the new members, the requests change in one member
  and one case:
  - every failed tool message carries `"ok": false` (§9). A host that sends the neutral request on without its own
    wire is unaffected by the Chat Completions adapters (they don't send it); a wire that copies messages member by
    member, or compares requests, sees the new member;
  - with `argument_text: as_sent`, a call whose argument text wasn't JSON goes back as that text (logged as
    `args_text`), not as `{}`; and a response call may give `raw: ""` with `args: {}`, which `as_sent` sends back as
    `""` (the other forms as `{}`).
  `harness_hash` changes for every file (the spec value).
- **Texts that now mean something:** `${else}`, `${if !NAME}` and `${NAME:json}` in the texts §2.1 fills (a literal
  one is written `$${…}`); `{name:json}` in `texts` for a placeholder name of that text (a literal one has no escape:
  it was left as written before, it is filled now). A tool schema's draft-07 `$schema` is now valid; a
  `replace_context` `messages` item with `role: developer` or `system` now succeeds (it failed before).
- **Hook inputs:** `post_tool` gains `context` and `reply` (§5.3); a handler whose `input` schema forbids other
  members fails until its schema allows them. The view may hold `{step, detached}` entries (only with detached
  handlers or tools). `call.tool` and the view's `tool` are the resolved tool (§8.3), the same as before for a file
  without aliases.
- **The log:** new entry types `values`, `attempt` and `detached` (each only when the file or the host uses the
  feature), a `user` entry's `detached`, the hook entry's new members (`role`, `join`, `lead`, `transient`, `request`,
  `sticky`, `results`). A `tool_result`'s `tool` is the resolved tool (the same as before without aliases).
- **Hosts:** new optional host methods, each with a default that changes nothing: `hostText` / `host_text` (`{host}`),
  `detached` and `waitDetached` / `wait_detached` (§13.2), `callParallel` / `call_parallel` (`tool_concurrency:
  parallel`); a model response may carry `attempts`. The neutral request may carry `params` and messages of role
  `system` or `developer` in the conversation and user messages with `parts`. TypeScript: `renderParts` also returns
  `groups`; `ViewEntry` has a `detached` form; `readHarnessFile` (`node.ts`). Python: `render_parts` returns three
  values; `read_harness_file`. Rust: `render_parts` returns three values, `Message::Tool` gains `ok`, `Request` gains
  `params`, the `Host` trait gains four methods with defaults, `view_resolved`, `read_harness_file`.

### Spec
- **The harness's own argument check** (§2, §3.2, §5.4, §8). `check_arguments: schema | required | none` for the file
  and per tool (the tool's wins): `required` checks only that the arguments are an object with the schema's required
  members (§8.1 rules 1 and 2.1), `none` nothing; a text that isn't JSON fails at every level; `core_spawn` is always
  checked. A `pre_check` decision `reject` with `text` ends the chain and makes `text` the call's failed result, whole.
  (~22 harnesses: Hermes, mini-swe, Codex, Grok, fx, Cline, OpenHands, MiMo, Prime, omp, Goose, Junie, Copilot,
  Droid, Muse, SWE-agent, ZCode, MiniMax, Crush, Trae, Code Puppy, Continue.)
- **Detached runs** (§3.2, §7, §8, §13.2). `detach: true` with `deliver: next_turn | pending` on a tool or handler bound
  to a launched run: the binding answers at once, the run goes on; the host hands its result (`{id, text}`) to the
  engine at step boundaries and before the next user message. `next_turn`: the next user message (logged with
  `detached`), waited for when the conversation is over; `pending`: a `detached` entry, in the view. Cancelled with the
  caller; replay orders by the recording (`detached.jsonl`). (~10: Antigravity, ZCode, MiniMax, Crush, Copilot, omp,
  Junie, Muse, Grok, Code Puppy.)
- **Request parameters** (§2, §5.4, §9, §9.5). `request: {max_tokens, reasoning_effort, tool_choice, tools}` for the
  file (and so for a launched run's harness) and on `continue` and `retry`, for the next request or, with `sticky:
  true`, from then on; logged; the neutral request's `params`; `tools` limits the tools offered. The Chat Completions
  adapters send the parameters under their names. (10: Claude Code, dsh, Codex, Qwen, Gemini, Droid, Muse, ZCode,
  MiniMax, Crush.)
- **Argument texts** (§9.4, §14). `as_sent` also for a text that isn't JSON and for an empty one (`raw: ""`); a fourth
  closed form, `python_dumps` (`json.dumps(json.loads(text))`, Python's defaults), with CPython-written vectors. (~10:
  OpenHands, Goose, Code Puppy, Junie, Cline, Prime, Crush, Codex, Copilot, Trae.)
- **User messages in parts, joined, with a role** (§5.4, §9, §9.3). On unwrapped texts and new `messages` items:
  `role` (`user`, `developer`, `system`), `join` (`parts` or a separator: the text joins the message before it) and
  `lead` (it leads the message after it); `lead` on a `session_start` `message` too. User messages may carry `parts`.
  (~11: Qwen, Kilo, MiMo, Cline, omp, Goose, Claude Code, OpenHands, Droid, Muse, Code Puppy.)
- **`end` on `pre_request`** (§4, §5.4, §8): the request isn't sent, the run ends with `harness_end`. (7: OpenHands,
  fx, Cline, Antigravity, SWE-agent, Crush, Continue.)
- **Context groups across compaction; values refreshed during the run** (§2.1, §5.4, §7, §9.1). A `{context:
  <group>}` item in a `replace_context` `messages` list moves that group's context messages there. A declared value
  `{name, refresh: request}` makes the texts that use it live: filled before every request from the log's `values`
  entries; a `session_start` `core_context` context message with `refresh: request` is filled again before every
  request. (~8: Copilot, Droid, omp, Muse, ZCode, MiniMax, Continue, dsh.)
- **Rewriting earlier tool results** (§5.4, §9.3). A `pre_request` decision `rewrite` with `results: [{call_id,
  text}]`: those tool messages are the texts from then on, or with `transient: true` for the next request only;
  logged; the chain goes on. (6: Grok, dsh, Gemini, Cline, Kilo, omp.)
- **Messages that leave the history** (§5.4, §9.3). `transient: request | until_tool` on unwrapped texts and `messages`
  items, on a `retry` (its text and kept reply) and on a `post_response` `modify` item (the call and its result; the
  reply with them when it has no text). (6: Qwen, fx, Gemini, Junie, SWE-agent, Aider.)
- **Host text inside engine texts** (§2.1, §8.2, §14). `{host}` in `unknown_tool`, filled by the host's `hostText`;
  `{name:json}` in `texts` and `${NAME:json}` in host values: the value as inside a JSON string, without quotes;
  `parse_error` may be the host's whole text. (13.)
- **Tool lookup and offering** (§3.2, §8.3, §9). Per-tool `aliases`; `name_match: exact | normalized` (ASCII lower
  case, `_` dropped); `name_shown: model | resolved` (default `resolved`); the call runs as the resolved tool (hooks,
  view, binding, `tool_result`). `offered: false` (never offered, still callable) or a host value (offered when not
  `""`, live with `refresh`). (11.)
- **The small bundle.** `ok: false` on failed (or denied) tool messages and so in hook `context` (§9); a draft-07
  `$schema` shown as written and validated as 2020-12 (§3.2); `tool_concurrency: parallel`: calls up to execution in
  order, then together, results logged and rendered in the order they finished (§8, §9.3; tool messages now follow
  log order in general, which sequential calls don't change); `${else}` and `${if !NAME}` in paragraph and line
  blocks (§2.1); `$include` (§2; Appendix B's open point 5); `context` and `reply` on `post_tool` (§5.3);
  `limits.max_context_text` for `add_context` texts (§5.4, §12.1).
- **The `attempt` entry** (§7, §14): a model response's `attempts` (the host's words for each request it abandoned
  or sent again) logged before its `assistant` entry; not rendered, not in the view.
- Appendix B logs decision 19.

### Engines
- All three engines implement every change, with the harness schema (`check_arguments`, `name_match`, `name_shown`,
  `tool_concurrency`, `request`, `python_dumps`, `host_values` items, `max_context_text`, the tool and handler
  members, `refresh`, `core_context`'s placement members, draft-07 `$schema`). Replay hosts read `host_values.jsonl`,
  `detached.jsonl` and `host_text.jsonl`, answer parallel calls in `tools.jsonl`'s order, and take a response's
  `attempts`.
- Conformance: every file moved to `harness/0.7.3` (see the conformance README for what changed beyond hashes and
  `ok: false`); 21 new fixtures (`v073-*`); 12 new `host-values.json` cases; 16 `python_dumps` vectors; one view vector
  with `values`, `attempt` and `detached` entries; the Chat Completions `params` vector; `includes/`; 2 new valid and
  24 new invalid harness files. TypeScript 507 tests, Python 540, Rust 35 test functions (the conformance suite among
  them, 97 of 97 fixtures): all pass, and the three engines' logs and requests are byte-identical on every fixture.

### Choices for the user
Where the forms left a detail open, 0.7.3 took the simplest form that covers every harness cited. Each can be
overturned:
1. **`check_arguments: required`** fails arguments that aren't an object whatever the schema says, and names the
   missing members (§8.1 rules 1 and 2.1); a text that isn't JSON fails at every level unless a `pre_check` hook
   repairs or rejects it; `core_spawn` is always checked against its schema.
2. **`reject` takes only `text`**, logged and used whole (a tool result is never excerpted). A shown argument text for
   the rejected call (Kilo's `{"value": …}`) comes from a `modify` with `shown: modified` earlier in the chain.
3. **Detached runs are declared in the file** (`detach`, `deliver` on the tool or handler), so `harness_hash` covers
   them; the deployment still binds them to a launched run. `deliver` defaults to `next_turn`. Results come through
   two host methods (`detached(step)`, `waitDetached()`), not through `user()`. A `next_turn` result passes the
   `user_prompt` hooks like any user message and is delivered one per turn, in the order the runs finished; a
   `pending` result is a view entry (`{step, detached: {id, text}}`), not a new hook-input member. The `detached`
   entry has no `call_id` (a handler's launch has none). Cancelling is the host's (spec text only).
4. **Request parameters are four**: `max_tokens`, `reasoning_effort`, `tool_choice` (`auto`, `none`, `required`; not
   a named tool) and `tools` (ids, filtering the offered tools; not new schemas). A launched run's parameters are its
   handed harness's file-level `request`. `sticky` merges member by member; a non-sticky `request` holds until the next
   `assistant` entry. The neutral request carries them as `params`, without `tools`.
5. **`python_dumps` is Python's defaults**: `ensure_ascii` escapes, `", "` and `": "`, `indent=2` for
   `{args_indented}`.
6. **An empty `raw`** (`""`) is allowed only with `args: {}`; only `as_sent` keeps it, the other forms read it as no
   `raw`. A text that isn't JSON goes back as written only with `as_sent` (the other forms still send `{}`).
7. **Placement:** `role` is `user`, `developer` or `system` (an assistant message only through a `messages` item);
   `join: "parts"` is the parts form and any other string a separator; `lead` without `join` leads as parts; a text
   joins or leads only a neighbour of the same role (else it is a message of its own); `join` and `lead` need
   `wrap: false`; a user message with parts has `text` = its parts joined by `"\n\n"`, and a wrapped contribution
   that merges into it is appended to its last part. `lead` is allowed on a `session_start` `message` of any role.
8. **`{context: <group>}`** moves every context message of that group (any role) to its place; context messages
   without a group can't be moved; there is no separate list of groups that stay in front (unnamed ones stay).
9. **Refreshed values:** `host_values` items are a name or `{name, refresh: request}`. A live text is a whole text
   that uses a refreshed name; it stays as written (its other names too) and the `system` entry logs a live prompt
   unfilled. The run's first `values` entry holds every name its live texts use (refreshed or not), later ones only
   refreshed names that changed. `refresh: request` on a hook is allowed only on a `session_start` `core_context`
   with a `message`. A `replace_context` `system` replaces the refilled prompt until the next `system` entry.
10. **`rewrite`** is a decision named `rewrite` with a member `results` (the decided form's `rewrite: [...]` would
    have needed a decision name); it replaces the whole tool message (wrappers included) and doesn't end the chain.
11. **`transient`** ends `until_tool` at the first `tool_result` of a call that resolves to a declared tool and isn't
    itself transient; a `post_response` `modify` item may also say `request`; the reply leaves with its calls only
    when all of them leave the same way and it has no text; `transient` isn't allowed with `join` or `lead`.
12. **`{host}`** is a placeholder of `unknown_tool` only; the host method gets the text's name, the called name and
    the argument text, and gives nothing for `""`. `:json` escapes as canonical form (ECMAScript), not as Python's
    `ensure_ascii`, and writes no quotes (`"${CWD:json}"` gives the quoted form).
13. **Tool names:** the top-level member is `name_shown` (the decided form's `shown` would read like `pre_check`'s);
    aliases are any non-empty strings; normalizing lowers ASCII letters and drops `_` only (not `-`); the rendering
    harness's `name_shown` applies to every logged call (as `tool_error` does); `{tool}` in the engine's texts is the
    shown name.
14. **`offered`** is `false`, `true` or a string, offered unless it is `""` once filled.
15. **`ok: false`** marks failed results and denied calls; a successful tool message has no `ok` member.
16. **Draft-07** `$schema` with or without its `#`; any other URI but 2020-12's is invalid.
17. **Parallel calls:** a `core_spawn` call runs where it stands; unknown, malformed, rejected, invalid and denied calls
    are answered before the others run; the replay host finishes calls in `tools.jsonl`'s order.
18. **`$include`** includes harness documents (YAML or JSON) only, not raw text.
19. **`max_context_text`** is a new limit (default: the run's `max_hook_text`) for every wrapped `add_context` text,
    rather than exempting `add_context` from excerpting.
20. **`attempts`** are strings on the model response, logged before the `assistant` entry with its step; the
    abandoned attempts' partial outputs aren't kept.

## 0.7.2 — 2026-11-29 (not tagged)

Spec v0.7, changed in place (`docs/spec-v0.7.md`, "Changes in 0.7.2" in its header; schema `schema/harness.v0.7.json`
likewise): 0.7.x is one spec line. Four changes, the user's decision 16 of 2026-11-27 after Mouseion's second review
round (Kimi Code 2.2.0, Qwen Code 0.25.2, Codex 0.162.1, OpenClaw 2026.11.1, Grok Build 1.0.77, fx 0.0.16, DeepSeek
Harness 0.2.2-rc.1; the rows marked "accepted for 0.7.2" in Mouseion's `docs/gaps.md`), as the gaps table recommended
them. Later rounds stay on 0.7.x (0.7.3, 0.7.4, …), each of which may still break the previous one's files. Not in
0.7.2 (the same decision): draft-07 schemas, switching the schema check off, call-id rules, `end` on `pre_request`, a
`request` member on `retry`, `keep_reply` as a string, DeepSeek Harness's in-place rewrite of kept tool results.

### Moving a file from 0.7 to 0.7.2
- **In the file:** change `spec: harness/0.7` to `spec: harness/0.7.2`. A 0.7.2 engine rejects `harness/0.7`.
- **`${` in hooks' `with`:** the top-level strings of every hook's `with` are now filled with the host's values when
  the hook fires (§2.1), and their names are checked with the harness: a name neither standard nor declared, or a
  stray `${if …}` / `${end}`, makes the file invalid. A file whose `with` strings hold a literal `${NAME}` writes
  `$${NAME}`. A host that filled them in its own binding (Mouseion's Codex, Grok Build and fx) lets the engine do it:
  it gives its values through the new host method `hostValues()` / `host_values()`, which the engine calls when a
  hook with such a string fires (without it the host has none, and a missing value is an infrastructure failure).
  The load-time fill (`fillHostValues` / `fill_host_values`) now also needs a value for every name the `with` strings
  use.
- **`${if NAME}` on a line of its own:** a line that is exactly `${if NAME}`, up to the next line that is exactly
  `${end}`, is now a line block (§2.1 step 2). 0.7.0 rejected such a block when it wasn't a paragraph; a paragraph
  block is read as before.
- **`pre_request` hook input:** it gains `system` and `tools` (§5.3). A handler whose `input` schema forbids other
  members fails until its schema allows them.
- **What may change in the tokens:** nothing, for a file that uses none of the new members: every 0.7.0 decision
  renders as before, and a `replace_context` keeps the context messages only where there are some (none before
  0.7.2). `harness_hash` changes for every file (the spec value).
- **Hosts and log readers:** a request message may be a context message, role `system` or `developer` (or `user`,
  before the conversation), with `parts` when a group made it: a host's wire that switched on `user` / `assistant`
  / else-`tool` handles it (TypeScript narrows `Message` by role; Rust's `Message` has a new variant `Context`). A
  hook entry may carry `message`, `messages` and `system`. The Chat Completions adapters send a context message as a
  message of its role, `developer` as `system`.

### Spec
- **Context as a message of its own** (§5.4, §9, §9.1, §9.3, §12.3). `add_context` of `user_prompt`, `pre_request`
  and `stop`, and `continue`, take `wrap: false`: the text itself as a user message of its own, never merged, logged
  whole (Kimi K2, OpenClaw C1, DeepSeek Harness DS1, OpenCode O4). On `session_start`, `add_context` takes
  `message: {role, group}` (`system`, `developer` or `user`; `group` optional): a context message after the system
  prompt and before the conversation, the texts of one role and group the `parts` of one message in hook order, a
  text without a group a message of its own (Codex X1, Grok G1, fx F1). Context messages are never merged; a
  `replace_context` keeps them in front (it replaces only the conversation after them), so a group is kept as a
  unit; a reload's `session_start` replaces them. `core_context` takes `wrap` and `message` in its `with`.
- **`replace_context` with a `messages` list** (§5.4, §9.3). Instead of `text` (`keep`, `wrap`): items `{keep: i}`
  (the message at index `i` of the hook input's `context`, a conversation message, each once) and
  `{role: "user" | "assistant", text}` (a new message, unwrapped; a new user message is a message of its own, a new
  assistant message has no calls), rendered in list order after the context messages. Either form takes `system`,
  the system prompt of this and later requests (Kimi K4, Qwen Q4, Codex X6, Hermes D4). A `retry`'s
  `replace_context` takes the same members. The `pre_request` hook input carries the request's `system` and `tools`
  beside `context`, so a compaction handler has the whole request (OpenCode O6).
- **Host values in hooks' `with`** (§2.1, §5.3, §6, §14). `${NAME}` in the top-level strings of a hook's `with` is
  filled each time the hook fires, with the host's values at that moment (same names and forms; a declared name's
  value may change during the run), so `core_context` adds a dated reminder without a handler (Kimi K3, Qwen Q8,
  Codex X2, OpenClaw C2, Grok G2, fx F2, DeepSeek Harness DS4). A conformance fixture gives them in
  `host_values.json`.
- **A line form of `${if NAME}` … `${end}`** (§2.1 step 2): marker lines of their own; when the value is `""` the
  block's lines go, leaving no blank line; otherwise only the marker lines go (OpenClaw C6, fx F2).
- Appendix A.3 (compaction with the whole request and a `messages` list); Appendix B logs decision 16.

### Engines
- All three engines (TypeScript, Python, Rust) implement the four changes; `harness.v0.7.json` checks `core_context`'s
  `wrap` and `message` (where each is allowed). New API: `Host.hostValues()` (TS), `host_values()` (Python, an
  optional host method), `Host::host_values()` (Rust, default `None`); `fillText` / `fill_text`, `fillWith` /
  `fill_with`, `withHasPlaceholders` / `with_has_placeholders`; `renderParts` / `render_parts` (the request and the
  number of its context messages); Rust `Message::Context`; replay hosts read `host_values.json`; a launched run's
  host passes on the host's values, else the launching values (§13.1).
- Conformance: every file moved to `harness/0.7.2` (expected files changed only in hashes); five new fixtures
  (`v072-add-context-unwrapped`, `v072-context-messages`, `v072-replace-context-messages`, `v072-with-host-values`,
  `v072-with-host-values-missing`), 13 new `host-values.json` cases (two 0.7.0 cases change: a block not followed by
  a blank line is now a line block, and a paragraph block may hold a line block), one valid and 12 invalid harness
  files, the Chat Completions request vector with context messages, and a test per engine for values that change
  between firings. TypeScript 427 tests, Python 459, Rust 30 test functions (the conformance suite among them):
  all pass.

### Choices for the user
Where the decision left a detail open, 0.7.2 took the simplest form that covers every harness cited. Each can be
overturned:
1. **`wrap: false` is allowed only where an `add_context` makes or joins a user message** (`user_prompt`,
   `pre_request`, `stop`) and on `continue`; on tool events and `interrupt` it fails the hook, and on
   `session_start` `message` is the way (no `wrap` there). fx F4 (an unwrapped text appended to a tool result) and
   OpenCode O4's `<system-update>` appended with a single `\n` stay outside.
2. **On `user_prompt` an unwrapped context comes after the user's message,** in hook order with the wrapped ones,
   which still merge into the message before them unless that is a message of its own (Kimi's and DeepSeek Harness's
   reminders follow the task).
3. **A context message's group is keyed by role and group;** a group's message sits where its first text is; a
   group message always carries `parts` (even one), `text` being the parts joined with `"\n\n"`; groups don't span
   two `session_start` chains.
4. **`replace_context` keeps the context messages in front, always** (decision 16: "compaction keeps the group"):
   `keep` counts and `{keep: i}` indexes reach only the conversation (an index of a context message fails). Codex's
   re-emitted context needs nothing more. Grok Build, which after a compaction states its `<user_info>` again and its
   workflows reminder "in another form", would need its old context messages dropped (not built in Mouseion; the
   alternative was context messages the `messages` list keeps explicitly).
5. **A reload's `session_start` replaces the context messages** (as it re-assembles the system prompt).
6. **New list items are unwrapped** (no `wrap` member in `messages`); a new user message is a message of its own; a
   kept message stays as it was (a kept message of its own stays one). Items in any order, an index at most once, the
   list may be empty. No `keep` item with a replaced text (Hermes D4's one-line head summaries are new items).
7. **`system` in either `replace_context` form** sets the system prompt until another `system` or a reload; it is
   logged and rendered whole.
8. **`system` and `tools` only in the `pre_request` input** (not `stop` or `post_response`, which carry `context`):
   the brief's scope; OpenCode O6 named `stop` too.
9. **Filled are the top-level strings of `with`;** a list's items and objects (a handed harness, §13.1) are taken as
   written, so a sub-agent's own placeholders aren't the caller's. A string anywhere at the top level is filled,
   `core_last_result`'s `eq` included.
10. **Fire-time values come from the host when the hook fires** (one map per firing); the load-time map must already
    hold every name, and a value missing at fire time is an infrastructure failure (not a failed hook). An empty
    value skipping a hook (Codex X2) and a JSON-quoted `CWD_JSON` (DeepSeek Harness DS4) stay open.
11. **Line blocks are read after paragraph blocks and before slots,** line by line (`\n` only), up to the next
    `${end}` line; a block's lines aren't read again (no nesting); a paragraph block's body may hold line blocks.
12. **The file version is bumped** (`harness/0.7.2`) although the spec document keeps its name (`spec-v0.7.md`).
13. **The Chat Completions adapters send `developer` as `system`** (no option), and a context message as one text
    (its parts joined).

### Port check (Mouseion)
Mouseion's twelve recording runs ported in a copy (`mouseion-0.7.2-port.diff` beside it, for the main session to
apply): every file on `harness/0.7.2`; moved into the files where straightforward: Codex X1/X2, Grok Build G1/G2 and
fx F1/F2 (context messages from `session_start`, `core_context` with values filled when the hooks fire, fx's
`git_branch` line as a line block; the wires' `split_system` gone), Kimi Code K2/K3 (reminders as `core_context`,
`wrap: false`, `${DATE}`), OpenClaw C1/C6 (the runtime context unwrapped; the brand-new workspace's texts back in the
prompt as line blocks on `NEW_WORKSPACE`), DeepSeek Harness DS1 (`wrap: false`), Qwen Code Q8 (the context hook's
`with` values), and O6 in OpenCode, Qwen Code and Kimi Code (the summary request's system prompt and tools from the
hook input). Host-side still: the compaction shapes (Kimi K4, Qwen Q4, Codex X6: their replacement texts the wires
split), values of the moment the bindings read from recordings (OpenClaw's stamps, Kimi's date change), DeepSeek
Harness's JSON-quoted cwd. `python3 tools/verify.py` in the copy: **118 of 118 recordings as expected**, the table
identical to 0.7.0's.

## 0.7.0 — 2026-11-26 (not tagged)

Spec v0.7 (`docs/spec-v0.7.md`; v0.6 moves to `docs/archive/specs/` with its schema). Four changes, the user's
decision of 2026-11-26 after Mouseion's first review round (decision 10 in Mouseion's `docs/plan-automation.md`
§4): its rebuilds of pi 1.5.2, Hermes Agent 0.22.6, OpenCode 2.2.7 and mini-swe-agent 2.4.6 each recorded what
Fausth would need as a spec diff, and these four were the most pressing. The rest of the round (compaction shapes,
aliases, `$include`, `check_arguments: none`, JSON-escaped texts, `wrap: false` on `add_context`, the system prompt in
the hook input, calls left out of later requests) waits for review 2 (spec Appendix B).

### Moving a file from 0.6 to 0.7
- **In the file:** change `spec: harness/0.6` to `spec: harness/0.7`. Nothing else is required.
- **Placeholders:** a host now fills `${NAME}` in `prompt` and in tool descriptions when it loads the file
  (`fill_host_values` / `fillHostValues`, §2.1). A file whose prompt or tool descriptions hold a literal `${NAME}`
  (an uppercase name; a shell snippet, say) writes it `$${NAME}`; one that holds `${if …}` or `${end}` likewise. A
  host that filled its own placeholders before the engine (Mouseion's loaders) declares the names it uses beyond the
  standard ones in `host_values` and passes the values to the fill. Standard names have fixed formats (`DATE` is
  `YYYY-MM-DD`); a file that wrote another date under `${DATE}` renames its own.
- **What may change in the tokens:** nothing, for a file that uses none of the new members: every 0.6 decision renders
  as before. `harness_hash` changes for every file (the spec value; and since the hash covers the filled harness,
  for a file with placeholders it now differs between runs whose values differ).
- **Hosts and log readers:** a model response may carry `finish` and `failure` (§14); the Chat Completions adapters
  set `finish` from `finish_reason`, so logs made through them gain `finish` (requests don't change).
  `run_end.reason` may be `harness_end`. A hook entry may carry `shown`, `args_text`, `calls`, `keep_reply` and
  `replace_context`.

### Spec
- **A hook on the model's reply, `post_response`** (§4, §5.3, §5.4, §8 step 3.4). After every response's `assistant`
  entry, before any call runs. Input: `reply` (the entry's text, calls with the model's `raw` text, reasoning,
  `finish`, `failure`), `context` (the request the reply answers) and `usage`. Decisions: `modify` with `calls`
  (`{call_id, tool}`: the calls that run, in that order, under those names; later requests show the reply so),
  `retry` (none of the calls runs and the model is asked again, a new step: optional `text` as a user message,
  `wrap: false` making it a message of its own, `keep_reply` keeping the reply, and a `replace_context` in that
  decision's shape applied to the conversation the reply answered), `end` (the run ends with `harness_end`). `end`
  is also a `post_tool` decision: the reply's later calls don't run. The response gains `finish` and `failure`; a
  failed response no hook retried or ended is an infrastructure failure (§12.2, §14). `run_end.reason`
  `harness_end`: a child that ends so returns its result, a launched run's binding gets its answer (§10, §13.1).
  Sources: Hermes D3, mini-swe-agent M1 and M2, OpenCode O5, pi's compact-and-retry (0.6 Appendix B, point 3).
- **Argument repair before the schema check, `pre_check`** (§4, §5.4, §8 step 3.5, §9.4). Match: tool ids. Input: the
  call with `args`, the model's `raw` text and `malformed` (until a hook modified it). Decision `modify` with `args`
  and `shown`: `model` (later requests show the model's text; OpenCode) or `modified` (the repaired arguments and their
  text, the hook's `args_text` that must read as `args`, or the harness's form; Hermes). The modified call is then
  checked as any call; the texts' `{args}` show the checked arguments. The log keeps both. Sources: Hermes D2,
  OpenCode O2, pi's gap 4.
- **A third argument text, `as_sent`** (§9.4): the response call's `raw`, byte for byte; a call without `raw` gets the
  `model_order` text; a text that isn't JSON still goes back as `{}`; `{args_indented}` is `model_order`'s. A
  `pre_check` repair with `shown: modified` wins. Backed by mini-swe-agent's recording run 1 (all 11,536 earlier calls
  went back in KIT's spaced form). Source: mini-swe-agent M3.
- **Host values** (§2.1, §5.4). `user_prompt` `replace`: the admitted message is the hook's text, unwrapped and whole
  (mini-swe-agent M4). `${NAME}` placeholders in `prompt` and tool descriptions, filled at load from a map of
  strings: eight standard names (`CWD`, `HOME`, `DATE`, `YEAR`, `TIMEZONE`, `OS`, `MODEL`, `PROVIDER`, each with an
  exact form) and the names the file declares in `host_values`; slots (a paragraph that is only a placeholder
  vanishes when empty) and `${if NAME}` … `${end}` blocks; `$${` writes `${`; values are not read again; an undeclared
  or unsupplied name is a load error. A launched run's harness is filled at launch with the launching host's values;
  a `core_spawn` child's is not. Sources: Hermes D6, OpenCode O7, pi's gap 6.
- Appendix A.3 (compact-and-retry) and a new A.8 (mini-swe-agent's format check); Appendix B logs the decision and
  marks open point 3 resolved.

### Choices for the user
Where the proposals left a choice open, 0.7 took the simplest that covers every harness cited. Each can be overturned:
1. **`post_response` runs before `stop`,** on every response, with or without calls. A `modify` that removes every
   call makes a reply without calls: the turn goes to `stop` hooks (§8 step 7), it is not a `retry`.
2. **`modify`'s `calls` name calls, they don't make them:** `{call_id, tool}` only, each a call of the reply (once);
   no new calls and no new arguments (`pre_check` changes arguments). Later requests show the modified calls (what
   Hermes does with repaired names and removed duplicates).
3. **`context` on `post_response` is the request the reply answered,** the reply being `reply`; `keep` in a retry's
   `replace_context` counts those messages. `reply`'s calls carry the model's `raw` text, which the log doesn't
   keep: the one hook-input member not derived from the log (replay has it in `model.jsonl`).
4. **`finish` and `failure` are new response members, both logged** in the `assistant` entry. `{error}` stays the
   model API's failure (no response). A host decides which failures it hands over as `failure`.
5. **A `retry` applies, in order:** drop the reply (unless `keep_reply`), the `replace_context`, the kept reply, the
   `text`. The replacement's wrapper says `decision="replace_context"`, the text's `decision="retry"`.
6. **An unwrapped retry text merges with neither neighbour;** a wrapped one merges like `continue`'s.
7. **No retry limit** beyond `max_steps` (a handler counts its own, as mini-swe-agent's does).
8. **`end`'s `text` is logged, not shown.** `harness_end` in a child or a launched run counts as an ordinary end (like
   `stop`).
9. **`pre_check` runs after the unknown-tool check** (known tools only, as `match` names tools) and before the
   malformed and schema checks; it allows only `modify`; `shown` is required; the repaired `args` are not checked when
   the hook decides (the schema check after it is the check). When several hooks modify, the last one's `shown`
   holds.
10. **The engine's texts show the checked (repaired) arguments** in `{args}` and `{args_indented}`, whatever `shown`
    says (OpenCode's validator prints the repaired arguments).
11. **No built-ins on `post_response` and `pre_check`** (a validation error).
12. **`user_prompt` `replace` chains** (the next hook's `message` is the replacing text) and is not excerpted; both
    the `hook` entry and the `user` entry carry the text, so the host's original message is not in the log.
13. **Host values are filled at load, so the hash covers the values** (the resolved harness, §2), and the `system`
    entry logs the filled prompt. The alternative, values logged in `run_start` and filled at render, keeps one hash
    per file but needs more engine code.
14. **The standard names' forms are neutral, not any one harness's:** `DATE` `YYYY-MM-DD`, `TIMEZONE`
    `UTC±HH:MM`, `OS` as `uname -s`, `CWD` with `/`. Hermes's long date and OpenCode's `toDateString` date are their
    own declared names; Hermes's zone line is `(${ZONE_NAME}, ${TIMEZONE})`. `host_values` is a list of names (no
    descriptions).
15. **Filled are `prompt` and tool `description`s only** (not `texts`, `with`, handler descriptions). Sub-agent prompts:
    a launched run's harness is filled at launch (`harness_binding(…, values=…)`); a `core_spawn` child's is the
    model's text and is not filled.
16. **Slots and blocks follow Hermes's loader exactly** (`\n\n` before, `\n\n` or the end after; the shortest body),
    with `$${` as the one escape; a stray `${if …}` or `${end}` is a load error.
17. **The Chat Completions adapters map `finish_reason` to `finish`.**

### Engines
- Python, TypeScript and Rust: the run loop's `post_response` and `pre_check` chains, `post_tool` `end`,
  `harness_end`, `user_prompt` `replace`, `as_sent`, `finish` and `failure` in the response check and the log;
  the renderer applies `post_response` `modify`/`retry` and `pre_check` `modify` and never merges an unwrapped retry
  text; the view sees renamed calls and repaired arguments. `fill_host_values` (Python, Rust) / `fillHostValues`
  (TypeScript); `harness_binding` takes `values` (Python, TypeScript `values` option, Rust `LaunchOptions.values`).
  Rust's `Map` gains `get_str`. Schema `schema/harness.v0.7.json` (the new events, `as_sent`, `host_values`).
- Tests: the host-value vectors in each engine, launch with values, `finish` and `failure` types; all three engines
  replay all 71 fixtures byte for byte (Python 426 tests, TypeScript 394, Rust 28, whose conformance tests cover
  every vector and fixture; `cargo fmt` clean;
  the browser host's typecheck and tests pass).

### Conformance
- Every harness and fixture declares `harness/0.7` (expected files changed only in `harness_hash`);
  `invalid/spec-0.6.yaml` is new, `invalid/spec-0.7.yaml` became `spec-0.8.yaml`.
- Ten new fixtures: `v07-post-response-modify`, `v07-post-response-retry`, `v07-post-response-end`,
  `v07-post-response-failure`, `v07-post-tool-end`, `v07-child-harness-end`, `v07-pre-check`,
  `v07-pre-check-sorted-ascii`, `v07-argument-text-as-sent`, `v07-user-prompt-replace` (conformance/README says what
  each shows). `host-values.json` (27 cases). Harness vectors for the new events, `as_sent` and `host_values`
  (3 valid, 11 invalid). `openai.json`: `finish`.

### Checked against Mouseion (port check)
In a copy of Mouseion (its own files untouched), the four entries were ported to 0.7, moving into their files what
the four changes replace, and `python3 tools/verify.py` gave **51 of 51 recordings as expected**, its table identical
row for row (tokens, same-bytes counts, wire) to the run on 0.6.1:
- **mini-swe-agent:** the task template (`user_prompt` `replace`), format errors (`post_response` `retry`, `wrap:
  false`; the third in a row `end`), submit (`post_tool` `end`, `harness_end`), `argument_text: as_sent` (the wire
  takes the engine's text). Its five synthetic recordings (format errors, three in a row, the submit) also replay
  identical.
- **Hermes:** its prompt's placeholders, slots and blocks are spec 0.7's (`loader.py` supplies values); its reply check
  is the `post_response` hook `reply_check` (`modify`, `retry`, `end`), the adapter no longer leaving duplicates out.
  Its static check passes (five prompt variants filled byte-identical).
- **OpenCode:** host values filled by the engine (also websearch's description); OpenCode's argument repair is the
  `pre_check` hook `repair` (a port of `tool-input-repair.ts`, `shown: model`), exercised by its driver scenarios s1
  and s2, which stay identical.
- **pi:** `${CWD}` and `${PKG}` filled by the engine; the check after each reply is the `post_response` hook
  `after_answer`, whose compact-and-retry (never reached in a recording) is now a `retry` with a `replace_context`.

## 0.6.1 — 2026-11-25

A third engine, in Rust (`engines/rs/`), for spec v0.6. No change to the spec, the files or the other two engines:
a 0.6.0 file runs unchanged and logs the same bytes. Released at the user's decision (2026-11-25). It exists so that
Mouseion can give a Rust harness (Codex first) a runner in its own language.

- **Conformance:** every vector in `conformance/` and all 61 fixtures replayed byte for byte (the log and the
  rendered requests), including the launch pair of §13.1 with the binding live. `cargo test`, and `fausth replay
  <fixture dirs>` from the command line (silent when identical; prints what differs and exits 1).
- **CI:** a `rs` job (format check, tests, replay of every fixture).
- **Scope:** the engine, the Chat Completions mapping (`to_chat`, `from_chat`, with `reasoning_replay`), the replay
  host and `harness_binding` (§13.1). No HTTP transport: the host makes the calls. Details in `engines/rs/README.md`.

### Found while building it (spec points, for the user's next spec review; no change made)
- **`multipleOf` on doubles** (§3.2 says "standard semantics", which doesn't settle it): Ajv and Python's
  `jsonschema` test whether the quotient of the two doubles is an integer, and the Rust engine does the same, but for
  quotients of 10²¹ and more the TypeScript and Python engines disagree with each other (Ajv's `q === parseInt(q)`
  fails there; Python uses `x % d` for an integer divisor). The Rust engine passes an integral quotient.
- **Which patterns are valid:** ECMA-262 is the stated dialect, but each engine accepts some patterns ECMA-262
  rejects and rejects some it accepts: Python accepts `\-` and `\A` and rejects `[]` and `[^]`, which TypeScript
  accepts; Rust accepts `\-`, `\z`, `\A` and `(?i)`. A harness using only plain ECMA-262 patterns is unaffected.

## 0.6.0 — 2026-11-25

Spec v0.6 (`docs/spec-v0.6.md`; v0.5 moves to `docs/archive/specs/`). Nine changes, the user's decisions of
2026-11-25. Five came from Mouseion's rebuild of the pi coding agent (pi 1.5.2) as a Fausth harness, replayed
against recordings of the original; each closes one of the gaps in Mouseion's `harnesses/pi/1.5.2/NOTES.md` that the
rebuild had to work around on the host's side: tool order (gap 1), call ids (gap 2), argument text (gap 3), the
engine's texts (gap 5) and compaction (gap 7). Gaps 4 (pi repairs arguments before checking them) and 6 (host values
in the prompt) get no spec change. Four came before the tag, for Mouseion's second rebuild, Hermes Agent 0.22.6: the
argument text has exactly two defined forms, chosen per harness; 0.6 drops 0.5's files; and for the requests real
harnesses send after the model's last reply (Hermes's session title, pi's check after the last reply), the `stop` hook
input carries `context` and `usage`, and a tool or handler can be bound to another Fausth run that the environment
launches with the harness it is handed.

**Versions.** Until the user declares the spec stable, each version may break files of the previous one, and an
engine runs only files of its own version: a 0.6 engine runs `spec: harness/0.6` and rejects `harness/0.5`.
Backwards compatibility starts once the spec is declared stable. (The user, 2026-11-25: compatibility can still
break upwards each version; when the spec needs no more changes for now, backwards compatibility starts.)
harness-lab pins `v0.5.6`, so it is unaffected until it moves its pin; Mouseion's pi rebuild moves with 0.6.

### Moving a file from 0.5 to 0.6
- **In the file:** change `spec: harness/0.5` to `spec: harness/0.6`. Nothing else is required; `texts` and
  `argument_text` are optional (without them a file gets 0.5's texts and arguments written in the model's order).
  Put `tools` in the order the model should see them, since 0.6 offers them as declared. A `pre_request` handler
  whose `input` schema closes the hook input or its messages must now allow `usage` and the messages' `reasoning`
  and `reasoning_opaque` (fixture `hook-context-rejects-reasoning` shows such a handler failing).
- **What may change in the tokens:** the tools come in the file's order instead of sorted; the provider's tool-call
  ids go back instead of `c<seq>-<i>`; earlier calls' arguments go back in the model's member order instead of
  sorted (`args_text`); a call whose arguments aren't JSON goes back as `{}` and is answered with the
  `malformed_arguments` text (0.5 logged the text as its arguments, which then failed the schema). The default texts
  are 0.5's, so without `texts` the error texts don't change, unless the host gives its own validator's reasons
  (`reasons`, §8.1), which 0.5 ignored. `harness_hash` changes for every file: it covers the
  `spec` value and, now, the tool order.

### Spec
- **Tools in the order the file declares them** (§9). Member order (§1): the order in the document, except that
  ids that are array indexes (`2`, `10`) come first, as ECMAScript orders an object's keys, so TypeScript's plain
  objects and `JSON.parse` keep it. After a live reload the new file's order applies; a child offers its own
  harness's. `harness_hash` = `hash([harness, tool ids in member order])` (§2): two files that differ only in
  their tool order are two harnesses.
- **The provider's tool-call ids are kept** (§7). The model response's `call_id` is the call's id unless it is
  empty, already used in the log, or of the engine's form `c<n>-<n>`; then the engine names it `c<seq>-<i>` as
  before.
- **The argument text, in one of two defined forms** (§9.4, rewritten). The text of a call's arguments that goes
  back to the model is part of what it sees, and real harnesses write it differently. A harness names its form with
  the new top-level member `argument_text`, a closed set of two, each reproducing one real serializer byte for byte
  and traced to the recorded harness that needed it: `model_order` (the default; ECMAScript's
  `JSON.stringify(JSON.parse(text))`, pi 1.5.2) and `sorted_ascii` (Python's `json.dumps(json.loads(text),
  separators=(",", ":"), sort_keys=True)`, Hermes Agent 0.22.6: integers exact, other numbers as `float.__repr__`,
  names sorted by code point, every character outside U+0020–U+007E escaped). A third form needs a spec change backed
  by a recorded harness. The text is written when the call is logged, in the running harness's form; the log and
  the request carry it as `args_text` when it differs from the canonical form of `args`; adapters send it. A model
  response call may carry the model's text as `raw` (§14), which must read as its `args`; `sorted_ascii` needs it
  (a reader that makes doubles has forgotten `1` vs `1.0`). A call whose text isn't JSON is logged with `args: {}`
  and `malformed` (the text) and goes back as `{}`, as pi does. Known differences, not built: Hermes's repair of
  unparseable arguments, Python's `NaN`/`Infinity`, lone surrogates.
- **The engine's texts can be worded in the file** (§8.2): `texts` with `unknown_tool`, `invalid_arguments`,
  `malformed_arguments` (new: an argument text that isn't JSON) and `tool_error` (how any failed result is shown,
  default `{"error":…}`). Templates with checked placeholders: `{tool}`, `{args}` (the argument text in the
  harness's form), `{args_indented}`, `{reasons}`, `{text}`, `{parse_error}`, `{error}`. The defaults are 0.5's
  texts. A host may supply the `{reasons}` text from its own validator (§8.1), which pi's exact wording needs.
- **Compaction** (§5.3, §5.4, §9.3). `replace_context` takes optional `keep` (the newest messages of `context` that
  stay as they are) and `wrap` (`false`: the text is the message as it is, not excerpted to `max_hook_text`). The
  `pre_request` hook input's `context` keeps the logged reasoning, and it gains `usage`, the last response's
  reported token usage (the model response and the `assistant` entry gain `usage`).
- **No 0.5 files** (Status, "Versions"): 0.6 has no section for them; `schema/harness.v0.5.json` moves to
  `docs/archive/specs/`.
- **The `stop` hook input carries `context` and `usage`** (§5.3), exactly as `pre_request`'s: the conversation as it
  would be rendered after the reply without tool calls (logged reasoning and the chain's earlier `add_context`
  included) and that reply's usage. `stop` keeps its decisions; `replace_context` on `stop` is not adopted.
- **A binding that launches another Fausth run** (binding kind `harness`, §13.1). Requests after the model's last
  reply are other Fausth runs, launched by the environment, not by the engine: a tool or handler bound this way runs
  the harness it is handed (a handler's from its hook's `with`, by convention `with.harness`; a tool's from its
  arguments, by convention `harness`) as a separate top-level run, its only user message a task the binding makes
  from its input, with its own log and limits and none of the caller's hooks. A handed harness that isn't valid or
  declares an id its deployment doesn't bind gets `ok: false`, `child harness is not valid` (`core_spawn`'s words); a
  launched run that ends with `infra_failure` or `host_end` is the binding's infrastructure failure. The caller's log
  records only the binding's answer; replay records it in `tools.jsonl`. One file per agent: the calling file
  includes its sub-agents' files in a hook's `with`, so the resolved harness and its `harness_hash` hold a whole
  system (§2). The engine gains no `spawn` decision and §8 is unchanged; §10 contrasts the binding with `core_spawn`.
  Appendix A.7: a session title after the turn, as Hermes makes it, and the alternative with a model-facing
  `write_title` tool and a `stop` gate.
- Appendix B: pi's check after the last reply (`stop` can't replace the context), asking again after compacting,
  validators' own messages, a standard include syntax, and whether a tool's launched run should be narrowed like
  `core_spawn`'s child are open points; a proposal for the first is noted, not adopted. The user's decisions of
  2026-11-25 are logged there, including `raw` accepted as built.

### Engines
- TypeScript and Python: `toolIds`/`tool_ids`, `harnessHash`/`harness_hash`, `argumentText`/`argument_text` (the
  Python one writes ECMAScript's key order and number format), `sortedAsciiText`/`sorted_ascii_text` (TypeScript: a
  reader that keeps number tokens and Python's writer; Python: `json.loads`/`json.dumps`), `fill`, `TEXTS`; the run
  loop keeps provider ids, logs `args_text` in the harness's form, `malformed` and `usage`, checks a call's `raw`,
  words its texts, asks an optional host `reasons(tool, args)`, renders `keep` and `wrap`, and gives `stop` hooks
  `context` and `usage`. Only `harness/0.6` files are valid; the 0.5 code paths are gone. Schema
  `schema/harness.v0.6.json` (with `argument_text`).
- Launched runs (§13.1): Python `fausth.launch` (`harness_binding`, `handed_harness`, `final_text`) and TypeScript
  `launch.ts` (`harnessBinding`, `handedHarness`, `finalText`). `harness_binding(host, task, *, harness, answer,
  binds, on_log)` returns a binding that runs the handed harness on `host` with `task(input)` as its only user
  message and hands the host every launched run's log.

### Adapters
- Chat Completions (`toChat`/`to_chat`, `fromChat`/`from_chat`): calls go back with their argument text; an answer's
  tool-call `id` becomes `call_id`, arguments that are JSON text give `args` and `raw`, arguments that aren't JSON
  become `malformed`, and the body's `usage` object becomes `usage`.

### Conformance
- Every harness and fixture declares `harness/0.6`. The fixtures written for 0.5 were converted; their expected files
  changed only by `harness_hash`, tool order, `args_text` and the spec value inside child harnesses, except
  `hook-context-without-reasoning`, now `hook-context-rejects-reasoning` (its 0.5-style handler fails on 0.6's
  reasoning). `v05-on-0.6`, which tested only the dropped compatibility, is gone; `invalid/spec-0.5` is new.
- New fixtures `v06-tool-order`, `v06-call-ids`, `v06-argument-text`, `v06-argument-text-sorted-ascii`,
  `v06-argument-text-reload`, `v06-texts`, `v06-replace-context-keep`, `v06-hook-context-usage`,
  `infra-model-raw-mismatch`, `v06-stop-context` (a `stop` hook's `context` and `usage`; its title hook hands a
  harness over in `with`) and `v06-stop-title-run` (that harness's launched run, a tool-free request). Both engines'
  launch tests run the last two together with the binding live and get both fixtures' expected files.
- `values.json`: `argument_text` vectors (member order, repeated names, numbers, escapes, indentation) and
  `sorted_ascii` vectors (code-point member order, non-ASCII including astral and DEL, control characters, exact
  integers, floats in Python's edge forms, repeated names). `openai.json`: provider ids, the argument text, `raw`,
  `malformed`, `usage`. Harness cases for `texts`, `argument_text`, `harness/0.5` and `harness/0.7`.

### Checked against pi
- Mouseion's pi 1.5.2 rebuild on 0.6: tool order, call ids and argument text left its `wire.ts` for the engine (pi's
  form is the default, `model_order`), and compaction became a `pre_request` hook (its binding holds pi's trigger,
  cut and summary requests). All 18 recordings replay byte-identical (468 requests, 25 compactions), including
  cobol-modernization__5ewGafh, which differed under 0.5 by gap 5: with pi's texts and pi-schema's reasons from
  the host it is identical now.

## 0.5.6 — 2026-11-10

Invalid arguments now say why. A tool call whose arguments failed the input schema was answered only
`invalid arguments: does not match the input schema`, so a model couldn't tell what to fix. harness-lab found it:
in minimal-plus-v1 Nemotron got that bare answer 59 times in 36 of 450 games, nearly always for an extra member
(`board_try` with a `reason`, `board_move` with a `value`), and after a failed `board_try` it mostly didn't try again.

### Spec
- §8 step 4 and the new §8.1: the error is `invalid arguments: ` followed by reasons built from the schema and the
  arguments by fixed rules, never from a schema library's messages: missing required members, unknown members
  (with the declared ones), then each member's first failing `type`, `enum`, `const`, `minLength`, `maxLength`,
  `pattern`, `minimum`, `exclusiveMinimum`, `maximum`, `exclusiveMaximum`, `minItems` or `maxItems`, joined with
  `; `. JSON Schema still decides validity; when the rules find no reason, the text is the old one.

### Engines
- Python `fausth.schema.argument_reasons`, TypeScript `argumentReasons`, used for invalid tool arguments.

### Conformance
- New fixture `invalid-argument-reasons`. `chess`, `invalid-arguments` and `spawn-denied` carry the new texts.

## 0.5.5 — 2026-10-26

The adapters' default `reasoning_replay` is now `turn`: the reasoning of the current turn's tool loop goes back to
the model, as GLM, DeepSeek and Anthropic ask. The user's decision after harness-lab's reasoning-replay-v1, which found
that sending all earlier reasoning back restored much of GLM's reasoning in one conversation per game, at twice the
tokens. A host that wants the old behaviour passes `none`; `all` stays an explicit choice.

### Spec
- §9: the Chat Completions adapter's default is `turn` (was `none`). Appendix B: the open point is resolved.

### Adapters
- Python `DEFAULT_REASONING_REPLAY` and TypeScript `DEFAULT_REASONING_REPLAY` (`"turn"`): the default of `to_chat` /
  `toChat`, `ChatModel` and the command-line host's `model.reasoning_replay`.

### Conformance
- `openai.json`: `replay.default` (`turn`); with no value, a mapping must equal that case.

## 0.5.4 — 2026-10-20

A fix to 0.5.3. With this, every 0.5.2 harness behaves as before unless an adapter is told to send reasoning back.

### Spec
- The hook input's `context` (`pre_request`) is the request's messages *without* the logged reasoning (§5.3).
  0.5.3 rendered it with the reasoning, so a handler saw a different context than in 0.5.2. A handler whose input
  schema rejected the extra members failed, and one that measured the context (harness-lab's `compact`) would have
  compacted at other points. Reasoning goes only to adapters.

### Conformance
- Fixture `hook-context-without-reasoning`: a `pre_request` handler whose input schema rejects `reasoning` and
  `reasoning_opaque` in the context, over three turns whose model logs both. On 0.5.3 its second hook fails.

## 0.5.3 — 2026-10-20

Logged reasoning can go back to the model. For harness-lab's test of sending GLM's earlier reasoning back
(context-v1 found that in one conversation per game GLM almost stops reasoning). Every 0.5.2 harness stays valid,
and with the default the model sees the same tokens as before.

### Spec
- The neutral request's assistant messages carry the log entry's `reasoning` and `reasoning_opaque` when it has
  them (§9). Before, reasoning was left out, so no adapter could send it back as §9 and Appendix B intended.
- Adapters take `reasoning_replay`: `none` (no logged reasoning goes back), `turn` (that of the assistant
  messages after the request's last user message: the current tool loop, as GLM, DeepSeek and Anthropic expect)
  or `all` (all of it, as GLM's "preserved thinking" and MiniMax recommend). The Chat Completions adapter sends
  `reasoning` as `reasoning_content` and never `reasoning_opaque`. Its default stays `none`, the earlier
  behaviour; the right default is a new open point (Appendix B).

### Adapters
- Python `to_chat(request, model, extra, reasoning_replay="none")` and `ChatModel(..., reasoning_replay=)`;
  TypeScript `toChat(request, model, extra, reasoningReplay)` and `ChatOptions.reasoningReplay`. Any other value
  is an error.
- The command-line host's deployment takes `model.reasoning_replay`.

### Conformance
- `openai.json`: `replay`, one request over two turns mapped with each value, and invalid values.
- The recorded requests of `chess`, `result-rendering` and `tools-only`, whose model logs reasoning, now carry
  it on their assistant messages (nothing else changed).

## 0.5.2 — 2026-10-19

Additions for harness-lab's context-v1 study. Every 0.5.1 harness stays valid and sees the same tokens.
One compatibility note: the hook input has a new member, `turn`, so a handler whose declared `input`
schema closes the hook input's top level (`additionalProperties: false`) now rejects it.

### Spec
- `core_called_since` takes `since: "@turn"`: only calls made in the current turn count, and the failure
  text is `{tool} not called this turn`. A run that spans several user messages (a whole game in one
  context) can now ask "did the model move this turn?", which no tool id could express: after the first
  move, `core_called_since {tool: board_move}` passed for the rest of the run. Needed by harness-lab's
  context-v1 study. `@` can't occur in a tool id, so the value can't clash with one (§5.1, §6, schema).
- The hook input always carries `turn`: the current step at which the run's latest user message was
  admitted (0 before any; interrupts don't start a turn; a child run has its own), the same turn that
  resets the `continue` count (§5.3, §8).

### Conformance
- Fixture `builtin-called-since-turn`: two user messages; a `stop` rule that passes on turn 1 and pushes
  back on turn 2 until the model moves; the list form with `@turn`; a same-response call that doesn't
  count; an interrupt that doesn't start a turn. Harness cases: `@turn` valid; `@turn` as a `tool`, on
  `core_count`, and another `@` value rejected.

### Chess tools
- `turn_brief(..., history="none")` takes `history: none | moves`. With `moves` the brief adds, after the board,
  `Moves so far: 1. e4 e5 2. Nf3` (SAN, numbered, `10... e5` when the list starts on Black's move), or
  `Moves so far: none.`; `board_history` and the brief share one `movetext`. The default leaves every brief as
  it was. Needed by context-v1's arm with the move history. `conformance/chess-tools.json`: 111 vectors.

## 0.5.1 — 2026-10-18

Additions for harness-lab's first harness series (minimal, strategist, squad). Every 0.5.0 harness
stays valid and sees the same tokens.

### Spec
- `core_called_since` takes a list of tools as `tool`: the check passes if any of them has a seen
  successful call after `since`, and the failure text joins the ids with ` or `
  (`board_check or board_piece not called yet`). Needed by the chess strategist harness ("check a move or
  inspect a piece before moving"). A built-in rather than a host handler, so every engine computes it and
  words it the same, and replay recomputes it (§5.1, §6, schema). Files still declare `spec: harness/0.5`;
  a 0.5.0 engine rejects a harness that uses the list.

### Conformance
- Fixture `builtin-called-since-list` (passes through the second tool, fails before any call, resets on
  `since`, a same-response call doesn't count, a one-id list on `stop`); harness cases for the list
  (valid, empty, duplicate, undeclared, non-id, and a list on `core_count`).

### Chess tools
- New tools on both hosts, with the same results: `board_check`, `board_piece`, `board_history`,
  `board_resign`. `board_move` takes `position_hash` as optional.
- For hosts: `move_problem` (the nine move-rule sentences), `render_board` (five formats, two
  orientations) and `turn_brief` (the brief before each move), which harness-lab's `chess_move_rules`
  and `turn_brief` handlers are built on.
- `conformance/chess-tools.json`: 108 python-chess vectors that the chess.js tools reproduce.

## 0.5.0 — 2026-10-17

A rebuild on one small, normative spec: `docs/spec-v0.5.md` (drafted as v0.4), built along
`docs/build-plan-v0.4.md`. Harness files declare `spec: harness/0.5`.

### Spec
- A harness wires tools, hook-only handlers and hooks; the log is the only state; every model request
  is a function of the harness and the log (§0, §9). Seven events, seven decisions, five built-ins
  (`core_called_since`, `core_last_result`, `core_count`, `core_deny`, `core_context`) that pass only on
  results the model had seen (§4–§6). `core_spawn` runs a child harness the model writes, never with
  more than its parent (§10). Interrupts and live reload at step boundaries (§11, §12.3).
- Values in RFC 8785 canonical form, numbers as doubles (§1). Hook decisions reach the model in one
  fixed wrapper (§9.2, §9.3). The provider-neutral request is fixed, so `expected.requests.jsonl`
  tests exactly what a model sees (§9, §14).

### Engines and hosts
- TypeScript (`engines/ts`, about 900 lines) and Python (`engines/py`, about 1,150; its YAML 1.2 reader and
  regex translation make the difference) engines, each with an OpenAI-compatible adapter. Conformance: 46 recorded fixtures, 114 harness examples, value, log and
  adapter vectors; both engines reproduce them byte for byte, and so does the TS engine in a browser.
- Hosts: `python -m fausth run <harness> --deployment <file>` (script, recorded and model bindings,
  python-chess tools) and `hosts/web`, one HTML page with chess.js tools. The spec's §2 chess harness
  played live on both (KIT gateway, OpenRouter).

### Review fixes (before the release)
- Limits are checked with `≥`; with `=`, a live reload that lowered a limit below what was used let the
  run go on unbounded. A reload's `max_steps` applies at once.
- `host_end` is reachable: a host ends the run by raising `HostEnd`; both hosts do so when the harness's
  `timeout_ms` has passed, and a recording asks for it with `{end: true}`. A child's `host_end` ends the
  whole run.
- Malformed user messages and `reasoning_opaque` are infrastructure failures instead of crashes; a harness
  without a canonical form is invalid for every caller; the command line reports unreadable files.
- Seven fixtures for these cases, including a `pre_tool` hook that modifies a `core_spawn` call.

### Retired
- Spec v0.1–v0.3 and the v0.3 documents moved to `docs/archive/`. The v0.3 engines, fixtures, schemas,
  scripts, examples, worlds and case studies are removed; they stay reachable through the
  `v0.4.0-alpha` tag. No compatibility layer.

## 0.4.0-alpha — 2026-10-14 (audit release)

Every finding of the 2026-10-12 audit fixed. Details: `AUDIT-STATUS.md`, `case-studies/CLAIMS-STATUS.md`,
release note `docs/archive/releases/RELEASE-v0.4.0-alpha.md`.

### Contract (spec)
- `docs/spec-v0.3.md` is normative (D1–D16). The validator accepts spec ids v0.1–v0.3 for the one executable IR and
  closes the schema at every level, so a typo can no longer silently drop a rule. Every emitted reason code is specified.
- D8: only executed-and-verified calls count as success. A verify failure discards the call's state transition.
- D6: spawn is denied unless `spawn.allow: true`. Children are charged to the parent.
- D9: checkpoint authority is checked at authorize, and only declared keys are writable.
- D10: recovery goes through the governed path.
- D11: no harness names in the engines. Tools declare `effects` instead.
- D14: the user cell is a host user channel (`channel: user`; recorded / simulator / human); never self-answered.
- Goldens re-derived from the spec, and 29 new `v03-*` fixtures (87 total).

### Engines
- TS: build and `tsc` clean. `bin` runs the current sources. Schemas are cached. Overlays may only narrow.
  Metrics are honest, and boolean CLI flags work.
- Python: a line-by-line port of the v0.3 runtime (`engines/py/fausth/engine.py`). YAML 1.2, standard JSON
  Schema, code-point canonical JSON. Replay is 87/87 byte-identical to TS, and `parity.mjs` + IR fuzz are green.

### Trust boundary
- Signer trust store (`--trusted-keys`, `--require-trusted`) with exit codes 0/1/2/3. Bundle sources are re-resolved
  against the embedded IR.
- Env allowlists for MCP/module children, with cleanup. Bundle-shipped commands need explicit allowance.
- Scopes, protected paths and symlinks are checked on normalized and real paths. All checks run before writes.
- Typed transport errors (infra vs `request_rejected`). Per-call completion ids are recorded (cache-duplicate detection).
- Bundles carry `user.answers.jsonl` (recorded user answers).

### Case studies and scripts
- τ-bench retail world ported faithfully. Safe `calculate` (no `Function()`). The hidden instruction goes only to a
  user simulator. Seeds are deduplicated (−8.5M lines).
- SWE grader follows upstream SWE-bench grading in per-task environments, validated on 25/25 tasks.
  The old Track S "0%" is retracted as an invalid measurement.
- Runner:
  - workspaces contain only the seed;
  - no gold data in prompts or host decisions;
  - pass@1 everywhere, with paired statistics (clustered bootstrap, McNemar);
  - full provenance, and no stale-artifact re-scoring.
- CI runs script tests, recorded matrices, release and evidence checks as independent jobs.

### Models
- KIT defaults: `kit.glm-5.3-flash`, plus `kit.deepseek-v4-flash`. Retired ids fail fast.
  Note: the gateway caches glm responses by request body.

## Unreleased

### Docs hygiene

- Human map: [`docs/README.md`](docs/README.md); examples index; evidence-pack validator (`pnpm evidence:check`).
- Point-in-time `RELEASE-v0.*.md` and superseded `spec-v0.2-draft.md` moved to [`docs/archive/`](docs/archive/).
- CasaOS deploy + in-repo Lab UI removed (live in `/home/mark/fausth-lab`). `live/cache/` and `live/archive/` gitignored.
- Chess extracted to sibling project `/home/mark/chess-harness` (Fausth consumer). Not part of this runtime.

### Mutable cells, module connectors, overlays (M16–M18)

### Added

- Mutable-cell self-editing: `mutable: [skills|memory|instincts]`, `harness.propose_skills_patch`, `harness.decline_skills_patch`, unified `harness.reflect_skills`, `require_prior_any_of`, `rebalance` stage, `fausth select`.
- Track A fixtures: `cb-harness-patch-skills-ok`, `cb-harness-patch-security-denied`, `cb-harness-patch-memory-cautious`, `cb-decline-skills-ok`, `cb-reflect-before-yield-denied`.
- Example: [`examples/mutable-skills/`](examples/mutable-skills/); coding fork [`examples/coding-mutable-skills/`](examples/coding-mutable-skills/) (research/plan baseline-like; implementation reflect-after-tests; host auto-decline).
- Case study: [`case-studies/mutable-cells/`](case-studies/mutable-cells/) (host: `--manifest`); mid-v3 parity Δ = 0 on task_success.
- `kind: module` connectors: offline resolve via `fausth-module-manifest/v0.1` (subprocess execution model; no in-process JS/WASM). Example: [`examples/primitives/module-connectors/`](examples/primitives/module-connectors/).
- Model-adaptive overlays (`overlays` / `resolveOverlay`) — narrow-only tools/limits.
- Docs: [`docs/production-isolation.md`](docs/production-isolation.md) (deferred scope); PROTOCOL P2 expansion section.

### Notes

- Skills patches may only change tool `description` (v0.1 IR). Security/checkpoints remain immutable.
- README still excludes production isolation, universal live completion, and safety beyond case-study bounds.

## 0.3.0-alpha — Output verifies, memory TTL, audit, budgets (M12–M15)

### Added

- Output-surface verifies (`kind: output`) with `verify_output_failed` — predicates on `message.contains_code_fence` / content (Track A).
- Memory provenance map + `invalidate_after.ttl_steps` time-based staleness (mutation `action` rules unchanged).
- `fausth audit` / `fausth-py audit` — deny-log sensor (capability_missing, structured failures, near-misses, output/TTL/budget counters).
- `intervention_budget` + declarative `triggers`; engine emits `budget_exceeded` record events for `window: run`. Host demo: `scripts/intervention-host.mjs`.
- Spec draft / schema: [`docs/spec-v0.3-draft.md`](docs/spec-v0.3-draft.md), [`schema/counterbalance-contract.v0.3.json`](schema/counterbalance-contract.v0.3.json).
- Theory hub drafts: [`docs/notion-hub/`](docs/notion-hub/) (control timing, deny-as-sensor); design doc [`docs/self-improving-harnesses.md`](docs/self-improving-harnesses.md) (mutable cells — implemented in Unreleased/M16).
- Fixtures: `cb-chat-*`, `cb-stale-after-ttl`, `cb-memory-provenance-status`, `cb-budget-exceeded`.

### Notes

- Normative promotion of v0.3 sections rides on Track A fixtures; v0.1/v0.2 goldens remain immutable.
- Unsigned coding `v0.1` pack size pin remains **15411** bytes.
- Mutable-cell self-editing was design-only at the `0.3.0-alpha` cut; see Unreleased.
## 0.2.0-alpha — Normative structured denies (contract v0.2)

### Added

- Normative [`docs/spec-v0.2.md`](docs/spec-v0.2.md) and [`schema/counterbalance-contract.v0.2.json`](schema/counterbalance-contract.v0.2.json).
- Structured deny signal `failure` on Counterbalance denies (`predicate` / `missing_prior_tools` / `checkpoint_key`), with optional checkpoint-derived `unblock`.
- `fs.list` read-only discovery tool; instructive shell allowlist errors.
- Case-study scoring: `discovery_failure`, `obsolete_surface_call`, floor/ceiling headline deltas.
- CLI contract-loop teaching on by default for live coding runs.

### Removed

- In-engine **modes** (`counterbalance.modes`, `mode.enter`, `mode_denied`, orientation `available_modes`).
  Capability limits come only from each harness YAML's tool list. Phased work uses separate
  subagent dirs; host code owns launch order.
- Fixture `cb-write-in-research-mode-denied` → `cb-write-not-provisioned` (`capability_missing`).
- Ad-hoc free-text `hint` on deny events (hosts may still render prose from `failure` for live models).

### Notes

- Normative contract is now **`counterbalance-contract/v0.2`**. v0.1 remains for pre-CB goldens.
- Unsigned coding `v0.1` pack size pin: **15411** bytes.
- Post-cut live baseline gate documented in [`docs/case-studies/PROTOCOL.md`](docs/case-studies/PROTOCOL.md) as `v0.4.0-baseline` (not run in this cut).

## 0.1.3-alpha — Portable connectors, signatures, MCP (M10–M11)

### Added

- Connector manifest + resolved harness IR (`fausth resolve`, `pnpm ci:resolve`).
- Portable resolved bundles: `fausth-harness-bundle/v0.2` (connectors) and `v0.3` (MCP descriptors).
- Optional Ed25519 detached bundle signatures (`fausth pack --sign-key`, `fausth verify`).
- MCP connectors (`kind: mcp`) with offline resolve and host transports `recorded` / `stdio`.
- Live proofs: `scripts/live-mcp-stdio.mjs` (process) and `scripts/live-mcp-model.mjs` (KIT/OpenRouter + MCP).
- Example harness: [`examples/primitives/mcp-connectors/`](examples/primitives/mcp-connectors/).
- Opt-in `limits.continue_after_deny` (default remains terminal deny for Track A goldens).
- Coding case-study live protocol v0.2: held-out grader, single-mode permissive control,
  outcome-based scorer, KIT 80-attempt matrix (`live-kit-v2`).

### Notes

- Legacy coding packs without connectors remain **byte-identical** `v0.1` (17022 bytes unsigned).
- `kind: module` is schema-recognized but fails closed until a later milestone.
- Normative contract remains **`counterbalance-contract/v0.1`**.
- Recorded case-study traces are plumbing regression only; live results are in
  [`examples/coding-counterbalance/VERIFICATION.md`](examples/coding-counterbalance/VERIFICATION.md).

## 0.1.2-alpha — Usable local coding harness (M8)

### Added

- Disposable-worktree-only local adapter (`local.fs_*`, `local.shell`, interactive and `*_auto` checkpoints).
- Path/scope enforcement (`sandbox-path`) rejecting primary checkout, traversal, `.git`, and escaping symlinks/junctions.
- Explicit `deployment.local-*.yml` for coding-counterbalance (never auto-selected by `test` / replay).
- Harness bundle schema `fausth-harness-bundle/v0.1`, safe unpack, and bundle-aware `validate` / `test` / `inspect` / `run`.
- `fausth unpack` (TS + Python) and TS↔Python byte-identical pack (`scripts/bundle-roundtrip.mjs`).
- `fausth run --workspace/--prompt/--task-file/--report/--expect-complete`.
- Track B report fields: `completion_reached`, `e2e_pass_rate` (separate from deny catch rate).
- Disposable worktree bootstrap/cleanup and recorded local e2e (`pnpm ci:local-e2e`).
- Authoring guide: [`docs/authoring.md`](docs/authoring.md).

### Notes

- Normative contract remains **`counterbalance-contract/v0.1`**. Bundle format is `v0.1`. Spec `v0.2` is still a non-normative draft.
- Real KIT/OpenRouter coding e2e in a disposable worktree is nightly/manual and secrets-gated.

## 0.1.1 — Baseline (M0–M7 + polish)

- Dual-runtime Track A conformance, Counterbalance bridge, support-bot world, binding registry, multi-host smoke, live Track B, nested spawn, packaging CLI.
- See [`docs/BASELINE-v0.1.md`](docs/BASELINE-v0.1.md) and tag `v0.1.1-baseline`.
