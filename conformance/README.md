# Conformance (spec v0.7 §14, release 0.7.2)

Both engines must reproduce every expected file here byte for byte.

| Path | What |
|---|---|
| `values.json` | §1 vectors: canonical form, hash, excerpt; §9.4 vectors: the argument text in its two re-serialising forms, `model_order` (`argument_text`) and `sorted_ascii`, compact and indented (`as_sent` is the model's text itself; its fixture shows it) |
| `host-values.json` | §2.1 vectors: a harness filled with the host's values (placeholders, slots, paragraph and line blocks, `$${`, hooks' `with` strings checked but not filled), or a load error |
| `harnesses/valid/`, `harnesses/invalid/` | §2–§3, §5.1, §6, §8.2: harnesses both engines accept (with the expected canonical JSON in `*.expected`) or reject |
| `log.json` | §7 log lines and the §5.3 view |
| `chess-tools.json` | not the engines: the chess tools both hosts bind (`fausth.chess_tools`, `hosts/web/src/chess-tools.ts`), as python-chess results that chess.js must reproduce; written by `engines/py/tests/test_chess_tools.py` with `FAUSTH_WRITE_VECTORS=1` |
| `openai.json` | not the engines: the Chat Completions adapters (§9, §13), request and answer mappings |
| `fixtures/<name>/` | recorded runs: `harness.json`, `model.jsonl`, `tools.jsonl`, optional `user.jsonl` / `interrupts.jsonl` / `reloads.jsonl` / `host_values.json`, and the expected `expected.log.jsonl` and `expected.requests.jsonl` |

Every harness here declares `spec: harness/0.7.2`: a 0.7.2 engine runs no other version (spec, Versions;
`harnesses/invalid/v072-spec-0.7.yaml` is a 0.7.0 file it rejects). When 0.7.2 dropped 0.7.0's files, every fixture
was moved to `harness/0.7.2`; their expected files changed only in `harness_hash` (and the spec value inside child
harnesses), as when 0.7 dropped 0.6's. The fixtures written for 0.5 were converted when 0.6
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

Replay a fixture and compare (`--write` rewrites the expected files):

```bash
pnpm -C engines/ts exec node --import tsx src/cli.ts replay ../../conformance/fixtures/*/
python -m fausth replay conformance/fixtures/*/
```

A new fixture is written from the spec first: its expected files must follow from the spec text,
and both engines must then produce them.
