"""0.7.3 (§2): `$include`, resolved by the file reader; the same cases as the TypeScript and Rust engines'."""
from pathlib import Path

import pytest

from fausth.harness import harness_errors, read_harness_file
from fausth.values import canonical

DIR = Path(__file__).resolve().parents[3] / "conformance" / "includes"


def test_includes_resolve_relative_to_the_including_file():
    assert canonical(read_harness_file(DIR / "main.yaml")) == (DIR / "main.yaml.expected").read_text("utf-8").rstrip()


@pytest.mark.parametrize("name", ["cycle-a.yaml", "missing.yaml"])
def test_a_cycle_or_a_missing_file_fails(name):
    with pytest.raises(ValueError):
        read_harness_file(DIR / name)


def test_an_include_that_is_not_a_string_is_an_ordinary_member():
    assert harness_errors(read_harness_file(DIR / "not-a-path.yaml"))
