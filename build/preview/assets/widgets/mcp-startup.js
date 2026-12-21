// Where does start-up stop?
// One MCP server walks Kiro Crew's start-up checks left to right, in the order
// mcp_discovery_probe.probe_server runs them, and stops at the first one that fails. A remote
// server skips the checks only a local program has. Chips pick an example; Play sends the
// token along the path; the panel below shows what the dashboard or chat says at the stop,
// with the fix. Slow start adds a timing bar for the chat start budget and the queue.
import { mount, el, chips, iconButton, verdict, reducedMotion } from "./widget-base.js";

const SVG = "http://www.w3.org/2000/svg";
const W = 720, H = 132, X0 = 56, STEP = 108, Y = 52, END_X = 676;
const LOCAL_ONLY = new Set(["secrets", "program", "process"]);
const svgEl = (tag, attrs = {}) => {
  const n = document.createElementNS(SVG, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  return n;
};

// Same rule as widgets/mcp_startup.py path_of().
function pathOf(c, stages) {
  let reached = false;
  return stages.map((s) => {
    if (c.remote && LOCAL_ONLY.has(s.id)) return "off";
    if (reached) return "beyond";
    if (s.id === c.stop) { reached = true; return "stop"; }
    return "passed";
  });
}

mount("mcp-startup", ({ head, body, data }) => {
  const stages = data.stages;
  const nodeX = (i) => X0 + i * STEP;
  const caseById = Object.fromEntries(data.cases.map((c) => [c.id, c]));
  let current = data.cases[0].id, openStage = -1, timers = [];

  // ── Controls ──
  const caseChips = chips(data.cases.map((c) => ({ value: c.id, label: c.label })), {
    value: current, label: "Example server", onchange: (v) => { current = v; stopPlay(); render(false); },
  });
  const serverName = el("code", { class: "ms-server-name" });
  const serverLaunch = el("code", { class: "ms-server-launch" });
  const serverKind = el("span", { class: "ms-kind" });
  const serverCard = el("div", { class: "ms-server" },
    el("span", { class: "ms-server-k" }, "Server"), serverName, serverKind, serverLaunch);

  // ── Path ──
  const svg = svgEl("svg", { class: "ms-svg", viewBox: `0 0 ${W} ${H}`, role: "group", "aria-label": "Start-up checks, in order" });
  const track = svgEl("line", { class: "ms-track", x1: nodeX(0), x2: END_X, y1: Y, y2: Y });
  const trail = svgEl("line", { class: "ms-trail", x1: nodeX(0), x2: END_X, y1: Y, y2: Y });
  const span = END_X - nodeX(0);
  trail.style.strokeDasharray = `${span} ${span}`;
  trail.style.strokeDashoffset = String(span);
  svg.append(track, trail);

  const nodes = stages.map((s, i) => {
    const x = nodeX(i);
    const g = svgEl("g", { class: "ms-node", tabindex: "0", role: "button" });
    const ring = svgEl("circle", { class: "ms-ring", cx: x, cy: Y, r: 15 });
    const num = svgEl("text", { class: "ms-num", x, y: Y + 4, "text-anchor": "middle" }); num.textContent = String(i + 1);
    const lab = svgEl("text", { class: "ms-label", x, y: Y + 36, "text-anchor": "middle" }); lab.textContent = s.label;
    const hint = svgEl("text", { class: "ms-hint", x, y: Y + 51, "text-anchor": "middle" }); hint.textContent = s.hint;
    const off = svgEl("text", { class: "ms-off", x, y: Y - 24, "text-anchor": "middle" }); off.textContent = "not used";
    g.append(ring, num, lab, hint, off);
    g.addEventListener("click", () => showStage(i));
    g.addEventListener("keydown", (ev) => { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); showStage(i); } });
    svg.append(g);
    return g;
  });
  const endG = svgEl("g", { class: "ms-end" });
  const endBox = svgEl("rect", { class: "ms-end-box", x: END_X - 30, y: Y - 13, width: 60, height: 26, rx: 13 });
  const endText = svgEl("text", { class: "ms-end-text", x: END_X, y: Y + 4, "text-anchor": "middle" }); endText.textContent = data.ready;
  endG.append(endBox, endText);
  svg.append(endG);

  const token = svgEl("g", { class: "ms-token" });
  const tokenDot = svgEl("circle", { class: "ms-token-dot", r: 8 });
  const tokenGlyph = svgEl("path", { class: "ms-token-glyph" });
  token.append(tokenDot, tokenGlyph);
  svg.append(token);

  const legend = el("div", { class: "ms-legend", "aria-hidden": "true" },
    el("span", { class: "ms-key ms-key--passed" }, "Passed"),
    el("span", { class: "ms-key ms-key--fail" }, "Failed here"),
    el("span", { class: "ms-key ms-key--wait" }, "Waiting here"),
    el("span", { class: "ms-key ms-key--off" }, "Not used by a remote server"));

  // ── Stage detail ──
  const stageDetail = el("div", { class: "ms-stage-detail", hidden: true, "aria-live": "polite" });
  function showStage(i) {
    openStage = i;
    const s = stages[i], c = caseById[current], st = pathOf(c, stages)[i];
    const now = { passed: "passed", stop: c.outcome === "wait" ? "is where it waits" : "is where it fails", off: "is not used: it is a remote server", beyond: "was never reached" }[st];
    nodes.forEach((n, j) => n.classList.toggle("is-open", j === i));
    stageDetail.replaceChildren(
      el("p", { class: "ms-sd-head" }, el("span", { class: "ms-sd-num" }, String(i + 1)), s.label),
      el("p", { class: "ms-sd-text" }, s.checks),
      el("p", { class: "ms-sd-fails" }, el("span", { class: "ms-sd-k" }, "When it fails: "), s.fails),
      el("p", { class: "ms-sd-now" }, `For ${c.server}, this check ${now}.`),
      el("button", { type: "button", class: "ms-close", onclick: closeStage }, "Close"));
    stageDetail.hidden = false;
  }
  function closeStage() { openStage = -1; stageDetail.hidden = true; nodes.forEach((n) => n.classList.remove("is-open")); }

  // ── Result panel ──
  const badge = el("span", { class: "ms-badge" });
  const where = el("span", { class: "ms-where" });
  const message = el("pre", { class: "ms-message" });
  const hint = el("p", { class: "ms-hint-line" });
  const also = el("div", { class: "ms-also" });
  const timing = el("div", { class: "ms-timing" });
  const fix = el("ol", { class: "ms-fix" });
  const quarantine = el("p", { class: "ms-quarantine" });
  const result = el("div", { class: "ms-result", "aria-live": "polite" },
    el("div", { class: "ms-result-head" }, badge, where),
    message, hint, also, timing,
    el("p", { class: "kw-label ms-fix-label" }, "Fix"), fix, quarantine);

  const summary = verdict();

  // ── Timing bar (slow start) ──
  function drawTiming(t) {
    const total = t.budget + t.extra;
    const pct = (v) => `${(100 * v) / total}%`;
    const dots = Array.from({ length: t.queued }, (_, k) =>
      el("span", { class: `ms-q${k + 1 < t.position ? " is-ahead" : k + 1 === t.position ? " is-me" : ""}` }));
    timing.replaceChildren(
      el("p", { class: "kw-label" }, "Chat start budget"),
      el("div", { class: "ms-bar", role: "img", "aria-label": `Budget ${t.budget}s, extended while the queue moved, gave up at ${t.stopped}s of at most ${total}s` },
        el("span", { class: "ms-bar-budget", style: `width:${pct(t.budget)}` }),
        el("span", { class: "ms-bar-extra", style: `left:${pct(t.budget)};width:${pct(t.extra)}` }),
        el("span", { class: "ms-bar-used", style: `width:${pct(t.stopped)}` }),
        el("span", { class: "ms-bar-stop", style: `left:${pct(t.stopped)}` })),
      el("div", { class: "ms-bar-scale" },
        el("span", { style: `left:0` }, "0s"),
        el("span", { style: `left:${pct(t.budget)}` }, `${t.budget}s budget`),
        el("span", { style: `left:${pct(t.stopped)}` }, `gave up at ${t.stopped}s`),
        el("span", { style: `left:100%` }, `${total}s at most`)),
      el("div", { class: "ms-queue" },
        el("span", { class: "ms-queue-k" }, `Start queue: position ${t.position} of ${t.queued}`),
        el("span", { class: "ms-queue-dots", "aria-hidden": "true" }, ...dots)));
  }

  // ── Drawing ──
  const GLYPH = { ok: "M-3.5,0.5L-1,3L3.5,-2.5", fail: "M-3,-3L3,3M3,-3L-3,3", wait: "M-3,0h0.01M0,0h0.01M3,0h0.01" };
  function tokenAt(x, glyph) {
    token.style.transform = `translate(${x}px, ${Y}px)`;
    trail.style.strokeDashoffset = String(span - (x - nodeX(0)));
    tokenGlyph.setAttribute("d", glyph ? GLYPH[glyph] : "");
  }
  function stopIndex(c) { return c.stop ? stages.findIndex((s) => s.id === c.stop) : stages.length; }
  function paintNodes(c, upto) {
    const states = pathOf(c, stages);
    nodes.forEach((n, i) => {
      const st = states[i], shown = i <= upto;
      n.classList.toggle("is-off", st === "off");
      n.classList.toggle("is-passed", shown && st === "passed");
      n.classList.toggle("is-fail", shown && st === "stop" && c.outcome === "fail");
      n.classList.toggle("is-wait", shown && st === "stop" && c.outcome === "wait");
      n.classList.toggle("is-beyond", st === "beyond" || (!shown && st !== "off"));
      n.setAttribute("aria-label", `${i + 1}. ${stages[i].label}: ${shown || st === "off" ? { passed: "passed", stop: c.outcome === "wait" ? "waits here" : "fails here", off: "not used", beyond: "not reached" }[st] : "not reached yet"}`);
    });
    endG.classList.toggle("is-on", c.outcome === "ok" && upto >= stages.length);
    svg.dataset.tone = c.outcome;
  }
  function paintResult(c) {
    serverName.textContent = c.server;
    serverLaunch.textContent = c.launch;
    serverKind.textContent = c.remote ? "Remote (HTTP)" : "Local program";
    badge.textContent = c.badge;
    badge.className = `ms-badge ms-badge--${c.badge_tone || c.outcome}`;
    where.textContent = c.where;
    message.textContent = c.message;
    hint.hidden = !c.hint;
    hint.replaceChildren(...(c.hint ? [el("span", { class: "ms-hint-k" }, "Hint on the row: "), c.hint] : []));
    also.replaceChildren(...c.also.map((a) => el("div", { class: "ms-also-item" }, el("p", { class: "ms-also-k" }, a.label), el("p", { class: "ms-also-t" }, a.text))));
    also.hidden = !c.also.length;
    timing.hidden = !c.timing;
    if (c.timing) drawTiming(c.timing);
    fix.replaceChildren(...c.fix.map((f, i) => el("li", {}, el("span", { class: "ms-fix-n", "aria-hidden": "true" }, String(i + 1)), el("span", { class: "ms-fix-text" }, f))));
    quarantine.hidden = c.outcome === "ok";
    quarantine.textContent = c.outcome === "ok" ? "" : c.quarantine ? data.quarantine.counted : data.quarantine.not_counted;
    summary.set(c.verdict, c.outcome === "ok" ? "ok" : c.outcome === "fail" ? "stop" : "info");
  }
  function render() {
    const c = caseById[current], si = stopIndex(c);
    paintNodes(c, si);
    tokenAt(si >= stages.length ? END_X : nodeX(si), c.outcome);
    result.classList.remove("is-pending");
    paintResult(c);
    if (openStage >= 0) showStage(openStage);
  }

  // ── Play: the token walks the checks ──
  function stopPlay() { timers.forEach(clearTimeout); timers = []; play.classList.remove("is-playing"); }
  const play = iconButton("play", "Send the server along its checks", () => {
    stopPlay();
    if (reducedMotion()) { render(); return; }
    const c = caseById[current], si = stopIndex(c), states = pathOf(c, stages);
    paintResult(c);
    result.classList.add("is-pending");
    paintNodes(c, -1);
    token.classList.add("no-anim");
    tokenAt(nodeX(0) - 40, null);
    svg.getBoundingClientRect();
    token.classList.remove("no-anim");
    play.classList.add("is-playing");
    const walk = [];
    for (let i = 0; i < stages.length && i <= si; i++) if (states[i] !== "off") walk.push(i);
    if (si >= stages.length) walk.push(stages.length);
    walk.forEach((i, k) => timers.push(setTimeout(() => {
      const last = k === walk.length - 1;
      tokenAt(i >= stages.length ? END_X : nodeX(i), last ? c.outcome : null);
      paintNodes(c, last ? si : i);
    }, 150 + k * 520)));
    timers.push(setTimeout(() => { result.classList.remove("is-pending"); play.classList.remove("is-playing"); }, 150 + walk.length * 520 + 200));
  });
  head.append(play);

  body.classList.add("ms-body");
  body.append(
    el("div", { class: "ms-control" }, el("p", { class: "kw-label" }, "Example server"), caseChips),
    serverCard,
    el("div", { class: "ms-stage" }, svg, legend),
    stageDetail, result, summary.node);
  render();
});
