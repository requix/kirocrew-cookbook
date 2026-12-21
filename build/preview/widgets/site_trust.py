"""What a site grant lets the agent's browser do: six sites by six browser steps.

content/widgets/site-trust.yaml holds the grants, the sites, the steps and the rule texts.
The routing rule lives here and in the JS, both following Kiro Crew 0.16.1
(browser_harness/url_gate.py, browser_harness/op_classes.py, browser_host_trust.py and
dashboard/handlers/browser_card_ask.py):

- a site the navigate gate refuses (an unlisted loopback, a private IP) is refused for
  every step, whatever the grant;
- Trust all tools and YOLO run every step on a site that opens;
- cdp and http_get otherwise ask every time;
- upload and js run under an act grant on their host, and otherwise ask on their card;
- open, read, click and type run on the default agent; on an agent that asks before each
  step they run under the matching site grant on their host, and otherwise ask.
"""
from __future__ import annotations

from pathlib import Path

from . import WidgetError, check_text, read_yaml

NAME = "site-trust"
GRANTS = ("none", "read", "act", "trust", "yolo")
KINDS = ("granted", "public", "listed", "named", "unlisted", "private_ip")
OPS = ("open", "read", "act", "upload", "js", "cdp")
CLASSES = {"open": "read", "read": "read", "act": "act", "upload": "card", "js": "card", "cdp": "card_only"}
OUTCOMES = ("runs", "asks", "refused")
RULES = ("gate", "default_agent", "step_card", "site_read", "site_act", "card_op", "card_only", "all_tools")
NOTE_KINDS = ("listed", "named", "unlisted", "private_ip")
BLOCKED = ("unlisted", "private_ip")


def _err(msg: str) -> WidgetError:
    return WidgetError(f"{NAME}.yaml: {msg}")


def _text(node, key: str, where: str) -> str:
    value = node.get(key) if isinstance(node, dict) else None
    if not isinstance(value, str) or not value.strip():
        raise _err(f"{where} needs '{key}'")
    return value.strip()


def route(kind: str, op: str, grant: str, asking: bool) -> tuple[str, str]:
    """(outcome, rule) for one step on one site."""
    if kind in BLOCKED:
        return "refused", "gate"
    if grant in ("trust", "yolo"):
        return "runs", "all_tools"
    here = kind == "granted"
    if op == "cdp":
        return "asks", "card_only"
    if op in ("upload", "js"):
        return ("runs", "site_act") if here and grant == "act" else ("asks", "card_op")
    if not asking:
        return "runs", "default_agent"
    if here and grant == "act":
        return "runs", "site_act"
    if here and grant == "read" and CLASSES[op] == "read":
        return "runs", "site_read"
    return "asks", "step_card"


def load(project: Path) -> dict:
    spec = read_yaml(project, NAME)

    grants = []
    for i, g in enumerate(spec.get("grants") or []):
        grants.append({k: _text(g, k, f"grant {i + 1}") for k in ("id", "label", "desc", "scope", "ends")})
    if tuple(g["id"] for g in grants) != GRANTS:
        raise _err(f"'grants' must be, in order: {', '.join(GRANTS)}")

    sites = []
    for i, s in enumerate(spec.get("sites") or []):
        site = {k: _text(s, k, f"site {i + 1}") for k in ("id", "host", "kind", "hint")}
        if site["kind"] not in KINDS:
            raise _err(f"site {i + 1} kind must be one of {', '.join(KINDS)}")
        sites.append(site)
    if sorted(s["kind"] for s in sites) != sorted(KINDS):
        raise _err(f"'sites' must have one site of each kind: {', '.join(KINDS)}")

    ops = []
    for i, o in enumerate(spec.get("ops") or []):
        op = {k: _text(o, k, f"op {i + 1}") for k in ("id", "label", "cls")}
        ops.append(op)
    if tuple(o["id"] for o in ops) != OPS:
        raise _err(f"'ops' must be, in order: {', '.join(OPS)}")
    for o in ops:
        if o["cls"] != CLASSES[o["id"]]:
            raise _err(f"op {o['id']} must have cls {CLASSES[o['id']]}")

    granted_host = _text(spec, "granted_host", "widget")
    granted = next(s for s in sites if s["kind"] == "granted")
    if granted["host"] != granted_host:
        raise _err("the 'granted' site's host must equal 'granted_host'")

    rules = spec.get("rules") or {}
    if set(rules) != set(RULES):
        raise _err(f"'rules' must name {', '.join(RULES)}")
    asking = spec.get("asking") or {}
    outcomes = spec.get("outcomes") or {}
    notes = spec.get("site_notes") or {}

    data = {
        "title": _text(spec, "title", "widget"),
        "granted_host": granted_host,
        "grants": grants,
        "asking": {k: _text(asking, k, "asking") for k in ("label", "off", "on")},
        "sites": sites,
        "ops": ops,
        "outcomes": {k: _text(outcomes, k, "outcomes") for k in OUTCOMES},
        "rules": {k: {"text": _text(rules[k], "text", f"rule {k}"), "source": _text(rules[k], "source", f"rule {k}")} for k in RULES},
        "site_notes": {k: _text(notes, k, "site_notes") for k in NOTE_KINDS},
    }
    check_text(NAME, data)
    return data


SHORT = {"none": "no grant", "read": "a read grant", "act": "an act grant", "trust": "Trust all tools", "yolo": "YOLO"}


def markdown(data: dict) -> str:
    out = data["outcomes"]
    rows = [f"**{data['title']}**", "",
            f"The read and act grants name {data['granted_host']}. A cell that changes with the grant "
            "gives the outcome with no grant, then the grants that make it run.", ""]
    for asking, head in ((False, "On the default agent"), (True, "On an agent that asks before each step")):
        rows += [f"{head}:", "",
                 "| Site | " + " | ".join(o["label"] for o in data["ops"]) + " |",
                 "|---|" + "---|" * len(data["ops"])]
        for s in data["sites"]:
            cells = []
            for o in data["ops"]:
                seq = [route(s["kind"], o["id"], g["id"], asking)[0] for g in data["grants"]]
                if len(set(seq)) == 1:
                    cells.append(out[seq[0]])
                else:
                    runs = [SHORT[g["id"]] for g, r in zip(data["grants"], seq) if r == "runs"]
                    cells.append(f"{out[seq[0]]}; runs with {', '.join(runs)}")
            rows.append(f"| {s['host']} ({s['hint']}) | " + " | ".join(cells) + " |")
        rows.append("")
    rows += [data["site_notes"][k] for k in NOTE_KINDS]
    return "\n".join(rows)
