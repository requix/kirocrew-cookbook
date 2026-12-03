"""Crews you might start with: different crew configurations a team can run.

content/widgets/crew-use-cases.yaml holds the cases. load() checks them and the JS renders
a chip row to pick one and shows its details.
"""
from __future__ import annotations

from pathlib import Path

from . import WidgetError, check_text, read_yaml

NAME = "crew-use-cases"
CASE_KEYS = ("id", "name", "icon", "what", "can", "cannot", "schedule")


def _err(msg: str) -> WidgetError:
    return WidgetError(f"{NAME}.yaml: {msg}")


def load(project: Path) -> dict:
    spec = read_yaml(project, NAME)
    for key in ("title", "cases", "default"):
        if key not in spec:
            raise _err(f"missing '{key}'")
    cases = spec["cases"]
    if not isinstance(cases, list) or not 2 <= len(cases) <= 8:
        raise _err("'cases' must be a list of 2 to 8 entries")
    ids = {}
    for i, c in enumerate(cases):
        if not isinstance(c, dict):
            raise _err(f"case {i+1} must be a mapping")
        for k in CASE_KEYS:
            if not isinstance(c.get(k), str) or not c[k].strip():
                raise _err(f"case {i+1} needs a non-empty '{k}'")
        if c["id"] in ids:
            raise _err(f"case id '{c['id']}' is repeated")
        ids[c["id"]] = i
    default = spec["default"]
    if default not in ids:
        raise _err("'default' must name a case id")
    data = {
        "title": spec["title"],
        "cases": [
            {k: c[k] for k in CASE_KEYS}
            for c in cases
        ],
        "default": ids[default],
    }
    check_text(NAME, data)
    return data


def markdown(data: dict) -> str:
    rows = [f"**{data['title']}**", "", "| Crew | What it does | Can | Cannot | Schedule |", "| --- | --- | --- | --- | --- |"]
    for c in data["cases"]:
        rows.append(f"| {c['name']} | {c['what']} | {c['can']} | {c['cannot']} | {c['schedule']} |")
    return "\n".join(rows)
