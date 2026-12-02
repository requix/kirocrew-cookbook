"""How AWS access works: five steps in a row, click one to read what happens.

content/widgets/aws-access-flow.yaml holds the steps and notes. load() checks them; the JS only
renders the row and shows the detail of the chosen step.
"""
from __future__ import annotations

from pathlib import Path

from . import WidgetError, check_text, read_yaml

NAME = "aws-access-flow"
STEP_KEYS = ("id", "label", "short", "detail")


def _err(msg: str) -> WidgetError:
    return WidgetError(f"{NAME}.yaml: {msg}")


def load(project: Path) -> dict:
    spec = read_yaml(project, NAME)
    for key in ("title", "labels", "steps", "start", "notes"):
        if key not in spec:
            raise _err(f"missing '{key}'")
    if "step" not in spec["labels"]:
        raise _err("labels must have 'step'")
    steps = spec["steps"]
    if not isinstance(steps, list) or not 2 <= len(steps) <= 6:
        raise _err("'steps' must be a list of 2 to 6 entries; keep the card calm")
    ids = set()
    for i, s in enumerate(steps, start=1):
        if not isinstance(s, dict):
            raise _err(f"step {i} must be a mapping")
        for k in STEP_KEYS:
            if not isinstance(s.get(k), str) or not s[k].strip():
                raise _err(f"step {i} needs a non-empty '{k}'")
        if s["id"] in ids:
            raise _err(f"step id '{s['id']}' is repeated")
        ids.add(s["id"])
    start = spec["start"].get("step") if isinstance(spec["start"], dict) else None
    if not isinstance(start, int) or not 0 <= start < len(steps):
        raise _err("start.step must be a valid step index")
    notes = spec["notes"]
    if not isinstance(notes, list) or not all(isinstance(n, str) for n in notes):
        raise _err("'notes' must be a list of strings")

    data = {
        "title": spec["title"],
        "labels": spec["labels"],
        "steps": [{k: s[k] for k in STEP_KEYS} for s in steps],
        "start": start,
        "notes": notes,
    }
    check_text(NAME, data)
    return data


def markdown(data: dict) -> str:
    rows = [f"**{data['title']}**", ""]
    for i, s in enumerate(data["steps"], start=1):
        rows.append(f"{i}. **{s['label']}** ({s['short']}). {s['detail']}")
    if data["notes"]:
        rows.append("")
        rows.extend(f"- {n}" for n in data["notes"])
    return "\n".join(rows)
