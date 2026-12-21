"""Do not disturb notification flow widget.

content/widgets/notification-flow.yaml holds states, sources and outcomes.
The JS draws an interactive flow showing which notifications pass through DND.
"""
from __future__ import annotations

from pathlib import Path

from . import WidgetError, check_text, read_yaml

NAME = "notification-flow"


def _err(msg: str) -> WidgetError:
    return WidgetError(f"{NAME}.yaml: {msg}")


def load(project: Path) -> dict:
    spec = read_yaml(project, NAME)
    for key in ("title", "states", "sources", "outcomes", "durations"):
        if key not in spec:
            raise _err(f"missing '{key}'")

    states = spec["states"]
    if not isinstance(states, list) or len(states) < 2:
        raise _err("'states' must have at least 2 entries")
    state_ids = set()
    for i, s in enumerate(states):
        if not isinstance(s, dict):
            raise _err(f"state {i+1} must be a mapping")
        for k in ("id", "label", "desc"):
            if not isinstance(s.get(k), str) or not s[k].strip():
                raise _err(f"state {i+1} needs '{k}'")
        state_ids.add(s["id"])

    sources = spec["sources"]
    if not isinstance(sources, list) or len(sources) < 2:
        raise _err("'sources' must have at least 2 entries")
    source_ids = set()
    for i, s in enumerate(sources):
        if not isinstance(s, dict):
            raise _err(f"source {i+1} must be a mapping")
        for k in ("id", "label", "type"):
            if not isinstance(s.get(k), str) or not s[k].strip():
                raise _err(f"source {i+1} needs '{k}'")
        if s["type"] not in ("routine", "critical"):
            raise _err(f"source {i+1} type must be 'routine' or 'critical'")
        source_ids.add(s["id"])

    outcomes = spec["outcomes"]
    if not isinstance(outcomes, list):
        raise _err("'outcomes' must be a list")
    for i, o in enumerate(outcomes):
        if not isinstance(o, dict):
            raise _err(f"outcome {i+1} must be a mapping")
        if o.get("source") not in source_ids:
            raise _err(f"outcome {i+1} source not in sources")
        for k in ("normal", "dnd"):
            if o.get(k) not in ("shows", "held"):
                raise _err(f"outcome {i+1} {k} must be 'shows' or 'held'")

    durations = spec["durations"]
    if not isinstance(durations, list) or len(durations) < 2:
        raise _err("'durations' must have at least 2 entries")
    for i, d in enumerate(durations):
        if not isinstance(d, dict):
            raise _err(f"duration {i+1} must be a mapping")
        for k in ("label", "value", "held"):
            if not isinstance(d.get(k), str) or not d[k].strip():
                raise _err(f"duration {i+1} needs '{k}'")

    data = {
        "title": spec["title"],
        "states": [
            {"id": s["id"], "label": s["label"], "desc": s["desc"], "icon": s.get("icon", "")}
            for s in states
        ],
        "sources": [
            {"id": s["id"], "label": s["label"], "type": s["type"], "icon": s.get("icon", "")}
            for s in sources
        ],
        "outcomes": [
            {"source": o["source"], "normal": o["normal"], "dnd": o["dnd"], "note": o.get("note", "")}
            for o in outcomes
        ],
        "durations": [
            {"label": d["label"], "value": d["value"], "held": d["held"]} for d in durations
        ],
    }
    check_text(NAME, data)
    return data


def markdown(data: dict) -> str:
    rows = [f"**{data['title']}**", ""]
    rows.append("| Notification | Normal | Do not disturb |")
    rows.append("|---|---|---|")
    source_map = {s["id"]: s["label"] for s in data["sources"]}
    for o in data["outcomes"]:
        label = source_map.get(o["source"], o["source"])
        rows.append(f"| {label} | {o['normal']} | {o['dnd']} |")
    return "\n".join(rows)
