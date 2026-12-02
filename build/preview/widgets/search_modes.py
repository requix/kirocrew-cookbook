"""How do you want to search? Three search modes side by side.

content/widgets/search-modes.yaml holds the modes. load() checks them and the JS shows the one
the reader picks, with the shortcut for their platform.
"""
from __future__ import annotations

from pathlib import Path

from . import WidgetError, check_text, read_yaml

NAME = "search-modes"
FIELDS = ("id", "label", "shortcut", "shortcut_win", "description", "result")


def _err(msg: str) -> WidgetError:
    return WidgetError(f"{NAME}.yaml: {msg}")


def load(project: Path) -> dict:
    spec = read_yaml(project, NAME)
    for key in ("title", "labels", "modes", "start"):
        if key not in spec:
            raise _err(f"missing '{key}'")
    if "mode" not in spec["labels"]:
        raise _err("labels must have 'mode'")
    modes = spec["modes"]
    if not isinstance(modes, list) or not 2 <= len(modes) <= 5:
        raise _err("'modes' must be a list of 2 to 5 entries")
    for m in modes:
        for f in FIELDS:
            if not isinstance(m.get(f), str) or not m[f].strip():
                raise _err(f"every mode needs a non-empty '{f}'")
    ids = [m["id"] for m in modes]
    if len(set(ids)) != len(ids):
        raise _err("mode ids must be unique")
    if spec["start"].get("mode") not in ids:
        raise _err("start.mode must be one of the mode ids")
    data = {
        "title": spec["title"],
        "labels": spec["labels"],
        "modes": [{f: m[f] for f in FIELDS} for m in modes],
        "start": {"mode": ids.index(spec["start"]["mode"])},
    }
    check_text(NAME, data)
    return data


def markdown(data: dict) -> str:
    rows = [f"**{data['title']}**", "", "| Mode | Shortcut | What it does | Result |", "| --- | --- | --- | --- |"]
    for m in data["modes"]:
        rows.append(f"| {m['label']} | {m['shortcut']} (Windows: {m['shortcut_win']}) | {m['description']} | {m['result']} |")
    return "\n".join(rows)
