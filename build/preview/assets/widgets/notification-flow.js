// One night with Do not disturb.
// A timeline from start to end. Do not disturb runs from dnd_on to the chosen end (a shaded
// band). Each note drops into "Reached you" (above the line, with a ripple) or "Waited in the
// bell" (below). Play sweeps a clock across the night; changing a control redraws the result
// at once. Clicking a note explains its route in all three modes.
import { mount, el, chips, pillSwitch, iconButton, verdict, reducedMotion } from "./widget-base.js";

const SVG = "http://www.w3.org/2000/svg";
const W = 720, H = 236, PADL = 112, PADR = 18, AXIS = 118, RING_Y = 66, QUIET_Y = 172;
const svgEl = (tag, attrs = {}) => {
  const n = document.createElementNS(SVG, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  return n;
};

// The routing rule from notification_coordinator.deliver (0.16.1).
function routes(kind, dnd, mutedChat) {
  if (kind === "protected" || kind === "critical") return "ring";
  if (kind === "exempt") return mutedChat ? "quiet" : "ring";
  return dnd || mutedChat ? "quiet" : "ring";
}

mount("notification-flow", ({ root, head, body, data }) => {
  const toMin = (hhmm) => {
    const [h, m] = hhmm.split(":").map(Number), [sh, sm] = data.start.split(":").map(Number);
    return ((h * 60 + m) - (sh * 60 + sm) + 1440) % 1440;
  };
  const span = toMin(data.end);
  const x = (min) => PADL + (min / span) * (W - PADL - PADR);
  const fmt = (min) => { const abs = (Number(data.start.slice(0, 2)) * 60 + Number(data.start.slice(3)) + min) % 1440; return `${String(Math.floor(abs / 60)).padStart(2, "0")}:${String(abs % 60).padStart(2, "0")}`; };
  const dndStart = toMin(data.dnd_on);

  let duration = data.durations.find((d) => d.id === "morning") || data.durations[1];
  let muted = false, clock = span, raf = null, playing = false, activeIdx = -1;

  const dndEnd = () => duration.id === "off" ? dndStart : duration.until ? toMin(duration.until) : span;
  const dndAt = (min) => duration.id !== "off" && min >= dndStart && min < dndEnd();
  const events = data.events.map((e, i) => ({ ...e, i, min: toMin(e.time) }));
  const outcomeOf = (e) => routes(e.kind, dndAt(e.min), muted && e.chat === data.mute.chat);

  // ── Controls ──
  const durChips = chips(data.durations.map((d) => ({ value: d.id, label: d.label })), {
    value: duration.id, label: "Do not disturb",
    onchange: (v) => { duration = data.durations.find((d) => d.id === v); redraw(); },
  });
  const muteSwitch = pillSwitch(data.mute.label, false, (v) => { muted = v; redraw(); });
  const controls = el("div", { class: "nf-controls" },
    el("div", { class: "nf-control" }, el("p", { class: "kw-label" }, `Do not disturb from ${data.dnd_on}`), durChips),
    el("div", { class: "nf-control nf-control--switch" }, muteSwitch));

  // ── Timeline ──
  const svg = svgEl("svg", { class: "nf-svg", viewBox: `0 0 ${W} ${H}`, role: "group", "aria-label": "Timeline of notes over one night" });
  const band = svgEl("rect", { class: "nf-band", y: 18, height: H - 50 });
  const bandLabel = svgEl("text", { class: "nf-band-label", y: 32 });
  const bandEdge = svgEl("line", { class: "nf-band-edge", y1: 18, y2: H - 32 });
  svg.append(band, bandLabel, bandEdge);

  svg.append(svgEl("line", { class: "nf-lane-sep", x1: PADL, x2: W - PADR, y1: AXIS, y2: AXIS }));
  const laneLabel = (y, text, cls) => { const t = svgEl("text", { class: `nf-lane-label ${cls}`, x: 10, y }); t.textContent = text; svg.append(t); };
  laneLabel(RING_Y + 4, data.lanes.ring, "is-ring");
  laneLabel(QUIET_Y + 4, data.lanes.quiet, "is-quiet");
  for (let m = 0; m <= span; m += 60) {
    const tx = x(m), major = m % 180 === 0;
    svg.append(svgEl("line", { class: major ? "nf-tick is-major" : "nf-tick", x1: tx, x2: tx, y1: AXIS - (major ? 5 : 3), y2: AXIS + (major ? 5 : 3) }));
    if (major) { const t = svgEl("text", { class: "nf-time", x: tx, y: H - 12, "text-anchor": "middle" }); t.textContent = fmt(m); svg.append(t); }
  }

  const gLinks = svgEl("g"), gEvents = svgEl("g");
  svg.append(gLinks, gEvents);
  const head_ = svgEl("g", { class: "nf-playhead" });
  const headLine = svgEl("line", { y1: 14, y2: H - 30 });
  const headClock = svgEl("text", { class: "nf-clock", y: 12, "text-anchor": "middle" });
  head_.append(headLine, headClock);
  svg.append(head_);

  const nodes = events.map((e) => {
    const g = svgEl("g", { class: `nf-ev nf-ev--${e.kind}`, tabindex: "0", role: "button", "aria-label": `${e.time} ${e.label}, ${e.chat}` });
    const stem = svgEl("line", { class: "nf-stem", x1: x(e.min), x2: x(e.min), y1: AXIS, y2: AXIS });
    const ripple = svgEl("circle", { class: "nf-ripple", r: 9 });
    const dot = svgEl("circle", { class: "nf-dot", r: 7 });
    const glyph = svgEl("text", { class: "nf-glyph", "text-anchor": "middle", y: 3.5 });
    const label = svgEl("text", { class: "nf-ev-label", "text-anchor": "middle" });
    label.textContent = e.time;
    const body_ = svgEl("g");
    body_.style.transform = `translate(${x(e.min)}px, ${AXIS}px)`;
    body_.append(ripple, dot, glyph, label);
    g.append(stem, body_);
    g.addEventListener("click", () => showDetail(e.i));
    g.addEventListener("keydown", (ev) => { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); showDetail(e.i); } });
    gEvents.append(g);
    return { g, stem, body: body_, ripple, glyph, label };
  });

  const legend = el("div", { class: "nf-legend", "aria-hidden": "true" },
    ...Object.entries(data.kinds).map(([k, v]) => el("span", { class: `nf-key nf-key--${k}` }, v.label)),
    el("span", { class: "nf-key nf-key--band" }, "Do not disturb on"));

  // ── Tallies ──
  const ringList = el("ol", { class: "nf-list" }), quietList = el("ol", { class: "nf-list" });
  const ringCount = el("span", { class: "nf-count" }), quietCount = el("span", { class: "nf-count" });
  const tallies = el("div", { class: "nf-tallies" },
    el("section", { class: "nf-tally nf-tally--ring" }, el("p", { class: "nf-tally-head" }, data.lanes.ring, ringCount), ringList),
    el("section", { class: "nf-tally nf-tally--quiet" }, el("p", { class: "nf-tally-head" }, data.lanes.quiet, quietCount), quietList));
  const summary = verdict();

  // ── Detail ──
  const detail = el("div", { class: "nf-detail", hidden: true, "aria-live": "polite" });
  function showDetail(i) {
    activeIdx = i;
    const e = events[i], k = data.kinds[e.kind], now = outcomeOf(e);
    nodes.forEach((n, j) => n.g.classList.toggle("is-active", j === i));
    const fromMuteChat = e.chat === data.mute.chat;
    const cell = (label, out) => el("div", { class: `nf-mode nf-mode--${out}` }, el("span", { class: "nf-mode-name" }, label), el("span", { class: "nf-mode-out" }, out === "ring" ? "Reaches you" : "Waits"));
    detail.replaceChildren(
      el("div", { class: "nf-detail-main" },
        el("p", { class: "nf-detail-head" }, el("span", { class: `nf-badge nf-badge--${e.kind}` }, k.label), el("strong", {}, e.label), el("span", { class: "nf-detail-meta" }, `${e.time}, ${e.chat}`)),
        el("p", { class: "nf-detail-rule" }, k.rule),
        el("p", { class: "nf-detail-now" }, data.outcomes[now])),
      el("div", { class: "nf-modes", role: "group", "aria-label": "Route in each mode" },
        cell("Normal", "ring"),
        cell("Do not disturb", routes(e.kind, true, false)),
        cell(fromMuteChat ? "Chat muted" : "Its chat muted", routes(e.kind, false, true))),
      el("button", { type: "button", class: "nf-close", onclick: closeDetail }, "Close"));
    detail.hidden = false;
  }
  function closeDetail() { activeIdx = -1; detail.hidden = true; nodes.forEach((n) => n.g.classList.remove("is-active")); }

  // ── Drawing ──
  function drawBand() {
    const on = duration.id !== "off";
    const x1 = x(dndStart), x2 = x(dndEnd());
    band.setAttribute("x", x1); band.setAttribute("width", Math.max(0, Math.min(x2, x(clock)) - x1));
    band.style.display = on && clock > dndStart ? "" : "none";
    bandLabel.setAttribute("x", x1 + 6); bandLabel.textContent = on ? `Do not disturb, ${duration.label.toLowerCase()}` : "";
    bandLabel.style.display = on && clock > dndStart ? "" : "none";
    const showEdge = on && duration.until && clock >= dndEnd();
    bandEdge.setAttribute("x1", x2); bandEdge.setAttribute("x2", x2); bandEdge.style.display = showEdge ? "" : "none";
  }
  function drawEvents(animateNew) {
    let rings = 0, quiets = 0;
    ringList.replaceChildren(); quietList.replaceChildren();
    events.forEach((e, i) => {
      const n = nodes[i], arrived = e.min <= clock, out = outcomeOf(e);
      const isMuted = muted && e.chat === data.mute.chat;
      n.g.classList.toggle("is-pending", !arrived);
      n.g.classList.toggle("is-ring", arrived && out === "ring");
      n.g.classList.toggle("is-quiet", arrived && out === "quiet");
      n.g.classList.toggle("is-from-muted", isMuted);
      const y = arrived ? (out === "ring" ? RING_Y : QUIET_Y) : AXIS;
      n.body.style.transform = `translate(${x(e.min).toFixed(1)}px, ${y}px)`;
      n.stem.setAttribute("y2", y);
      n.label.setAttribute("y", out === "ring" ? -14 : 22);
      n.glyph.textContent = arrived ? (out === "ring" ? "!" : "z") : "";
      if (!arrived) return;
      const item = el("li", { class: `nf-item nf-item--${e.kind}`, tabindex: "0", onclick: () => showDetail(i), onkeydown: (ev) => { if (ev.key === "Enter") showDetail(i); } },
        el("span", { class: "nf-item-time" }, e.time), el("span", { class: "nf-item-text" }, e.label), el("span", { class: "nf-item-chat" }, e.chat));
      if (out === "ring") { rings++; ringList.append(item); } else { quiets++; quietList.append(item); }
      if (animateNew === i && out === "ring") { n.ripple.classList.remove("is-pulse"); n.ripple.getBoundingClientRect(); n.ripple.classList.add("is-pulse"); }
    });
    ringCount.textContent = String(rings); quietCount.textContent = String(quiets);
    if (!ringList.children.length) ringList.append(el("li", { class: "nf-empty" }, "Nothing yet"));
    if (!quietList.children.length) quietList.append(el("li", { class: "nf-empty" }, "Nothing yet"));
    return { rings, quiets };
  }
  function drawHead() {
    const done = clock >= span;
    head_.style.display = done ? "none" : "";
    headLine.setAttribute("x1", x(clock)); headLine.setAttribute("x2", x(clock));
    headClock.setAttribute("x", x(clock)); headClock.textContent = fmt(Math.round(clock));
  }
  function setSummary({ rings, quiets }) {
    if (clock < span) { summary.set(`${fmt(Math.round(clock))}. ${rings} reached you, ${quiets} waiting in the bell.`, "info"); return; }
    if (!quiets) { summary.set(`Interrupted ${rings} times overnight. With Do not disturb off and no chat muted, every note reaches you.`, "stop"); return; }
    const where = `Interrupted ${rings} time${rings === 1 ? "" : "s"} overnight. ${quiets} note${quiets === 1 ? "" : "s"} waited in the bell.`;
    summary.set(`${where} ${data.summary_note}`, rings <= 4 ? "ok" : "info");
  }
  function redraw(animateNew = -1) {
    drawBand(); drawHead();
    setSummary(drawEvents(animateNew));
    if (activeIdx >= 0) showDetail(activeIdx);
  }

  // ── Play ──
  let lastT = 0, lastArrived = -1;
  function frame(t) {
    if (!playing) return;
    const dt = lastT ? t - lastT : 16; lastT = t;
    clock = Math.min(span, clock + dt * (span / 9000));
    const arrivedNow = events.filter((e) => e.min <= clock).length - 1;
    redraw(arrivedNow > lastArrived ? arrivedNow : -1);
    lastArrived = arrivedNow;
    if (clock >= span) { playing = false; play.setIcon("replay", "Replay"); return; }
    raf = requestAnimationFrame(frame);
  }
  const play = iconButton("play", "Play the night", () => {
    if (playing) { playing = false; cancelAnimationFrame(raf); play.setIcon("play", "Play the night"); return; }
    if (clock >= span) { clock = 0; lastArrived = -1; }
    if (reducedMotion()) { clock = span; redraw(); play.setIcon("replay", "Replay"); return; }
    playing = true; lastT = 0; play.setIcon("pause", "Pause");
    raf = requestAnimationFrame(frame);
  });
  head.append(play);

  body.classList.add("nf-body");
  body.append(controls, el("div", { class: "nf-stage" }, svg, legend), tallies, detail, summary.node);
  redraw();
});
