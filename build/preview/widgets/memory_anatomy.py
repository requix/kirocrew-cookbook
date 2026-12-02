"""An annotated mockup of the Memory page: pick a region, read what it does.

content/widgets/memory-anatomy.yaml holds the six parts. load() checks them and the JS lays
them out as a 2x3 grid in the order given (top row, then bottom row).
"""
from __future__ import annotations

from pathlib import Path

from . import WidgetError, check_text, read_yaml

NAME = "memory-anatomy"
REGIONS = ("top-left", "top-center", "top-right", "bottom-left", "bottom-center", "bottom-right")


def _err(msg: str) -> WidgetError:
    return WidgetError(f"{NAME}.yaml: {msg}")


def load(project: Path) -> dict:
    spec = read_yaml(project, NAME)
    for key in ("title", "labels", "parts", "start"):
        if key not in spec:
            raise _err(f"missing '{key}'")
    if "part" not in spec["labels"]:
        raise _err("labels must have 'part'")
    parts = spec["parts"]
    if not isinstance(parts, list) or len(parts) != len(REGIONS):
        raise _err(f"'parts' must list exactly {len(REGIONS)} parts")
    ids, regions = set(), set()
    for p in parts:
        if not isinstance(p, dict):
            raise _err("each part must be a mapping")
        for key in ("id", "label", "region", "detail"):
            if not isinstance(p.get(key), str) or not p[key].strip():
                raise _err(f"part {p.get('id')!r} needs a non-empty '{key}'")
        if p["region"] not in REGIONS:
            raise _err(f"part '{p['id']}' has unknown region {p['region']!r}; use one of {list(REGIONS)}")
        if p["id"] in ids or p["region"] in regions:
            raise _err(f"part '{p['id']}' repeats an id or a region")
        ids.add(p["id"])
        regions.add(p["region"])
    start = (spec["start"] or {}).get("part")
    if start not in ids:
        raise _err("start.part must be one of the part ids")
    parts = sorted(parts, key=lambda p: REGIONS.index(p["region"]))
    data = {
        "title": spec["title"],
        "labels": spec["labels"],
        "parts": [{k: p[k] for k in ("id", "label", "region", "detail")} for p in parts],
        "start": [p["id"] for p in parts].index(start),
    }
    check_text(NAME, data)
    return data


def markdown(data: dict) -> str:
    rows = [f"**{data['title']}**", ""]
    rows += [f"- {p['label']}: {p['detail']}" for p in data["parts"]]
    return "\n".join(rows)
