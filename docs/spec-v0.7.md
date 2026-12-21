# Harness Spec v0.7 (0.7.8)

**Status:** Normative, 2026-12-11. Release 0.7.8 implements it: the TypeScript, Python and Rust engines in this
repository produce byte-identical logs and requests for every fixture in `conformance/`. 0.7.x is one spec line: this
document is changed in place, and each release that changes it names its changes below and bumps the file version
(`spec: harness/0.7.8`).

**Changes in 0.7.8.6** (the user's request of 2026-12-21; files stay `harness/0.7.8`):
- **tool names the providers take** (§15): a call the model named outside `^[a-zA-Z0-9_-]{1,64}$` (a path, markup,
  its own thoughts) goes back to the provider as `invalid-tool`, with its id and its result unchanged; the log keeps
  the model's name. Before, a provider refused every later request for it (a 400) and the run ended with
  `infra_failure`. pi and Claude Code both.
- **Claude Code** (§15): a step that failed (Claude Code gives no reply, after its own retries) is the response's
  `failure`; before, it reached the engine as an empty reply and the run could end with `stop`.

**Changes in 0.7.8.5** (the user's request of 2026-12-21; files stay `harness/0.7.8`):
- **pi** (§15): a failed model request (a reset connection, a 503, a body timeout) is pi's to retry first, by pi's own
  rule and retry settings, as for a binding (§5.4); only a failure pi gives up on reaches the engine. The log shows
  no retried attempt.

**Changes in 0.7.8.4** (the user's hotfix request of 2026-12-20; files stay `harness/0.7.8`):
- **pi** (§15): a reply's thinking signature is the response's `reasoning_opaque` as `{provider: "pi", data}` (§14),
  and goes back with its turn; before, a thinking model's first reply ended the run with `infra_failure`.

**Changes in 0.7.8.3** (the user's word of 2026-12-20; files stay `harness/0.7.8`):
- **hosted runs in every engine** (§15): the Python and Rust engines drive a run from a host's events as the
  TypeScript engine does, each tested on the same 82 fixtures and recording itself as a fixture.

**Changes in 0.7.8.2** (the user's decision of 2026-12-20; files stay `harness/0.7.8`):
- **pi hosts a harness file** (§15): an extension for pi 1.10.0 that sends the engine's request whole, so pi carries
  what Claude Code can't (changes to earlier messages, any `retry`, tool lists that change, `temperature`, `top_p`,
  `max_tokens`);
- **Claude Code** (§15): `reasoning_effort` sets the step's effort; other request parameters and a changed tool list
  end the run with `infra_failure` instead of going unsent.

**Changes in 0.7.8.1** (the user's decisions of 2026-12-20; the file version stays `harness/0.7.8`):
- **hosted runs** (§15): a program that owns its loop (Claude Code, pi) carries a harness file, and the engine decides
  at its events. The engine's run is the authority; a request the host can't send as rendered ends the run with
  `infra_failure`; two binding kinds, `host` and `command`; a hosted run records itself as a fixture that replays to
  its log. Claude Code first (`hosts/claude-code/`), TypeScript engine only.

**Changes in 0.7.8** (the user's decision 45 of 2026-12-11, review 8, from Kabinett, the always-on personal agents:
each bot a harness, one run per wake-up, in a session of runs):
- **deferred calls** (§5.4, §6, §8, §12.2, §13.3): a call that can't be answered now ends the run, and a later run of
  the session resumes the conversation with the call's answer in its place. A `pre_tool` decision `defer` (optional
  `text`, for the host), the built-in `core_defer`, or a binding that answers `{deferred: true}` defers a call; the
  run ends after the reply's calls with `run_end.reason: deferred` and the deferred call ids. The host resumes with
  the session's `resume: {conversation, answers}`: one answer per deferred call, approved (`{call_id, ok: true,
  result}`), denied (`{call_id, ok: false, text}`) or expired (`{call_id, expired: true}`, the text
  `deferred_expired`, §8.2); the engine logs a `resume` entry and the answers as those calls' `tool_result`s, and the
  loop goes on, `pre_request` first, so a resumed run may compact before its first request. Approvals before a send,
  a question to the user, waiting on the world, a long job, a handoff;
- **the launch family** (§3.2, §5.4, §13.1): a tool or handler names the harness its launched run runs, `launch`
  (written `{$include: <file>}`), with `task` (a path into the input); `each` launches one run per item of a list,
  `max_concurrent` caps how many run at once, and `join` reads the runs' answers in item order: `all_allow`,
  `any_allow`, `majority` and `{quorum: n}` decide a hook, `collect` lists them as a tool's result, and `{launch:
  <judge>}` hands them to a judge run whose answer counts. A run's answer is its `end`'s `result` when an `end` ended
  it with one (`end` may now carry `result` and is allowed on `stop`), else its last text. Open Deep Research's
  researcher and its compression, Nod's curators where they fit;
- **`tool_order: activation`** (§2, §9): a tool whose `offered` turns non-empty goes after the tools already offered,
  so the tool list's prefix stays put for a provider's prompt cache; each turn, a reload and a new run start again in
  member order. Nod's tool list;
- **a note on secrets** (§13, non-normative): credentials live in bindings, never in host values, hook texts or tool
  results.

**Also in 0.7.8** (the user's decision 44 of 2026-12-10; no normative change): §2's worked example is a notes
harness (`notes_list`, `notes_read`, `notes_write`, two `core_called_since` hooks, a deployment's bindings) in place of
the game harness the spec carried since v0.4, and the examples of §5.3, §6 and §8.1 use its tools; the game harness,
its tools and the browser host left this repository for Mouseion (Appendix B).

**0.7.7** (2026-12-10) (the user's decision 41 of 2026-12-10, review 7, over Mouseion's specialized round 3: Skyvern,
R&D-Agent, DeerFlow and DB-GPT, with the rows of the earlier rounds they share; it reverses decision 37's sentence
that sessions of runs stay the host's):
- **sessions of runs** (§13.3), in three layers: the host may hand a top-level run its session, `{id, position}`,
  which `run_start` logs (Vanna answers each question in a fresh conversation of one session); a file may take the
  session's earlier runs as the run's first messages, `session: {history: {each, last, strip}}` (§2, §9.3), logged as
  its `history` entry (DB-GPT's earlier question and answer pairs); and a `stop` decision may hand the next run a
  text, `carry`, which that run reads as the standard host value `${CARRY}` (§2.1, §5.4, §7);
- **calls the host runs from a reply:** a `post_response` decision (`allow`, `retry` or `end`) may name `call: {tool,
  input}` or a list of them; the engine logs them in the hook entry with ids it makes, the tools' bindings run them
  without hooks, their results are logged as `tool_result`s and count as calls, and they are not rendered unless the
  decision says `render: true` (§5.4, §7, §8, §9.3); AgentLab's action from the reply's text, Skyvern's actions,
  DB-GPT's ReAct calls and GPT-Researcher's searches;
- **a lenient reply check:** a request parameter `reply_check: {schema, lenient}`, not sent, under which the engine
  reads the reply's text with named repairs (`fence`, `prose`, `literals`, `quotes`, `commas`, or `true` for all) and
  gives the hooks `reply.output` and `reply.output_text`, the value written back in Python's `json.dumps` form (§5.3,
  §9.5, §14); R&D-Agent's JSON parser and Skyvern's repair of an action list.

**0.7.6** (2026-12-10) (the user's decision 37 of 2026-12-10, review 6, over Mouseion's specialized pilot and round 2:
AIDE ML, browser-use, pine, Open Deep Research, Nod, little-coder, Vanna, AgentLab, PR-Agent, Stagehand, STORM,
GPT-Researcher, DR Tulu 2, ChatDev, Prospero; the needs two harnesses share, and the small ones):
- **sampling parameters:** `temperature`, `top_p` and `n` in a `request` object, for the file and on a `retry` or a
  `continue` (§9.5); GPT-Researcher, STORM and ChatDev;
- **structured output:** `request.response_format: {name, schema, strict}`, sent by each adapter in its provider's
  form; the engine reads the reply's text against it and gives the hooks `reply.output` or `reply.invalid_output`
  (§5.3, §9.5, §14); Open Deep Research and Stagehand;
- **a deny or a replacement as the result itself:** `wrap: false` on a `pre_tool` `deny` and a `post_tool` `replace`
  (§5.4, §9.3); little-coder's write guard and DR Tulu 2's budget notices;
- **a context message only when its value changed:** a `when` condition `{changed: <member>}` over a `with` member's
  filled text, and on an unwrapped `user_prompt` `add_context` `lead` (the text leads the user's message) and `before`
  (a message of its own in front of it) (§5.4, §5.5); pine's note and Nod's owner context;
- **small ones:** a run that starts without a user message, `start: request` (§2, §8); an assistant context message
  (§5.4); no system message for an empty system prompt (§9); a built-in `core_replace` (§6); `argument_text: {form:
  python_dumps, ascii: false}` (§9.4); a tool's `max_per_reply` with the text `over_reply_limit` (§3.2, §8, §8.2); a
  slot that keeps its paragraph, `${NAME:keep}` (§2.1); a response served from the harness's own cache, `cached: true`
  (§7, §14); a request an adapter fails on its own deadline (§14); and a sentence that sessions of runs, workflow
  graphs and call pipelines are the host's (§13).

**0.7.5** (2026-12-09) (the user's decision 29 of 2026-12-09, review 5, after Mouseion's compaction proof, in which the
copies' `when` triggers held on the same request as every compaction of six rebuilt harnesses, two forms were
missing):
- **lists of bounds:** a `tokens` count's `min` or `max` may be a non-empty list of bounds, numbers and `{window,
  less}`; `min` holds at the list's smallest bound, `max` at its largest, and a window bound drops out of its list
  when the host gives no window. Codex compacts at the smaller of its configured limit and 90 % of the window, Claude
  Code with its percentage override at the smaller of two window bounds, MiniMax Code at the smaller of its automatic
  and its configured trigger; a bound is compared as a number, without rounding (§5.5);
- **a `pre_request` chain goes on after `replace_context`:** the later hooks run on the replaced context and see it
  in their input and their conditions; a later `replace_context` replaces it again, and an `end` ends the run without
  the request (§5.2). MiniMax Code compacts and then adds the same request's step messages from their own hooks.

**0.7.4** (2026-12-04) (the user's decision 24 of 2026-12-04, after Mouseion's runner anatomy: the patterns of the 34
rebuilt harnesses' runners that recur across harnesses and differ only in their parameters, folded into the file):
- **conditions on hooks:** `when`, a closed set of counts and streaks over the run's log (steps, replies, calls,
  failed calls, the hook's own firings, the context's messages, the host's token count; since a turn, a reply, a
  firing, a compaction or a tool's call; a streak of calls or steps that fail, match a pattern or repeat). A hook whose
  conditions don't hold doesn't run. Reminders on a schedule, repeat guards, end rules and compaction triggers are
  written with them (§5.5);
- **the cut point of a compaction:** `cut` on a `pre_request`, `post_response` or `stop` hook, the newest messages within a
  budget of tokens or messages, at a turn, a user message or any message; the hook input's `cut` (§5.6);
- **the host's token count:** the host counts the tokens of a hook's request when a condition or a cut needs them,
  the hook input's `tokens`; bounds relative to the model's window, which the host gives with its count (§5.3, §5.5,
  §14);
- **`core_end`:** a built-in that ends the run, on `pre_request`, `post_response` and `post_tool` (§6);
- **launched runs that start from the caller's history:** `history` on a handler bound to a launched run, the
  caller's conversation (its newest messages, without reasoning, with patterns removed, open calls closed) as the
  launched run's first messages; the log's `history` entry (§7, §9.3, §13.1).

**0.7.3** (2026-12-03) (the user's decision 19 of 2026-12-03, after Mouseion's third review: the patterns that recur
across the 34 rebuilt harnesses of rounds 1–8, folded into the file so that what the rebuilds' runners did in code
moves into the harness):
- **the harness's own argument check:** `check_arguments: schema | required | none`, per tool or for the file, and a
  `pre_check` decision `reject` whose `text` is the call's result (§3.2, §5.4, §8);
- **detached runs:** a tool or handler bound to a launched run may run it beside the caller, `detach: true`, its
  result delivered as the next user message or handed to later hooks (`deliver: next_turn | pending`); the log's
  `detached` entry (§7, §8, §13.2);
- **request parameters:** `request: {max_tokens, reasoning_effort, tool_choice, tools}` for the file and on a `retry`
  or a `continue`, for the next request or, `sticky`, from then on; the neutral request's `params` (§5.4, §9.5);
- **argument texts:** `as_sent` also keeps a text that isn't JSON and an empty one; a fourth form, `python_dumps`
  (§9.4, §14);
- **placement of unwrapped texts:** `role` (`user`, `developer`, `system`), `join` (`parts` or a separator) and `lead`
  on unwrapped texts, `messages` items and context messages; user messages with `parts` (§5.4, §9.3);
- **`end` on `pre_request`** (§4, §5.4, §8);
- **context groups and refreshed values:** a `{context: <group>}` item moves a group of context messages into a
  `messages` list; declared values with `refresh: request` and `session_start` context messages with `refresh:
  request` are filled again before every request; the log's `values` entry (§2.1, §5.4, §7);
- **rewriting earlier tool results:** a `pre_request` decision `rewrite` (§5.4, §9.3);
- **messages that leave the conversation:** `transient: request | until_tool` on unwrapped texts, `messages` items, a
  `retry`'s kept reply and a `post_response` `modify`'s calls (§5.4, §9.3);
- **the host's text in the engine's texts:** `{host}` in `unknown_tool`, `{name:json}` and `${NAME:json}`, the host's
  words as `parse_error` (§2.1, §8.2, §14);
- **tool names and offering:** per-tool `aliases`, `name_match: exact | normalized`, `name_shown: model | resolved`;
  `offered: false` or a value (§8.3, §9);
- **a small bundle:** `ok: false` on failed tool messages (§9); a draft-07 `$schema` shown and validated as 2020-12
  (§3.2); `tool_concurrency: parallel`, results in log order (§8, §9.3); `${else}` and `${if !NAME}` (§2.1);
  `$include` (§2); `context` and `reply` on `post_tool` (§5.3); `limits.max_context_text` (§5.4, §12.1);
- **the `attempt` entry:** each request the host abandoned or sent again, kept out of the view and the requests (§7).

**0.7.2** (2026-11-29) (the user's decision 16 of 2026-11-27, after Mouseion's second review round: Kimi Code 2.2.0,
Qwen Code 0.25.2, Codex 0.162.1, OpenClaw 2026.11.1, then Grok Build 1.0.77, fx 0.0.16 and DeepSeek Harness
0.2.2-rc.1, whose rebuilds had to stand in for these four on the host's side):
- **context as a message of its own:** `add_context` and `continue` take `wrap: false`, a user message of its own
  without the wrapper, never merged with a neighbour (§5.4, §9.3); on `session_start`, `add_context` takes
  `message: {role, group}`, a `system`, `developer` or `user` message before the conversation, the texts of one
  group as the parts of one message, which a `replace_context` keeps (§5.4, §9, §9.3);
- **`replace_context` with a `messages` list:** new user and assistant messages and kept messages of the context by
  their index, in any arrangement, and an optional new system prompt, `system`; the `pre_request` hook input carries
  the request's `system` and `tools` beside `context` (§5.3, §5.4, §9.3);
- **host values in hooks' `with`:** `${NAME}` in a hook's `with` strings, filled with the host's values when the hook
  fires (§2.1);
- **a line form of `${if NAME}` … `${end}`:** marker lines of their own, which leave nothing behind, not even a blank
  line, when the value is `""` (§2.1).

**0.7.0** (2026-11-26) was spec v0.6
([archived](archive/specs/spec-v0.6.md)) with four changes, the user's decision of 2026-11-26 after the first review
round of Mouseion, whose rebuilds of pi 1.5.2, Hermes Agent 0.22.6, OpenCode 2.2.7 and mini-swe-agent 2.4.6 replay
recordings of the originals token for token and had to stand in for these four on the host's side:
- **a hook on the model's reply**, `post_response`, after the reply is logged and before any of its calls run: it can
  change which calls run and under what names, ask the model again (with a message, keeping or dropping the reply,
  after replacing the context), or end the run (§4, §5.4, §8); `end` is also a `post_tool` decision, and a run a
  hook ended ends with the new reason `harness_end` (§12.2);
- **argument repair before the schema check**, the event `pre_check`, whose `modify` says whether later requests show
  the model's argument text or the repaired one (§4, §5.4, §8);
- **a third argument-text form**, `as_sent`: the model's own text, byte for byte (§9.4);
- **the host's values in the file:** a `user_prompt` hook can `replace` the user's message (§5.4), and `${NAME}`
  placeholders in the prompt and the tool descriptions are filled when the file is loaded, from a fixed set of
  standard names and the names the file declares (§2.1).

The decisions behind v0.5 are in [`primitives-inventory.md`](primitives-inventory.md) §6–§8, those of 0.6, 0.7, 0.7.2, 0.7.3, 0.7.4,
0.7.5, 0.7.6, 0.7.7 and 0.7.8 in Appendix B.
**Versions:** until the user declares the spec stable, each version may break files of the previous one, and
an engine runs only files of its own version: a 0.7.8 engine rejects a `harness/0.7.7` file, a `harness/0.7.6` one, a `harness/0.7.5` one, a `harness/0.7.4` one, a
`harness/0.7.3` one, a `harness/0.7.2` one, a `harness/0.7` one and a `harness/0.6` one (§2).
Backwards compatibility starts once the spec is declared stable. (The user's decision, 2026-11-25.) How to move a
file from one version to the next, and what then changes in the model's tokens, is in the CHANGELOG (0.7.0, 0.7.2,
0.7.3, 0.7.4, 0.7.5, 0.7.6, 0.7.7, 0.7.8).
**Project name:** undecided. Built-ins use the neutral `core_` prefix; harness files declare
`spec: harness/0.7.8`.
**Design target:** someone can write a conforming engine in a weekend. If a section makes that
impossible, the section is wrong.

Keywords MUST / SHOULD / MAY as in RFC 2119.

---

## 0. Principles

1. **Interface, not behaviour.** The harness fixes what the model sees: the prompt, tool names,
   descriptions and schemas, events, and how hook decisions are rendered. Hosts implement tools
   however they like.
2. **The file wires; logic lives in tools.** The file has no expressions or loops. A rule is a hook
   that runs a tool. The one exception is a closed set of conditions under which a hook runs (§5.5):
   counts and streaks over the log, the parameters in which real harnesses' reminders, guards, end rules
   and compaction triggers differ (since 0.7.4).
3. **The log is the only state.** The engine keeps no state of its own. Rules read the log.
4. **What the model sees is a function of the harness and the log.** Every model request MUST be
   reconstructable from the resolved harness plus the log prefix, via §9. This is what makes
   runs replayable, and it is the training contract for harness-native models.
5. **Small and honest.** Code-executing tools are opaque (§3.4). Hooks see only top-level tool
   calls. The spec does not pretend to enforce what it can't.
6. **A child never gets more than its parent** (§10). This is the only security rule in the
   spec. Sandboxing, filesystem scopes and secrets belong to the deployment (§13).

---

## 1. Values

All values are JSON. Canonical form is **RFC 8785 (JSON Canonicalization Scheme)**: keys sorted
by UTF-16 code units, no whitespace, ECMAScript number formatting. JCS libraries exist for most
languages (e.g. `canonicalize` on npm). This replaces v0.3's integers-only rule, because
ordinary tool results contain decimal numbers. Comparing decimals with `eq` (§6) is the
author's responsibility.

Numbers are IEEE 754 doubles, as in RFC 8785: an engine reads every JSON number as a double, so
an integer beyond 2^53 is rounded the way ECMAScript rounds it (`18446744073709551615` →
`18446744073709552000`). Exact large integers travel as strings. (`rfc8785` on PyPI rejects such
integers instead, so it can't be used unchanged.) A value without a canonical form (a
non-finite number, a string with a lone surrogate) is an error.

`hash(x)` = lowercase hex SHA-256 of the UTF-8 bytes of the canonical form of `x`.

`excerpt(s, n)` = `s` if it has at most `n` code points, else its first `n` code points followed
by `…[truncated]`.

**Member order.** Where this spec gives an object's members an order (the tools a model is offered, §9;
the argument text in the form `model_order`, §9.4), it is the order in which they appear in the document, except that members whose
names are array indexes (`0`, or digits without a leading zero, below 2^32 − 1) come first, in ascending
numeric order. That is the order ECMAScript gives an object's own keys, so `JSON.parse`, and a YAML reader
that builds plain objects, keep it without further work. A name that occurs twice keeps its first place and
its last value.

---

## 2. The harness file

YAML 1.2 (core schema; duplicate keys are an error) or JSON, which is read as YAML 1.2 (so
duplicate keys are an error there too). The document MUST denote a JSON value: string keys
only, finite numbers only, no tags outside the core schema.

**Includes.** An object that is exactly `{"$include": <path>}` (one member, a string) is replaced by the document at
that path, relative to the directory of the file that includes it, read as a harness file and with its own includes
resolved the same way: another agent's harness in a hook's `with` (§13.1), a part shared by several files. A file
that includes itself, directly or through others, or a path that can't be read, is a load error. Any other object with
a member `$include` is an ordinary value. Hermes Agent's and OpenCode's title agents, Grok Build's, DeepSeek
Harness's, Factory Droid's, Kilo's, Junie's, omp's, Crush's, Muse Code's, MiMo Code's, Qwen Code's and Aider's side
agents are included this way. What
an engine runs is the **resolved harness**: one JSON document with includes inlined and the host's values filled
in (§2.1; the strings of hooks' `with` stay as written, filled when the hook fires), in which the order of `tools`
counts (§9).
`harness_hash` = `hash([<resolved harness>, <the ids of its tools in member order>])`: the canonical
form alone drops that order (§1). [`schema/harness.v0.7.json`](../schema/harness.v0.7.json) is the
JSON Schema of the file; the cross-references (§3.1, §5.1, §6), the placeholders of `texts` (§8.2) and those of
hooks' `with` (§2.1) are checked in addition.

Top-level fields (closed set; anything else is a validation error):

| Field | Required | Meaning |
|---|---|---|
| `spec` | yes | `harness/0.7.8`. A 0.7.8 engine runs no other value (see Versions, above). |
| `name` | yes | Non-empty string. Not shown to the model. |
| `prompt` | yes | The system prompt text (§9.1). |
| `tools` | no | Model-facing tools (§3). The model is offered exactly these, in this order (§9). |
| `handlers` | no | Hook-only tools (§3). Never offered to the model. |
| `hooks` | no | Ordered list (§5). |
| `limits` | no | §12. |
| `texts` | no | The engine's own texts, worded for this harness (§8.2). |
| `argument_text` | no | How a call's arguments are written when they go back to the model: `model_order` (the default), `sorted_ascii`, `as_sent` or `python_dumps`, each defined byte for byte, or `{form: python_dumps, ascii: false}` (§9.4). |
| `host_values` | no | The names of the host's values the file uses beyond the standard ones (§2.1), in its texts or its hooks' `with`: each a name, or `{name, refresh: request}` for a value the host gives again before every request. |
| `check_arguments` | no | How the calls of every tool that doesn't say otherwise are checked before they run: `schema` (the default), `required` or `none` (§8). |
| `name_match` | no | How a call's name finds its tool: `exact` (the default) or `normalized` (§8.3). |
| `name_shown` | no | Which name later requests show for a call: `resolved` (the default), the tool it ran as, or `model`, the name the model wrote (§8.3). |
| `tool_concurrency` | no | `sequential` (the default) or `parallel`: a reply's calls run together, their results logged as they finish (§8). |
| `request` | no | Request parameters for every request of the run (§9.5). |
| `start` | no | `user` (the default): the run's first request answers a user message; `request`: a top-level run makes its first request without one (§8). |
| `session` | no | `{history: {each, last, strip}}`: a top-level run starts from its session's earlier runs (§13.3). |
| `tool_order` | no | `member` (the default): requests offer the tools in member order; `activation`: a tool whose `offered` turns non-empty goes after those already offered (§9). |

### Example: a notes harness that reads before it writes

```yaml
spec: harness/0.7.8
name: notes-read-first
prompt: |
  You keep the user's notes. Make the change the user asks for in the note it belongs to.
tools:
  notes_list:
    description: "List the notes: each note's name, first line and version."
    input: { type: object, properties: {}, additionalProperties: false }
  notes_read:
    description: Read one note's text and version. A note that doesn't exist yet reads as empty, version 0.
    input:
      type: object
      required: [name]
      additionalProperties: false
      properties: { name: { type: string } }
  notes_write:
    description: "Replace a note's text. Include version: the version you read. Include reason: what changed."
    input:
      type: object
      required: [name, text, version, reason]
      additionalProperties: false
      properties: { name: { type: string }, text: { type: string }, version: { type: string }, reason: { type: string } }
hooks:
  - id: list-first
    on: pre_tool
    match: notes_write
    run: core_called_since
    with: { tool: notes_list }
  - id: read-before-write
    on: pre_tool
    match: notes_write
    run: core_called_since
    with: { tool: notes_read, since: notes_write }
limits: { max_steps: 12, max_tool_calls: 12 }
```

Each write must come after a `notes_list` and after a `notes_read` made since the last write, results the model had
seen (§6); the tools' own check of `version` catches a note that changed since it was read. What runs the tools is
the deployment's (§13), not the file's: [`examples/notes/`](../examples/notes/) binds them to Python functions that
keep the notes in the run's state, and names the model.

```yaml
bindings:
  notes_list: { script: "notes_tools:notes_list" }
  notes_read: { script: "notes_tools:notes_read" }
  notes_write: { script: "notes_tools:notes_write" }
```

### 2.1 Host values

Real harnesses write facts about the machine they run on into what the model reads: the working directory, the
date, the model's name. A file writes such a value as a placeholder, `${NAME}`, and the host fills it in when it
loads the file. So the file still holds every text the model reads, and the host supplies only the values.

**Where.** Placeholders are filled in `prompt` and in the `description` and the `offered` string (§9) of every entry
of `tools` when the file is loaded (a live text before every request instead, below), and in the strings of every hook's `with` (the members of `with` whose values are strings) each time the hook
fires (below); nowhere else: `texts`, handler descriptions, and strings deeper in `with` (a list's items, an object
such as a handed harness) are taken as written. A harness handed to a binding that launches another run (§13.1),
such as a sub-agent's in a hook's `with`, is filled when that run is launched, with the launching host's values. A
`core_spawn` child's harness (§10) is the model's text and is not filled.

**Names.** `NAME` matches `[A-Z][A-Z0-9_]*`. It is a **standard** name (below) or one the file declares in
`host_values`: a list of distinct names, none of them standard, each written as the name or as `{name, refresh}` (below). A standard name has one meaning and one exact form,
so every host fills it alike; a harness that writes the same fact another way (another date format) declares a name
of its own.

| Name | Value |
|---|---|
| `CWD` | the run's working directory: an absolute path, its parts separated by `/` |
| `HOME` | the home directory of the user the run acts for: an absolute path |
| `DATE` | the local date when the run starts: `YYYY-MM-DD` |
| `YEAR` | that date's year: four digits |
| `TIMEZONE` | the local time zone's offset from UTC when the run starts: `UTC+HH:MM` or `UTC-HH:MM` (`UTC+00:00` for UTC) |
| `OS` | the operating system as `uname -s` names it (`Linux`, `Darwin`); `Windows_NT` on Windows |
| `MODEL` | the model's id as the run's requests name it (Chat Completions: the request's `model`) |
| `PROVIDER` | the host's id for the provider that serves the model, as its configuration names it |
| `CARRY` | what the session's previous run handed on, its `stop` decision's `carry` (§13.3); `""` in a session's first run and outside a session. In a hook's `with` the engine fills it from the session, whatever the host's map says (since 0.7.7) |

**Filling.** At load, the host gives a map from names to strings, with a value for every name the file uses, its
hooks' `with` included (more are allowed). Each text is filled in four steps:
1. **Blocks.** A paragraph `${if NAME}` … `${end}`, that is the text `\n\n${if NAME}\n` + *body* + `\n${end}` where it
   is followed by `\n\n` or the end of the text (the shortest such *body*), becomes `\n\n` + *body* when the value of
   `NAME` isn't `""`, and disappears when it is. Blocks don't nest. Its condition may be negated, `${if !NAME}`: then
   it holds when the value is `""`. Its *body* may hold a line that is exactly `${else}` (the first such line not
   inside one of the body's line blocks, step 2): then the lines before it are the body when the condition holds, and
   the lines after it when it doesn't, so the block always leaves `\n\n` and one of the two.
2. **Line blocks.** Then, with the text read as lines (split at every `\n`): a line that is exactly `${if NAME}` (or
   `${if !NAME}`), the lines after it up to the next line that is exactly `${end}`, and that line, form a line block.
   Its marker lines are removed, and its other lines stay when its condition holds and are removed when it doesn't. A
   line that is exactly `${else}` among them (the first) splits them: those before it stay when the condition holds,
   those after it when it doesn't, and the `${else}` line goes either way. The lines left are joined
   with `\n` again. So a line block leaves nothing behind, not even a blank line, where a paragraph block would leave
   its paragraph break: `a\n${if X}\nb\n${end}\nc` is `a\nb\nc` or `a\nc`. A block's lines aren't read again,
   so line blocks don't nest (an inner `${if …}` line is left for step 4); a paragraph block's body, read in this step
   like the rest of the text, may hold line blocks.
3. **Slots.** A paragraph that is only a placeholder, `\n\n${NAME}` followed by `\n\n` or the end of the text,
   disappears when the value is `""`. A placeholder written `${NAME:keep}` is no slot: its paragraph stays, empty
   (AgentLab writes `## AXTree:`, a blank line and an empty tree so).
4. **Placeholders.** In one pass from left to right, every `${NAME}` and `${NAME:keep}` becomes its value, every
   `${NAME:json}` its value as it is written inside a JSON string, without the quotes (`"`, `\` and the characters below U+0020 escaped as in
   canonical form, §1: `"${CWD:json}"` is the working directory as a JSON string), and every `$${` becomes `${` (so
   `$${HOME}` writes `${HOME}` itself). Any other `$` stays as it is. Values are not read again: a value that holds
   `${HOME}` stays as it is.

A placeholder whose name is neither standard nor declared, a name without a value, a value that isn't a string, and
a `${if NAME}`, `${else}` or `${end}` that is not part of a block (step 4 meets it) are **load errors**: the harness is
not run.
The filled harness is the resolved harness (§2): `harness_hash` covers the filled texts, so two runs whose values
differ have different hashes, and the `system` entry logs the filled prompt (§7). A file is filled once.

**When a hook fires.** The strings of a hook's `with` stay as written in the resolved harness, and their names are
checked with the harness (§2): a name neither standard nor declared, or a `${if NAME}` or `${end}` outside a block, makes
the harness invalid. Each time the hook fires, the engine asks the host for its values at that moment and fills each
string of `with` by the four steps; the hook input's `with` (§5.3), a built-in's `text` (§6) and so the logged
decision hold the filled strings. The names and forms are those above (a standard name keeps its meaning: `DATE` is
still the date the run started), but a declared name's value may change during the run, as a minute stamp in a
reminder does. A value missing then, or one that isn't a string, is an infrastructure failure. A replay gets the
values from its recording (§14), so the log stays a function of the harness and the recordings. Kimi Code, Qwen Code,
Codex, OpenClaw, Grok Build, fx and DeepSeek Harness write the date, the working directory and the like into the
reminders their hooks add.

**Values refreshed before every request.** A declared name written `{name: NAME, refresh: request}` is a value the
host gives again before every request: Continue CLI reads its rules files and checks `rg` before each one. A text
that uses such a name (in a placeholder or a block's condition) is a **live text**: `prompt`, a tool's `description`
or `offered` string. A live text stays as written in the resolved harness (its names checked at load like any
other's) and is filled by the four steps for each request, with the values of the run's `values` entries (§7), so
`harness_hash` covers the text, not its values. At the start of a top-level run (and after a reload, §12.3) the engine
asks the host for its values and logs a `values` entry with the value of every name its live texts and its refreshed
context messages (below) use; before each request (§8 step 3) it asks again and logs a `values` entry with each
refreshed name whose value changed. A missing value, or one that isn't a string, is an infrastructure failure. The
`system` entry logs the prompt as written when it is live; a request's system prompt is that prompt filled, followed
by the rest of the entry's text (§9.1).

A `session_start` hook that runs `core_context` with a `message` (§5.4) may say `refresh: request`: its context
message's text is its `with.text` filled again for each request, with the same values (Muse Code names its session
in its developer message from the second request on; a line block leaves the line out until then). A refreshed hook's
names are among the values the run logs at its start.

The forms are what the rebuilt harnesses need: pi 1.5.2 and OpenCode 2.2.7 write placeholders (OpenCode also
in a tool's description: `The current year is ${YEAR}.`); Hermes Agent 0.22.6 also leaves out its toolchain line,
its git snapshot and its project files when it has none (slots) and its coding brief and WSL note when they don't
apply (blocks); OpenClaw 2026.11.1 and fx 0.0.16 write sections and lines separated by single line breaks, of which
some exist only in a new workspace or a git repository (line blocks). Crush 0.103.0 writes an empty line where `gh`
is missing and MiniMax Code a one-line "unavailable" reminder in place of ten lines (`${else}`, `${if !NAME}`); Claude
Code's git snapshot holds `(clean)` or the status lines; DeepSeek Harness and MiniMax Code quote the working directory
and the task as JSON strings (`:json`).

---

## 3. Tools and handlers

### 3.1 Ids

Every id in `tools` and `handlers` MUST match `^[a-zA-Z0-9_-]{1,64}$` and be unique across both
maps. This is the intersection of what the major model APIs accept as a tool name, so no host
ever has to rename a tool (renaming would change the tokens). The prefix `core_` is reserved
for built-ins (§6, §10): `core_spawn` is the only one that may appear in `tools`, and no
`handlers` id may use the prefix.

### 3.2 Declaration

```yaml
tools:
  <id>:
    description: <string>            # shown to the model
    input: <JSON Schema 2020-12>     # shown to the model; arguments are validated against it
    output: <JSON Schema 2020-12>    # optional; host results are validated against it
    check_arguments: schema | required | none   # optional; the file's `check_arguments` else `schema` (§8)
    aliases: [<name>, ...]           # optional; other names a call may use (§8.3)
    offered: false | <string>        # optional; whether requests offer it (§9)
    detach: true                     # optional; its launched run runs beside the caller (§13.2)
    deliver: next_turn | pending     # optional, with detach; default next_turn
    max_per_reply: <n>               # optional; a reply's later calls of it don't run (§8)
    launch: <harness>                # optional; the harness its launched runs run, often {$include: <file>} (§13.1)
    task: <path>                     # optional, with launch; the task, a path into the arguments or the item
    each: <path>                     # optional, with launch; one run per item of the list there
    max_concurrent: <n>              # optional, with each; how many of them run at once
    join: collect | {launch: <harness>}   # with each; the runs' answers as the result, or a judge's answer
handlers:
  <id>:
    description: <string>            # optional; documentation only
    input: <JSON Schema>             # optional; validated hook input (§5.3)
    detach: true                     # optional (§13.2)
    deliver: next_turn | pending
    history: {last, reasoning, strip, open_result, ack}   # optional; its launched run starts from the caller's history (§13.1)
    launch: <harness>                # optional (§13.1); with task, each, max_concurrent as for a tool
    join: all_allow | any_allow | majority | {quorum: <n>} | {launch: <harness>}   # with each; the runs' decision
```

Both maps are closed: no other members. The order of `tools` is the order in which the model is
offered them (§9). Schemas are JSON objects. An engine compiles every schema
when it loads the harness; a schema that doesn't compile (invalid against the 2020-12
meta-schema, an unresolvable `$ref`, a `pattern` that isn't a valid regular expression) makes
the harness invalid. Regular expressions are ECMA-262 with the `u` flag, as JSON Schema
recommends: in other languages an engine translates them (`$` is the end of input, `.` excludes
line terminators, `\d` `\w` `\b` are ASCII, `\s` is ECMAScript's whitespace).

JSON Schema uses standard semantics. The engine injects no defaults (write
`additionalProperties: false` to close a schema).

A schema's `$schema` is 2020-12's URI or draft-07's (`http://json-schema.org/draft-07/schema#`, with or without the
`#`). Either is shown to the model as written; a schema is always validated as 2020-12, which reads the keywords such
schemas use (`type`, `properties`, `required`, `enum`, `items` with one schema, `additionalProperties`) alike: Kimi
Code, Grok Build, Gemini CLI, Factory Droid and ZCode send draft-07 schemas. Any other `$schema` makes the harness
invalid.

`max_per_reply` (a positive integer, since 0.7.6) is how many calls of the tool one reply may run: the first that many,
in the order the reply's calls run, and each later one is answered with the `over_reply_limit` text without running
(§8, §8.2), as Open Deep Research answers the research units of a reply beyond its `max_concurrent_research_units`.

`aliases` are names other than the id by which a call runs the tool, distinct across all tools' ids and aliases
(§8.3). `offered` (§9) is `false` (the tool is never in `tools` but a call of it runs: Qwen Code's deferred tools,
MiMo Code's hidden `invalid` tool) or a string, a host value as `${NAME}` (§2.1): the tool is offered when the
filled string isn't `""` (Continue CLI offers Search while `rg` runs). `detach` and `deliver` are for a tool or
handler the deployment binds to a launched run (§13.2), and `history` for such a handler (§13.1).

`launch` (since 0.7.8) names the harness a tool's or handler's launched runs run: the file binds the id to launched
runs of that harness (§13.1) rather than the deployment. Its value is a harness, written in place or, usually, as
`{$include: <file>}` (§2), so the resolved harness carries it, its hash covers it and the file is checked with it: a
`launch` that isn't a valid harness makes the file invalid. `task`, `each`, `max_concurrent` and `join` need
`launch`; `max_concurrent` and `join` need `each`, and `each` needs `join`. `task` and `each` are paths as in §6
(member names and array indexes joined by `.`; `""` is the whole value) into the input: a tool's arguments, a
handler's hook input. `join` on a tool is `collect` or a judge `{launch: <harness>}`; on a handler a vote
(`all_allow`, `any_allow`, `majority`, `{quorum: n}` with `n` ≥ 1) or a judge (§13.1). A tool or handler with
`launch` takes no `detach`.

### 3.3 Invocation

The deployment binds every tool and handler id to an implementation (§13). The engine calls it
with the arguments and gets back either `{ok: true, result: <value>}` or
`{ok: false, error: <string>}`.
- `ok: false` is world feedback: the tool ran and failed. The model sees it (§9.3).
- An implementation that cannot be reached at all (binding missing, host crash) is an
  **infrastructure failure**: the run ends with `infra_failure` (§12). It is never shown to the
  model as if it were tool output.
- So is an answer that breaks the interface: not of the two forms above, a `result` that isn't
  JSON (§1), or a `result` that fails the tool's `output` schema.
- A tool's binding may answer a call of the model's reply `{deferred: true}` instead (since 0.7.8): the host has
  taken the call and will answer it in a later run of the session (§8, §13.3). The engine logs no result for it. Only
  a top-level run's calls defer; `{deferred: true}` from a handler's binding, for a host-run call (§5.4) or for a call
  of a child run (§10) breaks the interface.

A call is **successful** iff its arguments were valid, no hook denied it, and it returned
`ok: true`.

### 3.4 Code-executing tools are opaque

A tool may execute arbitrary code (`python_exec`, `call_proto_tool`, …). What happens inside is
the tool's business: the log records the call and its result, not the code's inner actions, and
hooks do not fire for them. An agent with an interpreter running at the host's privileges can go
around any host tool. A harness that needs its rules enforced should not offer a raw
interpreter.

---

## 4. Events

| Event | Fires | `match` | Decisions allowed (§5.4) |
|---|---|---|---|
| `session_start` | once per run, before its first request, and again after a reload (§12.3) | — | `add_context` |
| `user_prompt` | for every user message (including the first) | — | `deny`, `replace`, `add_context` |
| `pre_request` | before every model request | — | `replace_context`, `add_context`, `rewrite`, `end` |
| `post_response` | after every model response is logged, before any of its calls runs | — | `modify`, `retry`, `end` |
| `pre_check` | before a call of a declared tool is checked against its input schema | tool ids | `modify`, `reject` |
| `pre_tool` | before each tool call executes | tool ids | `deny`, `modify`, `add_context`, `defer` |
| `post_tool` | after each tool call executed | tool ids | `replace`, `add_context`, `end` |
| `stop` | the model answered without tool calls | — | `continue`, `add_context`, `end` |
| `interrupt` | an interrupt is about to be delivered (§11) | sources | `deny`, `add_context` |

`allow` (no change) is valid for every event. There are no subagent events: spawning is the tool
`core_spawn` (§10), so `pre_tool` / `post_tool` with `match: core_spawn` cover it. There is no
compaction event: compaction is a `pre_request` hook (Appendix A.3), or a `post_response` `retry` that
replaces the context before it asks again (§5.4).

---

## 5. Hooks

### 5.1 Declaration

```yaml
hooks:
  - id: <string>          # required, unique; shown to the model in the wrapper (§9.2)
    on: <event>
    match: <id> | [<id>, ...] | "*"   # tool events: tool ids; interrupt: sources; default "*"
    run: <handler id or core_* built-in>
    with: { ... }         # optional static arguments
    on_failure: end       # end (default) | skip; see §5.4
    when: <condition> | [<condition>, ...]   # optional: the hook runs only when they hold (§5.5)
    cut: {tokens: <n> | messages: <n>, at: turn | user | any}   # optional, pre_request, post_response, stop (§5.6)
```

Hook ids match `^[a-zA-Z0-9_.-]{1,64}$`. `run` MUST name a declared handler or a built-in (§6).
A hook can't run a model-facing tool: a tool used by both the model and a hook is declared
twice under two ids.

`match` is only valid on `pre_check`, `pre_tool` and `post_tool`, where every id MUST be a declared
tool, and on `interrupt`, where the ids are sources (§11). A list is non-empty and doesn't contain
`"*"`. A built-in can't run on `pre_check`, and on `post_response` only `core_end` can (§6). A built-in's `with` holds exactly the members listed in §6, and its `tool` (every id of
a `tool` list) MUST be a declared tool; so MUST its `since`, unless it is the reserved value
`"@turn"` (§6).

### 5.2 Order

The hooks matching an event run **one after another, in declaration order**. A hook whose `when` doesn't hold
(§5.5) is left out of the chain: it doesn't run and writes no entry.
- The first `deny` (or `continue`, `retry`, `end` or `reject`) ends the chain for that event.
- `replace_context` chains (since 0.7.5): the next hook runs on the replaced context. Its input (`context`, `system`,
  `tokens`, `cut`) is built from the log as it now stands, so it shows the replacement, and so do its conditions (a
  `messages` or `tokens` count; `@compaction` marks the replacement). A later `replace_context` replaces that context
  again, its `keep` and indexes counting in its own input's `context`; an `add_context` or `rewrite` after it applies
  to the replaced context, and an `end` ends the run before the request is sent (the replacement stays in the log).
  MiniMax Code compacts and then adds the same request's step messages, each from its own hook.
- `rewrite` chains: the next hook's `context` shows the rewritten tool messages.
- `modify` chains: the next hook sees the modified arguments (`pre_check`, `pre_tool`) or calls
  (`post_response`).
- `replace` chains: on `post_tool` the next hook sees the replaced text, but `result` stays the
  original world result; on `user_prompt` the next hook's `message` is the replacing text.
- `add_context` accumulates in order.

Handlers invoked by hooks never trigger hooks themselves.

### 5.3 Hook input

The handler receives one object:

```json
{
  "event": "pre_tool",
  "hook": "read-before-write",
  "with": {"tool": "notes_read", "since": "notes_write"},
  "step": 3,
  "turn": 0,
  "call": {"tool": "notes_write", "args": {"name": "shopping", "text": "...", "version": "...", "reason": "..."}},
  "result": {"ok": true, "result": {}},
  "message": "<text>",
  "reply": {"text": "<text>", "tool_calls": [ <calls> ], "finish": "tool_calls"},
  "interrupt": {"source": "timer", "text": "..."},
  "context": [ <messages> ],
  "system": "<text>",
  "tools": [ <tools> ],
  "usage": {"prompt_tokens": 41230, "completion_tokens": 812},
  "tokens": 42042,
  "cut": {"index": 7, "keep": 12, "turn_start": 5},
  "view": [ <view entries> ]
}
```

Only the members that apply to the event are present: `call` for tool events (`pre_check`, `pre_tool`,
`post_tool`), `result` for `post_tool`, `message` for `user_prompt` and `stop`, `reply` for `post_response` and
`post_tool`, `interrupt` for `interrupt`, `context` (the rendered conversation, §9) for `pre_request`,
`post_response`, `stop` and `post_tool`, `usage` for `pre_request`, `post_response` and `stop`, `system` and `tools`
for `pre_request`. `event`, `hook`, `with` (`{}`
when the hook has none; its strings filled with the host's values, §2.1), `step`, `turn` and `view` are always
present. `call.args` are the arguments as
the chain has modified them so far (`pre_tool`: after the `pre_check` hooks' modifications too; `post_tool`: the
arguments the call ran with). On `pre_check`, `call` also carries `raw`, the model's argument text when the
response gave one (§14), and `malformed`, the model's text when it wasn't JSON (§9.4) and no hook in the chain
has modified the call yet; `call.tool` is the tool the call runs as: its name as the model wrote it or a `post_response`
`modify` renamed it, resolved to a declared tool (§8.3). `message` is
the user's text as the chain has replaced it so far (`user_prompt`) or the response's `text` (`stop`); `reply`
is the response as its `assistant` entry logs it (§7): `text`, `tool_calls`, and `reasoning`,
`reasoning_opaque`, `finish` and `failure` when it has them, each call also with `raw` when the response gave
one; after a `modify` earlier in the chain, `tool_calls` are the calls as modified. A reply to a request whose
parameters carried a `response_format` (§9.5), and whose response has no `failure`, also carries the engine's reading
of its text (since 0.7.6): `output`, the text read as JSON (§1), when it reads and is valid against the format's
`schema` (JSON Schema, as a tool's input is checked, §3.2); else `invalid_output: true`. Neither is logged: the
`assistant` entry keeps the response, and a replay reads the text again. The hook decides what a failed reading means
(Open Deep Research asks again up to three times, Stagehand ends the primitive); member order and number forms in
`output` are the canonical form's (§1), not the harness's reader's. A request whose parameters carry a `reply_check`
(§9.5, since 0.7.7) reads the reply so instead, against the check's `schema` (or the `response_format`'s, or none),
after the check's repairs when it is `lenient` (§14); a lenient reading also gives `output_text`, the value read
written back as Python's `json.dumps` writes it (§9.4's `python_dumps` form: member order as read), the text a
harness that repairs a reply hands on. Neither is logged either. `context` is the `messages`
of the request as it would be rendered at that point, logged reasoning included (§9), so it includes
the chain's earlier `add_context`; on `post_response` it is the `messages` of the request this response
answers (the response itself is `reply`);
on `pre_request`, `system` and `tools` are that request's (§9), so `system`, `tools` and `context` are the whole
request as it would go out, which a compaction handler sends again with its summary instruction (OpenCode's
in-thread summary, Qwen Code's and Kimi Code's summary requests); `usage` is the `usage` of the run's last `assistant` entry (§7),
the token counts the provider reported for the last response as the host gave them, absent when that
entry has none or there is none (on `post_response`, the response's own). On `stop` the two are the same as
on `pre_request`, taken after the response without tool calls: `context` ends with that response (and the chain's earlier `add_context`),
and `usage` is that response's. A compaction handler measures the context with the two (Appendix A.3); a
`stop` handler can build a request of its own from them after the model's last reply, through a binding
that launches another run (§13.1, Appendix A.7). On `post_tool`, after a `replace` earlier in the chain,
`replaced` holds the text that replaces the result so far; `reply` is the reply whose call this is, as the
`post_response` hooks left it (its calls as modified), and `context` the request's `messages` as they would be
rendered after this result (the reply's later calls not yet run): omp's title digest reads the conversation at a
call's result, Junie's step summary the reply's text.

`tokens` is the host's count of the request's tokens (§5.5), present when the hook's `when` or `cut` asked the host
for it; `cut` is the hook's cut point (§5.6), present when the hook declares `cut`. A built-in gets neither.

If the handler declares an `input` schema, the engine validates this object against it before
calling the binding; if it doesn't match, the hook failed (§5.4) and the binding is not called.

`view` is the filtered log, in order. It is **not** the raw log. Every entry carries the `step`
in which it happened:
- one entry per finished top-level tool call: `{step, tool, args, ok, result | error}`;
- one entry per delivered interrupt: `{step, interrupt: {source, text}}`;
- one entry per result of a detached run handed over as `pending` (§13.2): `{step, detached: {id, text}}`.

A call is finished when its `tool_result` is logged, or when a `pre_tool` hook denied it (the
deny is its result, §8): then `ok` is `false` and `error` is the deny's `text`. `args` are the
arguments the call ran with, i.e. after any `modify`. The entries are in the order in which the
calls finished. A run's view holds only its own entries: a child run's calls are not in its
parent's view, and the parent's calls are not in the child's (§10).

The hook input also carries `step` (the current step), `turn` and, for `stop`, `continued` (how
many `continue` decisions this turn has had so far, §8). `turn` is the current step at which the
run's latest user message was admitted: 0 before any, so a run with one user message has `turn`
0. Only an admitted user message starts a turn; an interrupt doesn't. A child run (§10) has its
own, from its task. It is the turn whose start resets the `continue` count (§8). Tool calls from the current step were
made in the same model response as the call being checked: **the model had not seen their
results** when it made the call (see §6).

### 5.4 Hook output

```json
{"decision": "modify", "args": {}, "text": "<string>"}
```

The handler's `result` is this object. It holds exactly the members its decision lists below
(`text` is a string, `args` any JSON value); anything else makes the hook fail.

| `decision` | Members | Effect |
|---|---|---|
| `allow` | —; on `post_response` optional `call`, `render`; on `stop` optional `carry` | none (a `post_response` decision's `call`s run, below) |
| `add_context` | `text`, optional `wrap` and, with `wrap: false`, `role`, `join`, `lead`, `transient` and on `user_prompt` `before`; on `session_start` optional `message`; on `stop` optional `carry` | text is rendered for the model (§9.3) |
| `deny` | `text`; on `pre_tool` optional `wrap` | `pre_tool`: the call does not execute. `user_prompt`: the message is not admitted (the host shows `text` to the user). `interrupt`: the interrupt is dropped. |
| `modify` | `pre_tool`: `args`, optional `text`; `pre_check`: `args`, `shown`, optional `args_text`; `post_response`: `calls` | `pre_tool`: the call executes with `args` (validated against the tool's input schema again). `pre_check`: the call is checked with `args` instead of the model's arguments. `post_response`: only the listed calls run (below). |
| `replace` | `text`; on `post_tool` optional `wrap` | `post_tool`: the model sees `text` instead of the result. `user_prompt`: `text` is the user's message (below). |
| `continue` | `text`, optional `wrap` and, with `wrap: false`, `role`, `join`, `lead`, `transient`; optional `request`, `sticky`, `carry` | the model is asked to keep going |
| `replace_context` | `text`, optional `keep`, `wrap`; or `messages`; either with optional `system` | the conversation after the system prompt and the context messages is replaced by `text`, except its newest `keep` messages, or by `messages` (below, §9.3) |
| `retry` | optional `text`, `wrap`, `keep_reply`, `replace_context`, `role`, `join`, `lead`, `transient`, `request`, `sticky`; on `post_response` optional `call`, `render` | none of the reply's calls runs, and the model is asked again (below) |
| `end` | optional `text`, `result`; on `post_response` optional `call`, `render`; on `stop` optional `carry` | the run ends with `harness_end` (§12.2) |
| `defer` | optional `text` | `pre_tool`: the call waits for the host's answer in a later run (below) |
| `reject` | `text` | `pre_check`: the call doesn't run; `text` is its result, `ok: false` (below) |
| `rewrite` | `results`, optional `transient` | `pre_request`: earlier tool messages show the given texts (below) |

`keep` is a non-negative integer, at most the number of the conversation's messages in the hook input's `context`
(the context messages, below, don't count): those newest messages stay as they are, and the text replaces only the
ones before them. `wrap` is a boolean: `wrap: false` renders the text as the user message as it is, without the
wrapper (§9.2), for a summary that brings its own framing.

**`wrap: false` on `add_context` and `continue`.** `wrap` (a boolean, default `true`) is allowed on an `add_context`
of `user_prompt`, `pre_request` and `stop` and on `continue`. With `false` the text is a user message of its own, the
text as it is, without the wrapper, never merged with a neighbouring user-role contribution (§9.3): Kimi Code's
reminders, OpenClaw's runtime context and DeepSeek Harness's notes are user messages of their own after the task or
between steps, OpenCode's instruction updates carry no wrapper. On `user_prompt` it comes after the user's message,
with the chain's other contexts in hook order (unless it leads the message or stands `before` it, below). An
`add_context` of another event doesn't take `wrap`.

**`wrap: false` on a `pre_tool` `deny` and a `post_tool` `replace`** (since 0.7.6). The call's tool message is the
`text` itself, without the wrapper (§9.3): a denied call's still says `ok: false`, a replaced one's says how the call
ended. little-coder's write guard refuses a shell write after pi's argument check with its own words as the result,
and DR Tulu 2 appends its budget notices to the result itself. Both texts are logged and rendered whole (below).

**Placement of an unwrapped text: `role`, `join`, `lead`.** An unwrapped text (`wrap: false` on an `add_context`, a
`continue` or a `retry`, and a new message of a `messages` list) may say how it is placed (§9.3):
- `role`: `user` (the default), `developer` or `system`: a message of that role in the conversation. Muse Code's
  goal reminders are developer messages after the task; Code Puppy asks again with a system message mid-conversation.
- `join`: the string `parts`, or any other string, a separator. The text joins the message before it, when that
  message is a user, developer or system message of the same role: as a further part of it (`parts`; Kilo CLI gives
  every user message a second text part, Qwen Code's first message is six parts), or appended to its text (to its
  last part when it has parts) after the separator (Goose joins adjacent user messages with `"\n"`). When the
  message before it is of another kind, the text is a message of its own.
- `lead: true`: the text leads the message after it, when that message is of the same role: as its first part
  (`join` absent or `parts`), or written before it with `join` as the separator. Otherwise it is a message of its
  own. omp's date and working-directory reminder is the first part of the task's message.
A `session_start` `message` (below) takes `lead` too: the context message leads the conversation's first message
when that is of its role, and is otherwise a context message in front. A context message that leads (a group's texts
each one of its parts) leads whichever message comes first, also after a `replace_context`.

**The user's message: `lead` and `before` on `user_prompt`** (since 0.7.6). A `user_prompt` hook runs before the
user's message is admitted, so on its unwrapped `add_context` `lead: true` leads that message (the turn's `user`
entry): its first part, or written before it with `join` as the separator, as pine says its note in front of the
task's message (`join: "\n\n"`). `before: true` (`user_prompt` only, not with `join` or `lead`) makes the text a
message of its own in front of the user's message, as Nod sends a changed owner context before a later turn's
message. Without either, the text comes after the message. Several such texts keep hook order among themselves:
those `before` first, then those that lead, then the message, then the rest.

**Messages that leave the conversation: `transient`.** An unwrapped text or a new message of a `messages` list may
say `transient`: `request`, it is in the next request only (fx's and Gemini CLI's re-sends carry a recovery prompt
once; SWE-agent shows a failed reply and its error for one request); `until_tool`, it stays until a call of a declared
tool has run after it (its `tool_result` is logged), as Junie's push-backs and loop-guard messages vanish once a real
step has run. A `retry`'s `transient` also applies to the reply it keeps (`keep_reply`) with its tool messages. A
`post_response` `modify` item may say `transient` for its call: the call and its tool message leave together, and a
reply all of whose calls leave in the same way, and that has no text, leaves with them (Junie's unknown-tool steps). A
call that is itself transient doesn't end the `until_tool` messages. `transient` is not allowed with `join` or `lead`.
A `messages` item `{role: "assistant"}` takes `transient` but neither `join` nor `lead`.

**Request parameters: `request`, `sticky`.** A `continue` or a `retry` may carry `request`, parameters for the next
request (§9.5), as Qwen Code asks again with `max_tokens` 64,000 after a cut and Claude Code, Codex and Factory Droid
send their summary requests with their own limits; with `sticky: true` they hold for every later request until
another `request` changes them, as Factory Droid lowers its effort for the rest of the run. `sticky` without
`request` makes the hook fail.

**Context messages: `message` on `session_start`.** `message` is an object `{role, group, lead}`: `role` is `system`,
`developer`, `user` or `assistant`, `group`, optional, is a string, and `lead`, optional, a boolean (above); an
`assistant` one (since 0.7.6) takes neither and is an assistant message with the text and no calls, as pine follows
its instruction files with "I have read my instruction files and work by them." Such a text isn't appended to the
system prompt (§9.1): it is a **context message**, the text as it is, without the wrapper, placed after the system prompt and before the
conversation (§9.3). The texts of one `session_start` chain with the same `role` and `group` are the parts of one
message, in hook order, where the first of them is; a text without `group` is a message of its own. Context messages
are never merged with each other or with the conversation's first message, and a `replace_context` keeps them: it
replaces only the conversation after them, and its `keep` counts and indexes don't reach them (below); a reload's
`session_start` chain replaces them (§12.3). So a group is kept as a unit, as Codex writes its context again after a
compaction. fx sends seven `system` messages, Codex a `developer` message and a `user` message of two parts each,
Grok Build two `user` messages, all before the task.

**`replace_context` with `messages`.** Instead of `text` (and `keep`, `wrap`), the decision may carry `messages`, a
list whose items are, in the order they are rendered after the context messages:
- `{"keep": i}`: the message at index `i` (from 0) of the hook input's `context`, as it is; `i` an integer that
  indexes a message of the conversation, not a context message, and no index twice;
- `{"role": "user" | "assistant" | "developer" | "system", "text": <string>}`: a new message, the text as it is,
  without the wrapper, optionally with `join`, `lead` and `transient` (above); a new user, developer or system message
  is a message of its own unless it joins or leads, and a new assistant message has no tool calls;
- `{"context": <group>}`: the context messages of that group (of any role), moved from the front to this place, as
  they are; a group in front, no group twice. They stay in the conversation from then on, and the context messages
  not named stay in front. Copilot CLI's sandbox reminder follows the summary after a compaction, ZCode's four
  reminders come back after the summary, MiniMax Code's catalog after its summary.

So kept messages can stand before, between and after new ones: Kimi Code keeps the user's own messages before its
summary, Qwen Code follows its summary with an assistant acknowledgement and then the in-flight call and its results,
Codex puts the user's messages before its summary. Either form may carry `system`, a string: the system prompt of this
request and every later one (until another `system` or a reload, §12.3), as Hermes Agent writes a new system prompt
after compacting. In a `retry`'s `replace_context` the same members apply to the context the reply answered.

**`modify` on `pre_check`.** `args` (any JSON value) replace the arguments the model sent, and the call is then
checked against the tool's input schema with them as any call is (§8), so arguments that still don't fit get the
`invalid_arguments` text; a call whose text wasn't JSON is no longer `malformed`. `args` are not checked when the
hook decides. `shown` says which argument text later requests show for the call (§9.4): `model`, the model's own
(the repair is for running the call only, as OpenCode's), or `modified`, the modified arguments (as Hermes Agent
sends its repaired text back): `args_text` when the hook gives it, a string that, read as JSON (§1), gives `args`;
else `args` written in the harness's form as for a call without `raw`. The `assistant` entry keeps what the model
sent; the `hook` entry logs `args`, `shown` and, with `modified`, that text when it differs from the canonical form
of `args` (§7). When several hooks modify a call, the last one's `shown` holds.

**`modify` on `post_response`.** `calls` is a list of objects `{call_id, tool}`, each optionally with `transient`
(above): each `call_id` that of one of the reply's calls, none twice, and `tool` a string. Only the listed calls run, in the listed order, each under its
`tool` with its own arguments; the reply's other calls don't run and get no tool message. Later requests show the
reply with these calls, in this order, under these names (§9.3), as Hermes Agent repairs a mistyped tool name and
removes a duplicate call before it runs anything. A reply whose calls a `modify` removed is a reply without tool
calls (§8 step 7).

**`replace` on `user_prompt`.** `text` is the message that is admitted: the `user` entry logs it, and the model sees
it as the user's message, without the wrapper. The `hook` entry keeps the decision, so the log shows that a hook
made the message; mini-swe-agent sends the task inside a template that it fills at run time with the task and the
machine.

**`retry`.** The reply is not answered: none of its calls runs, and the engine asks the model again (§8 step 3), a
request that counts toward `max_steps` like any other. Before it asks:
- `keep_reply` (a boolean, default `false`): with `false` the reply is no longer rendered, so the next request is
  the one it answered plus what the decision adds; with `true` it stays in the conversation as it is, as OpenCode
  keeps a reply cut off at its output limit and asks the model to go on.
- `replace_context` (an object in that decision's shape: `text`, optional `keep` and `wrap`, or `messages`; either
  with optional `system`): the conversation the reply answered, the hook input's `context`, is replaced as a
  `replace_context` decision replaces it, before the kept reply: pi and OpenCode compact and ask again.
- `text` (a string): a user-role message added last, with the wrapper; with `wrap: false` the text itself, as a
  message of its own that is never merged with a neighbouring user-role contribution (§9.3), as mini-swe-agent sends
  its format error after the request's last user message.

The engine sets no limit on retries beyond `max_steps`: a handler that stops retrying (mini-swe-agent ends its run at
the third format error in a row) counts its earlier decisions in the log or keeps its own count.

**`end`.** The run ends with `harness_end`. On `post_response` none of the reply's calls runs; on `post_tool` the
reply's later calls don't run and get no tool message, as mini-swe-agent ends its run once a command's output starts
with its submit line; on `pre_request` the request isn't sent, as OpenHands, fx, Cline, SWE-agent, Crush and Continue
CLI end a run before the next request once their stuck detectors, mistake limits or loop guards trip; on `stop` (since
0.7.8) the run ends where it would have ended with `stop`, as a researcher ends once its findings are compressed.
`text` says why: it is logged, not shown. `result` (since 0.7.8), any JSON value, is the run's answer: the hook entry
logs it, and when this `end` ends the run its `run_end` does too (§7); a launched run's answer is its `result` when
it has one (§13.1), as Open Deep Research's researcher answers with its compressed findings rather than its last
reply.

**`defer` on `pre_tool`** (since 0.7.8). The call doesn't run now: it waits for an answer the host gives in a later
run of the session (§8, §13.3), as an approval before a send, a question to the user or a payment's confirmation
does. No later hook runs for it, no `tool_result` and no `post_tool` follow, and the view doesn't hold it (§5.3). The
reply's other calls go on; the run ends after them with `deferred` (§8, §12.2). `text`, for the host (the question it
asks the user, say), is logged and never shown to the model. Only a top-level run defers: a `defer` in a child run
(§10) makes the hook fail.

**`reject` on `pre_check`.** The call doesn't run and no later hook runs for it: its `tool_result` is `ok: false` with
`text` as its `error`, whole, as a harness's own argument check answers (OpenHands' pydantic messages, Kilo's
`{"value": …}` refusals, Cline's Zod texts). A `modify` earlier in the chain still shows its arguments (`shown`). A
call whose text wasn't JSON can be rejected too.

**`rewrite` on `pre_request`.** `results` is a non-empty list of `{call_id, text}`, each `call_id` that of a tool
message in the hook input's `context`, none twice: from this request on, each of those tool messages is `text`, whole,
instead of what its log entries make (§9.3), as Grok Build, Gemini CLI, Cline, Kilo and omp prune or mask earlier
results. With `transient: true` the texts hold for the next request only. A later `rewrite` of the same call wins.

**Calls the host runs: `call` on `post_response`** (since 0.7.7). An `allow`, a `retry` or an `end` may name `call`,
one object `{tool, input}` or a non-empty list of them: `tool` a declared tool (an `offered: false` one too, not
`core_spawn`), `input` arguments that pass the tool's check (§8, its `check_arguments`). Right after the hook's entry
the engine runs each in order, as the reply's calls run (§8 step 5) but without hooks: it counts toward
`max_tool_calls` (over it, the run ends with `limit`), the tool's binding answers, and the answer is logged as the
call's `tool_result`. The hook entry logs the calls as `call: [{call_id, tool, args, args_text?}]`, each id of the
engine's form `c<seq of the hook entry>-<index>` and `args_text` as §7 says. They are calls of the reply's step: the
view, counts and streaks see them (§5.3, §5.5), and later hooks read their results. The model doesn't see them
(`render`, a boolean, default `false`): a harness that acts on a reply's text and shows the outcome in its own words
(AgentLab's action, written in the reply as `<action>`, is shown as the next request's page; DB-GPT shows its ReAct
calls' results as memory text) writes those words with a later hook. With `render: true` they are calls of the reply:
its assistant message carries them after its own, their tool messages follow its own (§9.3), as long as the reply
stays rendered (not after a `retry` without `keep_reply`). Then the decision goes on: an `allow`, the reply's own
calls; a `retry`, the next request; an `end`, the run's end. A `post_response` `modify` takes no `call`.

**`carry` on `stop`** (since 0.7.7). A `stop` decision may name `carry`, a string: the text the session's next run
reads as `${CARRY}` (§13.3). The hook entry logs it, and the run's `run_end` logs the last one given (`carry`, §7);
the host hands it to the next run. A run outside a session may give one too; it is logged and goes nowhere.

A decision not allowed for the event, missing members, a member of the wrong type, a `keep` above the
conversation's length, a `wrap` on an event or decision that doesn't take it, a `message` outside `session_start` or with
another `role` (or an `assistant` one with `group` or `lead`), `before` outside an unwrapped `user_prompt`
`add_context` or with `join` or `lead`, a `messages` item that is none of the forms or whose `keep` indexes no message of the conversation or
one already kept, a `{context}` item naming no group in front or one twice, placement members on a wrapped text,
`transient` with `join` or `lead`, `request` parameters that §9.5 doesn't allow, a `rewrite` naming no tool message of
the context or one twice, `text` together with `messages`, an invalid `pre_tool` `modify`, a `post_response` `modify` that names a call the reply doesn't
have or one twice, an `args_text` with `shown: model` or one that doesn't read as `args`, a `call` on another event
or decision, naming no declared tool, `core_spawn`, or input that fails the tool's check, `render` without `call`, a
`carry` that isn't a string or outside `stop`, a `result` that isn't JSON, a `defer` in a child run → the hook
**failed**. The same holds when the handler is
unreachable, returns `ok: false`, answers in neither form of §3.3, or its hook input fails its `input`
schema (§5.3). (Retrying is the host's job inside the binding, before it reports a failure.) A failed
hook writes a `hook` entry with `decision: "failed"` and no `text`; then:
- `on_failure: end` (default): the run ends with `infra_failure`. A rule that can't be checked
  must not silently pass, and an infrastructure problem must not show up in the model's tokens.
- `on_failure: skip`: the hook is treated as `allow`; the model sees nothing. Meant for
  advisory hooks (tips, context), never for rules.

`text` is excerpted to `limits.max_hook_text` code points (default 4000) before it is logged, and an `add_context`'s
to `limits.max_context_text` (default: the run's `max_hook_text`), except an unwrapped text (`wrap: false`, of a
`replace_context`, also one inside a `retry`, of a `retry`, an `add_context`, a `continue`, a `pre_tool` `deny` or a
`post_tool` `replace`), the text of a context
message, the texts of a `messages` list, a `system`, the text of a `user_prompt` `replace`, a `reject`'s text and a
`rewrite`'s texts, which are logged and rendered whole: they replace or make a message or a result, and a summary, a
reminder or a task is often longer. DeepSeek Harness reads AGENTS.md (up to 64 KiB) as context without raising
every other hook text's limit.

### 5.5 Conditions: `when`

Real harnesses add a reminder every few steps, nudge after a stretch without a todo update, stop a model that repeats
the same call, end a run after the third timeout in a row, and compact once the context is large. What differs
between them is mostly a count and a threshold, so a hook says under what condition it runs, and the engine counts
from the log (§0, principle 3): `when` is one condition or a non-empty list of them, and the hook runs only when
every one holds. When they don't, the hook is left out of its chain (§5.2): no input, no binding, no `hook` entry.
A condition is one of three forms.

**Counts.** `{count: <unit>, since: <mark> | [<mark>, ...], min: <n>, max: <n>}` holds when the count is at least
`min` and at most `max` (each a non-negative integer; at least one of the two; for `tokens` also a bound relative to
the model's context window or a list of bounds, below). The units, each counted in the
run's own entries (§7: a child's entries are not its parent's, nor the parent's its child's), after the mark:

| Unit | Counts |
|---|---|
| `steps` | the run's `assistant` entries |
| `replies` | those whose `text` isn't `""` or that have tool calls (a reply of reasoning only isn't one) |
| `calls` | the run's finished calls (§5.3: a `tool_result`, or a `pre_tool` deny), counted where they finished |
| `failed_calls` | those that finished with `ok: false` |
| `fired` | this hook's `hook` entries whose decision is neither `allow` nor `failed` |
| `messages` | the conversation's messages in the hook input's `context` (the context messages don't count, §5.4); on the events whose input has `context` (§5.3); no `since` |
| `tokens` | the host's count of the tokens of the hook's request (below); on `pre_request`, `post_response` and `stop`; no `since` |

`since` (a mark or a non-empty list of them) says from where the first five units count. A mark is a position in the
log:
- `"@turn"`: the `user` entry that began the current turn (§5.3);
- `"@reply"`: the run's latest `assistant` entry (on `post_response` the reply itself, so its calls, not yet run, are
  not after it);
- `"@fired"`: this hook's latest `hook` entry whose decision is neither `allow` nor `failed`;
- `"@compaction"`: the run's latest `hook` entry whose decision is `replace_context`, or a `retry` with a
  `replace_context`;
- a tool id: the latest `tool_result` of a call of that tool with `ok: true`.

The count is of the entries after the mark (with a greater `seq`); with a list, after the latest mark of the list
that the log has; when the log has none of them, or without `since`, from the run's start. So `{count: steps, since:
"@fired", min: 10}` fires every ten steps; `{count: steps, since: [todo_write, "@fired"], min: 10}` fires after ten
steps without a successful `todo_write` and without this reminder (Claude Code, MiniMax Code and ZCode remind of the
todo list so); `{count: calls, since: "@reply", min: 1}` holds before a request that follows a reply whose calls ran
(ZCode's and Claude Code's reminders go only there); `{count: fired, since: "@turn", max: 0}` holds once per turn;
`{count: steps, min: 100}` ends a run at its hundredth step with the harness's own words (`core_end`, §6).

**Streaks.** `{streak: calls | steps, where: <predicate>, same: call | result, since: <mark> | [<mark>, ...], min:
<n>}` holds when the latest items, counted back from the newest, form an unbroken run of at least `min` (a positive
integer) items that each satisfy `where` and, with `same`, equal the newest item. The items, after the mark (as for
counts):
- `calls`: the run's finished calls in the order they finished; then, on `post_response`, the reply's calls (as the
  chain's `modify` decisions have left them so far), and on `pre_check` and `pre_tool` the call being checked: these
  haven't run yet.
- `steps`: the run's steps that have finished calls, each with those calls in the order they finished (a step whose
  calls never ran, a reply without calls, is no item and doesn't break a streak); then, on `post_response`, the reply
  (its calls, which haven't run). On `pre_check`, `pre_tool` and `post_tool` the current step is no item, because its
  calls haven't all finished.

`where` is an object with any of these members, all of which must hold for a call (and, for a step, for each of its
calls):
- `tool`: a declared tool id or a non-empty list of them: the call runs as (one of) them (§8.3);
- `ok`: a boolean: the call finished with that `ok`; a call that hasn't run satisfies neither value;
- `malformed`: a boolean: whether the call's argument text wasn't JSON (§14);
- `matches`: a regular expression (ECMA-262, as in §3.2): the call finished and its result text contains a match:
  for `ok: true` the result, a string as it is and anything else in canonical form (§1), for `ok: false` its error.

`same: call` compares a call's tool and its arguments (canonical form; the arguments it ran with, §5.3), and a step's
calls the same way, in order; `same: result` also compares how the calls finished: `ok` and the result or error
(canonical form), so a call that hasn't run is never the same by result. Cline ends a run at the fifth identical call
in a row (`{streak: calls, same: call, min: 5}` on `post_response`, with `core_end`); MiMo Code reminds the model after
three steps with the same calls (`{streak: steps, same: call, min: 3}`); OpenHands takes four identical calls with
identical results for a loop (`same: result`); Cline counts a mistake for each step whose calls all failed and ends
at the third (`{streak: steps, where: {ok: false}, min: 3}`); SWE-agent ends at the third command timeout in a row
(`{streak: calls, where: {tool: bash, matches: "^The command .* timed out"}, min: 3}` on `post_tool`); a `post_tool`
hook with `{streak: calls, where: {tool: submit, ok: true}, min: 1}` ends a run once its completion tool succeeded.
A guard that must not fire again for the same streak counts from its own firing: `since: "@fired"`.

**Changes** (since 0.7.6). `{changed: <member>, of: <hook id> | [<hook id>, ...]}` holds when the hook's `with`
member of that name, a string filled with the host's values as the hook fires (§2.1), differs from the text it had
when this hook, or a hook `of` names, last fired in this run (the latest such `hook` entry whose decision is neither
`allow` nor `failed`); it holds too when none of them has fired in this run, so a first turn always says it. The
comparison is of the filled text, character for character: a note whose clock changes every minute compares a member
without the clock. The member is a string member of the hook's `with` and, with `of`, of each named hook's (a built-in's
`with` may hold one more string member for it, `key`, which the built-in doesn't otherwise read, §6). pine says its
note in front of a task's message only when it says something new apart from its clock (`when: {changed: key}`); Nod
adds its owner context in front of a later turn's message when it differs from the copy the conversation last got,
the first turn's included (`when: {changed: text, of: owner_context}`, §5.4 `before`). The engine keeps the filled
text of each hook's firing for this; a replay fills it again from its recorded values.

**Order.** The engine checks a hook's conditions in its list's order, first those that read only the log, then
`changed` (which asks the host for its values), then `messages` counts, then `tokens` counts, and stops at the first that doesn't hold; it asks the host for a count only
when all the others hold.

**The host's token count.** When a hook's `when` has a `tokens` count or its `cut` counts tokens (§5.6), the engine
asks the host to count, once for the hook, before the hook runs (and after its other conditions held): it hands the host the hook input as built so far
(without `view`) and gets `{tokens: <n>}`, or with a cut that counts tokens `{tokens: <n>, messages: [<n>, ...]}`, a
non-negative integer for each message of the conversation in `context`, in order (§5.6); either may also carry
`window`, the model's context window in tokens as the host knows it (a non-negative integer). Anything else is an
infrastructure failure. The host counts as the harness does: the provider's reported usage of the last reply and an
estimate of what came after it (pi, Kimi Code, OpenCode, Claude Code), a tokenizer (Copilot CLI's o200k), characters
divided by four (Gemini CLI, Prime Agent); which is the host's, as the estimate is part of the original's code, not of
its decisions. The hook input carries the count as `tokens`.

**Bounds relative to the window.** Most harnesses compact at a share of the model's window or a reserve below it,
and the window is the model's, so a `tokens` count's `min` or `max` may be `{window: <f>, less: <n>}` (`f` a
non-negative number, `n` a non-negative integer, default 0): the bound is `f` × the host's `window` − `n`, compared as
a number. pi compacts when its count exceeds the window less 16,384 tokens (`min: {window: 1, less: 16383}`), Qwen
Code at 70 % of it (`min: {window: 0.7}`), Goose at 80 %. When the host's answer has no `window`, or `0` (a model whose
window the harness doesn't know, where pi and Kimi Code never compact), a condition with such a bound doesn't hold. A replay takes the counts from its recording (§14), so
the log stays a function of the harness and the recordings.

**Lists of bounds** (since 0.7.5). Several harnesses compact at the smaller of two thresholds, so a `tokens` count's
`min` or `max` may be a non-empty list of bounds, each a number or `{window: <f>, less: <n>}`. `min` holds when the
count reaches the smallest bound of the list, `max` when the count is at most the largest. A window bound drops out of
its list when the host's answer has no `window`, or `0`; a list with no bound left doesn't hold (a single window bound
is a list of one). Codex compacts at the smaller of its configured limit and 90 % of the window (`min: [20000,
{window: 0.9}]`; at the limit when the window is unknown); Claude Code, with its percentage override `p`, at
min(⌊(W − 20,000) × p⌋, W − 33,000) (`min: [{window: 0.22, less: 4400}, {window: 1, less: 33000}]` for 22 %); MiniMax
Code above the smaller of its automatic trigger and its configured one (`min: [174436, 28001]`: it compares with `>`,
so each bound is the trigger plus one). A threshold that is the larger of several bounds is several conditions, which
must all hold (the host is still asked once): Continue CLI compacts at W − M − min(max(M, ⌈0.2 (W − M)⌉), 15,000), M =
⌈min(0.35 W, 64,000)⌉, which is 0.3 W, 0.65 W − 15,000 or W − 79,000, whichever is largest (`when: [{count: tokens,
min: {window: 0.3}}, {count: tokens, min: {window: 0.65, less: 15000}}, {count: tokens, min: {window: 1, less:
79000}}]`).

**Rounding.** A bound is compared as a number, without rounding: `f` × `window` − `n` in IEEE 754 double precision
(each engine computes the same product), and a count reaches it when it is at least that number. A harness that rounds
its threshold (Codex's ⌊0.9 W⌋, Claude Code's ⌊(W − 20,000) × p⌋, Continue CLI's ⌈0.35 W⌉) compares the same whenever
the rounded term is a whole number, as at every window these harnesses were recorded with (272,000, 200,000 and
40,000); at another window the file's condition can hold one or two tokens later than the original's.

**Checks.** `when` is checked with the harness (§2): a unit or form that doesn't exist, a `changed` member that isn't
a string member of the hook's `with` (or of a hook `of` names), an `of` that names no hook, a `messages` or `tokens`
count on an event that doesn't have it, `since` with `messages` or `tokens`, a count without `min` and `max`, a list
of bounds that is empty or on another unit than `tokens`, a `where` member that doesn't exist, a tool id that isn't declared, or a `matches` that isn't a valid regular
expression makes the harness invalid.

### 5.6 The cut: `cut`

A compaction keeps the newest part of the conversation and summarises the rest; where it cuts is again a budget and a
rule about which message may come first. A `pre_request`, `post_response` or `stop` hook may declare `cut: {tokens: <n>, at:
<rule>}` or `cut: {messages: <n>, at: <rule>}` (a positive integer; `at` optional, default `turn`), and its input then
carries `cut: {index, keep}` and, when the cut splits a turn, `turn_start`, computed from the hook input's `context`
(on `post_response`, the request the reply answers). A `stop` hook may declare `cut` too: it can't replace the
context, but its handler can send a summary of its own through a launched run (pi compacts after a run's last reply,
open point 2 in Appendix B):
- The **cut points** are the conversation's messages (after the context messages) that `at` allows first: `turn`
  every message but a tool message (so a call is never parted from its result), `user` the user messages, `any` every
  message.
- Walking back from the newest message, each message's size is added: with `tokens` the host's count for it (the
  `messages` of its answer, §5.5), with `messages` one. At the first message where the sum reaches the budget, the
  cut is the first cut point at or after it, or, when there is none, the last cut point. When the sum never reaches
  the budget, the cut is the first cut point; when there are none, the first message of the conversation.
- `index` is the cut's index in `context`, `keep` the number of messages from it to the end, so a handler that keeps
  them answers `replace_context` with this `keep` (§5.4); `turn_start`, when the message at `index` isn't a user
  message, is the index of the newest user message before it, if there is one (pi summarises such a split turn's
  start apart from the rest).

pi and Prime Agent keep about 20,000 tokens of the newest messages and cut at a user or assistant message
(`{tokens: 20000, at: turn}`); Code Puppy and Factory Droid keep whole exchanges within a budget; the handler still
writes the summary (a model request, §13.1) and arranges what stays (§5.4). `cut` on another event than
`pre_request`, `post_response` and `stop`, or with neither or both of `tokens` and `messages`, makes the harness
invalid.

---

## 6. Built-in handlers

Every engine implements these identically. They read only `view`, `step` and `with` (a hook's `when`, §5.5, is
checked before any of them runs).

**Seen results only, for passing.** What makes a check pass must be a result the model had
already seen when it made the call: a `view` entry with `step` < the current step. Example: a
model that sends `notes_read` and `notes_write` in the same response fails
`core_called_since` for the write, because it wrote the note before seeing what it held.
Parallel calls stay allowed; they just don't count as proof of use. What counts against a call
counts as soon as it has finished, same response included: the `since` call that resets
`core_called_since`, and the calls `core_count` counts. So `[notes_write, notes_write]` in one
response fails the second write, and two calls in one response can't get past `max: 1`.

| Built-in | `with` | Check passes iff | Failure text |
|---|---|---|---|
| `core_called_since` | `tool` (an id or a list of ids), optional `since` | a seen successful call of `tool` (of any listed tool) exists after the last successful call of `since` (or anywhere, without `since` or when `since` has no successful call); with `since: "@turn"`, made in the current turn | `{tool} not called since the last {since}` / `{tool} not called yet`; with `"@turn"`, `{tool} not called this turn` |
| `core_last_result` | `tool`, `path`, `eq` | the last seen successful call of `tool` has `eq` at `path` | `last {tool} result {path} is not {eq}` / `{tool} has no successful call yet` |
| `core_count` | `tool`, `max` | fewer than `max` successful calls of `tool` exist | `{tool} limit reached ({max})` |
| `core_deny` | `text` | never | `{text}` |
| `core_context` | `text`, optional `wrap`, `message`, `role`, `join`, `lead`, `before`, `transient`, `key` | always; returns `add_context` with `text` (and the others but `key` as given) | — |
| `core_replace` | `text`, optional `key` | always; returns `replace` with `text`, whole | — |
| `core_end` | optional `text` | always; returns `end` (with `text`, excerpted as a hook text, §5.4) | — |
| `core_defer` | optional `text` | always; returns `defer` (with `text`, excerpted as a hook text, §5.4) | — |

`tool`, `since`, `path` and `text` are strings, `max` is a non-negative integer, `eq` is any JSON
value; `core_context`'s `wrap` is a boolean, allowed where an `add_context` takes it (§5.4), its `message` an
object as §5.4 has it, allowed on `session_start` only, and `role`, `join`, `lead` and `transient` are allowed with
`wrap: false` as §5.4 has them, and `before` on `user_prompt`. `key`, a string, is there only for a `changed`
condition to compare (§5.5). A `session_start` hook that runs `core_context` with a `message` may say `refresh:
request` (§2.1). The strings of `with` are filled with the host's values
when the hook fires (§2.1), so `core_context` adds a reminder with the date without a handler. `core_called_since` also takes a non-empty list of distinct tool ids as `tool`: the check
passes if any of them qualifies, and `{tool}` renders as the ids joined by
` or ` in the listed order (`notes_list or notes_read not called yet`); a one-id list behaves as
the id. `since` may also be the reserved value `"@turn"` (an `@` can't occur in a tool id, §3.1):
then only calls made in the current turn count, those with `step` > `turn` (§5.3). A run that
spans several user messages asks "this turn" that way, which no tool id can express.
"Successful" is `ok: true` in the view. `core_called_since` uses its first failure text
when `since` has a successful call, else the second. `path` is a `.`-separated list of object
member names and array indexes (`0`, `1`, …, no leading zeros); `""` is the result itself; a
path that leads nowhere fails the check, and `eq` is compared by canonical form.
`{tool}` (an id), `{since}` and `{path}` render as given, `{max}` and `{eq}` as canonical JSON.

**A failed check becomes the event's push-back decision:**

| Event | Failed check becomes |
|---|---|
| `pre_tool`, `user_prompt`, `interrupt` | `deny` (`core_defer` aside) |
| `stop` | `continue` (`core_end` aside) |
| `post_tool` | `add_context` (the result stays; the note is appended) |
| `pre_request` | not allowed (validation error), except `core_context` and `core_end` |
| `session_start` | not allowed (validation error), except `core_context` |
| `post_response` | not allowed (validation error), except `core_end` |
| `pre_check` | not allowed (validation error) |

A passed check is `allow`. `core_last_result` replaces v0.3 checkpoints: "the user approved" is
the last result of the tool bound to the user.

`core_replace` (since 0.7.6) admits `text`, filled with the host's values as the hook fires, as the user's message
(§5.4), on `user_prompt` only: a launched run's question written in its file, as pine's judge is asked between a
goal's rounds, needs no handler.

`core_end` (since 0.7.4) ends the run with `harness_end` (§5.4) on `pre_request`, `post_response`, `post_tool` and
(since 0.7.8) `stop`, the events that take `end`; on any other event it makes the harness invalid. With a `when` (§5.5) it is an end rule
without a handler: a guard over repeated calls, a limit of the harness's own, a completion tool. `core_context` with a
`when` is a reminder on a schedule.

`core_defer` (since 0.7.8) defers the call (§5.4) on `pre_tool` only; on any other event it makes the harness
invalid. One line asks before a tool runs: `{on: pre_tool, match: [send, pay, delete], run: core_defer, with: {text:
"Send this?"}}`. In a child run it fails the hook (§5.4).

New built-ins are added only when a real harness needs one.

---

## 7. The log

JSON Lines, one canonical object per line, `seq` from 1. Entry types:

| `type` | Members |
|---|---|
| `run_start` | `harness_hash`, `depth`, `session?: {id, position, carry?}` (§13.3) |
| `system` | `text` (the assembled system prompt, §9.1) |
| `user` | `text`, `detached?` |
| `assistant` | `step`, `text`, `tool_calls: [{call_id, tool, args, args_text?, malformed?}]`, `reasoning?`, `reasoning_opaque?`, `usage?`, `finish?`, `failure?`, `cached?` |
| `hook` | `hook`, `event`, `decision`, `text?`, `args?`, `shown?`, `args_text?`, `calls?`, `keep?`, `wrap?`, `message?`, `messages?`, `system?`, `keep_reply?`, `replace_context?`, `role?`, `join?`, `lead?`, `before?`, `transient?`, `request?`, `sticky?`, `results?`, `call?`, `render?`, `carry?`, `result?`, `call_id?` |
| `tool_result` | `call_id`, `tool`, `ok`, `result` or `error` |
| `interrupt` | `source`, `text`, `step` |
| `detached` | `id`, `text`, `step` (§13.2) |
| `values` | `values` (§2.1) |
| `attempt` | `step`, `text` |
| `history` | `messages` (§13.1) |
| `resume` | `messages` (§13.3) |
| `harness_changed` | `harness_hash` (§12.3) |
| `run_end` | `reason`: `stop` \| `limit` \| `infra_failure` \| `host_end` \| `harness_end` \| `deferred`; `deferred?` (§8), `carry?` (§13.3), `result?` (§5.4) |

**Reasoning** (the model's thinking tokens) is always logged when the provider returns it:
plain text as `reasoning`, an encrypted or signed blob as `reasoning_opaque: {provider, data}`
(`provider` a string, `data` any JSON value). The log is the training data, and reasoning is its
most valuable part. A response that breaks this shape (§14 gives it) is an infrastructure
failure.

`call_id` is the id the model response gave the call (§14) if that is a non-empty string which no
earlier call in the log has (calls earlier in the same response included) and which isn't of the
engine's form `c<digits>-<digits>`. Otherwise the engine names the call `c<seq of the assistant
entry>-<index>`, with `index` counting the response's tool calls from 0. The model sees the ids it
wrote; the engine's form stays free for calls without one; and ids unique in the log keep each call's
entries, and a child's `parent_call` (§10), apart.

A `tool_result`'s `tool` is the declared tool the call ran as (§8.3), or the name as the model wrote it (or a
`post_response` `modify` renamed it) when it resolves to none. A `user` entry with `detached` is the result of a
detached run delivered as the next user message, `detached` its tool or handler (§13.2). A `values` entry holds the
host's values of refreshed names when they change (§2.1). An `attempt` entry is written by the engine for each request
the host abandoned or sent again before the response it hands over (the response's `attempts`, §14): `text` is the
host's words for it (`HTTP 429`, `empty reply`, `stream broke after output`), `step` the step of that response. The
policy (how often, after what, how long to wait) is the host's; the log keeps that it happened, which 18 of the 34
rebuilt harnesses do. A `history` entry holds the messages of the caller's conversation a launched run starts from
(§13.1), after the messages its session's earlier runs give (§13.3), in the neutral request's form (§9), written once, after the `system` entry, when there are any: they are rendered, but they are
no calls of this run, so they are in no view and no count (§5.5). A `resume` entry (since 0.7.8) holds the
conversation a deferring run handed over (§13.3), in the same form, written once, after the `system` entry, in place
of a `history` entry; the `tool_result`s that follow it answer its last reply's deferred calls, and neither the
messages nor those results are calls of this run (no view, no count). `values`, `attempt` and `detached` entries are not rendered, and only `detached` ones are in the
view (§5.3).

`run_end`'s `deferred` (since 0.7.8) lists the ids of the calls that ended the run with `deferred`, in the order of the
reply's calls (§8); its `result` is the `result` of the `end` that ended the run with `harness_end` (§5.4), when that
`end` has one.

`args_text` is the call's argument text (§9.4), written in the form of the harness that ran the call, present
only when it differs from the canonical form of `args`. The model's own text for the arguments (a response
call's `raw`, §14) isn't logged: `args_text` holds what the model is shown. A call whose argument text
wasn't JSON (§14) is logged with `args: {}` and `malformed`: the text as the model sent it. `usage`, `finish`,
`failure` and `cached` are the model response's (§14), as the host gave them. The `assistant` entry always logs the response
as the model sent it; what hooks made of it (§5.4) is in the `hook` entries that follow.

Entries of a child run (§10) are written inline with `depth` = parent depth + 1 and
`parent_call` = the `call_id` of the `core_spawn` call. Top-level entries carry neither member,
except `run_start`, which always carries `depth`.

Member details: `assistant.text` is `""` when the response has no text, and `tool_calls` is
`[]` when it has no calls. A `hook` entry is written for **every** hook that runs, `allow`
included, in chain order (§5.2); it carries `call_id` on tool events (`pre_check`, `pre_tool`, `post_tool`),
`text` when its decision has one, `args` for a `modify` on `pre_check` or `pre_tool`, `shown` for one on
`pre_check` and `args_text` with `shown: modified` when the argument text differs from the canonical form of
`args` (§5.4), `calls` for a `modify` on `post_response`, and `keep`, `wrap`, `message`, `messages`, `system`,
`keep_reply`, `replace_context`, `role`, `join`, `lead`, `before`, `transient`, `request`, `sticky`, `results`, `call`
(the host-run calls with their ids, §5.4), `render`, `carry` and `result` when the decision has them (`replace_context` as given, its `text` excerpted unless
its `wrap` is `false`). A
`tool_result` carries `result` iff `ok`, else `error`. An optional member is left out, never `null`.
Every line ends with `\n`.

---

## 8. The run loop

1. Top-level run: ask the host for its session (§13.3). Log `run_start` (a malformed session then ends the run with
   `infra_failure`). Top-level run with live texts: log `values` (§2.1). Run `session_start` hooks. Assemble and log
   `system` (§9.1). A run that starts from its session's earlier runs or its caller's history logs `history` (§13.1,
   §13.3). A run that resumes a deferring run's conversation (§13.3) logs `resume` instead, then a `tool_result` for
   each deferred call, in the order of the calls, without hooks, and goes to step 3 without a user message (its
   first turn, `turn` 0, like `start: request`).
2. Top-level run: take the results of detached runs the host hands over (§13.2); a `next_turn` one waiting from
   earlier, or now, is the next user message (the first of them). Else ask the host for the next user message; if
   the conversation has none left, ask the host for the results of `next_turn` runs still running (it waits for
   them), and if there are none, end with `stop`. A message that isn't a string is an infrastructure failure. Run
   `user_prompt` hooks. If denied, go back to 2. Else log `user`: the message, or the text of the chain's last
   `replace` (with `detached` for a detached run's result). A top-level run whose file says `start: request` skips
   this step the first time: its first turn (`turn` 0) has no user message, no `user_prompt` hooks and no `user`
   entry, and its first request is what the system prompt, the context messages and its `pre_request` hooks make
   (AIDE builds every request from its solution tree, a system message alone). A later turn asks the host as usual.
   A `core_spawn` child's task is always its first message (§10).
3. **Step.** If `steps_used ≥ max_steps`, end with `limit`.
   1. Top-level run only: take a replacement harness (§12.3), then deliver queued interrupts
      (§11), then take the results of detached runs (§13.2). Log `values` for the refreshed names whose values
      changed (§2.1).
   2. Run `pre_request` hooks. `end` → end with `harness_end`.
   3. Render the request (§9) and call the model. `steps_used += 1`. Log an `attempt` for each of the response's
      `attempts` (§7), then `assistant`.
   4. Run `post_response` hooks; a decision's `call`s run right after its hook entry (§5.4). `end` → end with
      `harness_end`. `retry` → next step, none of the
      reply's calls run. A response that failed (`failure`, §14) and that no hook retried or ended →
      end with `infra_failure`. Otherwise the reply's calls are those of the chain's last `modify`, or
      all of them.
   5. For each of those calls, **in order**:
      - If `tool_calls_used ≥ max_tool_calls`, end with `limit`.
      - `tool_calls_used += 1`.
      - A name that resolves to no declared tool (§8.3) → `tool_result` with `ok: false` and the `unknown_tool` text
        as `error` (§8.2). No hooks run.
      - A call of a tool with `max_per_reply` (§3.2) that has that many calls of the same tool before it among the
        reply's calls (those that run, in their order) → `tool_result` with `ok: false` and the `over_reply_limit` text
        as `error` (§8.2). No hooks run.
      - Run `pre_check` hooks. `reject` → `tool_result` with `ok: false` and its `text` as `error`. No more hooks
        run.
      - A call whose argument text wasn't JSON (`malformed`, §14) and that no `pre_check` hook
        modified → the `malformed_arguments` text; arguments that fail the tool's check → the
        `invalid_arguments` text, with the reasons of §8.1. No more hooks run. (The default texts are
        fixed so that every engine and every schema library produces the same tokens.)
      - Run `pre_tool` hooks. If denied → no execution; the deny is the result (§9.3). If deferred (§5.4) → no
        execution, no result: the call waits (below).
      - Execute: the tool's binding, or for a tool with `launch` its launched runs (§13.1). A binding that answers
        `{deferred: true}` (§3.3) → no result: the call waits. Else log `tool_result` and run `post_tool` hooks.
        `end` → end with `harness_end`.

      With `tool_concurrency: parallel` the calls go through this list up to their execution, in order (a
      `core_spawn` call runs there); then the host runs the rest together and hands their answers over in the order
      they finished, and each is logged, followed by its `post_tool` hooks, in that order (an `end` leaves the later
      answers unlogged). Grok Build, Claude Code, Gemini CLI, OpenHands and Goose run a reply's calls concurrently
      and show the results in the order they arrived (§9.3).
   6. If a call waits (deferred) → end with `deferred`, its `run_end` listing the waiting calls' ids in the order of
      the reply's calls (since 0.7.8; the reply's other calls have run). Else, if there were tool calls → next step.
   7. No tool calls → if this turn has had fewer than `limits.max_continues` `continue`
      decisions, run `stop` hooks; otherwise skip them (the model may stop). `end` → end with `harness_end`. If
      `continue` → next step. Otherwise the turn ends: go to 2. The `continue` count resets when a new user
      message is admitted.

**The check.** A tool's `check_arguments` (else the file's, else `schema`) says how its arguments are checked:
`schema` against its input schema (§3.2); `required` only that they are an object with every member the input
schema's `required` lists (Crush and Continue CLI name the first missing member and let types through); `none` not
at all (each tool decodes its arguments itself and answers in its own words, as Codex, Grok Build, fx, Goose and
others do). With `required` the reasons are §8.1's rules 1 and 2.1 (or the host's); a call whose text wasn't JSON
fails at every level. `core_spawn` is always checked against its schema.

A deny never ends the run. Only limits, infrastructure failures, the host, the end of the
conversation, a hook's `end`, or a deferred call do. Only a top-level run defers: a child run's call that a binding
answers `{deferred: true}` is an infrastructure failure, and a `defer` there fails its hook (§5.4). A one-shot host is a conversation with one user message. The host may end the
run whenever it is asked for something (a user message, a model response, a binding's answer):
the run ends with `host_end` (§12.2).

**The current step** is the number of model requests made so far, counting every run in the log
(child runs included, §10): `0` before the first request, `n` for everything that follows the
`n`-th request up to the next one (its tool calls, `stop`, interrupts delivered before request
`n + 1`). The `step` members of the log and the hook input hold this number, so `step` `n` is
line `n` of `expected.requests.jsonl`. `steps_used` and `tool_calls_used` count a run's own
requests and calls and those of its children.

### 8.1 Why arguments fail

Whether arguments fit a tool's input schema is JSON Schema's verdict (§3.2). Why they don't is the
engine's own text, built from the schema and the arguments by the rules below, never from a schema
library's messages: so the model learns what to fix, and every engine says it in the same tokens.
The reasons are joined with `; `. When the rules find none, the reason is `does not match the
input schema`.

Let `S` be the input schema and `A` the arguments.

1. If `S` has `type: "object"` and `A` is not an object: `the arguments must be a JSON object`.
   No other rule applies.
2. If `A` is an object:
   1. each name in `S.required`, in its order, that `A` lacks: `missing required member <name>`;
   2. if `S.additionalProperties` is `false` and `S` has no `patternProperties`: each member of
      `A` that `S.properties` doesn't declare, its names in the order of canonical JSON (§1):
      `unknown member <name> (members: <names>)`, where `<names>` are `S.properties`' names in
      that order joined with `, ` (`(no members)` when it declares none);
   3. each member of `A` that `S.properties` declares, in the same order, checked against its
      schema `P`: the first row below that fails gives `<name>: <reason>`, and a value that fails
      none gives no reason.

| Row | Applies when | Fails when | Reason |
|---|---|---|---|
| `P` is `false` | always | always | `not allowed` |
| `type` | always | the value is of none of the types (an integer is a number without a fractional part) | `must be ` + `a string`, `an integer`, `a number`, `a boolean`, `an object`, `an array` or `null`, several joined with ` or ` in `type`'s order |
| `enum` | always | no entry has the value's canonical form | `must be one of ` + the entries' canonical forms joined with `, ` |
| `const` | always | its canonical form differs from the value's | `must be ` + its canonical form |
| `minLength` | the value is a string | it has fewer code points | `at least <n> characters (it has <k>)` |
| `maxLength` | the value is a string | it has more code points | `at most <n> characters (it has <k>)` |
| `pattern` | the value is a string | the pattern doesn't match (§3.2) | `must match the pattern <pattern>` |
| `minimum` | the value is a number | value < n | `at least <n>` |
| `exclusiveMinimum` | the value is a number | value ≤ n | `more than <n>` |
| `maximum` | the value is a number | value > n | `at most <n>` |
| `exclusiveMaximum` | the value is a number | value ≥ n | `less than <n>` |
| `minItems` | the value is an array | it has fewer items | `at least <n> items (it has <k>)` |
| `maxItems` | the value is an array | it has more items | `at most <n> items (it has <k>)` |

Numbers are written in canonical form (§1). Every reason names a real violation, so it can be
incomplete (a nested schema, `allOf`, a `$ref`) but never wrong. For example, with
`required: [name, reason]`, `additionalProperties: false` and `reason: {type: string, minLength: 20}`,
the arguments `{"name": "shopping", "value": 3}` get `invalid arguments: missing required member
reason; unknown member value (members: name, reason)`, and `{"name": "shopping", "reason": "aaaa"}`
get `invalid arguments: reason: at least 20 characters (it has 4)`.

A host MAY supply the reasons instead, as one text: its own validator's messages, as a rebuild of
another harness needs them. The engine then uses that text for `{reasons}` (§8.2), and the rules
above when the host gives none. The reasons reach the model only through the logged `error`, so a
replay of the log doesn't need the host.

### 8.2 The engine's texts

The texts the engine writes into tool results can be worded in the file's `texts`. Each is a
template: `{name}` (a name of lowercase letters and `_`) is a placeholder, replaced by its value;
every other character stays as written. Values are not escaped and not read again. A template may use
only its own placeholders; any other `{name}` makes the harness invalid.

| `texts` member | For | Placeholders | Default |
|---|---|---|---|
| `unknown_tool` | a call of a tool the harness doesn't offer | `tool`, `args`, `args_indented`, `host` | `invalid arguments: unknown tool` |
| `invalid_arguments` | arguments that fail the input schema | `tool`, `args`, `args_indented`, `reasons` | `invalid arguments: {reasons}` |
| `malformed_arguments` | an argument text that isn't JSON (§14) | `tool`, `text`, `parse_error` | `invalid arguments: the arguments must be a JSON object` |
| `over_reply_limit` | a call beyond its tool's `max_per_reply` (§3.2) | `tool`, `max` | `{tool} was not run: at most {max} calls of it per reply` |
| `deferred_expired` | a deferred call the host answers as expired (§13.3) | `tool` | `{tool} was not run: no answer came in time` |
| `tool_error` | how a failed result is shown (§9.3) | `error` | none: the canonical form of `{"error": <error>}` |

`tool` is the name the call shows (§8.3): as the model called it (or a `post_response` `modify` renamed it), or the
tool it resolved to with `name_shown: resolved`; `host` is the host's part of the text, from the name and the argument
text (`""` when the host gives none), as Qwen Code, Gemini CLI, omp, Factory Droid and ZCode suggest the tools a name
was likely meant to be; `args` is the
call's argument text in the harness's form (§9.4) and `args_indented` the same with two-space indentation, as that
form defines it, both of the arguments that were checked: after a `pre_check` `modify` the modified ones, written
as `shown: modified` would show them (§5.4), whatever `shown` says; `reasons` are those of §8.1, joined with `; `,
or the host's; `text` is the argument text as the model sent it and `parse_error` the response's
`parse_error`, `""` when it has none (§14), in the host's words: a harness whose malformed-arguments text is computed
in full by its reader (Mistral Vibe's EOF note, ZCode's head and length) writes `malformed_arguments: "{parse_error}"`
and lets the host's reader write it; `error` is the result's `error`; `max` is the tool's `max_per_reply` in
canonical form. For `deferred_expired`, `tool` is the name the deferred call shows in the resumed run. Every placeholder may be written `{name:json}`:
its value as inside a JSON string, without the quotes (§2.1 step 4), for texts that are JSON envelopes (Mistral
Vibe, Code Puppy: `{"error":"Unknown tool name: '{tool:json}'"}`). The first three make the
`error` that is logged. `tool_error` applies whenever a failed result is rendered, whoever wrote its
error, so a harness whose model sees errors as plain text says `tool_error: "{error}"`. pi 1.5.2's
words, for example (its validator's reasons come from the host, §8.1):

```yaml
texts:
  unknown_tool: "Tool {tool} not found"
  invalid_arguments: "Validation failed for tool \"{tool}\":\n{reasons}\n\nReceived arguments:\n{args_indented}"
  malformed_arguments: "Invalid arguments for tool \"{tool}\": {parse_error}\n\nReceived arguments:\n{text}"
  tool_error: "{error}"
```

### 8.3 Tool names

A call's name (as the model wrote it, or as a `post_response` `modify` renamed it) **resolves** to a declared tool:
the tool with that id; else the tool that lists it among its `aliases`; else, with `name_match: normalized`, the first
tool in member order (§1) whose id or one of whose aliases is the same name with ASCII letters in lower case and `_`
left out (Trae Agent runs `BASH` and `sequential_thinking`). A name that resolves to none is an unknown tool (§8). The
call runs as the tool it resolves to: its hooks are that tool's (`match`), the hook input's `call.tool` and the view
name it (§5.3), its arguments are checked by it, its binding is called, and its `tool_result` names it (§7).

Which name later requests show is the file's `name_shown`: `resolved` (the default), the tool it ran as (OpenCode,
Hermes Agent, OpenClaw and OpenHands show the real tool), or `model`, the name as written (Trae Agent keeps the
model's spelling); a name that resolves to none is shown as written either way. The `assistant` entry keeps the
model's name (§7); the request shows the name by the rendering harness's `name_shown` (§9).

---

## 9. Rendering: what the model sees

The engine produces a provider-neutral request: `system` (string), `tools` (list), `messages`
(list of `user` / `system` / `developer` / `assistant` / `tool` messages, after the context messages) and, when the
request has any, `params` (§9.5). Host adapters map it to a provider API without
changing any text. A `system` that is `""` is no message: an adapter sends no system prompt for it (pi sends none
for a call without one, and GPT-Researcher's fallback none for its report). Its exact shape, which `expected.requests.jsonl` records (§14):

```json
{"system": "<text>",
 "tools": [{"name": "<id>", "description": "<text>", "input": {}}],
 "messages": [{"role": "developer", "text": "<text>\n\n<text>", "parts": ["<text>", "<text>"]},
              {"role": "user", "text": "<text>"},
              {"role": "assistant", "text": "<text>",
               "tool_calls": [{"call_id": "call_8f2a", "tool": "<id>", "args": {}, "args_text": "<text>"}],
               "reasoning": "<text>"},
              {"role": "tool", "call_id": "call_8f2a", "tool": "<id>", "text": "<text>", "ok": false}],
 "params": {"max_tokens": 16384}}
```

A context message (§5.4) has `role` `system`, `developer`, `user` or `assistant` (an assistant one with `text` and
`tool_calls: []`, as any assistant message); one made by a `group` carries `parts`, its texts
in hook order (one or more), and `text`, those parts joined with `"\n\n"`, so an adapter that sends a message as one
text sends `text`, and one that sends parts (Codex's items) sends `parts`. A user, developer or system message of the
conversation carries `parts` when texts joined it or led it as parts (§5.4), with `text` likewise. No other message
has `parts`. A tool message carries `ok: false` when its call failed: its result was `ok: false` or a hook denied it
(Gemini CLI, Antigravity and Claude Code send a failure as a member, not a text; Goose ends a run on an empty reply
only if no result failed); a hook's `context` shows it too.

`tools` holds the entries of the harness's `tools` in member order (§1): the order the file declares
them, a tool whose id is an array index (`2`, `10`) first (with `tool_order: activation`, below, another order); a
tool with `offered: false`, or whose `offered` string is
`""` once filled (§2.1, for this request when it is live), is left out, and so is a tool the request's `params` don't
list in their `tools` (§9.5). A tool left out still runs when called (§8.3). A description that is a live text is
filled for this request (§2.1). `harness_hash` sees that order (§2).
After a live reload the tools are the new harness's, in its order: a tool it adds appears where it
declares it, and one it drops is gone (§12.3); a child run offers its own harness's (§10).

**`tool_order: activation`** (since 0.7.8) keeps the tool list's prefix stable for a provider's prompt cache, as Nod
appends a tool its skills load to the end of the list. The run's tools are ordered by when they became offered: at
`run_start`, at each `user` entry (a turn starts) and at `harness_changed` (§12.3) the order is the member order of
the tools offered then; at a `values` entry (§2.1), a tool whose `offered` string turns non-empty goes after the
tools already offered (several at once by their filled `offered` texts, a shorter one first, then by code points,
else in member order: a host that counts its loads, `1`, `2`, …, gives the order it loaded them in), and one that
stops being offered leaves the order. The request offers the tools in that order, the rules above deciding which.
The order is a function of the log, so a replay renders it alone. (Qwen Code's tools that are never offered,
`offered: false`, are untouched by it.) `output` schemas are not shown. An assistant message repeats its log entry's `text` and `tool_calls` (without
`malformed`), as a `post_response` `modify` and a `pre_check` `modify` with `shown: modified` changed them
(§5.4), and its `reasoning` and `reasoning_opaque` when the entry has them (§7); `usage`, `finish` and `failure`
are not part of the request. An assistant message's calls and tool messages show the name of §8.3 (`name_shown`).
An adapter sends a call's argument text (§9.4) where the provider takes the arguments as text.

Logged reasoning rides in the neutral request, but it reaches the model only as the host adapter
sends it, following the provider's rules (some require it within a tool loop, some reject it).
An adapter takes `reasoning_replay`:

- `none`: no logged reasoning is sent back;
- `turn`: that of the assistant messages after the request's last user message, the current tool
  loop (a push-back or added context that renders as a user message starts a new one, §9.3);
- `all`: all of it.

The Chat Completions adapter sends `reasoning` as the assistant message's `reasoning_content` and
never sends `reasoning_opaque` back. It sends a context message, and a system or developer message of the
conversation, as a message of its role with `text` as its content, a `developer` message as a `system` message (the
role every Chat Completions server takes), an assistant context message as an assistant message; a request's
`params` as body members of the same names, `response_format` in its form (§9.5). Its default is `turn` (0.5.5; before, `none`): what GLM, DeepSeek
and Anthropic ask for within a tool loop, at few extra tokens. A host that wants another value says so.
Other provider extras (caching) are out of scope.

### 9.1 System prompt

`prompt`, then for each `session_start` `add_context` without `message` in hook order: `"\n\n"` + wrapper (§9.2).
Nothing else: no host-authored text. A `session_start` `add_context` with `message` is a context message instead
(§9.3). A `replace_context` with `system` sets the system prompt of later requests (§5.4). When `prompt` is a live text
(§2.1), the `system` entry logs it as written, and each request's system prompt is it filled with the run's values,
followed by the rest of the entry's text.

### 9.2 The wrapper

Every hook decision the model sees is rendered as:

```text
<hook event="{event}" id="{hook id}" decision="{decision}">{text}</hook>
```

Inside `{text}` the only escape is `</hook>` → `&lt;/hook>`. Attribute values never need
escaping (ids and names are restricted).

Interrupts use their own wrapper: `<interrupt source="{source}">{text}</interrupt>`, with the
same escape for `</interrupt>`.

### 9.3 Placement

| Situation | What the model sees |
|---|---|
| tool result, `ok: true` | the result: a string as-is, anything else as canonical JSON |
| tool result, `ok: false` | `{"error":"<error>"}` (canonical JSON), or the harness's `tool_error` text (§8.2) |
| `pre_tool` `deny` | the tool message for that call is the wrapper alone; with `wrap: false`, the text itself |
| `pre_tool` `modify` | the tool message is the wrapper (`text` or `args changed`), `"\n"`, then the result |
| `post_tool` `replace` | the tool message is the wrapper alone; with `wrap: false`, the text itself |
| `add_context` on a tool event | appended to that call's tool message: `"\n\n"` + wrapper |
| `add_context` on `user_prompt` | appended to the user's text: `"\n\n"` + wrapper |
| `add_context` on `interrupt` | appended to the interrupt's message: `"\n\n"` + wrapper |
| `add_context` on `pre_request`, `stop`; `stop` `continue` | a user-role message with the wrapper |
| `add_context` on `user_prompt`, `pre_request`, `stop` and `continue`, with `wrap: false` | a message of its own (a user message, or of its `role`): the text itself; with `join`, a part of the message before it or appended to it; with `lead`, the first part of the message after it or written before it (§5.4) |
| `add_context` on `user_prompt`, unwrapped, with `lead` or `before` | leading the user's message (its first part, or before it with `join`), or a message of its own in front of it (§5.4) |
| `add_context` on `session_start` with `message` | a context message: the text itself, alone or as a part of its group's message; with `lead`, leading the conversation's first message; an `assistant` one an assistant message without calls |
| delivered interrupt | a user-role message with the interrupt wrapper |
| `replace_context` | the messages after the system prompt and the context messages, except the newest `keep`, are replaced by one user-role message: the wrapper, or with `wrap: false` the text itself |
| `replace_context` with `messages` | the messages after the system prompt and the context messages are replaced by the list's: kept messages as they were, new ones as their text (placed as §5.4 says), a `{context}` item's context messages moved to its place |
| `pre_request` `rewrite` | the named tool messages are the given texts, from this request on (with `transient: true`, in this request only) |
| `transient` | the message (or call and tool message) is in the requests until it leaves: after the next request, or once a call of a declared tool has run |
| `replace_context` with `system` | the system prompt of this and later requests is `system` |
| `user_prompt` `replace` | the user's message is its text (the `user` entry), without the wrapper |
| `history` (a launched run, §13.1) | its messages, as they are, first in the conversation, after the context messages; each a message of its own |
| `post_response` `call` | nothing; with `render: true`, the reply's assistant message carries the calls after its own, and their tool messages follow its own, in log order |
| `history` (a session's earlier runs, §13.3) | each earlier run's task as a user message and its answer as an assistant message without calls, first in the conversation (before a launched run's history); each a message of its own |
| `post_response` `modify` | the assistant message carries the listed calls, in that order, under their names; their tool messages follow in that order; a call left out has none |
| `post_response` `retry` | without `keep_reply` the reply's assistant message is gone; a `replace_context` in it replaces the messages before the reply (after the context messages) as that decision does, its wrapper with `decision="replace_context"`; its `text` is a user-role message after them: the wrapper, or with `wrap: false` the text itself, alone or placed as §5.4 says |
| `pre_check` `modify` | with `shown: modified`, the call carries the modified arguments and their text; with `shown: model`, nothing changes |
| `pre_check` `reject` | the call's tool message is its result, `ok: false`: the `text` as a failed result |
| `resume` (§13.3) | its messages, as they are, first in the conversation, after the context messages; each a message of its own; its last reply's deferred calls get their tool messages, in the order of the calls, after the reply's other tool messages, from the `tool_result`s that follow |
| `allow`, `failed`, `end`, `defer`, a `deny` on `user_prompt` or `interrupt` | nothing (a deferred call has no tool message in its own run) |

When several decisions concern one call, its tool message is built from its log entries in log
order: each `modify` adds its wrapper and `"\n"`; then comes the body, which is the `deny`
wrapper if a hook denied the call, else the wrapper of the last `replace`, else the result; then
each `add_context` adds `"\n\n"` + wrapper. The tool messages follow their assistant message in
the order their calls finished, the order of their `tool_result` or deny entries in the log (with sequential calls,
their call order); a call that never finished (the run ended first) has none. The `add_context`
decisions of a denied user message or interrupt are dropped with it.

**The context messages** come first, after the system prompt: those of the latest `session_start` chain, in the
order of their first texts (§5.4). Then comes **the conversation**, everything else, in log order: a launched run's
`history` messages first (§13.1), then its task.

Several user-role contributions in a row are **merged** into one user message, joined by
`"\n\n"`, in log order; the user's own messages count as contributions. The messages a
`replace_context` keeps stay as they were: the first of them doesn't merge into the message before it. A
**message of its own** doesn't merge into the message before it, and nothing merges into it: the unwrapped text of a
`retry`, of an `add_context` or of a `continue` (`wrap: false`), a new user message of a `messages` list, and every
context message (the conversation's first message doesn't merge into the last context message), and every `history`
message (§13.1). Only a text that
says `join` or `lead` (§5.4) becomes part of a neighbour; it joins or leads a message of its own too.
System and developer messages of the conversation come from unwrapped texts and `messages` items with that `role`, or
from context messages a `{context}` item moved.

**Leaving.** A `transient: request` message is rendered in every request up to the next `assistant` entry after it
(the request it was added for) and not after; a `transient: until_tool` message up to the first `tool_result` after it
of a call that resolves to a declared tool of the rendering harness and isn't itself transient. A message a
`replace_context` keeps keeps its `transient`. A `retry`'s `replace_context` replaces the conversation the reply
answered, its hook input's `context`, so its indexes reach the `transient: request` messages of that request too
(SWE-agent replaces a re-ask's pair with the next one).

### 9.4 The argument text

The **argument text** of a call is the text of its arguments that goes back to the model. Every later
request shows the model its earlier calls, and a provider that takes arguments as text (Chat Completions'
`arguments`) gets this text; it is also the `{args}` of the engine's texts (§8.2). So it is part of what the
model sees, as much as the prompt or a tool result.

Real harnesses don't send back the text the model wrote. They parse the arguments and write them again with
their language's JSON writer, and writers differ: in the order of members, in which characters they escape,
in how they write numbers. pi (TypeScript) writes the parsed value with `JSON.stringify`; Hermes Agent (Python)
writes it with `json.dumps(…, sort_keys=True)`. A model that wrote `{"path": "a.txt", "content": "é"}` is
shown `{"path":"a.txt","content":"é"}` by one and `{"content":"\u00e9","path":"a.txt"}` by the other, from
its second request on. A rebuild that writes differently than its original changes those tokens.

So a harness names the form of its argument text, `argument_text`, and there are exactly four, one of them in two
variants. Each
reproduces what one real harness sends byte for byte and is in the spec because a recorded harness needed it:

| `argument_text` | Writes what this writes | Needed by |
|---|---|---|
| `model_order` (default) | ECMAScript: `JSON.stringify(JSON.parse(text))` | pi 1.5.2 (TypeScript), Mouseion's first rebuild: 18 recordings replay byte for byte |
| `sorted_ascii` | Python: `json.dumps(json.loads(text), separators=(",", ":"), sort_keys=True)` | Hermes Agent 0.22.6 (Python), Mouseion's second rebuild: its source writes arguments so (`_canonicalize_tool_call_arguments`), and a recorded Terminal-Bench trial shows them sorted |
| `as_sent` | nothing: `text` itself, as the model sent it | mini-swe-agent 2.4.6 (Python, LiteLLM), Mouseion's fourth rebuild: LiteLLM keeps the provider's `arguments` string and sends it back unchanged; in Mouseion's first recording run all 11,536 earlier calls went back in the spaced form KIT's model wrote (`{"command": "…"}`) |
| `python_dumps` | Python: `json.dumps(json.loads(text))`, its default separators | OpenHands SDK 1.64.1, Crush 0.103.0, Trae Agent and Code Puppy (Python writers, or fantasy's repair written by Python's defaults), Mouseion's rounds 4 and 8: each wrote the text by hand before 0.7.3 |
| `{form: python_dumps, ascii: false}` | Python: `json.dumps(json.loads(text), ensure_ascii=False)` | Open Deep Research (langchain-openai's writer), Mouseion's specialized pilot: its wire wrote the text by hand before 0.7.6 |

The set is closed. `argument_text` is not a formatting option to tune: each value names what a real harness
sends, and an engine that implements it writes exactly those bytes. A fourth form is added only by a change of this
spec, backed by a recorded harness that needs it, and defined here as exactly as these three.

`text` is the model's argument text: the response call's `raw` (§14), or, when it has none, the
`model_order` text of its `args`. `sorted_ascii` needs it because a JSON reader that makes a double of every
number (§1) has forgotten whether the model wrote `1` or `1.0`, and the digits of a large integer;
`model_order` gives the same text either way. The Chat Completions adapters pass `raw` whenever the
provider sends the arguments as JSON text. An empty `raw` (`""`, a provider's text for no arguments, §14) counts as
none, except for `as_sent`.

**`model_order`.** For the value a JSON reader makes of the model's text (`args`): compact JSON, no
whitespace between tokens; members in member order (§1), so names in the model's order with array indexes
first; strings and numbers as in the canonical form (§1): only `"`, `\` and characters below U+0020 escaped,
other characters as they are; numbers as ECMAScript writes doubles (`1.0` as `1`, `1e2` as `100`, `1e21` as
`1e+21`). With two-space indentation (`{args_indented}`) it is `JSON.stringify(value, null, 2)`: each member
and item on its own line, `": "` after a name, `[]` and `{}` for empty ones.

**`sorted_ascii`.** Read `text` as Python's `json.loads` reads it:
- a number token without `.`, `e` or `E` is an integer and stays exact, all its digits (`18446744073709551615`
  stays; `-0` is `0`); any other number token is the nearest double (`1.0`, `1e2`, `0.1`);
- a name that occurs twice keeps its last value.

Then write it compactly, with no whitespace between tokens:
- an object's members sorted by name, the names compared code point by code point (Python's order, not
  UTF-16 code units: `"\uffff"` comes before `"🙂"`, which canonical form puts the other way round); an
  array's items in their order;
- a string in `"`: `"` and `\` as `\"` and `\\`; U+0008, U+0009, U+000A, U+000C and U+000D as `\b`, `\t`,
  `\n`, `\f` and `\r`; every other character outside U+0020–U+007E as `\u` and four lowercase hex digits
  (`é` as `\u00e9`, U+007F as `\u007f`, U+0000 as `\u0000`), and a character above U+FFFF as its UTF-16
  surrogate pair (`🙂` as `\ud83d\ude42`); `/` stays as it is;
- an integer as its decimal digits;
- a double as Python's `float.__repr__` writes it. Take the shortest digits `d₁d₂…dₖ` that read back as the
  double (the digits ECMAScript writes too) and its exponent `e`, so that the double is `d₁.d₂…dₖ × 10^e`. If
  −4 ≤ e < 16, write it with a decimal point and at least one digit after it (`1.0`, `100.0`, `0.0001`,
  `1000000000000000.0`, `0.1`); otherwise as `d₁`, then `.d₂…dₖ` if k > 1, then `e`, the exponent's sign and
  at least two digits (`1e-05`, `1e-07`, `1e+16`, `1.2345678901234569e+23`, `5e-324`). Zero is `0.0`,
  negative zero `-0.0`, any other negative double `-` and the rest;
- `true`, `false` and `null` as they are.

With two-space indentation (`{args_indented}`) it is `json.dumps(json.loads(text), indent=2,
sort_keys=True)`: the same, each member and item on its own line, `": "` after a name, `[]` and `{}` for
empty ones. `conformance/values.json` holds vectors for both forms.

**`as_sent`.** `text` as it is: the response call's `raw`, byte for byte, spaces, member order, escapes and number
forms included, also an empty one (`""`: Codex, Copilot CLI and Trae Agent send it back as it came); a call without
`raw` gets its `model_order` text; a call whose text wasn't JSON (`malformed`, §14) gets that text, which Codex,
Crush and Trae Agent send back unchanged. With two-space indentation (`{args_indented}`) it
is `model_order`'s.

**`python_dumps`.** Read `text` as `sorted_ascii` reads it, then write it as Python's `json.dumps` with its defaults:
members in the order the text gives them (a name that occurs twice keeps its first place and its last value, as a
Python dict does), `", "` between items and members and `": "` after a name, strings, integers and doubles as
`sorted_ascii` writes them. With two-space indentation (`{args_indented}`) it is `json.dumps(json.loads(text),
indent=2)`: `sorted_ascii`'s indented form with the members in that order. `conformance/values.json` holds vectors,
written by CPython.

**`python_dumps` with `ascii: false`** (since 0.7.6). `argument_text: {form: python_dumps, ascii: false}` writes as
`python_dumps` does, except that a string's characters outside U+0020–U+007E stay as they are: only `"` and `\`, and
the characters below U+0020 (U+0008, U+0009, U+000A, U+000C and U+000D as `\b`, `\t`, `\n`, `\f` and `\r`, the others
as `\u00` and two lowercase hex digits) are escaped, as `json.dumps(…, ensure_ascii=False)` writes (`é` as `é`, U+007F
as it is). `{form: python_dumps, ascii: true}` is `python_dumps`; no other form takes `ascii`.

**Repaired arguments.** A `pre_check` `modify` with `shown: modified` (§5.4) gives a call a new argument text, which
wins over the model's in every form: the hook's `args_text`, else the modified arguments written in the harness's
form as for a call without `raw` (with `as_sent`, `model_order`'s text).

The argument text is written when the call is logged, in the form of the harness that runs the call: a
child's own (§10); after a reload, the new harness's for new calls, while the calls already logged keep
theirs (§12.3). The log keeps it as `args_text` when it differs from the canonical form of `args` (§7), and
the request carries it the same way: a call's argument text is its `args_text`, else the canonical form of
its `args`. So a log replays without the model's text. A call whose text wasn't JSON goes back as `{}` (its
`args`) in every form but `as_sent`, which sends the text back (above): a provider that reads the arguments of earlier
calls may reject the broken text, and the error tells the model (§8.2).

**Known differences.** Where an original does more around its serializer, Fausth doesn't follow, and a
rebuild's replay differs from the recording there:
- Hermes repairs arguments it can't parse (`_repair_tool_call_arguments`) and sends the repaired text back. Since
  0.7 a `pre_check` hook can do the same (§5.4); without one, Fausth sends `{}` and the `malformed_arguments` text
  (§8.2).
- Python reads `NaN`, `Infinity` and `-Infinity`, and a number too large for a double as infinity, and
  writes them back as `NaN` and `Infinity`. They aren't JSON (§1): the first three make the text `malformed`,
  and a value with an infinity breaks the interface (§14).
- Python reads a lone surrogate escape (`"\ud800"`) into a string. Such a string has no canonical form (§1),
  so the response breaks the interface (§14).

### 9.5 Request parameters

A request may carry parameters beside its messages, `params` in the neutral request: `max_tokens` (a non-negative
integer, the output limit), `reasoning_effort` (a string, as the provider names efforts), `tool_choice` (`auto`,
`none` or `required`), and since 0.7.6 `temperature` and `top_p` (non-negative numbers), `n` (a positive integer) and
`response_format` (below). A `request` may also hold `reply_check` (below, since 0.7.7), which `params` doesn't carry. A `request` object (the file's, §2; a `continue`'s or a `retry`'s, §5.4) may also hold `tools`,
a list of distinct declared tool ids: the request offers only those (in member order), and `params` doesn't carry
it. Anything else in a `request` makes the file invalid, or the hook fail.

A request's parameters are the file's `request`, then the `sticky` ones in log order, then the latest decision's
without `sticky` that came after the last `assistant` entry (so it applies to the next request only), each member
replacing the one before. Hermes Agent's title request without effort, Qwen Code's retry at 64,000 tokens, Copilot
CLI's summary with `tool_choice: "none"`, Factory Droid's effort lowered for good and Crush's title without tools are
such parameters, and so are GPT-Researcher's temperature per stage (0.15, 0.4, 0.35), ChatDev's 0.7 in every request
and STORM's extension request, which dspy sends again with `n: 1` and `temperature: 0.0` beside a halved
`max_tokens` (a `retry`'s `request`); what a provider needs beyond them (caching, headers) stays the host's (§9). An
adapter sends them under the provider's names: the Chat Completions adapter as `max_tokens`, `reasoning_effort`,
`tool_choice`, `temperature`, `top_p` and `n`.

**`response_format`** (since 0.7.6) asks the provider for a reply whose text is JSON of a schema: `{name, schema,
strict}`, `name` a string matching `^[a-zA-Z0-9_-]{1,64}$`, `schema` a JSON Schema object (as a tool's `input`, §3.2:
compiled with the file, or when a hook's decision gives it, a schema that doesn't compile making the file invalid or
the hook fail; shown as written), `strict` an optional boolean. The Chat Completions adapter sends it as
`{"type": "json_schema", "json_schema": {"name", "schema", "strict"}}` (`strict` only when given), a Responses
adapter as `text.format` (`{"type": "json_schema", "name", "schema", "strict"}`); an adapter whose provider has no
such form fails the request (an infrastructure failure) rather than send it without. Open Deep Research asks for its
research brief so (`ResearchQuestion`, strict), Stagehand for every one of its calls. The engine reads the reply
against it (§5.3).

**`reply_check`** (since 0.7.7) is the engine's reading of the reply without asking the provider for anything: `{schema,
lenient}`, both optional, `schema` a JSON Schema object (compiled as `response_format`'s), `lenient` `true` or a
non-empty list of distinct repairs (`fence`, `prose`, `literals`, `quotes`, `commas`; §14), `true` naming all five.
`params` doesn't carry it and no adapter sends it. A request whose parameters have one gives its reply `output` or
`invalid_output` (§5.3), read against its `schema`, else the `response_format`'s, else none (any JSON); with
`lenient` after the repairs, and with `output_text`. R&D-Agent's JSON parser takes a fenced block and Python literals
and hands on the value written back; Skyvern repairs the action list its replies write.

---

## 10. Subagents: `core_spawn`

`core_spawn` is a built-in **model-facing** tool. A harness offers it by listing it in `tools`
(its declaration may hold only `description`, which overrides the default; its input schema is
fixed). Its default description and its input schema, as the model sees them:

```text
Run a child agent on a subtask. harness: the child's complete harness; it may use only tools and handlers you have. task: its first user message. Returns the child's final text.
```

```json
{"type": "object", "required": ["harness", "task"], "additionalProperties": false,
 "properties": {"harness": {"type": "object"}, "task": {"type": "string"}}}
```

The parent writes the child's whole harness: prompt, tools, handlers, hooks. That is a far
richer handoff than a prompt.

**Narrowing check**, when the call executes (after its `pre_tool` hooks). The first failure is a
deny (hook id `core_spawn`, event `pre_tool`) with this text:

| # | Check | Deny text |
|---|---|---|
| 0 | the child harness is valid (§2, §3, §5.1) | `child harness is not valid` |
| 1 | the child's `tools` ⊆ the parent's `tools` by id, with identical `input` schemas (canonical form); descriptions may differ | `child tool {id} is not a parent tool` / `child tool {id} has a different input schema` |
| 2 | the child's `handlers` ⊆ the parent's `handlers` by id | `child handler {id} is not a parent handler` |
| 3 | child limits ≤ the parent's | `child limit {name} exceeds the parent's {value}` |
| 4 | the child lists `core_spawn` only if `depth + 1 < max_depth` of the parent (default `max_depth: 1`: children can't spawn) | `child at depth {depth + 1} may not spawn` |

Ids are checked in sorted order, limits in the order of §12.1. For check 3, `max_steps` and
`max_tool_calls` are compared with what the parent has left (its limit minus what it has used,
this call included); `max_depth`, `max_continues`, `max_hook_text` and `max_context_text` with the parent's own
value; `timeout_ms` is the host's. A limit the child leaves out is the parent's value, or what
the parent has left. `{value}` renders as canonical JSON.

**The child run** is a run (§8) whose only user message is `task`, at `depth` = parent depth + 1,
logged inline (§7), with its own harness's tools, order, texts and argument text (§9.4). Its view holds only its own calls (§5.3); the current step counts every request in the log,
the child's included (§8).

**Inherited hooks.** The parent's hooks, including those it inherited itself, run **before** the
child's own hooks, on every matching child event. A parent can't drop its own rules by writing a
child without them. An inherited hook keeps its harness: its handler and the handler's `input`
schema are the declaring harness's.

The child runs synchronously with the parent's deployment bindings. Each of its model requests
and tool calls counts against the child and every run above it. The `core_spawn` result is
`{"text": <the text of the child's last assistant entry, "" if none>, "steps": n, "tool_calls":
n}`, with the requests and calls counted against the child. A child that ends with `stop`, `limit`
or `harness_end` returns this result; a child that ends with `infra_failure` or `host_end` ends the whole
run the same way.

Background work (an asynchronous child, a long job) is a host tool that returns immediately and
later delivers an interrupt with `source: "subagent"` or `"job"`, or a detached launched run (§13.2).

**`core_spawn` and a launched run.** A tool or handler can also be bound to another Fausth run that the
environment launches (§13.1). Both run a harness on a task; they differ in who starts the run and what it
takes from the caller:

| | `core_spawn` | a binding that launches a run (§13.1) |
|---|---|---|
| Started by | the engine, for the model's call | the host, for a call of the tool or handler bound to it |
| Its harness | the model's, in the call's arguments | the one handed to the binding: by the calling file in a hook's `with`, or by the model in a tool's arguments |
| Checked | the narrowing check above | valid, and every id bound by its deployment |
| The caller's hooks | inherited, run first | none |
| Log | inline in the caller's: `depth` + 1, `parent_call` | its own: a top-level run |
| Steps and limits | counted against the parent's; one current step | its own |
| Bindings, transport | the parent's | its deployment's; its harness's `request` (§9.5) |
| The caller gets | `{text, steps, tool_calls}` | the binding's answer (§3.3), made from how the run ended |
| Replay | in the caller's fixture | in a fixture of its own; the caller's records the answer |
| Its `infra_failure`, `host_end` | end the whole run the same way | the binding's infrastructure failure |

---

## 11. Interrupts

The host may push `{source, text}` at any time. `source` matches the id pattern of §3.1 (it
appears unescaped in the wrapper, §9.2); conventional values are `user`, `timer`, `subagent`,
`job`, `world`. Interrupts are queued and delivered **only at
step boundaries** (§8 step 3.1) of the top-level run, in arrival order: they are meant for the
agent the host talks to, so while a child runs they wait. Each passes the `interrupt` hooks
(`match` = sources); if not denied, it is logged with the current `step` and rendered (§9.3).
Interrupts still queued when the run ends are dropped. An interrupt whose `source` or `text`
isn't valid is an infrastructure failure.

In replay, interrupts come from a recorded file with the step at which each arrived.

---

## 12. Limits, run end, reload

### 12.1 Limits

`limits`: `max_steps` (model requests, default 1000), `max_tool_calls` (default 1000),
`max_depth` (default 1), `max_continues` (default 3; `stop` hooks per turn, §8),
`max_hook_text` (default 4000), `max_context_text` (an `add_context`'s text, §5.4; default the run's `max_hook_text`),
`timeout_ms` (host wall clock; never part of replay: a host
that enforces it ends the run with `host_end`). All limits are non-negative integers.

### 12.2 Run end

`run_end.reason`: `stop`, `limit`, `infra_failure`, `host_end`, `harness_end`, `deferred`. Infrastructure failures
(model API errors, a failed response no hook answered, unreachable tools or handlers, failed hooks) are never
scored as model behaviour. `limit` is the engine's own count and replays exactly; `host_end` is the host's
decision (its user left, `timeout_ms` passed) and happens in replay only where a recording says so (§14);
`harness_end` is the harness's decision, a hook's `end` (§5.4), and replays exactly, so a log tells a run its
harness ended (mini-swe-agent's submit) from one its host stopped. `deferred` (since 0.7.8) is a run that waits for
answers to its deferred calls (§8, §13.3): the harness's decision or its binding's, it replays exactly, and the
session's next run takes it up.

### 12.3 Live reload

A host MAY replace the harness during a run (for example after the agent edited its own file).
The new harness takes effect at the next step boundary of the top-level run (§8 step 3.1,
before interrupts are delivered, so the new `interrupt` hooks apply). The engine logs
`harness_changed` with the new hash, runs the new harness's `session_start` hooks,
re-assembles the system prompt (logged as a new `system` entry), whose context messages replace the earlier ones
(§9.3), and offers the new tool set (in its
order, §9), hooks, limits, texts and argument text from then on (a new `tool_error` shows every failed
result in the conversation, earlier ones included; a call already logged keeps its argument text, §9.4); the counters of the run go on, so a run that has already used up
the new `max_steps` ends with `limit` right there. A replacement that isn't a valid harness is
an infrastructure failure. Whether and how a harness edits itself is not part of
this spec.

---

## 13. Deployment (host side)

The deployment file is **not** part of the harness and never changes what the model sees. It
holds:
- **Bindings:** for every tool and handler id, an implementation: `script`, `http`, `mcp`,
  `model` (a prompt plus model id), `human`, `recorded`, or `harness` (another Fausth run, §13.1). A
  `human` binding MUST be answered by a human or a declared simulator, never from the acting model's own
  arguments.
- **The model transport.**
- **Sandbox, filesystem scopes, secrets, protected paths:** enforced by the host's tool
  implementations.

A deployment that leaves a declared id unbound is rejected before the run starts.

**One file is one loop.** What runs harness files is the host's: a graph of agents whose outputs feed each other
(ChatDev's workflow, Open Deep Research's stages), a fixed pipeline of model calls (STORM, GPT-Researcher), the events
that wake an agent (pine). A harness file describes one agent's loop; a binding may launch another (§13.1), and the
host decides which runs exist and what they are handed (the user's decision 37, 2026-12-10). A session of runs, one
after another, is named since 0.7.7 (§13.3; the user's decision 41, 2026-12-10).

**Secrets** (non-normative, since 0.7.8). Credentials belong to the bindings: an API key, a mail account's password or
a payment token is held by the implementation that calls the service, ideally behind a proxy that adds it to the
outgoing request, so the process that runs the harness never holds it (Anthropic's design for always-on agents keeps
keys out of the agent's sandbox so). Nothing the engine logs or renders should carry one: not a host value (§2.1,
which the log records when it is refreshed and the requests show), not a hook's text or `with`, not a tool's result
or error, and not a deferred call's `text` or answer (§13.3). A log is training data and replays elsewhere; a secret
in it is a secret published.

### 13.1 A binding that launches another run

A tool or handler can be bound to **another Fausth run**, launched by the environment, not by the engine:
the binding runs the harness it is handed as a separate run (§8) with its own log and its own limits, whose
only user message is a task the binding makes from its input. A handler's binding is handed the harness in
its hook's `with` (by convention `with.harness`), so the calling file names its sub-agent; a tool's in its
arguments (by convention `harness`), so an orchestrator's model can write a sub-agent at runtime. The
deployment says only that the id launches the harness it is handed, how the task is made (a title binding
on `stop` takes the opening user message from the hook input's `context`, strips the host's wrappers and
cuts it to `with.max_chars` characters) and how the run's end becomes the binding's answer (§3.3): for a
tool typically the text of the run's last assistant entry, for a handler a hook decision (§5.4), such as
`allow` once the run has done its work.

**One file per agent, one document.** Each agent's harness can be a file of its own, and the calling file
brings it into the hook's `with` with an include (§2). What an engine runs is the resolved harness, so all of
a system's harnesses are in one document and the caller's `harness_hash` covers its sub-agents; the launched
run's `run_start` carries the hash of the harness it was handed. (Since 0.7.3 the include is `{$include: <path>}`,
§2, so every engine resolves a system's files to the same document and hash.)

The spec guarantees:
- **A handed harness that can't run is not launched.** The binding fills its host values first (§2.1), with
  the launching host's. One whose values can't be filled, that isn't valid (§2, §3, §5.1), or that declares
  an id the launched run's deployment doesn't bind, gets the answer `{ok: false, error: "child harness is
  not valid"}`, `core_spawn`'s words (§10): world feedback the model sees for a tool (§3.3), a failed hook
  for a handler (§5.4).
- **A run of its own.** The launched run is a top-level run in a log of its own: its own `run_start` (depth
  0), its own current step from 0, its own counters, its harness's limits. Nothing of it counts against the
  caller's limits, and none of its entries is in the caller's log or view.
- **No inherited hooks, no narrowing.** None of the caller's hooks runs in it, and it isn't checked against
  the caller's harness. The calling file's author wrote a handler's sub-agent, not the model, so the reason
  for §10's inheritance doesn't apply; and a `stop` hook that launches a title run would otherwise ask for a
  title of that run too.
- **The caller's log records the answer only**, as for any binding: the `tool_result` or the `hook` entry.
  It doesn't point to the launched run: its entries are fixed (§7), and a reference in a tool's result would
  be put in front of the model. The host files the launched run's log so it can be found from the caller's,
  for example named after the caller's log, the binding's id and the launch's number.
- **Replay.** The caller's fixture records the binding's answer in `tools.jsonl` like any other (§14); the
  launched run replays from a fixture of its own. Each log replays alone, and what the calling model sees
  stays a function of its harness and its log (§0).
- **Failures.** A launched run that ends with `stop`, `limit` or `harness_end` gives the binding what the
  binding makes of it. One that ends with `infra_failure` or `host_end`, or a task that isn't a string, leaves the binding
  without an answer: an infrastructure failure of the binding (§3.3), so a tool's ends the calling run with
  `infra_failure` and a handler's fails its hook (`on_failure`, §5.4).
- **The engine is unchanged.** There is no `spawn` decision and the run loop (§8) is the same; the binding
  is the host's like any other.

The host's:
- **Its requests** are rendered by §9 and go through the host's transport like any other. The handed harness's
  `request` (§9.5) gives them parameters (Hermes Agent's title request has `reasoning_effort: "none"`); the host
  adds what the neutral request doesn't carry (not streamed, a JSON `response_format`).
- **Its bindings.** The handed harness's ids are bound by the launched run's deployment, which may share
  implementations with the caller's. What a launched run can reach is what that deployment binds: the rule
  that a child never gets more than its parent (§0, §10) is `core_spawn`'s, so a deployment that binds a
  model-facing tool this way gives the model whatever those bindings give.
- **Its interrupts and reloads.** The caller's interrupts aren't delivered to it (§11); its host may give it
  its own.
- **When it runs:** inside the binding's call. A host MAY start it in the background when the binding's
  answer doesn't depend on it (a title binding answers `allow` either way); then its failure can't reach the
  caller and is the host's to report.
- **The clock.** The caller's `timeout_ms` (§12.1) runs on while the binding waits.

**A launched run that starts from the caller's history** (since 0.7.4). Some side agents don't start fresh: Qwen
Code's memory extraction sees the main conversation's last forty entries before its task, MiMo Code's checkpoint
writer forks the main request's messages, Prime Agent's refiner reads the turn it refines. A handler bound to a
launched run may say so with `history` (§3.2); its binding then hands the launched run the caller's conversation,
taken from the hook input's `context` (so the handler's hook is on an event whose input has one: `pre_request`,
`post_response`, `post_tool` or `stop`, else the harness is invalid), selected in these steps:
1. **`last: <n>`** (a positive integer; default: all): the newest messages, counted so that a run of consecutive tool
   messages counts as one (the providers that take a reply's results as one message count so: Gemini's contents,
   Anthropic's user turns);
2. **`reasoning: false`** (default `true`): the assistant messages lose their `reasoning` and `reasoning_opaque`;
3. **`strip: <pattern>`** (ECMA-262, §3.2): in every user, developer, system and assistant message, each match is
   removed from the text (from each part, when the message has parts), and the text is then trimmed of white space at
   both ends (ECMAScript's white space and line terminators); a part left empty is dropped, and a message left
   without text, parts or calls is dropped (Qwen Code removes its `<system-reminder>` blocks so);
4. **`open_result: <text>`**: when the last message is an assistant message with calls, each call gets a tool
   message with this text (Qwen Code tells its extraction agent that a call in flight runs in the background);
5. **`ack: <text>`**: when the last message isn't an assistant message, an assistant message with this text (and no
   calls) is appended, so the task follows the model's turn (Qwen Code's `Acknowledged.`).

The context messages of `context` count as messages here like any other. The binding hands the selected messages to
the launched run with its task, and the engine logs them as the run's `history` entry (§7), after its `system` entry
and before the task: the requests show them as the conversation's first messages, each a message of its own (§9.3),
and the launched run's hooks see them in `context`. They are not calls of the launched run: they are in no view, no
count and no condition of it (§5.5), and its model's calls can't answer them. Messages that aren't a list of
messages of the neutral request (§9) are an infrastructure failure of the binding. The caller's log keeps only the
binding's answer, as before; the history is in the launched run's log, so each log still replays alone.
`conformance/history.json` holds the selection's vectors.

**A file that names its launched runs: `launch`** (since 0.7.8). A tool or handler may say itself which harness its
launched runs run, `launch` (§3.2): the deployment then binds the id to those runs without being handed a harness, and
the host runs them by this section's rules (their own logs, their own deployment, no inherited hooks). The harness is
part of the resolved file, usually `{$include: <file>}` (§2), so the caller's `harness_hash` covers it and the file is
invalid when it is. Open Deep Research's supervisor calls `ConductResearch` with a topic, and a researcher's run, the
file's `researcher.yaml`, answers it.

The engine asks the host to launch them, `launch({id, harness, tasks, history?, max_concurrent?})`, and the host
answers with one value per task, in task order, each that run's **answer**: the `result` of the `end` that ended it,
when it has one (§5.4), else the text of its last top-level assistant entry. A run that ends with `infra_failure`,
`host_end` or `deferred` has no answer, and neither does a host that launches none: the launch is then an
infrastructure failure of the binding (a tool's ends the calling run with `infra_failure`, a handler's fails its hook),
as is an answer that isn't a list of that many JSON values.

- **Tasks.** Without `each`, one run: its task is the value at `task` in the input (a tool's arguments, a handler's
  hook input), or the input itself. With `each`, the value there must be a list, and each item gives a run, its task
  the value at `task` in the item, or the item. A task that is a string is used as it is; any other value as its
  canonical form (§1). A path that leads nowhere, or an `each` that gives no list, is an infrastructure failure of the
  binding. A handler with `history` hands its runs the caller's history as above (the same for every item).
- **`max_concurrent`**: how many of a fan-out's runs the host runs at once (default: all). It is the host's to honour
  and changes no answer: the answers are read in item order.
- **A tool's result** is `{ok: true, result}`: without `each`, the run's answer; with `join: collect`, the list of
  the answers in item order (`[]` for no items, and no run is launched); with a judge, the judge's answer.
- **A handler's decision.** A run's answer that is an object with a member `decision` is that decision, checked as
  §5.4 checks a handler's (a wrong one fails the hook); any other answer is `allow` (the run did its work). Without
  `each`, the run's decision is the hook's. With a vote, the runs' decisions are counted in item order: `all_allow`
  holds when every decision is `allow`, `any_allow` when one is, `majority` when more than half are, `{quorum: n}`
  when at least `min(n, items)` are; a vote over no items holds, and launches no run. A vote that holds is `allow`;
  one that doesn't is the first decision in item order that isn't `allow` (a curator's `deny` with its text, say).
- **A judge**, `join: {launch: <harness>}`, is one more launched run, after the fan-out's: its task is the canonical
  form of the list of the answers in item order, and its answer is the tool's result or, read as above, the hook's
  decision. A judge runs even over no items (its task `[]`).
- **`first`** (the first run to finish wins) is not a join: its answer would depend on timing, which no log records.
- **Parallel calls.** With `tool_concurrency: parallel` (§8), a tool with `launch` is one of the calls the host runs
  together (`call_parallel`'s item `{id, launch}`, its answer the list `launch` would give); a fan-out over no items
  needs no host and is answered at once.
- **Replay** (§14): `tools.jsonl` holds one line per launched run, `{id, ok: true, result: <its answer>}`, in task
  order (a judge's after the fan-out's); the launched runs replay from fixtures of their own.

A launched run that deferred (§13.3) can't answer its caller: only a top-level run of a session defers.

### 13.2 Detached runs

Ten of the rebuilt harnesses start a run beside their own and use its result later: Antigravity's, ZCode's, MiniMax
Code's and Crush's sub-agents report as a later turn, Copilot CLI's background summary is applied at a later request,
omp's handoff and Junie's task name run beside the main requests. A tool or handler bound to a launched run (§13.1)
says so in the file with `detach: true`, and how its result comes back with `deliver`:
- **The binding answers at once** (for a tool, typically that the run started), and the launched run goes on beside
  the caller. When it ends, the binding makes its result a text, as it would make its answer (§13.1), and the host
  hands `{id, text}` (`id` the detached tool or handler) to the engine, which asks for such results at every top-level
  step boundary (§8 step 3.1) and before the next user message (§8 step 2).
- **`deliver: next_turn`** (the default): the result is the next user message of the run that launched it, taken
  before the host's own user, passed through the `user_prompt` hooks like any user message (a `replace` frames it)
  and logged as a `user` entry with `detached` (§7). When the conversation has no user message left but such a run
  is still running, the host waits for it and hands its result over (§8 step 2), as ZCode's run waits for its
  child's report.
- **`deliver: pending`**: the result is logged as a `detached` entry when it is handed over and is in the view from
  then on (`{step, detached: {id, text}}`, §5.3), where a later hook reads it: a `pre_request` hook applies a
  background summary once it is there.
- **Cancelled with the caller.** When the run that launched it ends, a detached run still running is cancelled: it
  ends with `host_end` in its own log (§13.1), and its result never arrives (Crush's `run` ends with the parent's
  last turn).
- **Replay.** A detached run replays from a fixture of its own (§13.1); the caller's fixture records when each result
  was handed over (`detached.jsonl`, §14), so the caller's log replays in the order the recording had. A host that
  replays a recording orders the runs' requests by the times they started.

A handed-over result whose `id` isn't a detached tool or handler of the run's harness, or that isn't `{id, text}`
with a string `text`, is an infrastructure failure. The engine itself starts nothing: detaching is the host's, like
any binding (§13.1); the file says which bindings detach and the log keeps what they delivered.

### 13.3 Sessions

A **session** is a sequence of top-level runs of one harness, one after another, that the host chains (since 0.7.7).
Each run is a fresh conversation and nothing is shared in the engine: what a run got from its session is in its own
log, so **every run's log still replays alone**. Tool state stays the deployment's: bindings may keep state across a
session's runs (Vanna's memory store and files), and the world's log is its record.

The engine asks the host for the session once, before `run_start` (§8 step 1): none, or `{id, position, runs?,
carry?, resume?}`, `id` a non-empty string, `position` the run's place in it (1 for the first), `runs` the session's
earlier runs, each `{task, answer}` (its first user message and its last assistant text, strings), `carry` the text
the previous run handed on, `resume` a deferring run's conversation and answers (below). Anything else is an
infrastructure failure. A child run (§10) and a launched run (§13.1)
belong to no session of their own; a child reads its parent's `${CARRY}`.

**Layer 1, linked logs.** `run_start` logs `session: {id, position}` (and `carry` when it isn't `""`). Nothing else
changes: the runs' logs are linked by `id` and ordered by `position`. Vanna answers each question of a session in a
fresh conversation.

**Layer 2, earlier runs as a history source.** A file's `session: {history: {each, last, strip}}` makes a top-level run
start from the session's earlier runs: `last` (a positive integer; default all) the newest that many runs; `each` (a
non-empty list of distinct `task` and `answer`; default both) which of each run's two texts become messages, its task
as a user message and its answer as an assistant message without calls, in run order; `strip` (ECMA-262, §3.2) as
§13.1's step 3, each match removed and the text trimmed, but no message is dropped (an earlier run's empty answer is
a message too). §13.1's `reasoning`, `open_result` and `ack` don't apply: an earlier run hands on texts, not a
conversation with reasoning or open calls. The messages are logged as the run's `history` entry, before a launched
run's caller's history when there is both (one entry), and placed as a launched run's (§9.3): first in the
conversation, each a message of its own, in no view and no count. A file without `session` logs no history from its
session. DB-GPT's chat shows a session's earlier question and answer pairs before its fresh memory text.

**Layer 3, a text a run hands forward.** A `stop` decision's `carry` (§5.4) is logged in the hook entry and in the
run's `run_end`; the host hands the last one to the session's next run as `carry`, which that run logs in its
`run_start` and reads as `${CARRY}` (§2.1), `""` in a session's first run. A Markov agent that takes one step per run
and keeps its notes so:

```yaml
spec: harness/0.7.8
name: markov
prompt: You take one step of a long task. Your notes from the last step come with the task.
handlers:
  notes: { description: "Keep the reply's last paragraph as the next step's notes." }
hooks:
  - { id: notes-in, on: user_prompt, run: core_context, with: { text: "Notes so far:\n${CARRY}" } }
  - { id: notes-out, on: stop, run: notes }       # answers {decision: allow, carry: <the notes>}
```

**Resuming a deferred call** (since 0.7.8). A run that ended `deferred` (§8) waits for answers to its deferred calls;
the host gets them (an approval, the user's reply, the world's confirmation, a job's end, a timer) and starts the
session's next run with `resume: {conversation, answers}`:
- `conversation`: the deferring run's conversation, the messages of the neutral request (§9) after the context
  messages, as its next request would show them (the engines' `conversation(harness, log)` gives them). The whole
  conversation, not §13.1's selection: the resumed run goes on where the earlier one stopped. Its last assistant
  message's calls that have no tool message after it are the **open calls**.
- `answers`: one per open call, each `{call_id, ok: true, result}` (approved, and run by the host: the result is
  checked against the tool's `output` schema), `{call_id, ok: false, text}` (denied: `text` is the call's error) or
  `{call_id, expired: true}` (no answer came: the `deferred_expired` text, §8.2, is the error). Every open call needs
  exactly one answer, and nothing else may be answered; anything else, or a conversation without an open call, is an
  infrastructure failure.

The engine logs `resume` with the conversation after the `system` entry (in place of a `history` entry: the file's
`session.history` adds nothing to a resumed run), then a `tool_result` per open call, in the order of the calls,
without hooks (§7, §8 step 1), and the loop goes on at step 3 without a user message: `pre_request` runs first, so a
resumed conversation that has grown too long compacts before its first request, as any run's does (§5.4,
Appendix A.3). The resumed messages and results are no calls of the new run (no view, no count); its `session_start`
hooks run and its context messages are its own. The deferring run's log ends `deferred`, the resuming run's starts
from its `resume` entry: each replays alone. `carry` (Layer 3) is separate: a deferring run's `run_end` logs one too.

---

## 14. Conformance

A fixture directory contains:
- `harness.json` (resolved)
- `model.jsonl`: recorded assistant responses
- `tools.jsonl`: recorded results for tools **and** handlers, by call order
- optional `user.jsonl`, `interrupts.jsonl` (with `step`) and `reloads.jsonl` (§12.3)
- optional `host_values.json`: an object of strings, the host's values each time a hook fires (§2.1); without it the
  host has none
- optional `host_values.jsonl` (`{step, values}`: values that hold once the current step has reached `step`, over
  those of `host_values.json`), `detached.jsonl` (`{step, id, text}`: a detached run's result, handed over once the
  current step has reached `step`, all those left when the run waits for them, §13.2) and `host_text.jsonl`
  (`{text}`: the host's part of the next engine text that asks for one, §8.2; none left gives `""`)
- optional `tokens.jsonl` (`{tokens, messages?, window?}`: the host's next token count, §5.5; a count asked for with none left
  is an infrastructure failure), `history.json` (the messages a launched run starts from, §13.1) and `session.json`
  (the session the run belongs to, §13.3, with a `resume` for a resumed run)
- `expected.log.jsonl`: the log
- `expected.requests.jsonl`: every rendered model request (§9)

Built-ins are computed, never recorded. Two engines conform iff both expected files are
byte-identical. `expected.requests.jsonl` is new compared with v0.3: **it tests the interface
itself**, i.e. exactly what a fine-tuned model would see.

**Recorded lines** (one JSON object per line):

| File | Line | Meaning |
|---|---|---|
| `model.jsonl` | `{text?, tool_calls?: [call], reasoning?, reasoning_opaque?, usage?, finish?, failure?, cached?, attempts?}` | the next response; `text` defaults to `""`, `tool_calls` to `[]`; `attempts`, the host's words for each request it abandoned or sent again before this response (§7) |
| | `{error}` | the model API failed: no response, an infrastructure failure |
| `tools.jsonl` | `{id, ok: true, result}` / `{id, ok: false, error}` | the next answer of a tool or handler binding |
| | `{id, unreachable: true}` | the binding couldn't be reached |
| | `{id, deferred: true}` | the binding deferred a call of the reply (§3.3, since 0.7.8) |
| | `{id, ok: true, result}` for a tool or handler with `launch` | one launched run's answer (§13.1): one line per run, in task order |
| `user.jsonl` | `{text}` | the next user message |
| `user.jsonl`, `model.jsonl` | `{end: true}` | the host ends the run here (`host_end`) |
| `interrupts.jsonl` | `{step, source, text}` | pushed while the run was at `step` (§8): queued once the current step reaches it |
| `reloads.jsonl` | `{step, harness}` | a replacement harness, taken at the first top-level step boundary where the current step has reached `step` |

A `call` is `{tool, args, raw?, call_id?}`, or `{tool, malformed, parse_error?, call_id?}` when the
model's argument text isn't JSON: `call_id` is the provider's id for the call (§7); `raw` (a string) the
model's argument text as it sent it, which read as JSON (§1) MUST give `args`, the same canonical form
(§9.4), or `""` with `args` `{}` (a provider's empty text for no arguments, which `as_sent` sends back as it is);
`malformed` the text that isn't JSON, `parse_error` (a string) the host's words for it, its JSON reader's message or a
whole text of its own (§8.2), and `usage` (an object) the token counts the provider reported (§5.3). `finish` (a string) is why the response
ended, as the provider said it (Chat Completions' `finish_reason`: `stop`, `length`, `tool_calls`, …). `failure` (a
string) says that the response failed, in the host's words: the provider rejected the request, or the answer broke
off; the response then holds what arrived before (often nothing), and it is the `post_response` hooks' to answer
(§8). A host decides which failures it hands over this way, for a harness that handles them (OpenCode compacts after
a context overflow), and which it retries itself or reports as `error`. An adapter may also fail a request on a
deadline of its own, as the harness's client does (GPT-Researcher gives up on an answer after 300 seconds and asks
again): that is the host's policy like any other, logged as an `attempt` (§7) or handed over as a `failure`, and a
recording of the provider's side shows the late answer whole. `cached` (a boolean, since 0.7.6) says that the host
answered from the harness's own cache, without sending the request (STORM's dspy and LiteLLM caches answer a request
identical to an earlier one): the response is logged as any other, with `cached`, and the request still counts as a
step. A host's model response has the same shape; anything else is an infrastructure failure.

The replay host answers from these files in order. A model `error`, an `unreachable` line, a
tools line whose `id` isn't the id being called, and a missing line in `model.jsonl` or
`tools.jsonl` are infrastructure failures. When `user.jsonl` has no more lines, the conversation
is over (§8 step 2). Calls that run together (`tool_concurrency: parallel`, §8) finish in the order of their lines in
`tools.jsonl`: each line answers the first such call of its `id` not yet answered; a call with `launch` takes one line per
run and finishes at its last. `expected.requests.jsonl` holds one
canonical line per model request, in order, child runs included.

**The lenient reading** (since 0.7.7, `reply_check`'s `lenient`, §9.5). A reply's text is read with the named repairs,
in these steps; the first text that reads as JSON (§1) is the reading, and none gives `invalid_output`:
1. **Candidates.** The text; with `fence`, also the text of its first fenced block: after the first ```` ```json ````,
   else after the first ```` ``` ```` that ends its line (followed by `\n` or `\r\n`), up to the next ```` ``` ````,
   trimmed of JSON white space (space, tab, `\n`, `\r`). A block without its closing fence is none.
2. **Reading.** Each candidate in turn is read as JSON; with `prose`, also as the value it begins with, after JSON
   white space: an object or array to its matching bracket, a string to its closing quote (counting brackets outside
   strings, a backslash skipping the code point after it), else the longest number (JSON's grammar) or `true`,
   `false`, `null` at its start. Trailing text is so dropped.
3. **Repairs.** If no candidate reads and `literals`, `quotes` or `commas` is named, each candidate is repaired in one
   pass from left to right and read as in step 2: a double-quoted string is copied as it is (a backslash skipping the
   code point after it); with `quotes`, a string in single quotes becomes one in double quotes (`\'` becomes `'`, a
   `"` inside becomes `\"`, other escapes stay; one without its closing quote leaves the rest of the text as it is);
   with `commas`, a comma that only JSON white space separates from a `}` or `]` is dropped; a word (an ASCII letter or
   `_`, then ASCII letters, digits and `_`) is copied whole, with `literals` `True`, `False` and `None` written as
   `true`, `false` and `null`.

`output` is the value read; `output_text` the text read written as §9.4's `python_dumps` (compact, `", "` and `": "`,
member order as read, `ensure_ascii`). `conformance/lenient.json` holds the reading's vectors and
`conformance/session.json` those of §13.3's selection.

## 15. Hosted runs

Since 0.7.8.1 (the user's decisions of 2026-12-20; pi since 0.7.8.2). A **hosted run** is a run whose loop belongs to another harness:
an agent program that already calls its model and runs its tools (Claude Code, pi) carries a harness file through an
extension of its own, and the engine decides at that program's events. The file is the same file (`spec:
harness/0.7.8`); only the host differs. Agents defined once (Werki's nodes) then run on any program that hosts them.

**The engine's run is the authority.** The engine runs the file as in §8, and the host answers it: the host's prompt
and its context become the user message (`user_prompt`, `session_start`); the request the engine renders is the one
the host sends (`pre_request`, §9), and the reply the host's model gives answers it (`post_response`); each call of
the reply is checked and decided by the engine (`pre_check`, `pre_tool`), run by the host if the engine lets it run,
and its result goes back to the engine (`post_tool`); the model reads the engine's rendering of it (§9.3); the end of
the host's turn is the engine's `stop`. The engine's log (§7) is the run's log.

**Rules.**
- **The host's order holds.** The host runs a reply's calls in the order of the reply, one at a time as the engine
  decides them. A `post_response` `modify` that reorders the calls can't be carried: the run ends with
  `infra_failure`.
- **What the host can't send, it doesn't.** Before each request the host compares the engine's request with what it
  can send. A request it can't send as rendered ends the run with `infra_failure` and a message that says why; it is
  never sent different from the log. Each host's profile (below) names what it carries. One exception: a call whose
  tool name the providers refuse (outside `^[a-zA-Z0-9_-]{1,64}$`, OpenAI's rule, the strictest) goes back to the
  provider as `invalid-tool`, with its id and its result unchanged, since a provider refuses every later request
  for it; the log keeps the name the model wrote (since 0.7.8.6).
- **The host's own additions stay outside.** What the host adds of its own accord (its notes on the environment, its
  reminders, the wrapper it puts around an error) is not in the log; the profile names them.
- **Bindings** (§13). A hosted deployment adds two kinds: `host: true` (the host's own tool of the same name, with the
  host's definition of it; where the host allows, `host: <its tool's name>`) and `command: [argv]` with an optional `cwd` (the input as canonical JSON on stdin; a
  tool's result is the text on stdout, a handler's answer the decision on stdout as JSON; a non-zero exit is an error
  with the text on stderr). A declared tool without a binding is the host's tool of the same name; one the host doesn't have, or a
  handler without a command, is rejected before the run starts.
- **A hosted run records itself.** It keeps what the host gave the engine as a fixture's files (§14: `harness.json`,
  `model.jsonl`, `tools.jsonl`, `user.jsonl`, `host_values.json`, `host_text.jsonl`); replaying them gives the run's
  log byte for byte. That is a host's conformance: its log must be its own run's, and the requests it sent must be
  the ones the engine rendered.

**Engines.** Each engine has the bridge a host drives (since 0.7.8.3; TypeScript since 0.7.8.1): `HostedRun` in
`engines/ts/src/hosted.ts`, `fausth.hosted.HostedRun` (Python) and `fausth::hosted::HostedRun` (Rust). It is the
engine's own run on a host whose answers wait for the host's events; the host asks what comes next (a request, a user
message, the end), gives the model's reply, asks the verdict on each of the reply's calls, gives what it ran, and
reads what the model reads of it. Each engine's tests drive every fixture a host can carry through it as a host
would and require the fixture's log, and the same log from the replay of the run's recording. The Python and Rust
engines run the engine on a thread of their own and read its events only while it waits for the host, so what the
host sees doesn't depend on timing. For this the engines' host interface gains two optional parts: a tool call's id
(the TypeScript `call`'s third argument, Python's `call_tool(id, input, call_id)`, Rust's `Host::call_tool`) and an
observer of each log entry as it is appended (`entry`).

**Not hosted yet:** interrupts (§11), reloads (§12.3), `core_spawn` (§10), launched and detached runs (§13.1–13.2),
token counts (§5.5), sessions (§13.3) and `tool_concurrency: parallel`. A file that uses them runs on an engine's own
loop.

**Claude Code** (`hosts/claude-code/`, a mod for Claude Code 2.1.353 or later, TypeScript engine; run headless with
`claude -p`):

| Engine | Claude Code |
|---|---|
| system prompt | `prompt.compose`: the engine's system text is the only section (Claude Code keeps its two fixed lines before it) |
| user message, `user_prompt`, `session_start` | `prompt.submit`: the engine's message and its contexts; a `deny` drops the prompt |
| tools | `tool.list`: the declared tools only; a command-bound tool as declared, a host tool with Claude Code's definition |
| request, `pre_request`, `post_response` | `turn.step`: the request gates the step, the reply is held until its hooks ran, a `retry` sends the step again |
| `pre_check`, `pre_tool` | `tool.call`: a deny answers the call, a `modify` runs it with the engine's arguments |
| result, `post_tool` | `tool.run`: the mod runs the call and answers with the engine's rendering |
| contexts after the calls | `PostToolBatch` (`additionalContext`); an `end` stops the session |
| `stop` | `Stop`: a `continue` sends its text back |

Claude Code keeps the conversation and only adds to it: a request that changes an earlier message (`replace_context`,
compaction, a transient or refreshed message, a `modify` of the context) or a `retry` that changes the conversation
(a `text`, `keep_reply`, `replace_context`) ends the run with `infra_failure` (compaction is Claude Code's own; the
user's decision 3 of 2026-12-20). So does a request whose tool list differs from the session's first (`offered`,
`tool_choice` lists) or that carries a request parameter (§9.5) other than `reasoning_effort`, which sets the step's
effort (`low` to `max`). Its own additions: an environment note before the first message, the reminder wrapper around
texts sent after tool results and at a stop, `<tool_use_error>` around an error result, and its own answer to a call of a tool it doesn't have (`Error: No such
tool available: <name>`, in place of the engine's text). A step that fails after Claude Code's own retries gives no
reply: the response is its `failure`. Its subagents run as Claude Code's, outside the run.

**pi** (`hosts/pi/`, an extension for pi 1.10.0 or later, TypeScript engine; run headless with `pi -p`). pi sends the
engine's request whole: its `context_with_system` hook returns the engine's system prompt and tools as the leading
system message and the engine's conversation after it, so every change the engine makes to the conversation is
carried (`replace_context`, transient and refreshed messages, any `retry`, a tool list that changes), and pi adds
nothing of its own.

| Engine | pi |
|---|---|
| user message, `user_prompt`, `session_start` | `input`: a `deny` handles the prompt, and no request is made |
| request, `pre_request` | `context_with_system`: the engine's request as pi's messages; `temperature`, `top_p` and `max_tokens` in `before_provider_request` |
| `post_response` | `message_end`: the reply goes to the engine; its calls are then decided one by one |
| `pre_check`, `pre_tool` | `tool_call`: a block with the engine's text, or the call runs with the engine's arguments |
| result, `post_tool` | each declared tool is the extension's (a pi built-in wrapped, or a command), registered to run one call at a time; its result goes to the engine, and the model reads the engine's rendering |
| `stop`, a `retry` of a reply without calls | `agent_before_settle`: the engine's next request continues the run |
| `end` | a blocked or finished call ends pi's turn (`terminate`); where pi would still ask the model, the extension stops it |

Arguments are the engine's to check: pi takes any object for a declared tool. pi hands over a call's parsed
arguments, not the text the model wrote, so `argument_text: as_sent` (§9.4) writes the parsed arguments as for a
call without a recorded text. A reply's thinking is the response's `reasoning`, and its signature its
`reasoning_opaque`, `{provider: "pi", data: <signature>}`; both go back to pi with their turn. A failed request is
pi's to retry first (its own rule of transient errors and its `retry` settings: by default 3 retries, 2, 4 and 8 s
apart): a retry sends the engine's request again, and the response is the reply that came; a failure pi gives up on
is the response's `failure`. The log shows no retried attempt; the fixture's `model.jsonl` keeps the failure pi gave
up on, with the provider's text.
Request parameters other than those three end the run with `infra_failure`. A declared tool without a command is
pi's built-in of that name or of the name its `host` binding gives (`host: bash`): `read`, `bash`, `edit`, `write`,
`grep`, `find`, `ls`.

---

## Appendix A: Recipes (non-normative)

**A.1 Skills.** A tool `skill_read {name}` returns a `SKILL.md`. A `session_start` hook runs a
handler that lists skill names and descriptions → `add_context`.

**A.2 Memory with a reason check.** Tools `memory_save {key, text, reason}` and `memory_recall
{key}`, implemented by the host (JSON, sqlite, markdown). A `pre_tool` hook on `memory_save`
runs a handler `judge_reason` (bound to a model) that denies weak reasons.

**A.3 Compaction.** A `pre_request` hook runs a handler that measures `context`, starting from
`usage`, the tokens the provider counted for the last response; above a threshold it asks a model for
a summary and returns `replace_context` with the summary, `keep` for the newest messages it leaves as
they are, and `wrap: false` when the summary brings its own framing. Since 0.7.2 the hook input holds the whole
request (`system`, `tools`, `context`), so the summary request can be the request that would have gone out plus an
instruction, and a `messages` list arranges what stays: kept messages by index (the user's own, the in-flight call
and its results), new user and assistant messages (the summary, an acknowledgement), and a new `system` prompt if
the harness writes one; the context messages stay in front (§5.4). Mouseion's rebuild of pi 1.5.2
compacts like pi this way (its handler's binding holds pi's trigger, cut and summary requests). A reply cut off at
its output limit (`finish: length`) can be answered the same way after the fact: a `post_response` hook returns
`retry` with a `replace_context`, and the model is asked again with the compacted conversation (pi's
compact-and-retry). Since 0.7.4 the trigger and the cut are the file's (§5.5, §5.6), and the handler only writes the
summary:

```yaml
- id: compact
  on: pre_request
  run: summarise                       # the summary request and the decision
  when: [{count: steps, min: 1}, {count: tokens, min: {window: 1, less: 16383}}]   # pi: over the window less 16,384
  cut: {tokens: 20000, at: turn}       # the hook input's cut: {index, keep, turn_start}
```

**A.4 Completion gate.** A `stop` hook runs `core_last_result {tool: tests_run, path: exit_code,
eq: 0}`. If the tests didn't pass, the failed check becomes `continue` (§6). If the model can't
fix them, `limits.max_continues` (default 3) lets it stop after three rounds instead of looping
until `max_steps`.

**A.5 Self-refinement.** Flexible tools such as `call_proto_tool {name, args}` and
`write_tool {name, code}`, plus a harness file the host re-reads (§12.3).

**A.6 Code-only agent (Prime Agent style).** `tools: {python_exec: …}` and nothing else.

**A.7 A title after the turn.** Hermes Agent 0.22.6 names a session once its turn is over, with a request
of its own: the title prompt as system prompt, the opening user message (wrappers such as
`<system-reminder>` stripped, cut to 1000 characters) as the only user message, no tools, not streamed,
`reasoning_effort: "none"`, a JSON `response_format`. The title never enters the conversation. One file per
agent:

```yaml
# title.yaml: the title agent
spec: harness/0.7.8
name: session-title
prompt: |
  You name chat sessions. Given the user's opening message, write a title of 3 to 7 words.

  Reply with JSON only: {"title": "..."}
handlers:
  save_title:
    description: Reads the title from the reply and stores it for the environment.
hooks:
  - id: save
    on: stop
    run: save_title
limits: { max_steps: 1, max_tool_calls: 0, max_continues: 1 }
```

```yaml
# main.yaml: the agent (its tools, prompt and other hooks left out)
handlers:
  make_title:
    description: Launches the harness it is handed on the opening user message (§13.1).
hooks:
  # stop hooks that may continue come first: a continue ends the chain (§5.2)
  - id: title
    on: stop
    run: make_title
    on_failure: skip          # a title is advice, not a rule
    with:
      harness: <title.yaml>   # the whole file, inlined by the authoring tool (§2)
      max_chars: 1000
```

The deployment binds `make_title` to a launched run (§13.1): its task is the first user message in the hook
input's `context`, wrappers stripped and cut to `with.max_chars`; its answer is `allow`; and once the
environment has a title it answers `allow` without launching. In the title run, the `stop` hook hands the
reply (`message`) to `save_title`, which stores the title for the environment and answers `allow`, so the
title run's request stays tool-free, as Hermes's is; its deployment sends that request not streamed, with
`reasoning_effort: "none"` and Hermes's `response_format`. The main run's log records only the `allow`; the
title run's log is its own, and its `run_start` carries the hash of `title.yaml`, which the main file's hash
covers. Since the answer doesn't depend on the title, a host MAY run it in the background, as Hermes does. A
turn that has used up `max_continues` skips its `stop` hooks (§8), so it makes no title; the next turn does.
The fixtures `v06-stop-context` (the main run, with `max_chars: 40`) and `v06-stop-title-run` (the title run)
are such a pair; both engines' tests run the two together with the binding live (`harness_binding` in
`fausth.launch`, `harnessBinding` in `launch.ts`).

*Or the main model writes the title.* That works without a launched run, next to the completion gate (A.4): a
model-facing tool `write_title {title}`, and a `stop` hook `core_called_since {tool: write_title}`, whose
failed check becomes `continue` with `write_title not called yet` (a handler that checks the `view` can word
its own reminder). The title then costs the main conversation a step and the model sees the reminder;
Hermes's title never enters the conversation.

**A.8 A format check on every reply (mini-swe-agent 2.4.6).** mini-swe-agent answers a reply that has no valid
`bash` call with a plain user message and asks again, ends its run at the third such reply in a row, sends the task
inside a template, and ends the run when a command prints its submit line:

```yaml
spec: harness/0.7.8
name: mini-swe-agent
prompt: You are a helpful assistant that can interact with a computer.
argument_text: as_sent                 # LiteLLM sends the model's own text back
tools:
  bash: { description: Execute a bash command, input: { type: object, properties: { command: { type: string } }, required: [command] } }
handlers:
  mini_instance: { description: Fills instance_template with the task and the machine; answers replace. }
  mini_format_check: { description: "Checks a reply's calls: allow, retry with the error (wrap false), or end at the third in a row." }
  mini_submit: { description: Answers end when the output's first line is the submit line and the command exited 0. }
hooks:
  - { id: instance, on: user_prompt, run: mini_instance, with: { instance_template: "Please solve this issue: {{task}} …" } }
  - { id: format_error, on: post_response, run: mini_format_check, with: { format_error_template: "…", max_consecutive: 3 } }
  - { id: submitted, on: post_tool, match: bash, run: mini_submit, with: { line: COMPLETE_TASK_AND_SUBMIT_FINAL_OUTPUT } }
```

The handlers are the host's code (mini's templates are Jinja); the file holds every text the model reads. The log
shows each dropped reply with its `retry` and the error text, and a submitted run ends with `harness_end`.

**A.9 Guards and reminders without handlers (0.7.4).** Cline 3.0.75 stops a run at the fifth identical call in a
row, at the third step in a row whose calls all failed, and once its completion tool has run; a todo reminder every
ten steps without a todo update needs no handler either:

```yaml
hooks:
  - id: loop-guard
    on: post_response
    run: core_end
    when: {streak: calls, same: call, min: 5}
    with: {text: "five identical calls in a row"}
  - id: mistakes
    on: pre_request
    run: core_end
    when: {streak: steps, where: {ok: false}, min: 3}
  - id: submitted
    on: post_tool
    match: submit_and_exit
    run: core_end
    when: {streak: calls, where: {ok: true}, min: 1}
  - id: todo-reminder
    on: pre_request
    run: core_context
    when: [{count: calls, since: "@reply", min: 1}, {count: steps, since: [todo_write, "@fired"], min: 10}]
    with: {wrap: false, text: "<system-reminder>Update the todo list.</system-reminder>"}
```

**A.10 Ask before sending, with curators (0.7.8).** An always-on inbox bot (one run per wake-up in a session, §13.3)
lets a send through only if a curator run per recipient allows it and then the owner approves; both guards are the
file's ([`examples/inbox/`](../examples/inbox/)):

```yaml
handlers:
  curators:
    launch: { $include: curator.yaml }   # its stop hook ends with result {decision: allow} or {decision: deny, text}
    each: call.args.to
    max_concurrent: 3
    join: all_allow
hooks:
  - { id: curators, on: pre_tool, match: send, run: curators }
  - { id: ask-owner, on: pre_tool, match: send, run: core_defer, with: { text: "Send this message?" } }
```

A curator's deny reaches the model as the call's result; a send all curators allow ends the run `deferred`, and the
session's next run resumes with the owner's answer (`resume`, §13.3).

---

## Appendix B: Open points

**Resolved 2026-10-16:** built-ins count only results the model had seen (§6); one mapping
from a failed check to each event's push-back decision (§6); `on_failure: end | skip` (§5.4);
reasoning is always logged and passed back by adapters per provider (§7, §9); RFC 8785 (§1);
`limits.max_continues` ends stop loops (§8, §12).

*Check of the cb-ability-v1 data for the parallel-call problem:* 0 of ~8,700 model responses in
the four main runs contained more than one tool call (`parallel_tool_calls=false` was frozen in
the protocol, and the runner executed only the first call). The S1G1p gate results are not
affected.

**Resolved 2026-10-17 (build session):** the seen-only rule applies to what makes a check pass;
`since` resets and `core_count` count every finished call (§6). The invalid-arguments error
texts are fixed (§8). Every hook decision is logged, `allow` included (§7). The built-in
failure texts stay as drafted (§6); the `core_spawn` default description, input schema and
narrowing denials are fixed in §10.

**Resolved in review (release 0.5.0):** limits are checked with `≥`, and a reload's limits apply
at once (§8, §12.3); the host ends a run with `host_end`, which a recording can ask for, and
`timeout_ms` is enforced that way (§8, §12, §14); a child's `host_end` ends the whole run (§10);
malformed user messages and `reasoning_opaque` are infrastructure failures (§7, §8).

**The first hosts (release 0.5.0):** a Python command line and a single HTML page running the TS
engine, the key pasted in, the fixtures replayable in the page, both running the §2 example of that
release with tools of their own that gave the model the same tokens. The KIT gateway's CORS policy
admits only its own origin, so the page talks to endpoints such as OpenRouter that allow browser
calls. Since the user's decision 44 (2026-12-10) the page, that example and its tools are a Mouseion
entry; this repository keeps the spec, the three engines, the command line and conformance.

**Resolved 2026-10-26 (the user, after harness-lab's reasoning-replay-v1):** the adapters' default
`reasoning_replay` is `turn` (§9). Sending all earlier reasoning back restored much of GLM's reasoning
in one long conversation, but it doubled the tokens, so `all` stays a host's explicit choice.

**Resolved 2026-11-25 (the user, after Mouseion's rebuild of pi 1.5.2, its gaps 1, 2, 3, 5 and 7):**
tools in the order the file declares them (§9); the provider's call ids kept (§7); arguments sent back
as pi writes them (§9.4, `model_order`); the engine's texts worded in the file (§8.2); `replace_context` with
`keep` and `wrap: false`, and `usage` and the logged reasoning in the `pre_request` hook input (§5.3,
§5.4). Gaps 4 (pi repairs arguments before checking them) and 6 (host values in the prompt) get no spec
change.

**Resolved 2026-11-25, before 0.6 was tagged (the user, for Mouseion's second rebuild, Hermes Agent
0.22.6):** the argument text is a per-harness setting, `argument_text`, with exactly two forms (§9.4):
`model_order`, which pi needs and 0.6 already had, and `sorted_ascii`, which Hermes needs (it writes earlier
calls' arguments back with Python's `json.dumps(…, separators=(",", ":"), sort_keys=True)`). The user asked
for it to be documented so that it can't be read as a setting the spec changes at will: each form is
defined byte for byte and traced to the serializer it reproduces and the recordings that needed it, and a
new form needs a spec change backed by a recorded harness. `sorted_ascii` follows Hermes's source and the
arguments of a recorded trial; Mouseion's replays of Hermes recordings are still to come. Hermes's repair
of unparseable arguments and Python's `NaN` and `Infinity` are known differences, not built.

**Resolved 2026-11-25, before 0.6 was tagged (the user):** no compatibility with 0.5. Each version may
break files of the previous one until the user declares the spec stable, and an engine runs only its own
version (Versions, above). In the user's words: compatibility can still break upwards each version; when
the spec needs no more changes for now, backwards compatibility starts. So 0.6 has no section for 0.5
files, and the conformance fixtures written for 0.5 declare `harness/0.6`.

**Resolved 2026-11-25, before 0.6 was tagged (the user, for requests after the model's last reply):** real
harnesses send requests after the last reply: Hermes Agent 0.22.6 a title request once the turn is over,
pi 1.5.2 possibly a compaction summary (open point 2), and no `stop` handler could build either.
- `raw`, the model's own argument text on a response call (§14), is accepted as built.
- The `stop` hook input carries `context` and `usage`, exactly as `pre_request`'s (§5.3). `stop` keeps its
  decisions (`continue`, `add_context`); `replace_context` on `stop` is still not adopted (open point 2).
- Side requests are other Fausth runs, launched by the environment, not by the engine. In the user's words:
  "we allow a tool call that in the environment can launch another Fausth agent with its own harness". A
  tool or handler can be bound to another run with its own harness, log and limits (§13.1). The engine gains
  no `spawn` decision and §8 doesn't change; `core_spawn` stays as it is (§10 contrasts the two). The
  launched run inherits no hooks: the author wrote it, not the model, so the safety reason for §10's
  inheritance doesn't apply, and a `stop` hook's title run would otherwise ask for a title of itself.
- One file per agent, and all of a system's harnesses in one place. In the user's words: "a single file per
  agent helps us better see and compare agents' behaviours". So the binding runs the harness it is handed by
  the caller, not one fixed in the deployment: a handler's from its hook's `with`, so the calling file names
  its sub-agent and includes its file (the resolved harness and its hash hold them all, §2); a tool's from
  its arguments, so an orchestrator's model can write a sub-agent at runtime (§13.1).

**Resolved 2026-11-26 (the user, after Mouseion's first review round: pi 1.5.2, Hermes Agent 0.22.6, OpenCode
2.2.7, mini-swe-agent 2.4.6; `docs/gaps.md` and each entry's `SPEC-DIFF.md` there):** four changes, chosen as the
most pressing of the round, as the spec diffs proposed them.
- A hook on the model's reply, `post_response` (Hermes D3, mini-swe-agent M1 and M2, OpenCode O5, pi's
  compact-and-retry, open point 3 below): `modify` the calls, `retry` (with `text`, `wrap`, `keep_reply` and a
  `replace_context`), `end`; `end` also on `post_tool`; the run end `harness_end` (§4, §5.4, §8, §12.2). The
  response gains `finish` and `failure` (§14).
- Argument repair before the schema check, `pre_check` with `modify` and `shown` (Hermes D2, OpenCode O2, pi's gap
  4, which 0.6 left out).
- A third argument text, `as_sent` (mini-swe-agent M3), backed by its first recording run.
- Host values: `user_prompt` `replace` (mini-swe-agent M4) and `${NAME}` with a fixed set of standard names
  (Hermes D6, OpenCode O7, pi's gap 6, which 0.6 left to an authoring step), filled at load (§2.1).

Where the proposals left a choice open, 0.7 took the simplest that covers every harness cited; the CHANGELOG
(0.7.0, "Choices for the user") lists each. The rest of the round waits for review 2: compaction shapes beyond
`keep` and `wrap` (Hermes D4), tool-name aliases (OpenCode O1), a standard include (Hermes D7, OpenCode O7, open
point 5), no schema check (`check_arguments: none`, Hermes D1, mini-swe-agent M5), JSON-escaped engine texts and
the host's text for every engine failure (OpenCode O3), `wrap: false` on `add_context` and `continue` (OpenCode
O4), the system prompt and tools in the `pre_request` input (OpenCode O6), and calls left out of later requests
(Hermes D8).

**Resolved 2026-11-27, release 0.7.2 (the user's decision 16, after Mouseion's second review round: Kimi Code 2.2.0,
Qwen Code 0.25.2, Codex 0.162.1, OpenClaw 2026.11.1, Grok Build 1.0.77, fx 0.0.16, DeepSeek Harness 0.2.2-rc.1;
`docs/gaps.md` there):** review 2 is 0.7.2, and later rounds stay on 0.7.x (0.7.3, 0.7.4, …), each of which may still
break the previous one's files. Four changes, accepted as the gaps table recommended them:
- `add_context` as a message of its own: `wrap: false` on `add_context` and `continue` (Kimi K2, OpenClaw C1,
  DeepSeek Harness DS1, OpenCode O4), and on `session_start` `message: {role, group}`, context messages before the
  conversation that compaction keeps, a group as one message (Codex X1, Grok G1, fx F1) (§5.4, §9.3).
- `replace_context` with a `messages` list (kept messages by index, new user and assistant messages) and an
  optional `system` (Kimi K4, Qwen Q4, Codex X6, Hermes D4); `system` and `tools` in the `pre_request` input
  (OpenCode O6) (§5.3, §5.4).
- `${NAME}` in hooks' `with` strings, filled when the hook fires (Kimi K3, Qwen Q8, Codex X2, OpenClaw C2, Grok G2,
  fx F2, DeepSeek Harness DS4) (§2.1, §6).
- A line form of `${if NAME}` … `${end}` (OpenClaw C6, fx F2) (§2.1).

Not in 0.7.2 (the same decision): draft-07 schemas (Kimi K1, Grok G8), switching the schema check off (Hermes D1,
mini-swe-agent M5, Codex X4), call-id rules (Hermes D5), `end` on `pre_request` (Codex X6), a `request` member on
`retry`, `keep_reply` as a string, and DeepSeek Harness's in-place rewrite of kept tool results (DS3). Where the
decision left a detail open, 0.7.2 took the simplest form that covers every harness cited; the CHANGELOG (0.7.2,
"Choices for the user") lists each.

**Resolved 2026-12-03, release 0.7.3 (the user's decision 19, after Mouseion's third review: the 34 rebuilt harnesses
of rounds 1–8, `docs/review-3.md` there):** review 3 is one release, 0.7.3, with all twelve candidates in the forms the
review recommended, so that the patterns that recur across harnesses move from the rebuilds' runners into the file:
the harness's own argument check (`check_arguments`, `pre_check` `reject`; ~22 harnesses), detached runs (`detach`,
`deliver`; ~10), request parameters (`request`, `sticky`; 10), argument texts (`as_sent` for any text, `python_dumps`;
~10), placement of unwrapped texts (`role`, `join`, `lead`; ~11), `end` on `pre_request` (7), context groups moved and
values refreshed (`{context}` items, `refresh: request`; ~8), rewriting earlier tool results (`rewrite`; 6), messages
that leave the conversation (`transient`; 6), the host's text in the engine's texts (`{host}`, `:json`, `parse_error`;
13), tool names and offering (`aliases`, `name_match`, `name_shown`, `offered`; 11), and a bundle (`ok: false` on tool
messages, draft-07 `$schema`, `tool_concurrency: parallel`, `${else}` and `${if !NAME}`, `$include`, `context` and
`reply` on `post_tool`, `max_context_text`); and an `attempt` log entry for each request the host abandoned or sent
again, the policy staying the host's. Retries, timeouts, resends, wall-clock reminders, the wire's encoding, random
call ids, probes, environment verdicts and compaction triggers stay host-side; the single-harness items the review
kept custom are not in 0.7.3. Where the decision left a detail open, 0.7.3 took the simplest form that covers every
harness cited; the CHANGELOG (0.7.3, "Choices for the user") lists each. Open point 5 (a standard include syntax) is
resolved by §2's `$include`.

**Resolved 2026-12-04, release 0.7.4 (the user's decision 24, after Mouseion's runner anatomy of the 34 rebuilt
harnesses, `docs/runner-anatomy.md` there):** review 4 is 0.7.4, with five candidates that recur across the runners and
differ in parameters: compaction triggers and cut points (24 harnesses, reopened from review 3, the host supplying only
the token count), reminders on a schedule (counter- and step-based; clock-based ones stay the host's; 13), repeat
guards (10), launched runs that start from the caller's history (Qwen Code, MiMo Code, Prime Agent) and end rules (8).
They became one mechanism, conditions on hooks (`when`, §5.5), with a cut point for compactions (§5.6), the host's
token count, a built-in `core_end` (§6) and `history` on launched runs (§13.1); principle 2 now names that closed set
of conditions as its one exception. The single-harness items (Continue CLI's per-request omission, Junie's number
tokens, Cline's shown text, Goose's malformed names, Aider's turn-ending error) stay custom. Where the decision left a
detail open, 0.7.4 took the simplest form that covers every harness cited; the CHANGELOG (0.7.4, "Choices for the
user") lists each.

**Resolved 2026-12-09, release 0.7.5 (the user's decision 29, after Mouseion's compaction proof):** review 5 is
0.7.5, the last loop review before the cross-harness study. A `tokens` bound may be a list, holding at its smallest
(`min`) or largest (`max`) bound (§5.5): Codex, Claude Code and MiniMax Code compact at the smaller of two thresholds,
and Continue CLI's larger-of-three threshold is three conditions. A `pre_request` chain goes on after a
`replace_context`, later hooks seeing the replaced context (§5.2). A bound is compared as a number; no `floor` was
needed at the windows recorded. MiMo Code's ladder of thresholds (each firing once, a writer lock that defers a
crossing, re-armed after a rebuild), Continue CLI's reuse of a provider's call ids and Claude Code's order of its
count requests stay the host's (the same decision).

**Resolved 2026-12-10, release 0.7.6 (the user's decision 37, after Mouseion's specialized pilot and round 2):**
review 6 takes what two or more of the fifteen harnesses share and the small rows: sampling parameters and a response
format in `request`, the engine's reading of a structured reply, `wrap: false` on a deny and a replacement, a
`changed` condition with `lead` and `before` on the user's message, and nine small forms (Changes in 0.7.6, above).
Out for now, until a second harness needs them: `tool_choice` naming one tool (AIDE), request parameters from
`pre_request` (browser-use; Stagehand's first call of each primitive would need it), `add_context` with a `messages`
list and `call_id` in tool hooks' input (Prospero), `${each}` list blocks (AgentLab), side requests in the log, `final:
true` results (browser-use), tool-call budgets and usage thresholds (DR Tulu 2), unknown tools through the checks,
`${NAME:json_ascii}`, `tool_order: activation` (Nod) and every other row one harness raised. Sessions of runs,
workflow graphs and call pipelines are the host's (§13).

**Resolved 2026-12-10, release 0.7.7 (the user's decision 41, after Mouseion's specialized round 3):** review 7 takes
three forms: sessions of runs in three layers (§13.3), reversing decision 37's sentence that they stay the host's;
calls the host runs from a reply, `post_response`'s `call` (§5.4); and a lenient reply check (§9.5, §14). Choices
made while building: a session's earlier runs are texts (`each` takes `task` and `answer`, not whole conversations,
which no entry needed); `carry` is a member of any `stop` decision, with no built-in; host-run calls are not rendered
unless `render: true`; the lenient check is a request parameter of its own, not sent, so a harness that asks the
provider for nothing reads its replies so; its reading becomes `output` and `output_text`, not the conversation's
reply text (no entry needed that). Out: a YAML reading (PR-Agent), `not` on `changed` (pine), request parameters
from `pre_request` (Stagehand), two requests of one run in flight (Skyvern), the retry count in `post_response`'s
input (R&D-Agent), program-chosen templates (Skyvern, R&D-Agent), embeddings (R&D-Agent, DB-GPT) and every other
single-harness row.

**Resolved 2026-12-11, release 0.7.8 (the user's decision 45, review 8, from Kabinett's always-on agents):** four
items: deferred calls with their resume in a session (§5.4, §8, §13.3), the launch family (§3.2, §13.1), `tool_order:
activation` (§9) and a note on secrets (§13). Choices made while building, each the smallest form that keeps every
log replaying alone: `launch` holds the harness, written `{$include: <file>}`, so the resolved file and its hash carry
it (no separate path resolution, no file system at run time); `task` and `each` are §6's paths, a non-string task its
canonical form (no template language); votes decide handlers and `collect` gives tools a result, a judge does either;
`first` is left out (timing); a fan-out over no items launches nothing (a vote holds, `collect` gives `[]`); a failed
item has no answer and fails the whole launch (no partial votes); a run's answer is its `end`'s `result`, else its
last text, and an answer without `decision` is `allow`; `end` (and `core_end`) is allowed on `stop`, which the
researcher's compression needs. A deferred call's `text` is the host's, never shown; only a top-level run defers;
the run ends after the reply's calls (with `parallel`, after the calls the host runs together); a resume carries the
whole conversation as the next request would show it, every open call needs one answer, and the resumed run starts
with `pre_request` (it may compact) and no user message. `tool_order: activation` starts again at each turn, a reload
and a new run, the order Nod's sessions give; tools offered at the same `values` entry go by their filled `offered`
texts (shorter first, then code points), so a host's load counter gives Nod's loading order, and member order
between equal texts; it leaves `offered: false` tools (Qwen Code's) as they were.
Out (decision 45): events and schedules, delivery, a permissions table, memory across runs, compaction changes, side
requests in the log, two requests of one run in flight and token budgets stay the host's.

**Still open:**
1. **Images and other non-text results:** planned for a later version, after more host runs.
   Needs a fixed adapter rule for providers that don't accept images in tool results.
2. **A check after the last reply.** pi checks the context again after a run's last reply and may
   compact then. Since 0.6 a `stop` handler gets `context` and `usage` (§5.3), so it can measure as pi does
   and send pi's summary request through a launched run (§13.1); but `stop` allows only `continue` and
   `add_context`, so the summary can't replace the context (the user's decision, 2026-11-25). In a one-shot
   run this changes nothing the model sees (no one reads that summary). In a conversation the next request's
   `pre_request` hook can compact instead, but by then the context holds the next user message, which pi's
   summary leaves out, so trigger and cut can differ. Proposal, not adopted: `stop` also allows
   `replace_context`.
3. *Resolved in 0.7:* **asking again after compacting.** pi drops a reply cut off below its token limit,
   compacts and asks again: a `post_response` `retry` with a `replace_context` (§5.4, Appendix A.3).
4. **Validators' own messages.** Identical texts for invalid arguments need the original's validator
   messages (pi-schema's); a host supplies them (§8.1). No general rule for them is planned.
5. *Resolved in 0.7.3:* **a standard include syntax**, `{$include: <path>}` (§2).
6. **A launched run from a model-facing tool.** When a tool's binding launches the harness the model wrote
   (§13.1), no narrowing check and no inherited hook applies: the run reaches what its deployment binds. The
   reason for not inheriting (the author wrote it, not the model) holds for a handler's sub-agent; whether a
   tool's should be narrowed like `core_spawn`'s child is open.
