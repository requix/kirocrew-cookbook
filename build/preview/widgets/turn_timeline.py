"""One turn from your app: a local app's Crew API turn as a timeline of its event stream.

content/widgets/turn-timeline.yaml holds the lanes, the requests the app and the owner
send, what each event's data holds, and five scenarios as ordered steps. Every step is
one of:

- ``request``: the app or the owner calls a route (it names a ``requests`` entry);
- ``event``: Kiro Crew writes an event to the conversation's stream (``cause`` names the
  request behind it; ``held: true`` marks one written while the app's stream is closed);
- ``reply``: the answer to a request that was held open (``POST /v1/responses``);
- ``closed``: the app's event stream closes.

The checks here follow Kiro Crew 0.16.1: the event types and their data fields are those
of dashboard/crew_api_event_records.py and crew_api_responses.py (_TurnStream), and every
route is one registered in dashboard/routes/crew_api.py that the stated caller may reach
(crew_api_auth.APP_SERVED_ROUTES for the app, the owner routes for the owner). ``seq``
is counted from 1 per conversation, as the event log numbers it; the JS counts the same.
"""
from __future__ import annotations

from pathlib import Path

from . import WidgetError, check_text, read_yaml

NAME = "turn-timeline"
LANES = ("app", "crew", "owner")
SCENARIOS = ("plain", "allow", "deny", "cancel", "paused")
TONES = ("ok", "stop", "info")

#: Event type -> (fields it always carries, fields it may carry).
EVENTS = {
    "turn.started": ((), ()),
    "approval.requested": (("approval_id",), ()),
    "approval.decided": (("approval_id", "state"), ("expired_reason",)),
    "message.created": (("item_id",), ()),
    "turn.completed": (("result",), ()),
}
APPROVAL_STATES = ("allowed", "denied", "expired")
EXPIRED_REASONS = ("turn_cancelled", "timeout", "gateway_restart")
RESULTS = ("completed", "incomplete", "cancelled", "failed")

#: Routes verified in the installed source, by who may call them.
APP_ROUTES = {
    ("POST", "/v1/conversations"),
    ("GET", "/v1/conversations/{conversation_id}/items"),
    ("GET", "/v1/crew/events"),
    ("POST", "/v1/responses"),
    ("POST", "/v1/responses/{response_id}/cancel"),
    ("GET", "/v1/crew/approvals"),
    ("GET", "/v1/crew/grant"),
}
OWNER_ROUTES = {
    ("POST", "/v1/crew/owner/approvals/{approval_id}/decision"),
    ("PATCH", "/v1/crew/owner/grants/{grant_id}"),
    ("POST", "/v1/crew/owner/grants/{grant_id}/resume"),
}


def _err(msg: str) -> WidgetError:
    return WidgetError(f"{NAME}.yaml: {msg}")


def _text(node, key: str, where: str) -> str:
    value = node.get(key) if isinstance(node, dict) else None
    if not isinstance(value, str) or not value.strip():
        raise _err(f"{where} needs '{key}'")
    return value.strip()


def _requests(spec: dict) -> dict:
    out = {}
    for rid, r in (spec.get("requests") or {}).items():
        where = f"request {rid}"
        req = {k: _text(r, k, where) for k in ("by", "method", "path", "show", "scope", "answer")}
        allowed = APP_ROUTES if req["by"] == "app" else OWNER_ROUTES if req["by"] == "owner" else None
        if allowed is None:
            raise _err(f"{where}: 'by' must be app or owner")
        if (req["method"], req["path"]) not in allowed:
            raise _err(f"{where}: {req['method']} {req['path']} is not a route the {req['by']} may call")
        if not req["show"].startswith(req["method"] + " /v1/"):
            raise _err(f"{where}: 'show' must start with the method and the /v1/ path")
        for k in ("body", "header"):
            if r.get(k) is not None:
                req[k] = _text(r, k, where)
        out[rid] = req
    if not out:
        raise _err("'requests' is empty")
    return out


def _events(spec: dict) -> dict:
    given = spec.get("events") or {}
    if set(given) != set(EVENTS):
        raise _err(f"'events' must name exactly: {', '.join(EVENTS)}")
    out = {}
    for name, (must, may) in EVENTS.items():
        e = given[name]
        fields = e.get("fields") if isinstance(e, dict) else None
        if not isinstance(fields, list) or list(fields) != [*must, *may]:
            raise _err(f"event {name}: 'fields' must be {[*must, *may]}")
        out[name] = {"means": _text(e, "means", f"event {name}"), "fields": list(fields)}
    return out


def _step(s, where: str, requests: dict, sent: set) -> dict:
    if not isinstance(s, dict):
        raise _err(f"{where} must be a mapping")
    kinds = [k for k in ("request", "event", "reply", "closed") if k in s]
    if len(kinds) != 1:
        raise _err(f"{where} needs exactly one of request, event, reply, closed")
    kind = kinds[0]
    if kind == "request":
        rid = s["request"]
        if rid not in requests:
            raise _err(f"{where}: no request '{rid}'")
        sent.add(rid)
        return {"kind": "request", "request": rid}
    if kind == "reply":
        rid = s["reply"]
        if rid not in sent:
            raise _err(f"{where}: reply to '{rid}', which was not sent before it")
        return {"kind": "reply", "request": rid, "text": _text(s, "text", where)}
    if kind == "closed":
        return {"kind": "closed", "text": _text(s, "closed", where)}
    name = s["event"]
    if name not in EVENTS:
        raise _err(f"{where}: unknown event '{name}'")
    cause = s.get("cause")
    if cause not in sent:
        raise _err(f"{where}: 'cause' must name a request sent before it")
    data = s.get("data") or {}
    must, may = EVENTS[name]
    if not set(must) <= set(data) or not set(data) <= set(must) | set(may):
        raise _err(f"{where}: {name} data must hold {list(must)}" + (f", may hold {list(may)}" if may else ""))
    if name == "approval.decided":
        if data["state"] not in APPROVAL_STATES:
            raise _err(f"{where}: state must be one of {', '.join(APPROVAL_STATES)}")
        if ("expired_reason" in data) != (data["state"] == "expired"):
            raise _err(f"{where}: expired_reason goes with state expired, and only there")
        if "expired_reason" in data and data["expired_reason"] not in EXPIRED_REASONS:
            raise _err(f"{where}: expired_reason must be one of {', '.join(EXPIRED_REASONS)}")
    if name == "turn.completed" and data["result"] not in RESULTS:
        raise _err(f"{where}: result must be one of {', '.join(RESULTS)}")
    step = {"kind": "event", "event": name, "cause": cause, "data": {k: str(v) for k, v in data.items()},
            "held": bool(s.get("held"))}
    if s.get("note") is not None:
        step["note"] = _text(s, "note", where)
    return step


def load(project: Path) -> dict:
    spec = read_yaml(project, NAME)

    lanes = []
    for i, ln in enumerate(spec.get("lanes") or []):
        lanes.append({k: _text(ln, k, f"lane {i + 1}") for k in ("id", "label", "hint")})
    if tuple(ln["id"] for ln in lanes) != LANES:
        raise _err(f"'lanes' must be, in order: {', '.join(LANES)}")

    requests = _requests(spec)
    events = _events(spec)

    scenarios = []
    for i, sc in enumerate(spec.get("scenarios") or []):
        where = f"scenario {i + 1}"
        out = {k: _text(sc, k, where) for k in ("id", "label", "desc", "verdict", "tone")}
        if out["tone"] not in TONES:
            raise _err(f"{where}: tone must be one of {', '.join(TONES)}")
        sent: set = set()
        out["steps"] = [_step(s, f"{where} step {j + 1}", requests, sent) for j, s in enumerate(sc.get("steps") or [])]
        evs = [s for s in out["steps"] if s["kind"] == "event"]
        if not evs or evs[0]["event"] != "turn.started" or evs[-1]["event"] != "turn.completed":
            raise _err(f"{where}: the events must start with turn.started and end with turn.completed")
        held = [s["held"] for s in evs]
        if any(held) and not any(s["kind"] == "closed" for s in out["steps"]):
            raise _err(f"{where}: held events need a 'closed' step before them")
        scenarios.append(out)
    if tuple(s["id"] for s in scenarios) != SCENARIOS:
        raise _err(f"'scenarios' must be, in order: {', '.join(SCENARIOS)}")

    data = {
        "title": _text(spec, "title", "widget"),
        "prompt": _text(spec, "prompt", "widget"),
        "lanes": lanes,
        "requests": requests,
        "events": events,
        "scenarios": scenarios,
    }
    check_text(NAME, data)
    return data


def _row(step: dict, data: dict, seq: int | None) -> str:
    if step["kind"] == "request":
        r = data["requests"][step["request"]]
        who = "Your app" if r["by"] == "app" else "Owner"
        return f"| | {who} | `{r['show']}` | {r['answer']} |"
    if step["kind"] == "reply":
        return f"| | Kiro Crew | Answers `{data['requests'][step['request']]['show']}` | {step['text']} |"
    if step["kind"] == "closed":
        return f"| | Kiro Crew | Event stream closes | {step['text']} |"
    fields = ", ".join(f"`{k}: {v}`" for k, v in step["data"].items()) or "no data"
    held = " Written while the app's stream is closed." if step["held"] else ""
    note = f" {step['note']}" if step.get("note") else ""
    return f"| {seq} | Kiro Crew | `{step['event']}` | {fields}.{note}{held} |"


def markdown(data: dict) -> str:
    rows = [f"**{data['title']}**", "",
            "A local app runs one turn and follows the conversation's event stream. "
            "The number is the event's `seq`.", ""]
    for sc in data["scenarios"]:
        rows += [f"*{sc['label']}.* {sc['desc']}", "", "| seq | Who | What | Detail |", "|---|---|---|---|"]
        seq = 0
        for s in sc["steps"]:
            if s["kind"] == "event":
                seq += 1
            rows.append(_row(s, data, seq if s["kind"] == "event" else None))
        rows += ["", f"How it ends: {sc['verdict']}", ""]
    return "\n".join(rows)
