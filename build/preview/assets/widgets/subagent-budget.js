// What does each sub-agent spend?
// One chat, three sub-agents, a credit meter each. A meter turns solid when a prompt ends,
// because that is when its credits are known; the hatched part is a prompt still running. The
// budget is a line on every meter and is read between prompts. Play runs the clock, the slider
// moves it by hand. Click a run for its ending and for the setting that chose its model.
import { mount, el, chips, pillSwitch, iconButton, verdict, reducedMotion } from "./widget-base.js";

const PLAY_MS = 9000;
const num = (n) => String(Math.round(n));

// Call, then kind of work, then light tier, then general (spawn.py _light_tier_pins, run_start.py).
function pickModel(data, run, pin, lightOn) {
  if (run.call) return { model: run.call, by: "call" };
  if (pin) return { model: pin, by: "kind" };
  if (lightOn && run.light) return { model: data.light, by: "light" };
  return { model: data.general, by: "general" };
}

// The run's prompts and its ending (limit_bail.py, stop_hooks.py, health_notice.py, 0.17.0).
function simulate(data, run, trouble, budget, model) {
  const cost = data.models.find((m) => m.id === model).cost;
  if (trouble === "quiet" && run.quiet_at) {
    return { prompts: [{ from: 0, to: Infinity, credits: run.credits * cost, sum: 0 }],
      state: "quiet", at: run.quiet_at + data.notice_after };
  }
  let at = run.minutes, credits = run.credits * cost;
  const prompts = [{ from: 0, to: at, credits, sum: credits }];
  if (trouble !== "loop" || !run.retry) return { prompts, state: "done", at };
  for (;;) {
    if (budget > 0 && credits > budget) return { prompts, state: "stopped", at };
    const from = at, add = run.retry.credits * cost;
    at += run.retry.minutes;
    prompts.push({ from, to: at, credits: add, sum: credits + add });
    if (at > data.horizon) return { prompts, state: "running", at: data.horizon };
    credits += add;
  }
}

mount("subagent-budget", ({ head, body, data }) => {
  let budget = 5000, trouble = "loop", lightOn = false, now = data.horizon, active = null, frame = 0;
  const pins = Object.fromEntries(data.runs.map((r) => [r.id, ""]));
  const label = Object.fromEntries(data.models.map((m) => [m.id, m.label]));

  // ── Controls ──
  const change = (fn) => (v) => { stop(); fn(v); now = data.horizon; redraw(); };
  const control = (title, options, value, fn) => el("div", { class: "sb-control" },
    el("p", { class: "kw-label" }, title), chips(options, { value, label: title, onchange: change(fn) }));
  const controls = el("div", { class: "sb-controls" },
    control("Budget for each run, in credits", data.budgets, budget, (v) => { budget = v; }),
    control("What happens", data.troubles.map((t) => ({ value: t.id, label: t.label })), trouble, (v) => { trouble = v; }));

  const pinOptions = [{ value: "", label: "Not set" },
    ...data.models.filter((m) => m.id !== data.general).map((m) => ({ value: m.id, label: m.label }))];
  const pinRow = (r) => el("div", { class: "sb-pin" }, el("span", { class: "sb-pin-name" }, r.label),
    chips(pinOptions, { value: "", label: `Model for ${r.label.toLowerCase()} work`, onchange: change((v) => { pins[r.id] = v; }) }));
  const models = el("div", { class: "sb-models" },
    el("p", { class: "kw-label" }, "Model per kind of work"),
    el("div", { class: "sb-pins" }, ...data.runs.map(pinRow)),
    pillSwitch("Light tier on", false, change((v) => { lightOn = v; })));

  // ── Clock ──
  const slider = el("input", { type: "range", class: "sb-slider", min: "0", max: String(data.horizon), step: "1", "aria-label": "Minute",
    oninput: () => { stop(); now = Number(slider.value); draw(); } });
  const clock = el("span", { class: "sb-clock" });
  const clockRow = el("div", { class: "sb-clockrow" }, clock, slider);

  // ── Runs ──
  const rows = data.runs.map((r) => {
    const span = (name) => el("span", { class: `sb-${name}` });
    const x = { r, state: span("state"), model: span("model"), spent: span("spent"), solid: span("solid"), open: span("open"), ticks: span("ticks"), line: span("line") };
    x.node = el("button", { type: "button", class: "sb-run", "aria-expanded": "false",
      onclick: () => { active = active === r.id ? null : r.id; draw(); } },
      el("span", { class: "sb-run-head" }, el("span", { class: "sb-name" }, r.label), x.state),
      el("span", { class: "sb-task" }, r.task),
      el("span", { class: "sb-meter", "aria-hidden": "true" }, x.solid, x.open, x.ticks, x.line),
      el("span", { class: "sb-run-foot" }, x.spent, x.model));
    return x;
  });
  const list = el("div", { class: "sb-runs", role: "group", "aria-label": "Sub-agents of this chat" }, ...rows.map((x) => x.node));
  const legend = el("div", { class: "sb-legend", "aria-hidden": "true" },
    el("span", { class: "sb-key sb-key--solid" }, "Reported"),
    el("span", { class: "sb-key sb-key--open" }, "Prompt still running, not reported yet"),
    el("span", { class: "sb-key sb-key--line" }, "Budget"));
  const detail = el("div", { class: "sb-detail", hidden: true, "aria-live": "polite" });
  const summary = verdict();

  // ── State at the current minute ──
  let plan = [], scale = 1;
  function redraw() {
    plan = data.runs.map((r) => {
      const pick = pickModel(data, r, pins[r.id], lightOn);
      return { ...pick, ...simulate(data, r, trouble, budget, pick.model) };
    });
    scale = Math.max(budget, 1000, ...plan.map((p) => (p.state === "quiet" ? p.prompts[0].credits : p.prompts.at(-1).sum))) * 1.08;
    draw();
  }
  function view(p, r) {
    const over = (p.state === "done" || p.state === "stopped") && now >= p.at;
    const ended = p.prompts.filter((q) => q.to <= now);
    const spent = ended.length ? ended.at(-1).sum : 0;
    const cur = over ? null : p.prompts.find((q) => q.from <= now && now < q.to);
    let pending = 0;
    if (cur) {
      const quiet = p.state === "quiet";
      const until = quiet ? Math.min(now, r.quiet_at) : now;
      pending = cur.credits * Math.min(1, (until - cur.from) / (quiet ? r.minutes : cur.to - cur.from));
    }
    let state = "running";
    if (over) state = p.state;
    else if (p.state === "quiet" && now >= p.at) state = "notice";
    else if (p.state === "quiet" && now >= r.quiet_at) state = "silent";
    return { state, spent, pending, ended };
  }
  const WORDS = { running: "Running", done: "Finished", stopped: "Stopped at budget", silent: "No output", notice: "Parent notified" };
  const BY = { call: "set by the call", kind: "set for this kind", light: "light tier", general: "general setting" };

  function why(p, r) {
    const role = el("code", {}, `agent.role_models.subagent_${r.id}`), name = label[p.model];
    if (p.by === "call") return [`The call named the ${name} model itself, and the call's own pick always wins. `, role, pins[r.id] ? " is set but not used." : " is not needed."];
    if (p.by === "kind") return [`${name} comes from `, role, r.light && lightOn ? ", which wins over the light tier." : ", which wins over the general setting."];
    if (p.by === "light") return ["The call marked this run light and nothing is set for its kind, so ", el("code", {}, "agent.role_models.subagent_light"), ` chose ${name}.`];
    return ["Nothing narrower is set, so ", el("code", {}, "agent.role_models.subagent"), ` chose ${name}.`, r.light ? " The call marked this run light, but the light tier is off." : ""];
  }
  function ending(p, r, v) {
    const n = v.ended.length;
    if (v.state === "done") return budget > 0 && v.spent > budget
      ? "It spent more than the budget in one prompt. The prompt finished normally, so the parent gets the full result."
      : "The parent gets the full result.";
    if (v.state === "stopped") return `Prompt ${n} took it past ${budget} credits, so no further prompt starts. The parent gets a failed run with the partial text and can continue it with spawn_continue.`;
    if (v.state === "notice") return "The parent chat got a health notice. Nothing was stopped. The parent reads the run, then steers it, stops it or leaves it.";
    if (v.state === "silent") return `No output since minute ${r.quiet_at}. The notice goes out once two checks in a row find it silent for over two minutes.`;
    if (n) return `A Stop hook found the tests still red and sent it back to work, ${n} time${n === 1 ? "" : "s"} so far. It is busy, so no health notice goes out.`;
    return "Its first prompt is still running. The credits show when that prompt ends.";
  }
  function draw() {
    slider.value = String(Math.round(now));
    clock.textContent = `Minute ${Math.round(now)}`;
    slider.setAttribute("aria-valuetext", clock.textContent);
    const pct = (n) => `${Math.min(100, (n / scale) * 100)}%`;
    const views = rows.map((x, i) => {
      const p = plan[i], v = view(p, x.r);
      x.node.dataset.state = v.state;
      x.node.classList.toggle("is-active", active === x.r.id);
      x.node.setAttribute("aria-expanded", String(active === x.r.id));
      x.state.textContent = WORDS[v.state];
      x.spent.textContent = v.spent ? `${num(v.spent)} credits reported` : "Nothing reported yet";
      x.model.textContent = `${label[p.model]} model, ${BY[p.by]}`;
      x.solid.style.width = pct(v.spent);
      x.open.style.left = pct(v.spent);
      x.open.style.width = pct(v.pending);
      x.line.hidden = !budget;
      x.line.style.left = pct(budget);
      x.ticks.replaceChildren(...v.ended.slice(0, -1).map((q) => {
        const t = el("span", { class: "sb-tick" });
        t.style.left = pct(q.sum);
        return t;
      }));
      return v;
    });
    drawDetail(views);
    drawVerdict(views);
  }
  let shown = "";
  function drawDetail(views) {
    const i = data.runs.findIndex((r) => r.id === active);
    detail.hidden = i < 0;
    if (i < 0) { shown = ""; return; }
    const r = data.runs[i], p = plan[i], v = views[i];
    // Rebuilt only when its text changes, so Close keeps focus while the clock runs.
    const key = JSON.stringify([r.id, v.state, v.ended.length, p.model, p.by, pins[r.id], budget, lightOn]);
    if (key === shown) return;
    shown = key;
    detail.replaceChildren(
      el("p", { class: "sb-detail-head" }, `${r.label}: ${WORDS[v.state].toLowerCase()}`),
      el("p", {}, ending(p, r, v)),
      el("p", {}, ...why(p, r)),
      el("button", { type: "button", class: "sb-close", onclick: () => { active = null; draw(); rows[i].node.focus(); } }, "Close"));
  }
  function setVerdict(text, tone) {
    if (summary.node.textContent !== text) summary.set(text, tone);
  }
  function drawVerdict(views) {
    const at = (id) => views[data.runs.findIndex((r) => r.id === id)];
    const code = at("coding"), full = views.filter((v) => v.state === "done").length;
    const results = `${full} full result${full === 1 ? "" : "s"}`;
    if (code.state === "stopped") setVerdict(`The parent gets ${results} and one partial. Coding stopped at ${num(code.spent)} credits.`, "stop");
    else if (at("research").state === "notice") setVerdict(`The parent has ${results} and a notice that Research may be stuck. What happens next is its decision.`, "info");
    else if (full === views.length) {
      const over = views.filter((v) => budget > 0 && v.spent > budget).length;
      setVerdict(over ? `The parent gets ${results}. ${over} went past the budget in a single prompt, which the budget cannot cut.` : `The parent gets ${results}${budget ? ", all inside the budget" : ""}.`, "ok");
    } else if (now >= data.horizon) {
      setVerdict(budget ? `The parent has ${results}. Coding is still under its budget after ${data.horizon} minutes, so it keeps going.` : `The parent has ${results}. With the budget off, Coding keeps going.`, "stop");
    } else setVerdict(`The parent has ${results} so far.`, "info");
  }

  // ── Play ──
  const play = iconButton("play", "Run the clock", () => {
    if (frame) { stop(); return; }
    if (reducedMotion()) { now = data.horizon; draw(); return; }
    const from = now >= data.horizon ? 0 : now, start = performance.now();
    detail.setAttribute("aria-live", "off");
    play.setIcon("pause", "Pause the clock");
    const step = (t) => {
      now = Math.min(data.horizon, from + (Math.max(0, t - start) / PLAY_MS) * data.horizon);
      if (now >= data.horizon) stop(); else frame = requestAnimationFrame(step);
      draw();
    };
    frame = requestAnimationFrame(step);
  });
  function stop() {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    detail.setAttribute("aria-live", "polite");
    play.setIcon("play", "Run the clock");
  }
  head.append(play);

  body.classList.add("sb-body");
  body.append(controls, models, clockRow, list, legend, detail, summary.node, el("p", { class: "sb-example" }, data.example));
  redraw();
});
