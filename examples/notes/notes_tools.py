"""The tools of the notes harness (spec §2), as script bindings for the Python host: each takes (args, state).
The notes live in `state["notes"]`, a map from name to text, seeded by the deployment; a note's version is a hash
of its text, so a write made from a stale read fails."""
from __future__ import annotations

import hashlib
from typing import Any

from fausth.host import ToolError


def version(text: str | None) -> str:
    return "0" if text is None else hashlib.sha256(text.encode()).hexdigest()[:12]


def _notes(state: dict[str, Any]) -> dict[str, str]:
    return state.setdefault("notes", {})


def notes_list(args: Any, state: dict[str, Any]) -> dict[str, Any]:
    notes = _notes(state)
    return {"notes": [{"name": n, "first_line": notes[n].split("\n", 1)[0], "version": version(notes[n])}
                      for n in sorted(notes)]}


def notes_read(args: Any, state: dict[str, Any]) -> dict[str, Any]:
    text = _notes(state).get(args["name"])
    return {"name": args["name"], "text": text or "", "version": version(text)}


def notes_write(args: Any, state: dict[str, Any]) -> dict[str, Any]:
    notes = _notes(state)
    if args["version"] != version(notes.get(args["name"])):
        raise ToolError(f"stale version: {args['name']} has changed since you read it; read it again")
    if not args["name"].strip():
        raise ToolError("a note needs a name")
    notes[args["name"]] = args["text"]
    return {"name": args["name"], "version": version(args["text"])}
