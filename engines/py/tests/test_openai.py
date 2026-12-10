from pathlib import Path

import pytest

from fausth.engine import InfraFailure
from fausth.openai import from_chat, to_chat
from fausth.values import parse_json

# Read as an engine reads JSON (§1): numbers are doubles.
VECTORS = parse_json((Path(__file__).resolve().parents[3] / "conformance" / "openai.json").read_text("utf-8"))


def test_request_to_chat():
    assert to_chat(VECTORS["request"], "m", {"temperature": 0}) == VECTORS["chat"]


@pytest.mark.parametrize("case", VECTORS["answers"], ids=lambda c: c["name"])
def test_answer_to_response(case):
    if case.get("error"):
        with pytest.raises(InfraFailure):
            from_chat(case["answer"], "kit")
        return
    assert from_chat(case["answer"], "kit") == case["response"]


@pytest.mark.parametrize("case", VECTORS["replay"]["cases"], ids=lambda c: c["reasoning_replay"])
def test_logged_reasoning_sent_back(case):
    assert to_chat(VECTORS["replay"]["request"], "m", None, case["reasoning_replay"]) == case["chat"]


@pytest.mark.parametrize("value", VECTORS["replay"]["invalid"])
def test_an_unknown_reasoning_replay_is_an_error(value):
    with pytest.raises(ValueError):
        to_chat(VECTORS["replay"]["request"], "m", None, value)


def test_the_default_sends_the_current_turns_reasoning_back():
    case = next(c for c in VECTORS["replay"]["cases"] if c["reasoning_replay"] == VECTORS["replay"]["default"])
    assert to_chat(VECTORS["replay"]["request"], "m") == case["chat"]


def test_params_parts_and_roles():
    """0.7.3: request parameters, a user message of parts, developer and system messages, a failed tool message."""
    v = VECTORS["params"]
    assert to_chat(v["request"], "m", {"temperature": 0}) == v["chat"]


def test_params_076():
    """0.7.6: no system message for an empty prompt, an assistant context message, sampling and response_format."""
    v = VECTORS["params_076"]
    body = to_chat(v["request"], "m", {"stream": False})
    assert body == v["chat"]
    assert list(body) == list(v["chat"])
