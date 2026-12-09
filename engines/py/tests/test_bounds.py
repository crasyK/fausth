import json
from pathlib import Path

import pytest

from fausth.conditions import tokens_in_range

# A `tokens` count's bounds (§5.5): numbers, window bounds and lists of them, with and without the host's window.
VECTORS = json.loads((Path(__file__).resolve().parents[3] / "conformance" / "bounds.json").read_text("utf-8"))["vectors"]


@pytest.mark.parametrize("v", VECTORS, ids=[v["name"] for v in VECTORS])
def test_bounds(v):
    counted = {"tokens": v["counted"]["tokens"], "window": v["counted"].get("window", 0)}
    assert tokens_in_range(counted, v["condition"]) is v["holds"]
