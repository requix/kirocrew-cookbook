"""Interactive memory graph visualization widget.

content/widgets/memory-graph.yaml holds topics, memories and search modes.
The JS draws an interactive graph with recall highlighting.
"""
from __future__ import annotations

from pathlib import Path

from . import WidgetError, check_text, read_yaml

NAME = "memory-graph"


def _err(msg: str) -> WidgetError:
    return WidgetError(f"{NAME}.yaml: {msg}")


def load(project: Path) -> dict:
    spec = read_yaml(project, NAME)
    for key in ("title", "topics", "modes", "demo"):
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
            for k in ("id", "label", "type", "strength"):
                if not isinstance(m.get(k), str) or not m[k].strip():
                    raise _err(f"topic {i+1} memory {j+1} needs '{k}'")
            if m["type"] not in ("fact", "lesson", "experience"):
                raise _err(f"topic {i+1} memory {j+1} type must be fact, lesson or experience")
            if m["strength"] not in ("strong", "fading", "faded"):
                raise _err(f"topic {i+1} memory {j+1} strength must be strong, fading or faded")
            if m["id"] in memory_ids:
                raise _err(f"memory id '{m['id']}' is repeated")
            memory_ids.add(m["id"])
            mem_data.append({
                "id": m["id"],
                "label": m["label"],
                "type": m["type"],
                "strength": m["strength"],
            })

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
        for k in ("id", "label", "desc"):
            if not isinstance(m.get(k), str) or not m[k].strip():
                raise _err(f"mode {i+1} needs '{k}'")

    demo = spec["demo"]
    if not isinstance(demo, dict):
        raise _err("'demo' must be a mapping")
    for k in ("query", "mode", "recalls"):
        if k not in demo:
            raise _err(f"demo needs '{k}'")
    if not isinstance(demo["recalls"], list):
        raise _err("demo.recalls must be a list")
    for r in demo["recalls"]:
        if r not in memory_ids:
            raise _err(f"demo.recalls contains unknown memory '{r}'")

    data = {
        "title": spec["title"],
        "topics": topic_data,
        "modes": [{"id": m["id"], "label": m["label"], "desc": m["desc"]} for m in modes],
        "demo": {
            "query": demo["query"],
            "mode": demo["mode"],
            "recalls": demo["recalls"],
        },
    }
    check_text(NAME, data)
    return data


def markdown(data: dict) -> str:
    rows = [f"**{data['title']}**", ""]
    for t in data["topics"]:
        rows.append(f"**{t['label']}**")
        for m in t["memories"]:
            rows.append(f"- {m['label']} ({m['type']}, {m['strength']})")
        rows.append("")
    rows.append("**Search modes:** " + ", ".join(m["label"] for m in data["modes"]))
    return "\n".join(rows)
