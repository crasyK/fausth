# Conformance (spec v0.7 §14, release 0.7.7)

Both engines must reproduce every expected file here byte for byte.

| Path | What |
|---|---|
| `values.json` | §1 vectors: canonical form, hash, excerpt; §9.4 vectors: the argument text in its three re-serialising forms, `model_order` (`argument_text`), `sorted_ascii` and `python_dumps` (written by CPython), compact and indented (`as_sent` is the model's text itself; its fixtures show it) |
| `host-values.json` | §2.1 vectors: a harness filled with the host's values (placeholders, slots, paragraph and line blocks, `${else}`, `${if !NAME}`, `${NAME:json}`, `$${`, live texts left as written, hooks' `with` strings checked but not filled), or a load error |
| `includes/` | §2's `$include`: `main.yaml` resolves to `main.yaml.expected`; a cycle and a missing file fail |
| `harnesses/valid/`, `harnesses/invalid/` | §2–§3, §5.1, §6, §8.2: harnesses both engines accept (with the expected canonical JSON in `*.expected`) or reject |
| `log.json` | §7 log lines and the §5.3 view |
| `bounds.json` | §5.5 vectors: a `tokens` count's bounds (numbers, `{window, less}`, lists of them) against the host's answer, with and without a window, and whether the condition holds |
| `history.json` | §13.1 vectors: a launched run's history, the caller's `context` selected by a handler's `history` (`last`, `reasoning`, `strip`, `open_result`, `ack`) |
| `openai.json` | not the engines: the Chat Completions adapters (§9, §13), request and answer mappings |
| `fixtures/<name>/` | recorded runs: `harness.json`, `model.jsonl`, `tools.jsonl`, optional `user.jsonl` / `interrupts.jsonl` / `reloads.jsonl` / `host_values.json` / `host_values.jsonl` / `detached.jsonl` / `host_text.jsonl` / `tokens.jsonl` / `history.json` / `session.json`, and the expected `expected.log.jsonl` and `expected.requests.jsonl` |

Every harness here declares `spec: harness/0.7.8`: a 0.7.8 engine runs no other version (spec, Versions;
`harnesses/invalid/v078-spec-0.7.7.yaml` is a 0.7.7 file it rejects, `v077-spec-0.7.6.yaml` a 0.7.6 one,
`v076-spec-0.7.5.yaml` a 0.7.5 one,
`v075-spec-0.7.4.yaml` a 0.7.4 one,
`v074-spec-0.7.3.yaml` a 0.7.3 one, `v073-spec-0.7.2.yaml` a 0.7.2 one and `v072-spec-0.7.yaml` a 0.7.0 one). When
0.7.8 dropped 0.7.7's files, every fixture was moved to `harness/0.7.8`; their expected files changed only in
`harness_hash` (and the spec value inside child harnesses), and `invalid/v074-core-end-on-stop.yaml` became
`v074-core-end-on-user-prompt.yaml` (0.7.8 allows `end` on `stop`). When 0.7.7 dropped 0.7.6's files, every fixture
was moved to `harness/0.7.7`; their expected files changed only in
`harness_hash` (and the spec value inside child harnesses). When 0.7.6 dropped 0.7.5's files, every fixture was moved to `harness/0.7.6`; their expected files changed only in
`harness_hash` (and the spec value inside child harnesses). When 0.7.5 dropped 0.7.4's files, every fixture was moved
to `harness/0.7.5`; their expected files changed only in `harness_hash` (and the spec value inside
child harnesses): no fixture had a `pre_request` hook after a `replace_context` in the same chain. When 0.7.4 dropped 0.7.3's files, every fixture was moved to `harness/0.7.4`; their
expected files changed only in `harness_hash` (and the spec value inside child harnesses). When 0.7.3
dropped 0.7.2's files, every fixture was moved to `harness/0.7.3`; their expected files changed in `harness_hash` (and
the spec value inside child harnesses), in `"ok": false` on every failed tool message of the requests (§9), and in
three places that 0.7.3 changes: `v07-argument-text-as-sent`'s malformed call now goes back as the model's text
(`args_text`), `tool-schema-draft07.yaml` is now valid (`harnesses/valid/v073-tool-schema-draft07.yaml`; a draft-04
`$schema` is the invalid case), and `v072-replace-context-messages`' bad item (formerly a `system` role, now allowed)
is a `tool` role. When 0.7.2 dropped 0.7.0's files, every fixture was moved to `harness/0.7.2`; their expected files
changed only in `harness_hash` (and the spec value inside child harnesses), as when 0.7 dropped 0.6's. The fixtures written for 0.5 were converted when 0.6
dropped 0.5's files; their expected files changed
only where 0.6 differs (the hash, tool order, `args_text`), and `hook-context-rejects-reasoning`
(formerly `hook-context-without-reasoning`) now shows a `pre_request` handler written for 0.5, whose
input schema rejects the reasoning 0.6 puts in `context`, failing. The `v06-*` fixtures cover what 0.6
added: tool order and the hash that sees it, provider call ids, the argument text, the engine's texts,
`replace_context` with `keep` and `wrap`, and the `pre_request` hook input's reasoning and `usage`.
`v06-stop-context` gives a `stop` hook the same `context` and `usage`, after the reply without tool calls
and an earlier `add_context` in its chain; its handler's `input` schema holds the expected values, so a
wrong input fails the hook. That hook hands a title harness to a binding that launches it (§13.1, Appendix
A.7), and `v06-stop-title-run` is the launched run: its own log, its tool-free request. The engines' launch
tests (`test_launch.py`, `launch.test.ts`) run the two together with the binding live and get both
fixtures' expected files.
`v06-argument-text-sorted-ascii` runs the second form of the argument text (§9.4) over the edge cases
that tell Python's writer from ECMAScript's (member order by code point, escapes, integers and floats,
repeated names, a call without `raw`, `{args}` and `{args_indented}`); `v06-argument-text-reload`
switches forms in a reload, and the call logged before keeps its text; `infra-model-raw-mismatch` gives a
`raw` that isn't the call's arguments.

The `v07-*` fixtures cover what 0.7 added. `v07-post-response-modify`: a `post_response` `modify` renames,
reorders and drops calls (the next hook's `reply` and a `post_tool` hook's view, checked by `input` schemas, see the
modified calls), modify decisions that name a call the reply doesn't have or one twice fail, and a reply whose calls
are all removed ends the turn. `v07-post-response-retry`: mini-swe-agent's unwrapped format error (a message of its
own after the request's user message), OpenCode's continuation with `keep_reply`, pi's compact-and-retry with a
`replace_context` that keeps two messages, wrapped texts excerpted and unwrapped ones whole. `v07-post-response-end`:
a failed response (`failure`) compacted and asked again, then `end` and `harness_end`;
`v07-post-response-failure`: a failed response no hook answers ends with `infra_failure`. `v07-post-tool-end`: a
`post_tool` `end` after the second of three calls; `v07-child-harness-end`: a child that ends so returns its result.
`v07-pre-check`: repairs with `shown: model` and `shown: modified` (with and without `args_text`), a repair that
still fails the schema (the texts show the repaired arguments), a malformed text no hook repairs, failing modify
decisions, and the view and the next hook's `call` with the repaired arguments; `v07-pre-check-sorted-ascii`: the
repaired text in Hermes's form. `v07-argument-text-as-sent`: the model's text kept byte for byte, a call without
`raw`, `{args}` and `{args_indented}`. `v07-user-prompt-replace`: mini-swe-agent's template as the admitted
message (whole, past `max_hook_text`), seen by the next hook, then a denied message and a plain one.

The `v072-*` fixtures cover what 0.7.2 added. `v072-add-context-unwrapped`: `wrap: false` on `add_context` of
`user_prompt` (after the user's message, between wrapped contexts that merge into it and the next one, which
can't), `pre_request` and `stop`, and on `continue`, each a user message of its own and logged whole past
`max_hook_text` while a wrapped text is excerpted; `wrap` of the wrong type, `message` on `pre_request` and `wrap` on
`post_tool` fail. `v072-context-messages`: `session_start` context messages (`system` ones without a group, a
`developer` group of two texts from a built-in and a handler, `user` ones with and without a group) before the task,
never merged with it, a plain `session_start` text still in the system prompt; a `pre_request` handler whose `input`
schema needs `system` and `tools`; a `replace_context` (`text`, `keep`) that leaves them in front; a reload whose
`session_start` replaces them. `v072-replace-context-messages`: a `messages` list (a kept user message, a new user and
a new assistant message, the in-flight call and its result kept) with `system`; nine malformed lists and members that
fail; a `retry` whose `replace_context` is a list. `v072-with-host-values`: `${NAME}` in hooks' `with` strings filled
when the hooks fire from `host_values.json` (a line block left out, `$${`, a handler's `input` schema that sees the
filled top-level string and the unfilled list and object), the prompt left as filled at load;
`v072-with-host-values-missing`: a value the host doesn't have ends the run with `infra_failure`. The engines' own
tests (`fire-values.test.ts`, `test_fire_values.py`, `tests/fire_values.rs`) show values that change between
firings, which one `host_values.json` can't.

The `v073-*` fixtures cover what 0.7.3 added, one or two per candidate of the review. `v073-check-arguments`:
`check_arguments` `none` (the file's), `required` (types pass, a missing member and a non-object fail) and `schema`;
a `pre_check` `reject` that ends the chain, one with a member too many that fails (skipped), one for a text that isn't
JSON; a text no hook answers. `v073-detached`: a tool with `deliver: next_turn` whose result is the next turn (and,
once the user has none, the run waits for the last one) and a handler with `deliver: pending` whose result is in the
view, as a `pre_request` handler's `input` schema checks (failing, skipped, until it is there);
`v073-detached-malformed`: a result for a tool that isn't detached ends the run. `v073-request-params`: the file's
`request`, a `retry`'s sticky `max_tokens`, a `continue`'s `tool_choice` and `tools` for one request, and three
decisions whose parameters fail. `v073-argument-text-python-dumps` (Python's member order, numbers and escapes, a call
without `raw`, an empty `raw`, `{args}` and `{args_indented}`) and `v073-argument-text-as-sent-malformed` (a text that
isn't JSON and an empty one sent back as they came). `v073-placement`: a `session_start` group that leads the task's
message (each text a part), `join: parts` and `join: "\n"` on `user_prompt`, a `retry` text as a `system` message, a
`developer` message from `pre_request`, a `join` with nothing to join, a `continue` as `developer`, and a `messages`
list with a leading summary, a joining text, a developer and an assistant message; two placements that fail.
`v073-pre-request-end`. `v073-context-move`: a group moved after a summary by a `{context}` item, the others left in
front; two lists that name no group in front or one twice. `v073-refresh-values`: a live prompt, a live tool
description and `offered`, a refreshed context message, `values` entries when the values change
(`host_values.jsonl`); `v073-refresh-values-missing`. `v073-rewrite`: a persistent and a transient rewrite, four that
fail, a hook after them. `v073-transient`: a recovery prompt for one request, an unknown-tool step and a push-back
(with its reply) that leave once a real call has run, a `messages` pair for one request, two that fail;
`v073-transient-retry`: a `retry`'s list that keeps a transient message of the request the reply answered.
`v073-host-text`: `{host}` from `host_text.jsonl`, `{tool:json}`, `{reasons:json}`, `{args:json}`, a host's whole
`parse_error`, `${TASK:json}` in a hook's `with`. `v073-aliases` (aliases, `name_match: normalized`, a hidden tool
that runs, hooks and the view under the resolved id, the request showing it) and `v073-aliases-shown-model`.
`v073-parallel` (results and a deny in the order they finished, unknown tools first), `v073-post-tool-context`
(`context` and `reply` on `post_tool`, checked by an `input` schema), `v073-max-context-text`, `v073-attempts`. The
harness files `valid/v073-features.yaml` (every new file member) and `invalid/v073-*` (24) check the structure.

The `v074-*` fixtures cover what 0.7.4 added (§5.5, §5.6, §6, §13.1). `v074-when-counts`: reminders on a schedule
(`steps` since `@fired`, `calls` since `@reply` with `steps` since a tool or `@fired`), a `stop` context once per turn
(`fired` since `@turn`, `max: 0`), a handler gated by `failed_calls` since `@turn` (tools.jsonl answers it only when it
runs), conditions that never hold together (no entry), and a limit of the harness's own (`replies`, `core_end`; a
reasoning-only reply isn't one). `v074-loop-guard`: repeat guards over `calls`, a nudge (`same: call` and `same:
result`, since `@fired`), a `pre_tool` deny that counts the call being checked, and a `post_response` end that counts
the reply's calls before they run. `v074-mistakes`: `steps` streaks, all calls failed (a reply without calls breaks no
streak) and all malformed. `v074-end-marker` (`matches` on a string result and on a result's canonical JSON, twice in a
row; the reply's later call doesn't run) and `v074-end-submit` (a completion tool that ends the run once it succeeds).
`v074-compaction`: the trigger by the host's count (`tokens.jsonl`), the `cut` by tokens at a turn and by messages at a
user message on `post_response` (the handlers' `input` schemas hold the expected `cut` and `tokens`), a `messages`
count, and a hook whose other condition fails, so the host is never asked. `v074-tokens-missing` and
`v074-tokens-per-message`: a count the host can't give, or without a count for each message, is an infrastructure
failure. `v074-history`: a launched run that starts from `history.json` (its `history` entry, the messages first in its
requests, each of its own, counted by `messages` but not by `calls`); `v074-history-malformed`. `v074-window`: bounds
relative to the model's window that the host gives with its count (`{window, less}`: a count without a window, or with
`0`, doesn't hold), and a `cut` on `stop`. The harness files
`valid/v074-features.yaml` and `invalid/v074-*` (23, with the 0.7.3 file) check the structure; `history.json` holds the selection's vectors,
which the engines' launch tests also run live.

The `v075-*` fixtures cover what 0.7.5 added (§5.2, §5.5). `v075-bound-lists`: `tokens` counts whose `min` or `max`
is a list of bounds (the smaller of a number and a window bound, the larger of two, window bounds only), with and
without the host's window and with `0`. `v075-chain-after-replace`: a `pre_request` chain that goes on after a
`replace_context` (`keep`): a later handler whose `input` schema holds the replaced context adds a message after it, a
second `replace_context` (`messages`) indexes that context, and a hook after it whose `when` marks the replacement
(`@compaction`) still runs. `v075-chain-end`: an `end` after a `replace_context` ends the run before the request, and
the hook after it doesn't run. `bounds.json` holds the bounds' vectors, which each engine's tests run
(`test_bounds.py`, `bounds.test.ts`, `tests/bounds.rs`). The harness files `valid/v075-features.yaml` and
`invalid/v075-*` (5, with the 0.7.4 file: an empty list, a list on `steps`, an item that is no bound, a fractional
`less`) check the structure.

The `v076-*` fixtures cover what 0.7.6 added. `v076-request-sampling`: `temperature`, `top_p` and `n` in the file's
`request` and on a `retry` (once, then `sticky`). `v076-response-format`: `response_format` in the request, and a
retry's own; what a `post_response` handler reads (`reply.output`, `invalid_output`) isn't in a replay's files, so each
engine's tests check it (`test_engine.py`, `engine.test.ts`, `tests/engine.rs`). `v076-wrap-results`: a `pre_tool`
`deny` and a `post_tool` `replace` with `wrap: false` (the text is the tool message), beside wrapped ones.
`v076-changed`: `when: {changed: ...}` over four turns of host values (`host_values.jsonl`): a note `lead` in front of
the user's message when its `key` changed (the first turn, then a new task, then the first task again, not on a clock
change alone), an owner context `before` the user's message as a message of its own when its text changed, and a hook
with `of` that never fires because the hook it names just said the same text. `v076-start-request`: `start: request`,
the first request without a user message. `v076-assistant-context`: an empty prompt and an assistant context message
after a user one. `v076-core-replace`: the user's message replaced, whole. `v076-python-dumps-unicode`: the argument
text `{form: python_dumps, ascii: false}`. `v076-max-per-reply`: calls beyond a tool's `max_per_reply` answered with
`over_reply_limit` (no hooks), after an unknown tool's answer. `v076-cached`: the response extra `cached`, logged.
`values.json` gains `python_dumps_unicode`, `openai.json` gains `params_076` (no system message for an empty prompt,
an assistant context message, the sampling parameters, `response_format` as Chat Completions' `json_schema`), and
`host-values.json` a case for `${NAME:keep}`. The harness files `valid/v076-features.yaml` and `invalid/v076-*` (17,
with the 0.7.5 file) check the structure.

The `v077-*` fixtures cover what 0.7.7 added. `v077-session-linked`: a run with a session (`session.json`, §13.3) and
no `session` in its file, `run_start` logging `{id, position}` and nothing else changing. `v077-session-history`: the
file's `session.history` (`last: 2`, `strip`) taking two of three earlier runs as the run's `history` entry, the
stripped aside gone and an empty answer kept, a `pre_request` `replace_context` keeping them by index before a fresh
question. `v077-carry`: a session's `carry` logged in `run_start`, filled as `${CARRY}` in an unwrapped `user_prompt`
context, and a `stop` handler's `carry` in its hook entry and `run_end`. `v077-post-response-call`: host-run calls of
an `offered: false` tool on a `retry` (one) and an `end` (two, one failing, one of a tool with `check_arguments: none` and array input), not rendered,
with `pre_request` building each page from the view. `v077-post-response-call-render`: an `allow` with `render: true`
under `argument_text: python_dumps` (the call's `args_text` logged and sent), the host's call joining the reply after
its own call and its tool message after the reply's, in log order. `v077-reply-check-lenient`: `reply_check` in the file (`lenient: true` with a schema), a
`retry`'s once (a repair list), the file's again, then a `sticky` one; the replies (a fenced block, Python literals,
trailing prose) aren't read in a replay's files, so `lenient.json` holds the reading's vectors (31: each repair, the
fence forms, prose after each kind of value, the order of candidates, `output_text` with key order and non-ASCII) and
each engine's tests check what a handler reads (`test_v077.py`, `v077.test.ts`, `tests/v077.rs`). `session.json`
holds §13.3's selection vectors (6). The harness files `valid/v077-features.yaml` and `invalid/v077-*` (11, with the
0.7.6 file) check the structure.

The `v078-*` fixtures cover what 0.7.8 added. `v078-defer-hook`: a `pre_tool` `core_defer` (its `text` for the host,
in the hook entry only) on the second of two calls: the first runs, the deferred one gets no `tool_result` and no
`post_tool`, and the run ends `deferred` with its id. `v078-defer-binding`: a binding that answers `{deferred: true}`
(`tools.jsonl` `{id, deferred: true}`). `v078-defer-two-parallel`: two deferred calls in one reply under
`tool_concurrency: parallel`, one by a handler's `defer`, one by its binding, a third call running between them;
`run_end.deferred` lists them in call order. `v078-resume-approve`: a session's `resume` (`session.json`, §13.3) with
the conversation a deferring run handed over: the `resume` entry in place of `history` (the file's `session.history`
adds nothing), the approved call's `tool_result` without hooks, a turn without a user message, then the next user
message. `v078-resume-deny-expire`: a denial (`error` is its text, under `texts.tool_error`) and an expiry
(`deferred_expired`) answered in call order, not in the answers' order. `v078-resume-compact`: a resumed run whose
`pre_request` `replace_context` (`keep: 3`) compacts the handed-over conversation before its first request.
`v078-launch-tool`: tools with `launch` (§13.1): one run with `task` a path, a fan-out `collect`ed (`max_concurrent`
in the request, an item that isn't a string as canonical JSON), a fan-out judged by a launched judge (its task the
answers' canonical JSON), and a fan-out over no items (no run, `[]`); `tools.jsonl` holds one line per launched run.
`v078-launch-parallel`: a launched fan-out among plain calls under `tool_concurrency: parallel`, its runs' lines
interleaved with the other call's, finishing at its last. `v078-launch-votes`: handlers with `launch` on `pre_tool`:
`all_allow` failing on one deny (the first non-allow in item order is the decision), `{quorum: 2}` holding, a single
run's `modify`, `majority` holding and failing, `any_allow` holding. `v078-end-result`: a `stop` handler with
`launch` and `history` whose run's answer is `{decision: end, result}`: `end` on `stop`, the `result` in the hook
entry and in `run_end`. `v078-tool-order-activation`: `tool_order: activation`, two tools whose `offered`
turns non-empty at one `values` entry appended after the others in the order of their texts (the host's counter:
`pay` `1` before `fetch` `2`, against member order), and the member order back at the next turn. Each engine's
tests check the failures a fixture can't show (`test_v078.py`, `v078.test.ts`, `tests/v078.rs`). The harness files
`valid/v078-features.yaml` and `invalid/v078-*` (16, with the 0.7.7 file) check the structure.

Replay a fixture and compare (`--write` rewrites the expected files):

```bash
pnpm -C engines/ts exec node --import tsx src/cli.ts replay ../../conformance/fixtures/*/
python -m fausth replay conformance/fixtures/*/
```

A new fixture is written from the spec first: its expected files must follow from the spec text,
and both engines must then produce them.
