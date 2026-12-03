"""How a lesson spreads: Omar's correction becomes a skill Ines uses.

content/widgets/shared-crew-flow.yaml holds the steps. load() checks them and the JS draws
the animated flow with one step highlighted.
"""
from __future__ import annotations

from pathlib import Path

from . import WidgetError, check_text, read_yaml

NAME = "shared-crew-flow"
STEP_KEYS = ("id", "actor", "action", "result")


def _err(msg: str) -> WidgetError:
    return WidgetError(f"{NAME}.yaml: {msg}")


def load(project: Path) -> dict:
    spec = read_yaml(project, NAME)
    for key in ("title", "steps", "flow", "highlight"):
        if key not in spec:
            raise _err(f"missing '{key}'")
    steps = spec["steps"]
    if not isinstance(steps, list) or not 3 <= len(steps) <= 8:
        raise _err("'steps' must be a list of 3 to 8 entries")
    ids = {}
    for i, s in enumerate(steps):
        if not isinstance(s, dict):
            raise _err(f"step {i+1} must be a mapping")
        for k in STEP_KEYS:
            if not isinstance(s.get(k), str) or not s[k].strip():
                raise _err(f"step {i+1} needs a non-empty '{k}'")
        if s["id"] in ids:
            raise _err(f"step id '{s['id']}' is repeated")
        ids[s["id"]] = i
    flow = spec["flow"]
    if not isinstance(flow, list) or not all(f in ids for f in flow):
        raise _err("'flow' must list step ids in order")
    highlight = spec["highlight"]
    if highlight not in ids:
        raise _err("'highlight' must name a step id")
    data = {
        "title": spec["title"],
        "steps": [
            {
                "actor": s["actor"],
                "action": s["action"],
                "result": s["result"],
                "note": s.get("note", ""),
                "accent": s.get("accent", False),
            }
            for s in steps
        ],
        "flow": [ids[f] for f in flow],
        "highlight": ids[highlight],
    }
    check_text(NAME, data)
    return data


def markdown(data: dict) -> str:
    rows = [f"**{data['title']}**", ""]
    for i in data["flow"]:
        s = data["steps"][i]
        line = f"- **{s['actor']}** {s['action']} → {s['result']}"
        if s["note"]:
            line += f" ({s['note']})"
        rows.append(line)
    return "\n".join(rows)
