// What happens to this command?
// Pick a command and set the mode, its deny rule and who is watching. The command walks four
// checks and stops at the one that decides it. Play walks it check by check; click a check for
// the reason; the grid below shows the same command in every mode and sets the controls.
// Every route is worked out in build/preview/widgets/command_check.py.
import { mount, el, chips, pillSwitch, iconButton, verdict, reducedMotion } from "./widget-base.js";

const STEP_MS = 750;
const TONE = { runs: "ok", asks: "info", refused: "stop" };
const MARK = { pass: "Passed", idle: "Not reached", waiting: "Waiting" };

mount("command-check", ({ head, body, data }) => {
  const L = data.labels;
  let cmd = data.commands.find((c) => c.id === "bucket") || data.commands[0];
  let mode = "trust", ruleOn = false, scheduled = false, picked = null, timers = [];

  const key = (m = mode, on = ruleOn) => `${m}/${on ? "on" : "off"}/${scheduled ? "scheduled" : "chat"}`;
  const now = () => cmd.routes[key()];
  const hasRule = () => cmd.rule !== "none" && cmd.kind !== "floor";
  const change = (fn) => { stop(); fn(); picked = null; draw(); };

  // ── Controls ──
  const cmdChips = chips(data.commands.map((c) => ({ value: c.id, label: c.text })), {
    value: cmd.id, label: L.command, onchange: (v) => change(() => { cmd = data.commands.find((c) => c.id === v); }),
  });
  cmdChips.classList.add("cc-cmds");
  const modeChips = chips(data.modes.map((m) => ({ value: m.id, label: m.label })), {
    value: mode, label: L.mode, onchange: (v) => change(() => { mode = v; }),
  });
  const ruleSwitch = pillSwitch(L.rule, ruleOn, (v) => change(() => { ruleOn = v; }));
  const schedSwitch = pillSwitch(L.scheduled, scheduled, (v) => change(() => { scheduled = v; }));
  const controls = el("div", { class: "cc-controls" },
    el("div", {}, el("p", { class: "kw-label" }, L.command), cmdChips),
    el("div", { class: "cc-row" },
      el("div", {}, el("p", { class: "kw-label" }, L.mode), modeChips),
      el("div", { class: "cc-switches" }, ruleSwitch, schedSwitch)));

  // ── The command and its checks ──
  const line = el("code", { class: "cc-line-text" });
  const about = el("p", { class: "cc-about" });
  const badge = el("span", { class: "cc-badge" });
  const card = el("div", { class: "cc-line" }, el("div", { class: "cc-line-main" }, line, about), badge);

  const gates = data.checks.map((c, i) => {
    const mark = el("span", { class: "cc-gate-mark" });
    const node = el("button", { type: "button", class: "cc-gate", onclick: () => { picked = picked === i ? null : i; drawDetail(); } },
      el("span", { class: "cc-gate-n", "aria-hidden": "true" }, String(i + 1)),
      el("span", { class: "cc-gate-label" }, c.label), mark);
    return { node, mark };
  });
  const track = el("div", { class: "cc-track", role: "group", "aria-label": "Checks, in order" }, ...gates.map((g) => g.node));

  const dHead = el("p", { class: "cc-detail-head" }), dHint = el("p", { class: "cc-detail-hint" }), dWhy = el("p", { class: "cc-detail-why" });
  const detail = el("div", { class: "cc-detail", "aria-live": "polite" }, dHead, dWhy, dHint);

  // ── Every mode at once ──
  const grid = el("div", { class: "cc-grid", role: "group", "aria-label": L.compare });
  const note = el("p", { class: "cc-note" }, data.yolo_note);
  const compare = el("div", {}, el("p", { class: "kw-label" }, L.compare), grid, note);
  const result = verdict();

  function setControl(list, value) {
    list.querySelectorAll(".kw-chip").forEach((b) => b.setAttribute("aria-checked", String(b.dataset.value === value)));
  }
  function drawGrid() {
    const states = hasRule() ? [false, true] : [ruleOn];
    const cells = [el("span", { class: "cc-grid-corner" }), ...data.modes.map((m) => el("span", { class: "cc-grid-mode" }, m.label))];
    states.forEach((on) => {
      cells.push(el("span", { class: "cc-grid-rule" }, hasRule() ? (on ? L.rule_on : L.rule_off) : "Any"));
      data.modes.forEach((m) => {
        const out = cmd.routes[key(m.id, on)].out, current = m.id === mode && on === ruleOn;
        cells.push(el("button", {
          type: "button", class: `cc-cell cc-cell--${out}${current ? " is-current" : ""}`, "aria-pressed": String(current),
          "aria-label": `${m.label}${hasRule() ? `, ${on ? L.rule_on : L.rule_off}` : ""}: ${data.outcomes[out]}`,
          onclick: () => change(() => {
            mode = m.id; ruleOn = on;
            setControl(modeChips, m.id); ruleSwitch.setAttribute("aria-checked", String(on));
          }),
        }, data.outcomes[out]));
      });
    });
    const hadFocus = grid.contains(document.activeElement);
    grid.replaceChildren(...cells);
    if (hadFocus) grid.querySelector(".is-current")?.focus();
  }
  function drawDetail() {
    const r = now(), last = r.why.length - 1, i = picked ?? last, c = data.checks[i];
    gates.forEach((g, j) => { g.node.classList.toggle("is-picked", j === i); g.node.setAttribute("aria-pressed", String(j === i)); });
    dHead.textContent = `${i + 1}. ${c.label}`;
    dHint.textContent = c.hint;
    dWhy.textContent = i > last ? `Not reached. Check ${last + 1} already decided.` : data.reasons[r.why[i]];
  }
  // upto: how many checks have answered so far. All of them unless Play is running.
  function drawGates(upto) {
    const r = now(), last = r.why.length - 1;
    gates.forEach((g, i) => {
      const state = i > last ? "idle" : i >= upto ? "waiting" : i === last ? r.out : "pass";
      g.node.dataset.state = state;
      g.node.classList.toggle("is-here", i === upto && i <= last);
      g.mark.textContent = data.outcomes[state] || MARK[state];
    });
    const done = upto > last;
    badge.dataset.state = done ? r.out : "waiting";
    badge.textContent = done ? data.outcomes[r.out] : "Checking";
    if (done) result.set(data.verdicts[r.verdict], TONE[r.out]); else result.set("Checking the command.", "info");
  }
  function draw() {
    line.textContent = cmd.text;
    about.textContent = cmd.about;
    ruleSwitch.disabled = !hasRule();
    ruleSwitch.title = hasRule() ? "" : "This makes no difference for this command";
    note.hidden = !(scheduled && mode === "yolo");
    drawGates(data.checks.length); drawGrid(); drawDetail();
  }

  function stop() { timers.forEach(clearTimeout); timers = []; }
  head.append(iconButton("play", "Send the command through the checks", () => {
    stop();
    if (reducedMotion()) { draw(); return; }
    const n = now().why.length;
    for (let i = 0; i <= n; i++) {
      timers.push(setTimeout(() => {
        picked = Math.min(i, n - 1);
        drawGates(i); drawDetail();
        if (i < n) dWhy.textContent = i ? data.reasons[now().why[i - 1]] : cmd.about;
        if (i === n) picked = null;
      }, i * STEP_MS));
    }
  }));

  body.classList.add("cc-body");
  body.append(controls, card, track, detail, compare, result.node);
  draw();
});
