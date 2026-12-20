"""Command bindings of the hosts' test scenarios: the input as JSON on stdin, the answer on stdout."""
import json, sys

kind, data = sys.argv[1], json.load(sys.stdin)
if kind == "deliver":
    print(f"verdict recorded: {data['verdict']}")
elif kind == "guard":
    args = data["call"]["args"]
    if "rm " in args["command"]:
        print(json.dumps({"decision": "deny", "text": "rm is not allowed here"}))
    elif args["command"].startswith("echo "):
        print(json.dumps({"decision": "modify", "args": {**args, "command": args["command"] + " && echo guarded"}}))
    else:
        print(json.dumps({"decision": "allow"}))
elif kind == "shorten":
    print(json.dumps({"decision": "replace", "text": "(the file's text, shortened by the harness)"}))
elif kind in ("check", "check-note"):
    reply = data["reply"].get("text", "")
    if reply == "draft":
        retry = {"decision": "retry"} if kind == "check" else {"decision": "retry", "text": "Try again."}
        print(json.dumps(retry))
    elif "BYE" in reply:
        print(json.dumps({"decision": "end", "text": "the model said goodbye"}))
    else:
        print(json.dumps({"decision": "allow"}))
