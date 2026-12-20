"""A scripted Anthropic Messages endpoint for the host tests: answers the main loop's requests (those that offer
tools) from a script, in order, and logs every request. Usage: stub.py <script.json> <requests.jsonl> <port>"""
import json, sys, itertools
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

script = json.load(open(sys.argv[1]))
log = open(sys.argv[2], "a")
port = int(sys.argv[3]) if len(sys.argv) > 3 else 8799
step = itertools.count()
ids = itertools.count(1)

def blocks_of(turn):
    out = []
    if turn.get("thinking"):
        out.append({"type": "thinking", "thinking": turn["thinking"], "signature": turn.get("signature", "stub")})
    if turn.get("text"): out.append({"type": "text", "text": turn["text"]})
    for c in turn.get("tool_uses", []):
        out.append({"type": "tool_use", "id": c.get("id") or f"toolu_{next(ids):04d}", "name": c["name"], "input": c["input"]})
    return out

class H(BaseHTTPRequestHandler):
    def log_message(self, *a): pass
    def do_HEAD(self): self.send_response(200); self.end_headers()
    def do_GET(self): self.send_response(200); self.end_headers(); self.wfile.write(b"{}")
    def do_POST(self):
        body = json.loads(self.rfile.read(int(self.headers.get("content-length", 0))) or b"{}")
        if "count_tokens" in self.path:
            return self.json({"input_tokens": 100})
        main = bool(body.get("tools"))
        turn = None
        if main:
            i = next(step)
            turn = script[i] if i < len(script) else {"text": "(script over)"}
        else:
            turn = {"text": "ok"}
        log.write(json.dumps({"path": self.path, "main": main, "body": body}) + "\n"); log.flush()
        blocks = blocks_of(turn)
        stop = "tool_use" if any(b["type"] == "tool_use" for b in blocks) else "end_turn"
        msg = {"id": f"msg_{next(ids)}", "type": "message", "role": "assistant", "model": body.get("model", "stub"),
               "content": [], "stop_reason": None, "stop_sequence": None, "usage": {"input_tokens": 10, "output_tokens": 1}}
        if not body.get("stream"):
            msg.update(content=blocks, stop_reason=stop); return self.json(msg)
        self.send_response(200); self.send_header("content-type", "text/event-stream"); self.end_headers()
        def ev(t, d): self.wfile.write(f"event: {t}\ndata: {json.dumps({'type': t, **d})}\n\n".encode())
        ev("message_start", {"message": msg})
        for i, b in enumerate(blocks):
            if b["type"] == "text":
                ev("content_block_start", {"index": i, "content_block": {"type": "text", "text": ""}})
                ev("content_block_delta", {"index": i, "delta": {"type": "text_delta", "text": b["text"]}})
            elif b["type"] == "thinking":
                ev("content_block_start", {"index": i, "content_block": {"type": "thinking", "thinking": ""}})
                ev("content_block_delta", {"index": i, "delta": {"type": "thinking_delta", "thinking": b["thinking"]}})
                ev("content_block_delta", {"index": i, "delta": {"type": "signature_delta", "signature": b["signature"]}})
            else:
                ev("content_block_start", {"index": i, "content_block": {"type": "tool_use", "id": b["id"], "name": b["name"], "input": {}}})
                ev("content_block_delta", {"index": i, "delta": {"type": "input_json_delta", "partial_json": json.dumps(b["input"])}})
            ev("content_block_stop", {"index": i})
        ev("message_delta", {"delta": {"stop_reason": stop, "stop_sequence": None}, "usage": {"output_tokens": 5}})
        ev("message_stop", {})
    def json(self, o):
        b = json.dumps(o).encode(); self.send_response(200); self.send_header("content-type", "application/json")
        self.send_header("content-length", str(len(b))); self.end_headers(); self.wfile.write(b)

ThreadingHTTPServer(("127.0.0.1", port), H).serve_forever()
