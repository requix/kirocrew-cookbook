"""Who says yes to each step: tool calls walking the approval checkpoints.

content/widgets/approval-ladder.yaml holds the approval modes, the checkpoints, the kinds of
call and the calls of one task. The routing rule lives here and in the JS, both following
Kiro Crew 0.16.1 (hook_runtime/gate_tiers.py and dashboard/chat_turn/tool_approval.py):

- the safety floor blocks ``floor`` calls in every mode;
- ``lookup`` calls run in every mode;
- ``crew_read`` calls run under Reads;
- Trust and YOLO run every other call;
- Approve for me runs, asks or blocks by the call's ``kas`` verdict, and only in a chat that
  is not linked to a channel; a linked chat keeps asking as in Normal;
- everything else asks you.
"""
from __future__ import annotations

from pathlib import Path

from . import WidgetError, check_text, read_yaml

NAME = "approval-ladder"
MODES = ("normal", "trust_reads", "approve_for_me", "trust", "yolo")
CHECKPOINTS = ("floor", "lookups", "reads", "grant", "kas", "you")
KINDS = ("floor", "lookup", "crew_read", "change")
KAS = ("yes", "unsure", "block")
OUTCOMES = ("blocked", "ran", "asked")


def _err(msg: str) -> WidgetError:
    return WidgetError(f"{NAME}.yaml: {msg}")


def _text(node, key: str, where: str) -> str:
    value = node.get(key) if isinstance(node, dict) else None
    if not isinstance(value, str) or not value.strip():
        raise _err(f"{where} needs '{key}'")
    return value.strip()


def route(kind: str, kas: str | None, mode: str, linked: bool) -> tuple[str, str]:
    """(checkpoint that decides, outcome) for one call."""
    m = "normal" if mode == "approve_for_me" and linked else mode
    if kind == "floor":
        return "floor", "blocked"
    if kind == "lookup":
        return "lookups", "ran"
    if kind == "crew_read" and m == "trust_reads":
        return "reads", "ran"
    if m in ("trust", "yolo"):
        return "grant", "ran"
    if m == "approve_for_me":
        if kas == "yes":
            return "kas", "ran"
        if kas == "block":
            return "kas", "blocked"
    return "you", "asked"


def load(project: Path) -> dict:
    spec = read_yaml(project, NAME)

    modes = []
    for i, m in enumerate(spec.get("modes") or []):
        where = f"mode {i + 1}"
        modes.append({k: _text(m, k, where) for k in ("id", "label", "desc", "scope", "ends")})
    if tuple(m["id"] for m in modes) != MODES:
        raise _err(f"'modes' must be, in order: {', '.join(MODES)}")

    checkpoints = []
    for i, c in enumerate(spec.get("checkpoints") or []):
        where = f"checkpoint {i + 1}"
        checkpoints.append({k: _text(c, k, where) for k in ("id", "label", "hint")})
    if tuple(c["id"] for c in checkpoints) != CHECKPOINTS:
        raise _err(f"'checkpoints' must be, in order: {', '.join(CHECKPOINTS)}")

    kinds = spec.get("kinds") or {}
    if set(kinds) != set(KINDS):
        raise _err(f"'kinds' must name {', '.join(KINDS)}")
    kind_data = {k: {"label": _text(kinds[k], "label", f"kind {k}"), "rule": _text(kinds[k], "rule", f"kind {k}")} for k in KINDS}

    outcomes = spec.get("outcomes") or {}
    kas_words = spec.get("kas_words") or {}
    linked = spec.get("linked") or {}

    steps = []
    for i, s in enumerate(spec.get("steps") or []):
        where = f"step {i + 1}"
        kind = _text(s, "kind", where)
        if kind not in KINDS:
            raise _err(f"{where} kind must be one of {', '.join(KINDS)}")
        step = {"call": _text(s, "call", where), "kind": kind}
        kas = s.get("kas")
        if kind in ("crew_read", "change"):
            if kas not in KAS:
                raise _err(f"{where} needs 'kas': one of {', '.join(KAS)}")
            step["kas"] = kas
        elif kas is not None:
            raise _err(f"{where} is a {kind}: KAS never sees it, so drop 'kas'")
        if s.get("note") is not None:
            step["note"] = _text(s, "note", where)
        steps.append(step)
    if len(steps) < 4:
        raise _err("'steps' must have at least 4 entries")

    data = {
        "title": _text(spec, "title", "widget"),
        "task": _text(spec, "task", "widget"),
        "modes": modes,
        "linked": {"label": _text(linked, "label", "linked"), "note": _text(linked, "note", "linked")},
        "checkpoints": checkpoints,
        "outcomes": {k: _text(outcomes, k, "outcomes") for k in OUTCOMES},
        "kinds": kind_data,
        "steps": steps,
        "kas_words": {k: _text(kas_words, k, "kas_words") for k in KAS},
    }
    check_text(NAME, data)
    return data


def markdown(data: dict) -> str:
    labels = [m["label"] for m in data["modes"]]
    rows = [f"**{data['title']}**", "",
            f"One task, \"{data['task']}\". What happens to each step in each approval mode, "
            "in a chat you drive from the dashboard:", "",
            "| Step | " + " | ".join(labels) + " |",
            "|---|" + "---|" * len(labels)]
    for s in data["steps"]:
        cells = [data["outcomes"][route(s["kind"], s.get("kas"), m["id"], False)[1]] for m in data["modes"]]
        rows.append(f"| `{s['call']}` | " + " | ".join(cells) + " |")
    rows += ["", data["linked"]["note"]]
    return "\n".join(rows)
