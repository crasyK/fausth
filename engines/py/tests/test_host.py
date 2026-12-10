import importlib.util
import json
import shutil
import threading
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path

import pytest

from fausth.engine import run
from fausth.harness import read_harness
from fausth.engine import InfraFailure
from fausth.host import CliHost, DeploymentError, ToolError, load_deployment

ROOT = Path(__file__).resolve().parents[3]
EXAMPLE = ROOT / "examples" / "notes"
NOTES = read_harness((EXAMPLE / "harness.yaml").read_text("utf-8"))
_spec = importlib.util.spec_from_file_location("notes_tools_under_test", EXAMPLE / "notes_tools.py")
notes_tools = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(notes_tools)
SHOPPING = "Shopping\n- milk\n- bread\n"


MODEL = "model: { base_url: 'http://127.0.0.1:9', api_key_env: TEST_KEY, model: m }\n"


def test_a_deployment_that_leaves_an_id_unbound_is_rejected(tmp_path):
    (tmp_path / "d.yaml").write_text(MODEL + "bindings:\n  notes_list: { script: 'notes_tools:notes_list' }\n")
    with pytest.raises(DeploymentError, match="unbound: notes_read, notes_write"):
        load_deployment(tmp_path / "d.yaml", NOTES)


def test_a_deployment_needs_a_model(tmp_path):
    (tmp_path / "d.yaml").write_text("bindings: {}\n")
    with pytest.raises(DeploymentError, match="model needs"):
        load_deployment(tmp_path / "d.yaml", {"spec": "x", "name": "n", "prompt": ""})


def test_recorded_and_model_bindings(tmp_path, monkeypatch):
    monkeypatch.setenv("TEST_KEY", "x")
    (tmp_path / "answers.jsonl").write_text('{"id": "judge", "ok": true, "result": {"decision": "allow"}}\n{"ok": false, "error": "no"}\n')
    (tmp_path / "d.yaml").write_text(MODEL + "bindings:\n  judge: { recorded: answers.jsonl }\n  critic: { model: { prompt: Judge. } }\n")
    harness = {"spec": "x", "name": "n", "prompt": "", "handlers": {"judge": {}, "critic": {}}}
    host = CliHost(load_deployment(tmp_path / "d.yaml", harness), tmp_path, iter([]), verbose=False)
    assert host.call("judge", {}) == {"ok": True, "result": {"decision": "allow"}}
    assert host.call("judge", {}) == {"ok": False, "error": "no"}
    with pytest.raises(InfraFailure):
        host.call("judge", {})
    seen = []
    from fausth import host as host_module
    monkeypatch.setattr(host_module.ChatModel, "__call__", lambda self, request: seen.append(request) or {"text": '```json\n{"decision": "allow"}\n```'})
    critic = host._model("critic", {"prompt": "Judge."}, tmp_path)
    assert critic({"event": "stop"}) == {"ok": True, "result": {"decision": "allow"}}
    assert seen[0]["messages"][0]["text"] == '{"event":"stop"}'


def _host(monkeypatch, user=("Add eggs to my shopping list.",), **kw):
    monkeypatch.setenv("TEST_KEY", "x")
    deployment = load_deployment(EXAMPLE / "deployment.yaml", NOTES)
    deployment["model"]["api_key_env"] = "TEST_KEY"
    return CliHost(deployment, EXAMPLE, iter(user), verbose=False, **kw)


def test_timeout_ms_ends_the_run_with_host_end(monkeypatch):
    log = run(NOTES, _host(monkeypatch, timeout_ms=0))
    assert log.entries[-1]["reason"] == "host_end"


def test_a_script_binding_finds_a_module_next_to_the_deployment(tmp_path, monkeypatch):
    monkeypatch.setenv("TEST_KEY", "x")
    (tmp_path / "d.yaml").write_text(MODEL + "bindings:\n  t: { script: 'missing_tools:t' }\n")
    harness = {"spec": "x", "name": "n", "prompt": "", "tools": {"t": {"description": "", "input": {"type": "object"}}}}
    with pytest.raises(DeploymentError, match="missing_tools:t not found"):
        CliHost(load_deployment(tmp_path / "d.yaml", harness), tmp_path, iter([]), verbose=False)
    (tmp_path / "missing_tools.py").write_text("def t(args, state):\n    return {'seen': args}\n")
    host = CliHost(load_deployment(tmp_path / "d.yaml", harness), tmp_path, iter([]), verbose=False)
    assert host.call("t", {"a": 1}) == {"ok": True, "result": {"seen": {"a": 1}}}


def test_notes_tools_report_failures_the_model_should_see():
    state = {"notes": {"shopping": SHOPPING}}
    v = notes_tools.notes_read({"name": "shopping"}, state)["version"]
    assert notes_tools.notes_list({}, state)["notes"] == [{"name": "shopping", "first_line": "Shopping", "version": v}]
    with pytest.raises(ToolError, match="stale version"):
        notes_tools.notes_write({"name": "shopping", "text": "x", "version": "0", "reason": "r"}, state)
    with pytest.raises(ToolError, match="needs a name"):
        notes_tools.notes_write({"name": " ", "text": "x", "version": "0", "reason": "r"}, state)
    assert notes_tools.notes_read({"name": "todo"}, state) == {"name": "todo", "text": "", "version": "0"}
    assert notes_tools.notes_write({"name": "todo", "text": "call", "version": "0", "reason": "r"}, state)["name"] == "todo"
    notes_tools.notes_write({"name": "shopping", "text": "eggs", "version": v, "reason": "r"}, state)
    with pytest.raises(ToolError, match="stale version"):  # the version read before the first write is stale now
        notes_tools.notes_write({"name": "shopping", "text": "eggs", "version": v, "reason": "r"}, state)


WRITE = {"name": "shopping", "text": SHOPPING + "- eggs\n", "reason": "added eggs"}


def test_the_notes_harness_runs_on_the_cli_host_with_a_scripted_model(monkeypatch):
    host = _host(monkeypatch)
    v = notes_tools.version(SHOPPING)
    replies = iter([
        {"tool_calls": [{"tool": "notes_write", "args": dict(WRITE, version=v)}]},  # denied: notes_list not called
        {"tool_calls": [{"tool": "notes_list", "args": {}}]},
        {"tool_calls": [{"tool": "notes_read", "args": {"name": "shopping"}}]},
        {"tool_calls": [{"tool": "notes_write", "args": dict(WRITE, version=v)}]},
        {"tool_calls": [{"tool": "notes_write", "args": dict(WRITE, version=v)}]},  # denied: not read since the write
        {"text": "Added eggs."},
    ])
    host.transport = lambda request: next(replies)
    log = run(NOTES, host)
    assert log.entries[-1] == {"seq": len(log.entries), "type": "run_end", "reason": "stop"}
    denied = [e["hook"] for e in log.entries if e["type"] == "hook" and e["decision"] == "deny"]
    assert denied == ["list-first", "read-before-write"]
    assert host.state["notes"]["shopping"] == SHOPPING + "- eggs\n"


def test_the_command_line_runs_the_example_against_a_local_endpoint(tmp_path, monkeypatch, capsys):
    """`python -m fausth run examples/notes/harness.yaml --deployment ...` end to end, the model a local stand-in
    for a Chat Completions endpoint."""
    v = notes_tools.version(SHOPPING)
    calls = [("notes_list", {}), ("notes_read", {"name": "shopping"}), ("notes_write", dict(WRITE, version=v))]
    seen = []

    class Endpoint(BaseHTTPRequestHandler):
        def do_POST(self):
            seen.append(json.loads(self.rfile.read(int(self.headers["Content-Length"]))))
            n = len(seen) - 1
            if n < len(calls):
                tool, args = calls[n]
                message = {"role": "assistant", "content": None, "tool_calls": [
                    {"id": f"call_{n}", "type": "function", "function": {"name": tool, "arguments": json.dumps(args)}}]}
                finish = "tool_calls"
            else:
                message, finish = {"role": "assistant", "content": "Added eggs."}, "stop"
            body = json.dumps({"choices": [{"index": 0, "message": message, "finish_reason": finish}]}).encode()
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)

        def log_message(self, *args):
            pass

    server = HTTPServer(("127.0.0.1", 0), Endpoint)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    try:
        shutil.copy(EXAMPLE / "notes_tools.py", tmp_path)
        deployment = (EXAMPLE / "deployment.yaml").read_text("utf-8")
        deployment = deployment.replace("https://openrouter.ai/api/v1", f"http://127.0.0.1:{server.server_port}/v1")
        (tmp_path / "deployment.yaml").write_text(deployment.replace("OPENROUTER_API_KEY", "TEST_KEY"), "utf-8")
        monkeypatch.setenv("TEST_KEY", "x")
        from fausth.__main__ import main
        code = main(["run", str(EXAMPLE / "harness.yaml"), "--deployment", str(tmp_path / "deployment.yaml"),
                     "--user", "Add eggs to my shopping list.", "--log", str(tmp_path / "run.log.jsonl"), "--quiet"])
    finally:
        server.shutdown()
    assert code == 0, capsys.readouterr().err
    entries = [json.loads(line) for line in (tmp_path / "run.log.jsonl").read_text("utf-8").splitlines()]
    assert entries[-1]["reason"] == "stop"
    results = [e for e in entries if e["type"] == "tool_result"]
    assert [r["ok"] for r in results] == [True, True, True]
    assert [t["function"]["name"] for t in seen[0]["tools"]] == ["notes_list", "notes_read", "notes_write"]
