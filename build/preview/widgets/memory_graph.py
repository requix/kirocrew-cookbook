"""Memory lab: a made-up memory store drawn as a graph with three tabs.

content/widgets/memory-graph.yaml holds topics, memories, recall scenarios, search
hints and the Bots to copy to. The JS draws topic rounds with one dot per memory and
lets the reader watch recall, search by Words or Meaning, and box-select to copy.
"""
from __future__ import annotations

import re
from pathlib import Path

from . import WidgetError, check_text, read_yaml

NAME = "memory-graph"
_DATE = re.compile(r"^\d{4}-\d{2}-\d{2}$")
_MODES = ("start", "auto", "words", "meaning", "exact", "latest", "browse")


def _err(msg: str) -> WidgetError:
    return WidgetError(f"{NAME}.yaml: {msg}")


def _text(node: dict, key: str, where: str) -> str:
    value = node.get(key)
    if not isinstance(value, str) or not value.strip():
        raise _err(f"{where} needs '{key}'")
    return value.strip()


def _date(node: dict, key: str, where: str, required: bool = True) -> str | None:
    value = node.get(key)
    if value is None and not required:
        return None
    if not isinstance(value, str) or not _DATE.match(value):
        raise _err(f"{where} '{key}' must be a quoted YYYY-MM-DD string")
    return value


def load(project: Path) -> dict:
    spec = read_yaml(project, NAME)
    for key in ("title", "caption", "today", "types", "strengths", "topics", "memories", "scenarios", "search", "copy"):
        if key not in spec:
            raise _err(f"missing '{key}'")

    types = spec["types"]
    if not isinstance(types, dict) or set(types) != {"fact", "lesson", "experience"}:
        raise _err("'types' must name fact, lesson and experience")
    strengths = spec["strengths"]
    if not isinstance(strengths, dict) or set(strengths) != {"strong", "fading", "faded"}:
        raise _err("'strengths' must name strong, fading and faded")

    topics = []
    topic_ids = set()
    for i, t in enumerate(spec["topics"] or []):
        where = f"topic {i + 1}"
        tid = _text(t, "id", where)
        if tid in topic_ids:
            raise _err(f"topic id '{tid}' is repeated")
        topic_ids.add(tid)
        topics.append({"id": tid, "label": _text(t, "label", where)})
    if not 2 <= len(topics) <= 6:
        raise _err("'topics' must have 2 to 6 entries")

    memories = []
    mem_ids = set()
    for i, m in enumerate(spec["memories"] or []):
        where = f"memory {i + 1}"
        mid = _text(m, "id", where)
        if mid in mem_ids:
            raise _err(f"memory id '{mid}' is repeated")
        mem_ids.add(mid)
        topic = _text(m, "topic", where)
        if topic not in topic_ids:
            raise _err(f"{where} topic '{topic}' is not a topic id")
        mtype = _text(m, "type", where)
        if mtype not in types:
            raise _err(f"{where} type must be fact, lesson or experience")
        strength = m.get("strength")
        if mtype == "experience":
            if strength not in strengths:
                raise _err(f"{where} is an experience and needs strength strong, fading or faded")
        elif strength is not None:
            raise _err(f"{where}: only experiences have a strength")
        recalls = m.get("recalls", 0)
        if not isinstance(recalls, int) or recalls < 0:
            raise _err(f"{where} 'recalls' must be a whole number")
        tags = m.get("tags", [])
        if not isinstance(tags, list) or not all(isinstance(x, str) for x in tags):
            raise _err(f"{where} 'tags' must be a list of words")
        entry = {
            "id": mid,
            "topic": topic,
            "type": mtype,
            "text": _text(m, "text", where),
            "date": _date(m, "date", where),
            "recalls": recalls,
            "tags": [x.lower() for x in tags],
        }
        if strength:
            entry["strength"] = strength
        last = _date(m, "last_recalled", where, required=False)
        if last:
            entry["last_recalled"] = last
        memories.append(entry)
    for t in topics:
        if not any(m["topic"] == t["id"] for m in memories):
            raise _err(f"topic '{t['id']}' has no memories")

    scenarios = []
    for i, s in enumerate(spec["scenarios"] or []):
        where = f"scenario {i + 1}"
        mode = _text(s, "mode", where)
        if mode not in _MODES:
            raise _err(f"{where} mode must be one of {', '.join(_MODES)}")
        hits = s.get("hits")
        if not isinstance(hits, list) or not hits:
            raise _err(f"{where} needs a list of 'hits'")
        for h in hits:
            if h not in mem_ids:
                raise _err(f"{where} hit '{h}' is not a memory id")
        scenarios.append({
            "id": _text(s, "id", where),
            "label": _text(s, "label", where),
            "mode": mode,
            "query": _text(s, "query", where),
            "hits": hits,
            "note": _text(s, "note", where),
        })
    if not scenarios:
        raise _err("'scenarios' must have at least 1 entry")

    search = spec["search"]
    copy = spec["copy"]
    bots = copy.get("bots") if isinstance(copy, dict) else None
    if not isinstance(bots, list) or not bots or not all(isinstance(b, str) for b in bots):
        raise _err("'copy.bots' must be a list of Bot names")

    data = {
        "title": _text(spec, "title", "widget"),
        "caption": _text(spec, "caption", "widget"),
        "today": _date(spec, "today", "widget"),
        "types": types,
        "strengths": strengths,
        "topics": topics,
        "memories": memories,
        "scenarios": scenarios,
        "search": {k: _text(search, k, "search") for k in ("placeholder", "words", "meaning")},
        "copy": {"hint": _text(copy, "hint", "copy"), "bots": bots},
    }
    check_text(NAME, data)
    return data


def markdown(data: dict) -> str:
    rows = [f"**{data['title']}**", "", data["caption"], ""]
    for t in data["topics"]:
        rows.append(f"**{t['label']}**")
        for m in data["memories"]:
            if m["topic"] != t["id"]:
                continue
            kind = data["types"][m["type"]]
            if m.get("strength"):
                kind += f", {data['strengths'][m['strength']]}"
            rows.append(f"- `{m['id']}` {m['text']} ({kind}, {m['date']})")
        rows.append("")
    rows.append("**What recall returns**")
    names = {m["id"]: m["text"] for m in data["memories"]}
    for s in data["scenarios"]:
        rows.append(f"- {s['label']} (`{s['mode']}`): " + "; ".join(names[h] for h in s["hits"]) + f". {s['note']}")
    return "\n".join(rows)
