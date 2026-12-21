"""Interactive memory graph visualization widget.

content/widgets/memory-graph.yaml holds topics with their memories and search modes.
The JS draws an interactive SVG graph with topic clusters.
"""
from __future__ import annotations

import re
from pathlib import Path

from . import WidgetError, check_text, read_yaml

NAME = "memory-graph"
_DATE = re.compile(r"^\d{4}-\d{2}-\d{2}$")


def _err(msg: str) -> WidgetError:
    return WidgetError(f"{NAME}.yaml: {msg}")


def load(project: Path) -> dict:
    spec = read_yaml(project, NAME)
    for key in ("title", "topics", "modes"):
        if key not in spec:
            raise _err(f"missing '{key}'")

    topics = spec["topics"]
    if not isinstance(topics, list) or len(topics) < 2:
        raise _err("'topics' must have at least 2 entries")

    memory_ids = set()
    topic_data = []
    for i, t in enumerate(topics):
        if not isinstance(t, dict):
            raise _err(f"topic {i+1} must be a mapping")
        for k in ("id", "label", "color", "memories"):
            if k not in t:
                raise _err(f"topic {i+1} needs '{k}'")

        memories = t["memories"]
        if not isinstance(memories, list) or len(memories) < 1:
            raise _err(f"topic {i+1} must have at least 1 memory")

        mem_data = []
        for j, m in enumerate(memories):
            if not isinstance(m, dict):
                raise _err(f"topic {i+1} memory {j+1} must be a mapping")
            for k in ("id", "text", "type", "strength"):
                if not isinstance(m.get(k), str) or not m[k].strip():
                    raise _err(f"topic {i+1} memory {j+1} needs '{k}'")
            if m["type"] not in ("fact", "lesson", "episode"):
                raise _err(f"topic {i+1} memory {j+1} type must be fact, lesson or episode")
            if m["strength"] not in ("strong", "fading", "faded"):
                raise _err(f"topic {i+1} memory {j+1} strength must be strong, fading or faded")
            if m["id"] in memory_ids:
                raise _err(f"memory id '{m['id']}' is repeated")
            date = m.get("date")
            if date is not None and (not isinstance(date, str) or not _DATE.match(date)):
                raise _err(f"topic {i+1} memory {j+1} date must be a quoted YYYY-MM-DD string")
            memory_ids.add(m["id"])
            entry = {
                "id": m["id"],
                "text": m["text"],
                "type": m["type"],
                "strength": m["strength"],
            }
            if date:
                entry["date"] = date
            mem_data.append(entry)

        topic_data.append({
            "id": t["id"],
            "label": t["label"],
            "color": t["color"],
            "memories": mem_data,
        })

    modes = spec["modes"]
    if not isinstance(modes, list) or len(modes) < 2:
        raise _err("'modes' must have at least 2 entries")
    for i, m in enumerate(modes):
        if not isinstance(m, dict):
            raise _err(f"mode {i+1} must be a mapping")
        for k in ("id", "label", "hint"):
            if not isinstance(m.get(k), str) or not m[k].strip():
                raise _err(f"mode {i+1} needs '{k}'")

    caption = spec.get("modes_caption", "")
    if not isinstance(caption, str):
        raise _err("'modes_caption' must be text")

    data = {
        "title": spec["title"],
        "topics": topic_data,
        "modes_caption": caption.strip(),
        "modes": [{"id": m["id"], "label": m["label"], "hint": m["hint"]} for m in modes],
    }
    check_text(NAME, data)
    return data


def markdown(data: dict) -> str:
    rows = [f"**{data['title']}**", ""]
    for t in data["topics"]:
        rows.append(f"**{t['label']}**")
        for m in t["memories"]:
            extra = f", {m['date']}" if m.get("date") else ""
            rows.append(f"- {m['text']} ({m['type']}, {m['strength']}{extra})")
        rows.append("")
    label = data.get("modes_caption") or "Search modes"
    rows.append(f"**{label}:** " + ", ".join(m["label"] for m in data["modes"]))
    return "\n".join(rows)
