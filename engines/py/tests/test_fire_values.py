"""0.7.2 (§2.1): a hook's `with` strings are filled with the host's values each time the hook fires, which a replay
fixture (one `host_values.json`) can't show changing."""
from fausth.engine import run

HARNESS = {
    "spec": "harness/0.7.8", "name": "n", "prompt": "p", "host_values": ["NOW"],
    "tools": {"t": {"description": "T.", "input": {"type": "object"}}},
    "hooks": [{"id": "clock", "on": "pre_request", "run": "core_context",
               "with": {"text": "It is ${NOW} on ${DATE}.", "wrap": False}}],
}


class _Host:
    def __init__(self, values=None):
        self.replies = [{"tool_calls": [{"tool": "t", "args": {}}]}, {"text": "Done."}]
        self.requests = []
        self.asked = False
        if values is not None:
            self.host_values = values

    def user(self):
        if self.asked:
            return None
        self.asked = True
        return "Go."

    def model(self, request):
        self.requests.append(request)
        return self.replies.pop(0)

    def call(self, id, input):
        return {"ok": True, "result": "x"}

    def interrupts(self, step):
        return []


def test_with_strings_are_filled_when_the_hook_fires():
    minute = iter(range(10))
    host = _Host(lambda: {"NOW": f"12:0{next(minute)}", "DATE": "2026-11-29"})
    log = run(HARNESS, host)
    assert log.entries[-1]["reason"] == "stop"
    assert host.requests[0]["messages"][-1] == {"role": "user", "text": "It is 12:00 on 2026-11-29."}
    assert host.requests[1]["messages"][-1] == {"role": "user", "text": "It is 12:01 on 2026-11-29."}
    assert len(host.requests[1]["messages"]) == 5


def test_a_host_without_values_cant_fill_them():
    assert run(HARNESS, _Host()).entries[-1]["reason"] == "infra_failure"
