# An inbox bot that asks before it sends (spec 0.7.8)

A small always-on bot, one run per wake-up in a session of runs (spec §13.3). It reads the inbox and answers. Two
things guard its `send` tool, both in the harness file:

1. **Three curators, all must allow** (`handlers.curators`, §3.2, §13.1). The handler launches one run of
   [`curator.yaml`](curator.yaml) per recipient (`each: call.args.to`), at most three at once, and joins their
   answers with `all_allow`: the send goes on only if every curator allows; otherwise the first curator in recipient
   order that didn't is the hook's decision, a `deny` the model sees with the curator's reason. A curator's answer is
   the `result` of the `end` its `verdict` handler gives on `stop` (§5.4): `{decision: allow}` or `{decision: deny,
   text: "…"}`.
2. **The owner's approval** (`ask-owner`, the built-in `core_defer`, §6). A send the curators let through doesn't run:
   the run ends `deferred` with the call's id (§8, §12.2), and the hook's text, `Send this message?`, is the host's to
   show the owner. When the owner answers (or doesn't), the host starts the session's next run with `resume:
   {conversation, answers}`: the conversation the engine's `conversation(harness, log)` gives for the deferring
   run's log, and one answer for the send: `{call_id, ok: true, result}` once the host has sent it, `{call_id, ok:
   false, text: "The owner said no."}`, or `{call_id, expired: true}` (the text `deferred_expired`). The resumed run
   logs `resume`, the send's result, and goes on without a user message.

What the host provides: the model, bindings for `inbox_read`, `send` and, for the curators' runs, `contacts_lookup`
and `verdict`; `launch` (the engines' `launcher` runs each curator on a host of its own); a session with the `resume`.
Credentials (the mail account, the contacts store) stay in those bindings, never in the file, host values or results
(§13, Secrets).

Each log replays alone: the deferring run's ends `deferred`, the resumed run's starts from its `resume` entry, and each
curator's run has a log of its own; the inbox's `tools.jsonl` records one line per curator (`{id: curators, ok: true,
result: <its answer>}`).

`engines/py/tests/test_v078.py` runs this example with a scripted host: three curators allow, the send is deferred,
and the resumed run takes the owner's approval; one curator's deny stops a send to a stranger.
