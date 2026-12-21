"""One night with Do not disturb: a timeline of notes that ring or wait in the bell.

content/widgets/notification-flow.yaml holds the night (start, end, when Do not disturb
starts), the duration choices, the chat the reader can mute, the four kinds of note and
the notes themselves. The routing rule lives here and in the JS, both following
``notification_coordinator.deliver`` (0.16.1):

- protected and critical notes always ring;
- exempt notes ring through Do not disturb but a muted chat keeps them quiet;
- routine notes are quiet under Do not disturb or in a muted chat.
"""
from __future__ import annotations

import re
from pathlib import Path

from . import WidgetError, check_text, read_yaml

NAME = "notification-flow"
_TIME = re.compile(r"^([01]\d|2[0-3]):[0-5]\d$")
KINDS = ("routine", "exempt", "protected", "critical")


def _err(msg: str) -> WidgetError:
    return WidgetError(f"{NAME}.yaml: {msg}")


def _text(node: dict, key: str, where: str) -> str:
    value = node.get(key) if isinstance(node, dict) else None
    if not isinstance(value, str) or not value.strip():
        raise _err(f"{where} needs '{key}'")
    return value.strip()


def _time(node: dict, key: str, where: str) -> str:
    value = _text(node, key, where)
    if not _TIME.match(value):
        raise _err(f"{where} '{key}' must be a quoted HH:MM time")
    return value


def _minutes(hhmm: str, start: str) -> int:
    """Minutes after *start*, wrapping past midnight."""
    h, m = map(int, hhmm.split(":"))
    sh, sm = map(int, start.split(":"))
    return ((h * 60 + m) - (sh * 60 + sm)) % (24 * 60)


def load(project: Path) -> dict:
    spec = read_yaml(project, NAME)
    start = _time(spec, "start", "widget")
    end = _time(spec, "end", "widget")
    dnd_on = _time(spec, "dnd_on", "widget")
    span = _minutes(end, start)
    if not 0 < _minutes(dnd_on, start) < span:
        raise _err("'dnd_on' must fall between 'start' and 'end'")

    durations = []
    for i, d in enumerate(spec.get("durations") or []):
        where = f"duration {i + 1}"
        entry = {"id": _text(d, "id", where), "label": _text(d, "label", where)}
        if d.get("until") is not None:
            until = _time(d, "until", where)
            if not _minutes(dnd_on, start) < _minutes(until, start) <= span:
                raise _err(f"{where} 'until' must fall after 'dnd_on' and by 'end'")
            entry["until"] = until
        durations.append(entry)
    if len(durations) < 2:
        raise _err("'durations' must have at least 2 entries")

    kinds = spec.get("kinds") or {}
    if set(kinds) != set(KINDS):
        raise _err(f"'kinds' must name {', '.join(KINDS)}")
    kind_data = {k: {"label": _text(kinds[k], "label", f"kind {k}"), "rule": _text(kinds[k], "rule", f"kind {k}")} for k in KINDS}

    mute = spec.get("mute") or {}
    lanes = spec.get("lanes") or {}
    outcomes = spec.get("outcomes") or {}

    events = []
    for i, e in enumerate(spec.get("events") or []):
        where = f"event {i + 1}"
        kind = _text(e, "kind", where)
        if kind not in KINDS:
            raise _err(f"{where} kind must be one of {', '.join(KINDS)}")
        at = _time(e, "time", where)
        if not 0 <= _minutes(at, start) <= span:
            raise _err(f"{where} time must fall between 'start' and 'end'")
        events.append({"time": at, "label": _text(e, "label", where), "chat": _text(e, "chat", where), "kind": kind})
    if len(events) < 3:
        raise _err("'events' must have at least 3 entries")
    events.sort(key=lambda e: _minutes(e["time"], start))

    data = {
        "title": _text(spec, "title", "widget"),
        "start": start,
        "end": end,
        "dnd_on": dnd_on,
        "durations": durations,
        "mute": {"chat": _text(mute, "chat", "mute"), "label": _text(mute, "label", "mute")},
        "lanes": {k: _text(lanes, k, "lanes") for k in ("ring", "quiet")},
        "outcomes": {k: _text(outcomes, k, "outcomes") for k in ("ring", "quiet")},
        "kinds": kind_data,
        "events": events,
        "summary_note": _text(spec, "summary_note", "widget"),
    }
    check_text(NAME, data)
    return data


def markdown(data: dict) -> str:
    rows = [f"**{data['title']}**", "",
            f"Do not disturb starts at {data['dnd_on']}. Each note either reaches you or waits in the bell.", ""]
    rows.append("| Time | Note | Kind | Rule |")
    rows.append("|---|---|---|---|")
    for e in data["events"]:
        k = data["kinds"][e["kind"]]
        rows.append(f"| {e['time']} | {e['label']} ({e['chat']}) | {k['label']} | {k['rule']} |")
    rows.append("")
    rows.append(data["summary_note"])
    return "\n".join(rows)
