"""Tests for the command-check, desktop-run and subagent-budget widgets."""
import sys
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "build" / "preview"))

import widgets  # noqa: E402
from widgets import command_check  # noqa: E402


@pytest.mark.parametrize("name", ["command-check", "desktop-run", "subagent-budget"])
def test_loads_and_has_a_plain_version(name):
    data = widgets.load(name, ROOT)
    assert data["title"]
    assert data["title"] in widgets.markdown_for(name, ROOT)


@pytest.mark.parametrize("kind, rule, mode, on, scheduled, out", [
    # The floor has no switch.
    ("floor", "held", "yolo", False, False, "refused"),
    # A rule that is off stops nothing.
    ("change", "card", "trust", False, False, "runs"),
    # An ordinary rule asks up to Trust, and YOLO passes it.
    ("change", "card", "trust", True, False, "asks"),
    ("change", "card", "yolo", True, False, "runs"),
    # A held rule asks in YOLO too, and a rule with no card refuses.
    ("change", "held", "yolo", True, False, "asks"),
    ("change", "no_card", "yolo", True, False, "refused"),
    # With nobody to ask, a rule refuses. Whole-gateway YOLO passes only the ordinary one.
    ("change", "card", "trust", True, True, "refused"),
    ("change", "card", "yolo", True, True, "runs"),
    ("change", "held", "yolo", True, True, "refused"),
    # A cloud command is held in a chat and not in a scheduled run.
    ("cloud", "card", "trust", False, False, "asks"),
    ("cloud", "card", "trust", False, True, "runs"),
    ("cloud", "card", "normal", False, True, "asks"),
    ("cloud", "card", "yolo", False, False, "runs"),
    ("lookup", "none", "normal", False, False, "runs"),
])
def test_command_check_routes(kind, rule, mode, on, scheduled, out):
    assert command_check.route(kind, rule, mode, on, scheduled)["out"] == out
