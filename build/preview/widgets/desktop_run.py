"""One desktop task, call by call: the agent adds an entry in a small to-do app.

content/widgets/desktop-run.yaml holds the app, the choices and the texts. This module works
out the run for each desktop and each event, following Kiro Crew 0.17.0:

- every action's reply carries the window as it is after the action, with new numbers
  (computer_use/tools.py);
- before an action, the control at the number must still have the role and name the agent was
  shown, and the reading must be at most 90 seconds old. Otherwise the call is refused, nothing
  is sent, and the refusal carries the window as it is now (service.py, index.py);
- on a Wayland desktop the built-in driver takes no screenshot and sends no keys
  (linux_driver_texts.py);
- Normal asks for every call, Trust for none (hook_runtime/gate_tiers.py).

The JS only draws the runs built here.
"""
from __future__ import annotations

import json
from pathlib import Path

from . import WidgetError, check_text, read_yaml

NAME = "desktop-run"
APPROVALS = ("normal", "trust")
DESKTOPS = ("x11", "wayland")
EVENTS = ("calm", "banner", "wait")
OUTCOMES = ("read", "done", "refused")
STEPS = ("look", "open", "fill", "fill_drift", "fill_stale", "refill", "enter", "enter_refused", "add", "check")
LABELS = ("approval", "desktop", "event", "unread", "read", "call", "reply", "line", "use")
VERDICTS = ("none", "one", "many", "cards_normal", "cards_trust")
WAIT_SECS = 120

NO_SHOT = ("Screenshot unavailable: Kiro Crew has no verified way to capture this window on "
           "this desktop session; the tree above is complete.")
NO_KEYS = ("Error: on this Wayland desktop Kiro Crew sends no raw input, so coordinate clicks, drags, "
           "key presses and typing outside a text field are not available. Address a control by its "
           "element_index instead: ...")
READ_AGAIN = "Nothing was done. The window as it is now follows; act on its indices."
CONFIRMED = "Effect: confirmed (read back from the element)."
UNCONFIRMED = "Effect: could not confirm (no readback for this action); check the refreshed state below."
FOCUS = ("; the user's keyboard focus was moved into this app and stays there, so their next "
         "keystrokes go to it")
# What a refusal calls each kind of control: the short role, then the toolkit's own name.
FULL_ROLE = {"button": "button/push button", "textfield": "textfield/text"}


def _err(msg: str) -> WidgetError:
    return WidgetError(f"{NAME}.yaml: {msg}")


def _text(node, key: str, where: str) -> str:
    value = node.get(key) if isinstance(node, dict) else None
    if not isinstance(value, str) or not value.strip():
        raise _err(f"{where} needs '{key}'")
    return value.strip()


def _choices(spec: dict, key: str, ids: tuple[str, ...]) -> list[dict]:
    out = [{k: _text(c, k, f"{key} {i + 1}") for k in ("id", "label", "note")}
           for i, c in enumerate(spec.get(key) or [])]
    if tuple(c["id"] for c in out) != ids:
        raise _err(f"'{key}' must be, in order: {', '.join(ids)}")
    return out


def _named(spec: dict, key: str, names: tuple[str, ...]) -> dict:
    node = spec.get(key) or {}
    if set(node) != set(names):
        raise _err(f"'{key}' must name {', '.join(names)}")
    return node


def _arg(value) -> str:
    return str(value) if isinstance(value, bool) else json.dumps(value, ensure_ascii=False)


def call_text(tool: str, args: dict) -> str:
    return f"{tool}({', '.join(f'{k}={_arg(v)}' for k, v in args.items())})"


def tree_line(r: dict) -> str:
    """One reply line, without the position the real one ends with."""
    line = f'{r["n"]} {r["role"]} "{r["name"]}"'
    if r.get("value"):
        line += f' = "{r["value"]}"'
    if r["role"] == "button":
        line += " [press]"
    if r["role"] == "textfield":
        line += " (editable)"
    if r.get("focused"):
        line += " <focused>"
    return line


def screen(app: str, items: list[str], *, form: bool = False, name: str = "", banner: str = "") -> list[dict]:
    """The window's controls in tree order, numbered as the reply numbers them."""
    rows = [{"id": "window", "role": "window", "name": app, "depth": 0}]
    if banner:
        rows += [{"id": "banner", "role": "label", "name": banner, "depth": 1},
                 {"id": "dismiss", "role": "button", "name": "Dismiss", "depth": 1}]
    rows.append({"id": "new", "role": "button", "name": "New task", "depth": 1})
    if form:
        field = {"id": "name", "role": "textfield", "name": "Task name", "depth": 1, "focused": True}
        if name:
            field["value"] = name
        rows += [field, {"id": "add", "role": "button", "name": "Add", "depth": 1}]
    rows += [{"id": "search", "role": "textfield", "name": "Search tasks", "depth": 1},
             {"id": "list", "role": "list", "name": "Today", "depth": 1}]
    rows += [{"id": f"item{i + 1}", "role": "listitem", "name": t, "depth": 2} for i, t in enumerate(items)]
    for i, r in enumerate(rows):
        r["n"] = i
        r["line"] = tree_line(r)
    return rows


def number(rows: list[dict], rid: str) -> int:
    return next(r["n"] for r in rows if r["id"] == rid)


def describe(r: dict) -> str:
    return f'{FULL_ROLE.get(r["role"], r["role"])} "{r["name"]}"'


def tree(rows: list[dict]) -> str:
    return "\n".join("  " * r["depth"] + r["line"] for r in rows)


def build_run(spec: dict, desktop: str, event: str) -> list[dict]:
    """The calls of the task on one desktop, with one event before the name is filled in."""
    app, proc, entry, items = spec["app"], spec["process"], spec["entry"], spec["items"]
    banner = spec["banner"] if event == "banner" else ""
    x11 = desktop == "x11"
    steps: list[dict] = []

    def add(sid: str, outcome: str, tool: str, args: dict, reply: str, rows: list[dict], target: str = "") -> None:
        steps.append({"id": sid, "outcome": outcome, "tool": tool, "call": call_text(tool, {"app": app, **args}),
                      "reply": reply, "screen": rows, "target": target})

    def state_reply(rows: list[dict], shot: int) -> str:
        tail = f"Screenshot: .../shot-{shot}.jpeg" if x11 else NO_SHOT
        return f'App={proc} (pid 4182)\nWindow: "{app}", App: {app}.\n\n{tree(rows)}\n\n{tail}'

    def act_reply(detail: str, effect: str, rows: list[dict]) -> str:
        return f"{detail}\n{effect}\n\nRefreshed state:\n{tree(rows)}"

    first = screen(app, items)
    add("look", "read", "computer_get_state", {"screenshot": True}, state_reply(first, 1), first)

    seen = screen(app, items, form=True)
    n = number(first, "new")
    add("open", "done", "computer_click", {"element_index": n},
        act_reply(f"pressed element {n} via 'click'", UNCONFIRMED, seen), seen, "new")

    n = number(seen, "name")
    sid = "fill"
    if event != "calm":
        now = screen(app, items, form=True, banner=banner)
        if event == "banner":
            sid = "fill_drift"
            fact = (f"element_index {n} changed since the last computer_get_state "
                    f"(was {describe(seen[n])}, now {describe(now[n])}).")
        else:
            sid = "fill_stale"
            fact = f"state for '{proc}' is {WAIT_SECS}s old."
        add(sid, "refused", "computer_set_value", {"element_index": n, "value": entry},
            f"Error: {fact} {READ_AGAIN}\n\nCurrent state:\n{tree(now)}", now, now[n]["id"])
        n, sid = number(now, "name"), "refill"
    filled = screen(app, items, form=True, name=entry, banner=banner)
    add(sid, "done", "computer_set_value", {"element_index": n, "value": entry},
        act_reply(f"set element {n}", CONFIRMED, filled), filled, "name")

    final = screen(app, [*items, entry], banner=banner)
    key = {"element_index": n, "key": "return"}
    if x11:
        add("enter", "done", "computer_press_key", key, act_reply("sent return" + FOCUS, UNCONFIRMED, final), final)
    else:
        add("enter_refused", "refused", "computer_press_key", key, NO_KEYS, filled, "name")
        n = number(filled, "add")
        add("add", "done", "computer_click", {"element_index": n},
            act_reply(f"pressed element {n} via 'click'", UNCONFIRMED, final), final)

    add("check", "read", "computer_get_state", {"screenshot": True}, state_reply(final, 2), final,
        f"item{len(items) + 1}")
    return steps


def load(project: Path) -> dict:
    raw = read_yaml(project, NAME)
    items = raw.get("items")
    if not isinstance(items, list) or not 1 <= len(items) <= 3 or not all(isinstance(t, str) and t.strip() for t in items):
        raise _err("'items' must be 1 to 3 texts")
    spec = {k: _text(raw, k, "widget") for k in ("app", "process", "entry", "banner")}
    spec["items"] = items

    steps = _named(raw, "steps", STEPS)
    labels = _named(raw, "labels", LABELS)
    outcomes = _named(raw, "outcomes", OUTCOMES)
    verdicts = _named(raw, "verdict", VERDICTS)
    data = {
        "title": _text(raw, "title", "widget"),
        "task": _text(raw, "task", "widget"),
        "app": spec["app"],
        "entry": spec["entry"],
        "approvals": _choices(raw, "approvals", APPROVALS),
        "desktops": _choices(raw, "desktops", DESKTOPS),
        "events": _choices(raw, "events", EVENTS),
        "labels": {k: _text(labels, k, "labels") for k in LABELS},
        "outcomes": {k: _text(outcomes, k, "outcomes") for k in OUTCOMES},
        "steps": {k: {f: _text(steps[k], f, f"step {k}") for f in ("title", "note")} for k in STEPS},
        "verdict": {k: _text(verdicts, k, "verdict") for k in VERDICTS},
        "start": screen(spec["app"], items),
        "runs": {f"{d}:{e}": build_run(spec, d, e) for d in DESKTOPS for e in EVENTS},
    }
    check_text(NAME, data)
    return data


def verdict_text(data: dict, run: list[dict], approval: str) -> str:
    refused = sum(1 for s in run if s["outcome"] == "refused")
    v = data["verdict"]
    cards = v[f"cards_{approval}"].format(calls=len(run))
    key = "none" if not refused else "one" if refused == 1 else "many"
    return v[key].format(calls=len(run), refused=refused, cards=cards)


def markdown(data: dict) -> str:
    rows = [f"**{data['title']}**", "", f"The task: {data['task']}.", ""]
    for d in data["desktops"]:
        for e in data["events"]:
            run = data["runs"][f"{d['id']}:{e['id']}"]
            rows += [f"{d['label']}. In between: {e['label'].lower()}.", ""]
            for i, s in enumerate(run):
                outcome = data["outcomes"][s["outcome"]].lower()
                rows.append(f"{i + 1}. `{s['call']}`: {outcome}. {data['steps'][s['id']]['note']}")
            rows += ["", "In Normal mode: " + verdict_text(data, run, "normal"), ""]
    rows.append(data["approvals"][1]["note"])
    return "\n".join(rows)
