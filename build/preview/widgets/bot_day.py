"""One Bot's day: what a pause holds back, what still runs and what Resume brings back.

content/widgets/bot-day.yaml holds two Bots' events over one day, the pause scopes and
windows, the rule text for each kind of event and the Soul panel. The routing rule lives
here and in the JS, both following Kiro Crew 0.16.1 (bot_pause.py, crew_pause.py,
dashboard/handlers/crew_pause.py, slack/gateway_runtime/cron_fire.py and
dashboard/goal_reminder.py). For a paused Bot and an event in the pause window:

- Heartbeat, check-ins, its own schedules and one-time jobs are skipped; nothing is owed;
- a message waits in the queue and is sent on Resume;
- a turn or worker running when the pause starts is stopped and continued on Resume;
- an own scheduled run already going when the pause starts keeps running;
- a turn waiting on your approval when the pause starts is left as it is;
- a schedule that runs several agents in turn, and another chat that runs the Bot, are
  not held.

Everything outside the window, and every event of a Bot that is not paused, runs.
"""
from __future__ import annotations

import re
from pathlib import Path

from . import WidgetError, check_text, read_yaml

NAME = "bot-day"
SCOPES = ("none", "one", "all")
OUTCOMES = ("ran", "held", "skipped")
KINDS = ("heartbeat", "checkin", "schedule", "oneshot", "message", "turn", "approval", "relay", "elsewhere")
SPANS = ("schedule", "turn", "approval")  # kinds that may have an end time
HEARTBEAT_INTERVALS = (30, 60, 120, 240)  # member_goals.HEARTBEAT_INTERVALS
LAYERS = ("rules", "goals", "soul", "style", "language", "project_soul")
_TIME = re.compile(r"^([01]\d|2[0-3]):([0-5]\d)$")


def _err(msg: str) -> WidgetError:
    return WidgetError(f"{NAME}.yaml: {msg}")


def _text(node, key: str, where: str) -> str:
    value = node.get(key) if isinstance(node, dict) else None
    if not isinstance(value, str) or not value.strip():
        raise _err(f"{where} needs '{key}'")
    return value.strip()


def _minutes(value, where: str) -> int:
    if not isinstance(value, str) or not _TIME.match(value):
        raise _err(f"{where}: time must be HH:MM, got {value!r}")
    h, m = value.split(":")
    return int(h) * 60 + int(m)


def route(kind: str, at: int, end: int | None, paused: bool, w0: int, w1: int) -> tuple[str, str]:
    """(outcome, reason) for one event. reason: plain, paused, running, notheld."""
    if not paused:
        return "ran", "plain"
    in_win = w0 <= at < w1
    spans = end is not None and at < w0 < end
    if kind in ("relay", "elsewhere"):
        return ("ran", "notheld") if in_win else ("ran", "plain")
    if kind in ("heartbeat", "checkin", "oneshot"):
        return ("skipped", "paused") if in_win else ("ran", "plain")
    if kind == "schedule":
        if in_win:
            return "skipped", "paused"
        return ("ran", "running") if spans else ("ran", "plain")
    if kind == "message":
        return ("held", "paused") if in_win else ("ran", "plain")
    if kind == "turn":
        if in_win:
            return "held", "paused"
        return ("held", "running") if spans else ("ran", "plain")
    if kind == "approval":
        if in_win:
            return "held", "paused"
        return ("ran", "running") if spans else ("ran", "plain")
    return "ran", "plain"


def is_paused(scope: str, bot_index: int) -> bool:
    return scope == "all" or (scope == "one" and bot_index == 0)


def load(project: Path) -> dict:
    spec = read_yaml(project, NAME)

    day = spec.get("day") or {}
    d0, d1 = _minutes(day.get("start"), "day.start"), _minutes(day.get("end"), "day.end")
    if d1 <= d0:
        raise _err("day.end must come after day.start")

    scopes = []
    for i, s in enumerate(spec.get("scopes") or []):
        scopes.append({k: _text(s, k, f"scope {i + 1}") for k in ("id", "label", "desc")})
    if tuple(s["id"] for s in scopes) != SCOPES:
        raise _err(f"'scopes' must be, in order: {', '.join(SCOPES)}")

    windows = []
    for i, w in enumerate(spec.get("windows") or []):
        where = f"window {i + 1}"
        a, b = _minutes(w.get("start"), where), _minutes(w.get("end"), where)
        if not (d0 < a < b < d1):
            raise _err(f"{where} must sit inside the day and end after it starts")
        windows.append({"id": _text(w, "id", where), "label": _text(w, "label", where), "start": a, "end": b})
    if not windows:
        raise _err("'windows' needs at least one entry")

    outcomes = spec.get("outcomes") or {}
    outcome_data = {k: _text(outcomes, k, "outcomes") for k in OUTCOMES}

    kinds = spec.get("kinds") or {}
    if set(kinds) != set(KINDS):
        raise _err(f"'kinds' must name {', '.join(KINDS)}")
    kind_data = {}
    for k in KINDS:
        node = kinds[k]
        entry = {"label": _text(node, "label", f"kind {k}"), "resume": _text(node, "resume", f"kind {k}")}
        if not isinstance(node.get("usage"), bool):
            raise _err(f"kind {k} needs 'usage': true or false")
        entry["usage"] = node["usage"]
        if k != "approval":
            entry["paused"] = _text(node, "paused", f"kind {k}")
        if k in SPANS:
            entry["running"] = _text(node, "running", f"kind {k}")
        kind_data[k] = entry

    bots = []
    for bi, b in enumerate(spec.get("bots") or []):
        where = f"bot {bi + 1}"
        hb = b.get("heartbeat")
        if hb not in HEARTBEAT_INTERVALS:
            raise _err(f"{where} heartbeat must be one of {HEARTBEAT_INTERVALS} minutes")
        events = []
        for ei, e in enumerate(b.get("events") or []):
            ew = f"{where} event {ei + 1}"
            kind = _text(e, "kind", ew)
            if kind not in KINDS:
                raise _err(f"{ew} kind must be one of {', '.join(KINDS)}")
            at = _minutes(e.get("at"), ew)
            if not d0 <= at < d1:
                raise _err(f"{ew} must fall inside the day")
            ev = {"at": at, "kind": kind, "what": _text(e, "what", ew)}
            if e.get("end") is not None:
                if kind not in SPANS:
                    raise _err(f"{ew}: only {', '.join(SPANS)} take an 'end'")
                end = _minutes(e["end"], ew)
                if not at < end <= d1:
                    raise _err(f"{ew} end must come after its start, inside the day")
                ev["end"] = end
            elif kind == "approval":
                raise _err(f"{ew}: an approval needs an 'end' (how long it waits)")
            credits = e.get("credits")
            if not isinstance(credits, (int, float)) or credits < 0:
                raise _err(f"{ew} needs 'credits', a number of zero or more")
            ev["credits"] = credits
            events.append(ev)
        if len(events) < 3:
            raise _err(f"{where} needs at least 3 events")
        events.sort(key=lambda x: x["at"])
        bots.append({"name": _text(b, "name", where), "heartbeat": hb, "events": events})
    if len(bots) != 2:
        raise _err("'bots' must list exactly 2 Bots (the first is the one Pause names)")

    soul = spec.get("soul") or {}
    layers = []
    for i, layer in enumerate(soul.get("layers") or []):
        layers.append({k: _text(layer, k, f"soul layer {i + 1}") for k in ("id", "label", "voice_on", "voice_off")})
    if tuple(x["id"] for x in layers) != LAYERS:
        raise _err(f"'soul.layers' must be, in order: {', '.join(LAYERS)}")

    data = {
        "title": _text(spec, "title", "widget"),
        "day": {"start": d0, "end": d1},
        "scopes": scopes,
        "windows": windows,
        "outcomes": outcome_data,
        "kinds": kind_data,
        "bots": bots,
        "soul": {
            "title": _text(soul, "title", "soul"),
            "switch": _text(soul, "switch", "soul"),
            "text": _text(soul, "text", "soul"),
            "header": _text(soul, "header", "soul"),
            "layers": layers,
        },
    }
    check_text(NAME, data)
    return data


def _hhmm(m: int) -> str:
    return f"{m // 60:02d}:{m % 60:02d}"


def markdown(data: dict) -> str:
    w = data["windows"][0]
    out = data["outcomes"]
    rows = [f"**{data['title']}**", "",
            f"Release Watcher is paused from {w['label']}. What happens to each of its events:", "",
            "| Time | Event | Outcome | On Resume |", "|---|---|---|---|"]
    bot = data["bots"][0]
    for e in bot["events"]:
        outcome, reason = route(e["kind"], e["at"], e.get("end"), True, w["start"], w["end"])
        k = data["kinds"][e["kind"]]
        if reason == "plain":
            what, resume = out["ran"], ""
        elif reason == "running":
            what, resume = k["running"], (k["resume"] if outcome == "held" or e["kind"] == "approval" else "Nothing to do.")
        else:
            what, resume = k["paused"], k["resume"]
        rows.append(f"| {_hhmm(e['at'])} | {e['what']} | {what} | {resume} |")
    s = data["soul"]
    rows += ["", f"**{s['title']}**", "",
             f"With **{s['switch']}** on, the Bot reads these layers in every turn:", ""]
    rows += [f"- **{x['label']}**: {x['voice_on']}" for x in s["layers"]]
    return "\n".join(rows)
