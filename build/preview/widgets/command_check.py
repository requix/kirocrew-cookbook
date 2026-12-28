"""What happens to this command: one shell command walking the deny and approval checks.

content/widgets/command-check.yaml holds the commands, the checks and every sentence. The
routing lives only here: ``load`` works out each command in each mode, with its rule off and
on, attended and scheduled, and the JS shows the result. It follows Kiro Crew 0.17.0:

- security/rm_floor.py: the ungated floor refuses in every mode;
- security/deny_scope.py and dashboard/grant_answers.py: a rule that is on asks up to Trust and
  YOLO passes it; a held rule asks in every mode; a rule with no card refuses. With nobody to
  ask, a rule that would ask refuses instead;
- security/soft_confirm.py: a listed cloud command asks in every mode but YOLO, and is not held
  when nobody is there to ask;
- hook_runtime/gate_tiers.py: lookups run, Trust and YOLO run the rest, other modes ask.
"""
from __future__ import annotations

from pathlib import Path

from . import WidgetError, check_text, read_yaml

NAME = "command-check"
MODES = ("normal", "reads", "trust", "yolo")
CHECKS = ("floor", "rules", "cloud", "mode")
KINDS = ("lookup", "change", "cloud", "floor")
RULES = ("none", "card", "held", "no_card")
OUTCOMES = ("runs", "asks", "refused")
LABELS = ("command", "mode", "rule", "scheduled", "compare", "rule_off", "rule_on")
REASONS = (
    "floor_hit", "floor_pass", "rule_none", "rule_off", "rule_ask", "rule_ask_held",
    "rule_no_card", "rule_refuse_run", "rule_yolo", "cloud_none", "cloud_ask", "cloud_yolo",
    "cloud_run", "mode_lookup", "mode_ask", "mode_ask_run", "mode_trust", "mode_yolo",
)
VERDICTS = ("runs", "runs_lookup", "runs_risky", "runs_run", "asks", "asks_run", "refused")


def _err(msg: str) -> WidgetError:
    return WidgetError(f"{NAME}.yaml: {msg}")


def _text(node, key: str, where: str) -> str:
    value = node.get(key) if isinstance(node, dict) else None
    if not isinstance(value, str) or not value.strip():
        raise _err(f"{where} needs '{key}'")
    return value.strip()


def _texts(spec: dict, key: str, names: tuple[str, ...]) -> dict:
    node = spec.get(key) or {}
    if set(node) != set(names):
        raise _err(f"'{key}' must name exactly: {', '.join(names)}")
    return {n: _text(node, n, key) for n in names}


def _rule_check(rule: str, mode: str, on: bool, scheduled: bool) -> tuple[str, str | None]:
    if rule == "none":
        return "rule_none", None
    if not on:
        return "rule_off", None
    if rule == "no_card":
        return "rule_no_card", "refused"
    if rule == "card" and mode == "yolo":
        return "rule_yolo", None
    if scheduled:
        return "rule_refuse_run", "refused"
    return ("rule_ask_held" if rule == "held" else "rule_ask"), "asks"


def _cloud_check(kind: str, mode: str, scheduled: bool) -> tuple[str, str | None]:
    if kind != "cloud":
        return "cloud_none", None
    if mode == "yolo":
        return "cloud_yolo", None
    if scheduled:
        return "cloud_run", None
    return "cloud_ask", "asks"


def _mode_check(kind: str, mode: str, scheduled: bool) -> tuple[str, str]:
    if kind == "lookup":
        return "mode_lookup", "runs"
    if mode == "trust":
        return "mode_trust", "runs"
    if mode == "yolo":
        return "mode_yolo", "runs"
    return ("mode_ask_run" if scheduled else "mode_ask"), "asks"


def route(kind: str, rule: str, mode: str, on: bool, scheduled: bool) -> dict:
    """The checks one command passes, the last one being the check that decides it."""
    steps = [("floor_hit", "refused") if kind == "floor" else ("floor_pass", None)]
    if steps[-1][1] is None:
        steps.append(_rule_check(rule, mode, on, scheduled))
    if steps[-1][1] is None:
        steps.append(_cloud_check(kind, mode, scheduled))
    if steps[-1][1] is None:
        steps.append(_mode_check(kind, mode, scheduled))
    out = steps[-1][1]
    if out == "refused":
        verdict = "refused"
    elif out == "asks":
        verdict = "asks_run" if scheduled else "asks"
    elif kind == "lookup":
        verdict = "runs_lookup"
    elif scheduled:
        verdict = "runs_run"
    elif rule != "none" and not on:
        verdict = "runs_risky"
    else:
        verdict = "runs"
    return {"out": out, "why": [s[0] for s in steps], "verdict": verdict}


def route_key(mode: str, on: bool, scheduled: bool) -> str:
    return f"{mode}/{'on' if on else 'off'}/{'scheduled' if scheduled else 'chat'}"


def load(project: Path) -> dict:
    spec = read_yaml(project, NAME)

    modes = [{k: _text(m, k, f"mode {i + 1}") for k in ("id", "label")}
             for i, m in enumerate(spec.get("modes") or [])]
    if tuple(m["id"] for m in modes) != MODES:
        raise _err(f"'modes' must be, in order: {', '.join(MODES)}")
    checks = [{k: _text(c, k, f"check {i + 1}") for k in ("id", "label", "hint")}
              for i, c in enumerate(spec.get("checks") or [])]
    if tuple(c["id"] for c in checks) != CHECKS:
        raise _err(f"'checks' must be, in order: {', '.join(CHECKS)}")

    commands = []
    for i, c in enumerate(spec.get("commands") or []):
        where = f"command {i + 1}"
        cmd = {k: _text(c, k, where) for k in ("id", "text", "kind", "rule", "about")}
        if cmd["kind"] not in KINDS:
            raise _err(f"{where} kind must be one of {', '.join(KINDS)}")
        if cmd["rule"] not in RULES:
            raise _err(f"{where} rule must be one of {', '.join(RULES)}")
        cmd["routes"] = {
            route_key(m, on, sched): route(cmd["kind"], cmd["rule"], m, on, sched)
            for m in MODES for on in (False, True) for sched in (False, True)
        }
        commands.append(cmd)
    if len({c["id"] for c in commands}) != len(commands) or len(commands) < 3:
        raise _err("'commands' needs at least 3 entries with different ids")

    data = {
        "title": _text(spec, "title", "widget"),
        "labels": _texts(spec, "labels", LABELS),
        "modes": modes,
        "checks": checks,
        "outcomes": _texts(spec, "outcomes", OUTCOMES),
        "commands": commands,
        "reasons": _texts(spec, "reasons", REASONS),
        "verdicts": _texts(spec, "verdicts", VERDICTS),
        "yolo_note": _text(spec, "yolo_note", "widget"),
    }
    check_text(NAME, data)
    return data


def markdown(data: dict) -> str:
    rows = [f"**{data['title']}**", "",
            "In a chat you drive from the dashboard, with the command's built-in deny rule off "
            "(as it ships) and on:", "",
            "| Command | Rule | " + " | ".join(m["label"] for m in data["modes"]) + " |",
            "|---|---|" + "---|" * len(data["modes"])]
    for c in data["commands"]:
        states = [("any", False)] if c["rule"] == "none" or c["kind"] == "floor" else [("off", False), ("on", True)]
        for label, on in states:
            cells = [data["outcomes"][c["routes"][route_key(m["id"], on, False)]["out"]]
                     for m in data["modes"]]
            rows.append(f"| `{c['text']}` | {label} | " + " | ".join(cells) + " |")
    rows += ["", "In a scheduled run nobody can answer a card, so a rule that is on refuses the "
             "command. A cloud command is not held there. " + data["yolo_note"]]
    return "\n".join(rows)
