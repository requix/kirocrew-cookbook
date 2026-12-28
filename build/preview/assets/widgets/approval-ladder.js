// Who says yes to each step?
// One task, a column per checkpoint, a row per tool call. Each call travels left to right and
// stops at the first checkpoint that decides it: blocked, ran on its own, or asked you.
// Checkpoints a mode does not use are dimmed. Play sends the calls one by one; switching the
// mode slides every marker to its new stop. Click a row for its route in every mode; click a
// tally to pick out its rows.
import { mount, el, chips, pillSwitch, iconButton, verdict, reducedMotion } from "./widget-base.js";

const SVG = "http://www.w3.org/2000/svg";
const W = 720, LEFT = 286, RIGHT = 696, TOP = 58, ROW = 28;
const svgEl = (tag, attrs = {}) => {
  const n = document.createElementNS(SVG, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  return n;
};

// The routing rule from gate_tiers.py and chat_turn/tool_approval.py (0.16.1).
function route(kind, kas, mode, linked) {
  const m = mode === "approve_for_me" && linked ? "normal" : mode;
  if (kind === "floor") return { stop: "floor", out: "blocked" };
  if (kind === "lookup") return { stop: "lookups", out: "ran" };
  if (kind === "crew_read" && m === "trust_reads") return { stop: "reads", out: "ran" };
  if (m === "trust" || m === "yolo") return { stop: "grant", out: "ran" };
  if (m === "approve_for_me") {
    if (kas === "yes") return { stop: "kas", out: "ran" };
    if (kas === "block") return { stop: "kas", out: "blocked" };
  }
  return { stop: "you", out: "asked" };
}
const effective = (mode, linked) => (mode === "approve_for_me" && linked ? "normal" : mode);
const usesCheckpoint = (id, mode) =>
  id === "reads" ? mode === "trust_reads" : id === "grant" ? mode === "trust" || mode === "yolo" : id === "kas" ? mode === "approve_for_me" : true;

mount("approval-ladder", ({ head, body, data }) => {
  const cps = data.checkpoints;
  const colX = (i) => LEFT + (i * (RIGHT - LEFT)) / (cps.length - 1);
  const colOf = Object.fromEntries(cps.map((c, i) => [c.id, i]));
  const H = TOP + data.steps.length * ROW + 10;
  const rowY = (i) => TOP + i * ROW + ROW / 2;
  const modeById = Object.fromEntries(data.modes.map((m) => [m.id, m]));

  let mode = "normal", linked = false, activeIdx = -1, focusOut = null, timers = [];
  const steps = data.steps.map((s, i) => ({ ...s, i }));
  const routeOf = (s, m = mode, l = linked) => route(s.kind, s.kas, m, l);

  // ── Controls ──
  const modeChips = chips(data.modes.map((m) => ({ value: m.id, label: m.label })), {
    value: mode, label: "Approval mode", onchange: (v) => { mode = v; redraw(); },
  });
  const linkSwitch = pillSwitch(data.linked.label, false, (v) => { linked = v; redraw(); });
  const controls = el("div", { class: "al-controls" },
    el("div", { class: "al-control" }, el("p", { class: "kw-label" }, "Approval mode"), modeChips),
    el("div", { class: "al-control al-control--switch" }, linkSwitch));

  // ── Mode card ──
  const modeDesc = el("p", { class: "al-mode-desc" });
  const modeScope = el("span", { class: "al-fact-value" }), modeEnds = el("span", { class: "al-fact-value" });
  const linkNote = el("p", { class: "al-link-note", hidden: true }, data.linked.note);
  const modeCard = el("div", { class: "al-mode" },
    el("div", { class: "al-mode-main" }, modeDesc, linkNote),
    el("dl", { class: "al-facts" },
      el("div", { class: "al-fact" }, el("dt", {}, "Applies to"), el("dd", {}, modeScope)),
      el("div", { class: "al-fact" }, el("dt", {}, "Turns off"), el("dd", {}, modeEnds))));

  // ── Tallies ──
  const counts = {}, tallyNodes = {};
  const tallies = el("div", { class: "al-tallies", role: "group", "aria-label": "Totals" },
    ...Object.entries(data.outcomes).map(([k, label]) => {
      counts[k] = el("span", { class: "al-count" }, "0");
      tallyNodes[k] = el("button", { type: "button", class: `al-tally al-tally--${k}`, "aria-pressed": "false",
        onclick: () => { focusOut = focusOut === k ? null : k; redraw(); } },
        counts[k], el("span", { class: "al-tally-label" }, label));
      return tallyNodes[k];
    }));

  // ── Grid ──
  const svg = svgEl("svg", { class: "al-svg", viewBox: `0 0 ${W} ${H}`, role: "group", "aria-label": `Checkpoints for each step of: ${data.task}` });
  const gCols = svgEl("g"), gRows = svgEl("g");
  svg.append(gCols, gRows);
  const taskLabel = svgEl("text", { class: "al-task", x: 12, y: 22 }); taskLabel.textContent = "Task";
  const taskText = svgEl("text", { class: "al-task-text", x: 12, y: 40 }); taskText.textContent = data.task;
  svg.append(taskLabel, taskText);

  const cols = cps.map((c, i) => {
    const x = colX(i);
    const g = svgEl("g", { class: `al-col al-col--${c.id}` });
    const band = svgEl("rect", { class: "al-col-band", x: x - 34, y: 4, width: 68, height: H - 8 });
    const t = svgEl("title"); t.textContent = `${c.label}: ${c.hint}`;
    const lab = svgEl("text", { class: "al-col-label", x, y: 22, "text-anchor": "middle" });
    const words = c.label.split(" ");
    if (words.length > 1 && c.label.length > 10) {
      const mid = Math.ceil(words.length / 2);
      [words.slice(0, mid).join(" "), words.slice(mid).join(" ")].forEach((line, j) => {
        const ts = svgEl("tspan", { x, dy: j ? 13 : 0 }); ts.textContent = line; lab.append(ts);
      });
    } else lab.textContent = c.label;
    g.append(band, t, lab);
    gCols.append(g);
    return g;
  });

  const rows = steps.map((s) => {
    const y = rowY(s.i);
    const g = svgEl("g", { class: `al-row al-row--${s.kind}`, tabindex: "0", role: "button" });
    const hit = svgEl("rect", { class: "al-row-hit", x: 4, y: y - ROW / 2 + 1, width: W - 8, height: ROW - 2 });
    const call = svgEl("text", { class: "al-call", x: 12, y: y + 4 }); call.textContent = s.call;
    const track = svgEl("line", { class: "al-track", x1: colX(0), x2: colX(cps.length - 1), y1: y, y2: y });
    const span = colX(cps.length - 1) - colX(0);
    const trail = svgEl("line", { class: "al-trail", x1: colX(0), x2: colX(cps.length - 1), y1: y, y2: y });
    trail.style.strokeDasharray = `${span} ${span}`;
    const pins = cps.map((_, j) => svgEl("circle", { class: "al-pin", cx: colX(j), cy: y, r: 3 }));
    const marker = svgEl("g", { class: "al-marker" });
    const ring = svgEl("circle", { class: "al-marker-dot", r: 9 });
    const glyph = svgEl("path", { class: "al-glyph" });
    const q = svgEl("text", { class: "al-glyph-q", "text-anchor": "middle", y: 4 });
    marker.append(ring, glyph, q);
    g.append(hit, call, track, trail, ...pins, marker);
    g.addEventListener("click", () => showDetail(s.i));
    g.addEventListener("keydown", (ev) => { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); showDetail(s.i); } });
    gRows.append(g);
    return { g, trail, pins, marker, glyph, q, span, y };
  });

  const legend = el("div", { class: "al-legend", "aria-hidden": "true" },
    ...Object.entries(data.outcomes).map(([k, v]) => el("span", { class: `al-key al-key--${k}` }, v)),
    el("span", { class: "al-key al-key--off" }, "Not used in this mode"));

  // ── Detail ──
  const detail = el("div", { class: "al-detail", hidden: true, "aria-live": "polite" });
  function showDetail(i) {
    activeIdx = i;
    const s = steps[i], k = data.kinds[s.kind], now = routeOf(s);
    rows.forEach((r, j) => r.g.classList.toggle("is-active", j === i));
    const stopLabel = cps[colOf[now.stop]].label;
    const lines = [el("p", { class: "al-detail-rule" }, k.rule)];
    if (s.note) lines.push(el("p", { class: "al-detail-note" }, s.note));
    if (now.stop === "kas" || (effective(mode, linked) === "approve_for_me" && s.kas === "unsure")) lines.push(el("p", { class: "al-detail-note" }, data.kas_words[s.kas]));
    lines.push(el("p", { class: "al-detail-now" }, `In ${modeById[mode].label}${linked && mode === "approve_for_me" ? " (linked chat)" : ""}: ${data.outcomes[now.out].toLowerCase()}, decided at ${stopLabel}.`));
    const cell = (m) => {
      const r = routeOf(s, m.id, linked);
      return el("div", { class: `al-cell al-cell--${r.out}${m.id === mode ? " is-current" : ""}` },
        el("span", { class: "al-cell-name" }, m.label), el("span", { class: "al-cell-out" }, data.outcomes[r.out]));
    };
    detail.replaceChildren(
      el("div", { class: "al-detail-main" },
        el("p", { class: "al-detail-head" }, el("span", { class: `al-badge al-badge--${s.kind}` }, k.label), el("code", {}, s.call)),
        ...lines),
      el("div", { class: "al-cells", role: "group", "aria-label": "Outcome in each mode" }, ...data.modes.map(cell)),
      el("button", { type: "button", class: "al-close", onclick: closeDetail }, "Close"));
    detail.hidden = false;
  }
  function closeDetail() { activeIdx = -1; detail.hidden = true; rows.forEach((r) => r.g.classList.remove("is-active")); }

  const summary = verdict();

  // ── Drawing ──
  const GLYPH = { blocked: "M-3.5,-3.5L3.5,3.5M3.5,-3.5L-3.5,3.5", ran: "M-4,0.5L-1.2,3.2L4,-3", asked: "" };
  function place(r, s, stopIdx, out) {
    const x = colX(stopIdx);
    r.marker.style.transform = `translate(${x}px, ${r.y}px)`;
    r.trail.style.strokeDashoffset = String(r.span - (x - colX(0)));
    r.glyph.setAttribute("d", out ? GLYPH[out] : "");
    r.q.textContent = out === "asked" ? "?" : "";
    r.pins.forEach((p, j) => {
      p.classList.toggle("is-passed", out && j < stopIdx);
      p.classList.toggle("is-beyond", !out || j > stopIdx);
    });
  }
  function drawCols() {
    const eff = effective(mode, linked);
    cols.forEach((g, i) => g.classList.toggle("is-off", !usesCheckpoint(cps[i].id, eff)));
  }
  function drawRows(pending = false) {
    const tally = { blocked: 0, ran: 0, asked: 0 };
    steps.forEach((s, i) => {
      const r = rows[i], { stop, out } = routeOf(s);
      tally[out]++;
      ["blocked", "ran", "asked"].forEach((o) => r.g.classList.toggle(`is-${o}`, !pending && o === out));
      r.g.classList.toggle("is-pending", pending);
      r.g.classList.toggle("is-dim", !!focusOut && focusOut !== out);
      r.g.setAttribute("aria-label", `${s.call}: ${data.outcomes[out]}, at ${cps[colOf[stop]].label}`);
      if (pending) place(r, s, 0, null); else place(r, s, colOf[stop], out);
    });
    return tally;
  }
  function drawMode() {
    const m = modeById[mode];
    modeDesc.textContent = m.desc;
    modeScope.textContent = m.scope;
    modeEnds.textContent = m.ends;
    linkNote.hidden = !(linked && mode === "approve_for_me");
  }
  function setSummary(t) {
    Object.entries(t).forEach(([k, n]) => { counts[k].textContent = String(n); });
    Object.entries(tallyNodes).forEach(([k, n]) => { n.setAttribute("aria-pressed", String(focusOut === k)); n.classList.toggle("is-on", focusOut === k); });
    const eff = effective(mode, linked);
    const risky = steps.filter((s) => s.kas === "block" && routeOf(s).out === "ran");
    const cards = `${t.asked} card${t.asked === 1 ? "" : "s"} for you`;
    if (risky.length) {
      summary.set(`${t.ran} steps ran without asking, ${risky.map((s) => s.call).join(", ")} included. Only the safety floor still blocks.`, "stop");
    } else if (eff === "approve_for_me") {
      summary.set(`${t.ran} ran on their own and ${cards}. Kiro Agent blocked ${steps.filter((s) => s.kas === "block").length} step it judged risky.`, "ok");
    } else {
      summary.set(`${t.ran} ran on their own, ${t.blocked} blocked, ${cards}.`, t.asked > 5 ? "info" : "ok");
    }
  }
  function redraw() {
    drawMode(); drawCols();
    const t = drawRows();
    setSummary(t);
    if (activeIdx >= 0) showDetail(activeIdx);
  }

  // ── Play: the calls set off one by one ──
  const play = iconButton("play", "Send the steps", () => {
    timers.forEach(clearTimeout); timers = [];
    if (reducedMotion()) { redraw(); return; }
    drawRows(true);
    svg.getBoundingClientRect();
    steps.forEach((s, i) => timers.push(setTimeout(() => {
      const r = rows[i], { stop, out } = routeOf(s);
      r.g.classList.remove("is-pending");
      r.g.classList.add(`is-${out}`);
      place(r, s, colOf[stop], out);
    }, 120 + i * 260)));
    timers.push(setTimeout(redraw, 120 + steps.length * 260 + 500));
  });
  head.append(play);

  body.classList.add("al-body");
  body.append(controls, modeCard, tallies, el("div", { class: "al-stage" }, svg, legend), detail, summary.node);
  redraw();
});
