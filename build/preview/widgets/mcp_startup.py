"""Where does an MCP server's start-up stop: one server walking Kiro Crew's start-up checks.

content/widgets/mcp-startup.yaml holds the checks, in the order Kiro Crew 0.16.1 runs them
(mcp_discovery_probe.probe_server), and one example server per kind of failure. Each case
names the check it stops at, or none for a healthy server, and what the dashboard or chat
shows there. A remote server skips the checks that only a local program has.
"""
from __future__ import annotations

from pathlib import Path

from . import WidgetError, check_text, read_yaml

NAME = "mcp-startup"
STAGES = ("entry", "secrets", "program", "process", "handshake", "tools")
LOCAL_ONLY = ("secrets", "program", "process")
CASES = ("healthy", "not_found", "missing_secret", "env_missing", "crash", "slow", "oauth")
OUTCOMES = ("ok", "fail", "wait")


def _err(msg: str) -> WidgetError:
    return WidgetError(f"{NAME}.yaml: {msg}")


def _text(node, key: str, where: str) -> str:
    value = node.get(key) if isinstance(node, dict) else None
    if not isinstance(value, str) or not value.strip():
        raise _err(f"{where} needs '{key}'")
    return value.strip()


def _num(node, key: str, where: str) -> int:
    value = node.get(key) if isinstance(node, dict) else None
    if not isinstance(value, int) or isinstance(value, bool) or value < 0:
        raise _err(f"{where} needs a whole number '{key}'")
    return value


def path_of(case: dict) -> list[tuple[str, str]]:
    """(stage id, state) for each stage: passed, stop, off (not used) or beyond."""
    out, reached = [], False
    for sid in STAGES:
        if case["remote"] and sid in LOCAL_ONLY:
            out.append((sid, "off"))
        elif reached:
            out.append((sid, "beyond"))
        elif sid == case["stop"]:
            out.append((sid, "stop"))
            reached = True
        else:
            out.append((sid, "passed"))
    return out


def load(project: Path) -> dict:
    spec = read_yaml(project, NAME)

    stages = []
    for i, s in enumerate(spec.get("stages") or []):
        where = f"stage {i + 1}"
        stages.append({k: _text(s, k, where) for k in ("id", "label", "hint", "checks", "fails")})
    if tuple(s["id"] for s in stages) != STAGES:
        raise _err(f"'stages' must be, in order: {', '.join(STAGES)}")

    q = spec.get("quarantine") or {}
    cases = []
    for i, c in enumerate(spec.get("cases") or []):
        where = f"case {i + 1}"
        case = {k: _text(c, k, where) for k in ("id", "label", "server", "launch", "outcome", "where", "badge", "message", "verdict")}
        if case["outcome"] not in OUTCOMES:
            raise _err(f"{where} outcome must be one of {', '.join(OUTCOMES)}")
        case["remote"] = bool(c.get("remote"))
        stop = c.get("stop")
        if case["outcome"] == "ok":
            if stop is not None:
                raise _err(f"{where} is healthy, so 'stop' must be null")
        elif stop not in STAGES:
            raise _err(f"{where} 'stop' must be one of {', '.join(STAGES)}")
        elif case["remote"] and stop in LOCAL_ONLY:
            raise _err(f"{where} is remote: it never reaches '{stop}'")
        case["stop"] = stop
        tone = c.get("badge_tone")
        if tone is not None:
            if tone != "neutral":
                raise _err(f"{where} badge_tone can only be 'neutral'")
            case["badge_tone"] = tone
        if c.get("hint") is not None:
            case["hint"] = _text(c, "hint", where)
        case["also"] = [{"label": _text(a, "label", f"{where} also"), "text": _text(a, "text", f"{where} also")} for a in c.get("also") or []]
        fix = c.get("fix") or []
        if not fix or not all(isinstance(f, str) and f.strip() for f in fix):
            raise _err(f"{where} needs 'fix' steps")
        case["fix"] = [f.strip() for f in fix]
        if case["outcome"] != "ok":
            case["quarantine"] = bool(c.get("quarantine"))
        t = c.get("timing")
        if t is not None:
            case["timing"] = {k: _num(t, k, f"{where} timing") for k in ("budget", "extra", "stopped", "position", "queued")}
            tm = case["timing"]
            if not (tm["stopped"] <= tm["budget"] + tm["extra"] and 1 <= tm["position"] <= tm["queued"]):
                raise _err(f"{where} timing is out of range")
        cases.append(case)
    if tuple(c["id"] for c in cases) != CASES:
        raise _err(f"'cases' must be, in order: {', '.join(CASES)}")

    data = {
        "title": _text(spec, "title", "widget"),
        "ready": _text(spec, "ready", "widget"),
        "stages": stages,
        "quarantine": {k: _text(q, k, "quarantine") for k in ("counted", "not_counted")},
        "cases": cases,
    }
    check_text(NAME, data)
    return data


def markdown(data: dict) -> str:
    label = {s["id"]: s["label"] for s in data["stages"]}
    rows = [f"**{data['title']}**", "",
            "Kiro Crew checks a server in this order: " + ", ".join(s["label"] for s in data["stages"]) + ". "
            "A remote server skips " + ", ".join(label[s] for s in LOCAL_ONLY) + ".", "",
            "| Case | Stops at | Shows | Fix |", "|---|---|---|---|"]
    for c in data["cases"]:
        stop = label[c["stop"]] if c["stop"] else data["ready"]
        shown = c["message"].replace("\n", " ").replace("|", "\\|")
        fix = c["fix"][0].replace("|", "\\|")
        rows.append(f"| {c['label']} | {stop} | {c['badge']}: {shown} | {fix} |")
    return "\n".join(rows)
