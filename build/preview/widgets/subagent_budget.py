"""What does each sub-agent spend: three runs, each with its own credit budget.

content/widgets/subagent-budget.yaml holds the runs, the budgets and the example figures. The
rules live here and in the JS, both following Kiro Crew 0.17.0:

- a run's credits are known when a prompt ends, so the budget is read between prompts;
- a run that has spent more than its budget opens no further prompt and keeps its partial
  result; a run whose last prompt finished normally is a finished run, whatever it spent;
- budget 0 is off;
- a run that goes silent sends the parent a notice and is not stopped; a busy one sends none;
- the model comes from the call, then the kind of work, then the light tier (for a run marked
  light, when the tier is on), then the general sub-agent setting.
"""
from __future__ import annotations

from pathlib import Path

from . import WidgetError, check_text, read_yaml

NAME = "subagent-budget"
KINDS = ("research", "coding", "review")
TROUBLES = ("none", "loop", "quiet")
DEFAULT_BUDGET = 5000


def _err(msg: str) -> WidgetError:
    return WidgetError(f"{NAME}.yaml: {msg}")


def _text(node, key: str, where: str) -> str:
    value = node.get(key) if isinstance(node, dict) else None
    if not isinstance(value, str) or not value.strip():
        raise _err(f"{where} needs '{key}'")
    return value.strip()


def _number(node, key: str, where: str, zero: bool = False) -> float:
    value = node.get(key) if isinstance(node, dict) else None
    ok = isinstance(value, (int, float)) and not isinstance(value, bool)
    if not ok or value < 0 or (value == 0 and not zero):
        raise _err(f"{where} needs a positive number '{key}'")
    return value


def pick_model(data: dict, run: dict, kind_pin: str = "", light_on: bool = False) -> tuple[str, str]:
    """(model id, what chose it) for one run."""
    if run.get("call"):
        return run["call"], "call"
    if kind_pin:
        return kind_pin, "kind"
    if light_on and run["light"]:
        return data["light"], "light"
    return data["general"], "general"


def simulate(data: dict, run: dict, trouble: str, budget: float, model: str) -> dict:
    """How one run ends: its state, the minute, and the credits known by then."""
    cost = next(m["cost"] for m in data["models"] if m["id"] == model)
    if trouble == "quiet" and "quiet_at" in run:
        return {"state": "quiet", "at": run["quiet_at"] + data["notice_after"], "credits": 0, "prompts": 0}
    at, credits, prompts = run["minutes"], run["credits"] * cost, 1
    if trouble != "loop" or "retry" not in run:
        return {"state": "done", "at": at, "credits": round(credits), "prompts": 1}
    while True:
        if budget > 0 and credits > budget:
            return {"state": "stopped", "at": at, "credits": round(credits), "prompts": prompts}
        if at + run["retry"]["minutes"] > data["horizon"]:
            return {"state": "running", "at": data["horizon"], "credits": round(credits), "prompts": prompts}
        at += run["retry"]["minutes"]
        credits += run["retry"]["credits"] * cost
        prompts += 1


def load(project: Path) -> dict:
    spec = read_yaml(project, NAME)

    budgets = []
    for i, b in enumerate(spec.get("budgets") or []):
        where = f"budget {i + 1}"
        budgets.append({"value": _number(b, "value", where, zero=True), "label": _text(b, "label", where)})
    values = [b["value"] for b in budgets]
    if DEFAULT_BUDGET not in values or 0 not in values:
        raise _err(f"'budgets' must offer the default {DEFAULT_BUDGET} and 0 (off)")

    troubles = [{k: _text(t, k, "trouble") for k in ("id", "label")} for t in spec.get("troubles") or []]
    if tuple(t["id"] for t in troubles) != TROUBLES:
        raise _err(f"'troubles' must be, in order: {', '.join(TROUBLES)}")

    models = []
    for i, m in enumerate(spec.get("models") or []):
        where = f"model {i + 1}"
        models.append({"id": _text(m, "id", where), "label": _text(m, "label", where), "cost": _number(m, "cost", where)})
    ids = {m["id"] for m in models}

    def model_id(node, key: str, where: str) -> str:
        value = _text(node, key, where)
        if value not in ids:
            raise _err(f"{where} '{key}' names no model: {value}")
        return value

    runs = []
    for i, r in enumerate(spec.get("runs") or []):
        where = f"run {i + 1}"
        run = {k: _text(r, k, where) for k in ("id", "label", "task")}
        run["credits"] = _number(r, "credits", where)
        run["minutes"] = _number(r, "minutes", where)
        run["light"] = r.get("light") is True
        if r.get("call") is not None:
            run["call"] = model_id(r, "call", where)
        if r.get("retry") is not None:
            run["retry"] = {k: _number(r["retry"], k, f"{where} retry") for k in ("credits", "minutes")}
        if r.get("quiet_at") is not None:
            run["quiet_at"] = _number(r, "quiet_at", where)
        runs.append(run)
    if tuple(r["id"] for r in runs) != KINDS:
        raise _err(f"'runs' must be, in order: {', '.join(KINDS)}")
    if not any("retry" in r for r in runs) or not any("quiet_at" in r for r in runs):
        raise _err("one run needs 'retry' and one needs 'quiet_at'")

    data = {
        "title": _text(spec, "title", "widget"),
        "example": _text(spec, "example", "widget"),
        "horizon": _number(spec, "horizon", "widget"),
        "notice_after": _number(spec, "notice_after", "widget"),
        "budgets": budgets,
        "troubles": troubles,
        "models": models,
        "general": model_id(spec, "general", "widget"),
        "light": model_id(spec, "light", "widget"),
        "runs": runs,
    }
    check_text(NAME, data)
    return data


def _ending(data: dict, run: dict, trouble: str, budget: float) -> str:
    r = simulate(data, run, trouble, budget, pick_model(data, run)[0])
    if r["state"] == "done":
        return f"Finished, {r['credits']} credits"
    if r["state"] == "stopped":
        return f"Stopped after {r['credits']} credits, partial result kept"
    if r["state"] == "quiet":
        return f"Silent, the parent gets a notice at about minute {r['at']}"
    return f"Still running at minute {r['at']}, {r['credits']} credits"


def markdown(data: dict) -> str:
    labels = [r["label"] for r in data["runs"]]
    rows = [f"**{data['title']}**", "", data["example"], "",
            "| Case | Budget per run | " + " | ".join(labels) + " |",
            "|---|---|" + "---|" * len(labels)]
    for t in data["troubles"]:
        for b in data["budgets"]:
            cells = [_ending(data, r, t["id"], b["value"]) for r in data["runs"]]
            rows.append(f"| {t['label']} | {b['label']} | " + " | ".join(cells) + " |")
    return "\n".join(rows)
