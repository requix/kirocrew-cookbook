// One turn from your app.
// A sequence diagram of one Crew API turn sent by a local app: three lanes (your app,
// Kiro Crew, the owner), time running down. Solid arrows are HTTP calls and their
// answers; dashed arrows are events on the conversation's stream, numbered by seq.
// Chips pick a scenario; Play sends the steps one by one; click a step for its fields
// and the call behind it. The verdict says how the turn ended.
import { mount, el, chips, iconButton, verdict, reducedMotion } from "./widget-base.js";

const SVG = "http://www.w3.org/2000/svg";
const W = 720, TOP = 54, ROW = 34;
const LANE_X = { app: 80, crew: 370, owner: 660 };
const CONV = "conv_7d1e", RESP = "resp_c93a";
const svgEl = (tag, attrs = {}) => {
  const n = document.createElementNS(SVG, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  return n;
};
const svgText = (cls, x, y, text, anchor = "middle") => {
  const t = svgEl("text", { class: cls, x, y, "text-anchor": anchor });
  t.textContent = text;
  return t;
};

mount("turn-timeline", ({ head, body, data }) => {
  const reqs = data.requests;
  const laneLabel = Object.fromEntries(data.lanes.map((l) => [l.id, l.label]));
  let scenario = data.scenarios[0], activeIdx = -1, timers = [], playing = false, rows = [];

  // Number the events of a scenario as the event log does: seq from 1.
  const withSeq = (sc) => { let n = 0; return sc.steps.map((s, i) => ({ ...s, i, seq: s.kind === "event" ? ++n : null })); };

  // ── Controls ──
  const scenarioChips = chips(data.scenarios.map((s) => ({ value: s.id, label: s.label })), {
    value: scenario.id, label: "Scenario",
    onchange: (v) => { stop(); scenario = data.scenarios.find((s) => s.id === v); closeDetail(); draw(); },
  });
  const desc = el("p", { class: "tt-desc" });
  const controls = el("div", { class: "tt-controls" },
    el("p", { class: "kw-label" }, "Scenario"), scenarioChips, desc);

  // ── Stats ──
  const statEvents = el("span", { class: "tt-stat-value" }), statCalls = el("span", { class: "tt-stat-value" });
  const statResult = el("code", { class: "tt-stat-value tt-stat-result" });
  const stats = el("div", { class: "tt-stats" },
    el("div", { class: "tt-stat" }, statEvents, el("span", { class: "tt-stat-label" }, "events on the stream")),
    el("div", { class: "tt-stat" }, statCalls, el("span", { class: "tt-stat-label" }, "calls your app made")),
    el("div", { class: "tt-stat" }, statResult, el("span", { class: "tt-stat-label" }, "turn.completed result")));

  // ── Diagram ──
  const svg = svgEl("svg", { class: "tt-svg", role: "group" });
  const legend = el("div", { class: "tt-legend", "aria-hidden": "true" },
    el("span", { class: "tt-key tt-key--call" }, "HTTP call or answer"),
    el("span", { class: "tt-key tt-key--event" }, "Event on the stream"),
    el("span", { class: "tt-key tt-key--held" }, "Written, not delivered"),
    el("span", { class: "tt-key tt-key--stream" }, "App's stream open"));

  // ── Detail ──
  const detail = el("div", { class: "tt-detail", hidden: true, "aria-live": "polite" });
  const hint = el("p", { class: "tt-hint" }, "Click a step for its fields and the call behind it.");
  const field = (k, v) => el("div", { class: "tt-field" }, el("dt", {}, k), el("dd", {}, el("code", {}, v)));

  function showDetail(i) {
    activeIdx = i;
    const steps = withSeq(scenario);
    const s = steps[i];
    rows.forEach((r, j) => r.g.classList.toggle("is-active", j === i));
    let headBits, lines = [];
    if (s.kind === "request" || s.kind === "reply") {
      const r = reqs[s.request];
      const who = s.kind === "reply" ? laneLabel.crew : laneLabel[r.by];
      headBits = [el("span", { class: `tt-badge tt-badge--${s.kind === "reply" ? "crew" : r.by}` }, s.kind === "reply" ? "Answer" : who),
        el("code", {}, `${r.method} ${r.path}`)];
      if (s.kind === "reply") {
        lines.push(el("p", { class: "tt-detail-main-text" }, s.text));
        lines.push(el("p", { class: "tt-detail-note" }, `The answer to ${r.show}, which stayed open while the turn ran.`));
      } else {
        const dl = el("dl", { class: "tt-fields" }, field("Sent as", r.show));
        if (r.header) dl.append(field("Header", r.header));
        if (r.body) dl.append(field("Body", r.body));
        dl.append(field("Needs", r.scope));
        lines.push(dl, el("p", { class: "tt-detail-main-text" }, r.answer));
      }
    } else if (s.kind === "closed") {
      headBits = [el("span", { class: "tt-badge tt-badge--crew" }, laneLabel.crew), el("code", {}, "event stream closed")];
      lines.push(el("p", { class: "tt-detail-main-text" }, s.text));
    } else {
      const e = data.events[s.event], r = reqs[s.cause];
      headBits = [el("span", { class: "tt-badge tt-badge--event" }, "Event"), el("code", {}, s.event)];
      lines.push(el("p", { class: "tt-detail-main-text" }, e.means));
      const dl = el("dl", { class: "tt-fields" },
        field("seq", String(s.seq)), field("type", s.event), field("conversation", CONV), field("response", RESP));
      if (e.fields.length === 0) dl.append(field("data", "{}"));
      for (const k of e.fields) if (s.data[k] != null) dl.append(field(`data.${k}`, s.data[k]));
      lines.push(dl);
      if (s.note) lines.push(el("p", { class: "tt-detail-note" }, s.note));
      lines.push(el("p", { class: "tt-detail-cause" }, "Caused by ", el("code", {}, r.show),
        ` (${laneLabel[r.by].toLowerCase() === "owner" ? "the owner" : "your app"}).`));
      if (s.held) lines.push(el("p", { class: "tt-detail-note tt-detail-note--held" },
        "Written while the app's stream was closed. After the owner resumes the grant, reconnect with Last-Event-ID to read it."));
    }
    detail.replaceChildren(
      el("div", { class: "tt-detail-main" }, el("p", { class: "tt-detail-head" }, ...headBits), ...lines),
      el("button", { type: "button", class: "tt-close", onclick: closeDetail }, "Close"));
    detail.hidden = false;
    hint.hidden = true;
  }
  function closeDetail() { activeIdx = -1; detail.hidden = true; hint.hidden = false; rows.forEach((r) => r.g.classList.remove("is-active")); }

  const summary = verdict();

  // ── Drawing ──
  function arrow(x1, x2, y, cls) {
    const dir = x2 > x1 ? 1 : -1;
    const tip = x2 - dir * 2;
    const g = svgEl("g", { class: cls });
    const line = svgEl("line", { class: "tt-line", x1, x2: tip - dir * 6, y1: y, y2: y });
    const head = svgEl("path", { class: "tt-head", d: `M${tip},${y}L${tip - dir * 8},${y - 4.5}L${tip - dir * 8},${y + 4.5}Z` });
    g.append(line, head);
    return { g, line };
  }

  function draw() {
    const steps = withSeq(scenario);
    const H = TOP + steps.length * ROW + 14;
    const rowY = (i) => TOP + i * ROW + ROW / 2 + 4;
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    svg.setAttribute("aria-label", `${scenario.label}: the steps of one turn, from top to bottom`);
    svg.replaceChildren();

    // Lanes.
    for (const l of data.lanes) {
      const x = LANE_X[l.id];
      const t = svgEl("title"); t.textContent = l.hint;
      const g = svgEl("g", { class: `tt-lane tt-lane--${l.id}` });
      g.append(t, svgText("tt-lane-label", x, 18, l.label), svgText("tt-lane-hint", x, 32, l.hint),
        svgEl("line", { class: "tt-lifeline", x1: x, x2: x, y1: 42, y2: H - 6 }));
      svg.append(g);
    }

    // The app's open event stream: a bar on its lifeline.
    const openAt = steps.findIndex((s) => s.kind === "request" && s.request === "open_stream");
    const closedAt = steps.findIndex((s) => s.kind === "closed");
    if (openAt >= 0) {
      const y1 = rowY(openAt), y2 = closedAt >= 0 ? rowY(closedAt) : H - 8;
      svg.append(svgEl("rect", { class: "tt-stream", x: LANE_X.app - 4, y: y1, width: 8, height: Math.max(0, y2 - y1) }));
    }

    const gRows = svgEl("g");
    svg.append(gRows);
    rows = steps.map((s) => {
      const y = rowY(s.i);
      const g = svgEl("g", { class: `tt-row tt-row--${s.kind}${s.held ? " is-held" : ""}`, tabindex: "0", role: "button" });
      const hit = svgEl("rect", { class: "tt-row-hit", x: 4, y: y - ROW / 2 - 4, width: W - 8, height: ROW });
      g.append(hit);
      let from, to, label, cls, aria;
      if (s.kind === "request") {
        const r = reqs[s.request];
        from = LANE_X[r.by]; to = LANE_X.crew; label = r.show; cls = `tt-arrow tt-arrow--${r.by}`;
        aria = `${laneLabel[r.by]} sends ${r.show}`;
      } else if (s.kind === "reply") {
        const r = reqs[s.request];
        from = LANE_X.crew; to = LANE_X[r.by]; label = s.text.replace(/\.$/, ""); cls = "tt-arrow tt-arrow--reply";
        aria = `Kiro Crew answers ${r.show}: ${s.text}`;
      } else if (s.kind === "event") {
        from = LANE_X.crew; to = s.held ? LANE_X.app + 26 : LANE_X.app + 6; label = s.event;
        cls = `tt-arrow ${s.held ? "tt-arrow--held" : "tt-arrow--event"}`;
        aria = `Event ${s.seq}, ${s.event}${s.held ? ", written while the stream is closed" : ""}`;
      }
      let packet = null;
      if (s.kind === "closed") {
        const x = LANE_X.app;
        g.append(svgEl("path", { class: "tt-cross", d: `M${x - 6},${y - 6}L${x + 6},${y + 6}M${x + 6},${y - 6}L${x - 6},${y + 6}` }),
          svgText("tt-closed-label", x + 16, y + 4, "Stream closed, no frame", "start"));
        aria = "The app's event stream closes";
      } else {
        const a = arrow(from, to, y, cls);
        g.append(a.g, svgText("tt-arrow-label", (LANE_X.crew + (from === LANE_X.crew ? (s.kind === "event" ? LANE_X.app : to) : from)) / 2, y - 6, label));
        if (s.kind === "event") {
          const bx = LANE_X.crew + 18;
          g.append(svgEl("rect", { class: "tt-seq-box", x: bx, y: y + 3, width: 26, height: 13, rx: 2 }),
            svgText("tt-seq", bx + 13, y + 13, `#${s.seq}`));
        }
        packet = svgEl("circle", { class: "tt-packet", r: 4, cx: 0, cy: 0 });
        packet.style.transform = `translate(${to}px, ${y}px)`;
        g.append(packet);
        Object.assign(g.dataset, { from, to });
      }
      g.setAttribute("aria-label", aria);
      g.addEventListener("click", () => showDetail(s.i));
      g.addEventListener("keydown", (ev) => { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); showDetail(s.i); } });
      gRows.append(g);
      return { g, packet, y, from: Number(from), to: Number(to) };
    });

    // Stats and verdict.
    const evs = steps.filter((s) => s.kind === "event");
    statEvents.textContent = String(evs.length);
    statCalls.textContent = String(steps.filter((s) => s.kind === "request" && reqs[s.request].by === "app").length);
    statResult.textContent = evs[evs.length - 1].data.result;
    statResult.dataset.result = evs[evs.length - 1].data.result;
    desc.textContent = scenario.desc;
    summary.set(scenario.verdict, scenario.tone);
    if (activeIdx >= 0) showDetail(activeIdx);
  }

  // ── Play: the steps go out one by one ──
  const STEP_MS = 620;
  function stop() {
    timers.forEach(clearTimeout); timers = [];
    playing = false;
    play.setIcon("play", "Play the turn");
    rows.forEach((r) => { r.g.classList.remove("is-hidden", "is-now"); if (r.packet) { r.packet.style.transition = "none"; r.packet.style.transform = `translate(${r.to}px, ${r.y}px)`; } });
  }
  const play = iconButton("play", "Play the turn", () => {
    if (playing) { stop(); return; }
    stop();
    if (reducedMotion()) return;
    playing = true;
    play.setIcon("pause", "Stop and show every step");
    rows.forEach((r) => {
      r.g.classList.add("is-hidden");
      if (r.packet) { r.packet.style.transition = "none"; r.packet.style.transform = `translate(${r.from}px, ${r.y}px)`; }
    });
    svg.getBoundingClientRect();
    rows.forEach((r, i) => timers.push(setTimeout(() => {
      rows.forEach((x) => x.g.classList.remove("is-now"));
      r.g.classList.remove("is-hidden");
      r.g.classList.add("is-now");
      if (r.packet) { r.packet.style.transition = ""; r.packet.style.transform = `translate(${r.to}px, ${r.y}px)`; }
    }, 150 + i * STEP_MS)));
    timers.push(setTimeout(() => { stop(); summary.set(scenario.verdict, scenario.tone); }, 150 + rows.length * STEP_MS + 400));
  });
  head.append(play);

  body.classList.add("tt-body");
  body.append(controls, stats, el("div", { class: "tt-stage" }, svg, legend), hint, detail, summary.node);
  draw();
});
