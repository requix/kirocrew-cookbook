// Memory lab: one dot per memory over a dim round per topic, with three tabs.
//   Recall  pick a moment, press Play, watch memories light up in the order recall returns them.
//   Search  type a query, switch Words or Meaning, see which dots match.
//   Copy    drag a box (or click dots), pick a Bot, copy, then Undo.
// Clicking a memory in Recall or Search opens its detail strip under the graph.
import { mount, el, chips, iconButton, verdict, reducedMotion } from "./widget-base.js";

const SVG = "http://www.w3.org/2000/svg";
const W = 600, H = 360;
const svgEl = (tag, attrs = {}) => {
  const n = document.createElementNS(SVG, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  return n;
};
const fmtDate = (iso) => new Date(iso + "T12:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const words = (s) => s.toLowerCase().split(/[^a-z0-9_.]+/).filter(Boolean);

mount("memory-graph", ({ root, head, body, data }) => {
  const byId = new Map(data.memories.map((m) => [m.id, m]));
  const topicOf = new Map(data.topics.map((t) => [t.id, t]));
  let tab = "recall";

  // Layout: topic centres on an ellipse, memories in a sunflower inside each round.
  const n = data.topics.length;
  const centres = data.topics.map((t, i) => {
    const a = (-3 * Math.PI) / 4 + (i * 2 * Math.PI) / n;
    return { x: W / 2 + 190 * Math.cos(a), y: H / 2 + 105 * Math.sin(a) };
  });
  const pos = new Map();
  data.topics.forEach((t, i) => {
    data.memories.filter((m) => m.topic === t.id).forEach((m, k) => {
      const r = 19 * Math.sqrt(k + 0.6);
      const a = k * 2.39996 + i;
      pos.set(m.id, { x: centres[i].x + r * Math.cos(a), y: centres[i].y + 8 + r * Math.sin(a) });
    });
  });
  const CORE = { x: W / 2, y: H / 2 };

  // ── Graph ──
  const svg = svgEl("svg", { class: "mg-svg", viewBox: `0 0 ${W} ${H}`, role: "group", "aria-label": "Memory graph, example data" });
  const gRounds = svgEl("g"), gLinks = svgEl("g", { class: "mg-links" }), gDots = svgEl("g"), gOverlay = svgEl("g");
  svg.append(gRounds, gLinks, gDots, gOverlay);

  data.topics.forEach((t, i) => {
    const c = centres[i];
    gRounds.append(svgEl("circle", { class: "mg-round", cx: c.x, cy: c.y + 8, r: 62 }));
    const label = svgEl("text", { class: "mg-round-label", x: c.x, y: c.y - 62, "text-anchor": "middle" });
    label.textContent = t.label;
    gRounds.append(label);
  });

  const core = svgEl("g", { class: "mg-core", transform: `translate(${CORE.x} ${CORE.y})` });
  core.append(svgEl("rect", { x: -7, y: -7, width: 14, height: 14, transform: "rotate(45)" }));
  gOverlay.append(core);

  const dotNodes = new Map();
  for (const m of data.memories) {
    const p = pos.get(m.id);
    const g = svgEl("g", {
      class: `mg-dot mg-dot--${m.type}` + (m.strength ? ` mg-dot--${m.strength}` : ""),
      transform: `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`,
      tabindex: "0", role: "button", "data-id": m.id,
      "aria-label": `${data.types[m.type]}: ${m.text}`,
    });
    g.append(svgEl("circle", { class: "mg-dot-ring", r: 13 }), svgEl("circle", { class: "mg-dot-core", r: 7 }));
    const rank = svgEl("text", { class: "mg-dot-rank", y: -12, "text-anchor": "middle" });
    g.append(rank);
    g.addEventListener("click", (e) => { e.stopPropagation(); onDot(m.id); });
    g.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onDot(m.id); } });
    gDots.append(g);
    dotNodes.set(m.id, { g, rank });
  }

  const marquee = svgEl("rect", { class: "mg-marquee", visibility: "hidden" });
  gOverlay.append(marquee);

  const legend = el("div", { class: "mg-legend", "aria-hidden": "true" },
    ...Object.entries(data.types).map(([k, v]) => el("span", { class: `mg-key mg-key--${k}` }, v)),
    el("span", { class: "mg-key mg-key--faded" }, `${data.strengths.faded} experience`));
  const stage = el("div", { class: "mg-stage" }, svg, legend, el("p", { class: "mg-caption" }, data.caption));

  // ── Detail strip ──
  const detail = el("div", { class: "mg-detail", hidden: true, "aria-live": "polite" });
  function showDetail(id) {
    const m = byId.get(id);
    dotNodes.forEach(({ g }, k) => g.classList.toggle("is-active", k === id));
    detail.replaceChildren();
    const meta = el("dl", { class: "mg-meta" },
      el("dt", {}, "Topic"), el("dd", {}, topicOf.get(m.topic).label),
      el("dt", {}, "Recorded"), el("dd", {}, fmtDate(m.date)),
      el("dt", {}, "Recalled"), el("dd", {}, `${m.recalls} time${m.recalls === 1 ? "" : "s"}` + (m.last_recalled ? `, last on ${fmtDate(m.last_recalled)}` : "")));
    detail.append(el("div", { class: "mg-detail-main" },
      el("p", { class: "mg-detail-head" }, el("span", { class: `mg-badge mg-badge--${m.type}` }, data.types[m.type]), el("code", { class: "mg-key-id" }, m.id)),
      el("p", { class: "mg-detail-text" }, m.text), meta));
    if (m.strength) detail.append(fadeCurve(m));
    detail.append(el("button", { type: "button", class: "mg-close", "aria-label": "Close details", onclick: closeDetail }, "Close"));
    detail.hidden = false;
  }
  function closeDetail() {
    detail.hidden = true;
    dotNodes.forEach(({ g }) => g.classList.remove("is-active"));
  }

  // A small fade curve: strength falls with age; the marker sits where this memory is today.
  function fadeCurve(m) {
    const age = (Date.parse(data.today) - Date.parse(m.date)) / 864e5;
    const w = 180, h = 56, span = 180;
    const x = Math.min(w - 6, 6 + (age / span) * (w - 12));
    const yAt = (px) => 8 + (h - 16) * (1 - Math.exp(-(px - 6) / 50));
    let d = "M6 8";
    for (let px = 8; px <= w - 6; px += 4) d += ` L${px} ${yAt(px).toFixed(1)}`;
    const s = svgEl("svg", { class: "mg-fade", viewBox: `0 0 ${w} ${h}`, "aria-hidden": "true" });
    s.append(svgEl("path", { class: "mg-fade-line", d }), svgEl("circle", { class: `mg-fade-dot mg-fade-dot--${m.strength}`, cx: x, cy: yAt(x), r: 4 }));
    return el("div", { class: "mg-strength" },
      el("span", { class: `mg-chip-strength mg-chip-strength--${m.strength}` }, data.strengths[m.strength]),
      s, el("span", { class: "mg-fade-note" }, `${Math.round(age)} days old. Newer memories on the same subject outrank it as it fades.`));
  }

  // ── Shared dot state ──
  function resetDots() {
    dotNodes.forEach(({ g, rank }) => { g.classList.remove("is-lit", "is-dim", "is-match", "is-selected"); rank.textContent = ""; });
    gLinks.replaceChildren();
    core.classList.remove("is-on");
  }
  const dimAllBut = (ids) => dotNodes.forEach(({ g }, k) => g.classList.toggle("is-dim", !ids.has(k)));
  const hitItem = (m, extra) => el("li", { class: `mg-hit mg-hit--${m.type}` + (m.strength === "faded" ? " is-faded" : ""), tabindex: "0",
    onclick: () => showDetail(m.id), onkeydown: (e) => { if (e.key === "Enter") showDetail(m.id); } },
    el("span", { class: "mg-hit-text" }, m.text), extra);

  // ════════════ RECALL ════════════
  const recall = el("div", { class: "mg-panel" });
  let scenario = data.scenarios[0], timer = null, step = 0, playing = false;
  const queryLine = el("p", { class: "mg-query" });
  const hitList = el("ol", { class: "mg-hits" });
  const recallNote = verdict();
  const scenarioChips = chips(data.scenarios.map((s) => ({ value: s.id, label: s.label })), {
    value: scenario.id, label: "Moment to recall for",
    onchange: (v) => { scenario = data.scenarios.find((s) => s.id === v); startRecall(); },
  });
  recall.append(el("p", { class: "kw-label" }, "Pick a moment"), scenarioChips, queryLine, hitList, recallNote.node);

  function renderQuery() {
    queryLine.replaceChildren(
      el("span", { class: "mg-mode" }, scenario.mode === "start" ? "session start" : `mode: ${scenario.mode}`),
      el("code", {}, scenario.query));
  }
  function lightHit(i) {
    const id = scenario.hits[i], m = byId.get(id), p = pos.get(id), { g, rank } = dotNodes.get(id);
    gLinks.append(svgEl("line", { class: "mg-link", x1: CORE.x, y1: CORE.y, x2: p.x.toFixed(1), y2: p.y.toFixed(1) }));
    g.classList.add("is-lit"); g.classList.remove("is-dim");
    rank.textContent = String(i + 1);
    hitList.append(hitItem(m, el("code", { class: "mg-hit-id" }, id)));
  }
  function stop() { clearInterval(timer); timer = null; playing = false; }
  function finish() { stop(); recallNote.set(scenario.note, "info"); play.setIcon("replay", "Replay"); }
  function tick() { if (step >= scenario.hits.length) return finish(); lightHit(step++); }
  function run() { playing = true; play.setIcon("pause", "Pause"); timer = setInterval(tick, 650); }
  function startRecall() {
    stop(); resetDots(); closeDetail();
    hitList.replaceChildren(); recallNote.set("Reading memories...", "info");
    renderQuery(); step = 0;
    dimAllBut(new Set());
    core.classList.add("is-on");
    if (reducedMotion()) { while (step < scenario.hits.length) lightHit(step++); return finish(); }
    run();
  }
  const play = iconButton("play", "Play", () => {
    if (playing) { stop(); play.setIcon("play", "Play"); return; }
    if (step === 0 || step >= scenario.hits.length) return startRecall();
    run();
  });

  // ════════════ SEARCH ════════════
  const search = el("div", { class: "mg-panel" });
  let searchMode = "words", query = "";
  const input = el("input", { type: "search", class: "mg-input", placeholder: data.search.placeholder, "aria-label": "Search memories",
    oninput: (e) => { query = e.target.value; runSearch(); } });
  const searchHint = el("p", { class: "mg-hint" });
  const searchList = el("ul", { class: "mg-hits" });
  const searchCount = verdict();
  search.append(input,
    chips([{ value: "words", label: "Words" }, { value: "meaning", label: "Meaning" }], { value: "words", label: "Search by", onchange: (v) => { searchMode = v; runSearch(); } }),
    searchHint, searchCount.node, searchList);

  function matches(m, q) {
    const qs = words(q);
    if (!qs.length) return false;
    const text = words(m.text);
    if (searchMode === "words") return qs.every((w) => text.some((t) => t.startsWith(w)));
    const pool = [...text, ...m.tags, topicOf.get(m.topic).label.toLowerCase()];
    return qs.some((w) => pool.some((t) => t.startsWith(w) || (w.length > 3 && t.length > 3 && w.startsWith(t))));
  }
  function runSearch() {
    resetDots(); searchList.replaceChildren();
    searchHint.textContent = data.search[searchMode];
    if (!query.trim()) { searchCount.set(`${data.memories.length} memories. Type to search.`, "info"); return; }
    const hits = data.memories.filter((m) => matches(m, query));
    const ids = new Set(hits.map((m) => m.id));
    dimAllBut(ids);
    ids.forEach((id) => dotNodes.get(id).g.classList.add("is-match"));
    const label = searchMode === "words" ? "Words" : "Meaning";
    if (hits.length) searchCount.set(`${hits.length} match${hits.length === 1 ? "" : "es"} with ${label}.`, "ok");
    else searchCount.set(searchMode === "words" ? "No match with Words. Try Meaning." : "No match with Meaning.", "stop");
    hits.forEach((m) => searchList.append(hitItem(m)));
  }

  // ════════════ COPY ════════════
  const copy = el("div", { class: "mg-panel" });
  const selected = new Set();
  const store = new Map(data.copy.bots.map((b) => [b, new Set()]));
  let bot = data.copy.bots[0], lastCopy = null;
  const selInfo = el("p", { class: "mg-sel" });
  const selList = el("ul", { class: "mg-sel-list" });
  const copyBtn = el("button", { type: "button", class: "mg-btn", onclick: doCopy });
  const clearBtn = el("button", { type: "button", class: "mg-btn mg-btn--ghost", onclick: () => { selected.clear(); syncSel(); } }, "Clear");
  const copyNote = verdict();
  const undoBtn = el("button", { type: "button", class: "mg-btn mg-btn--ghost", hidden: true, onclick: undoCopy }, "Undo");
  const storeView = el("ul", { class: "mg-store" });
  copy.append(el("p", { class: "mg-hint" }, data.copy.hint), selInfo, selList,
    el("p", { class: "kw-label" }, "Copy to"),
    chips(data.copy.bots.map((b) => ({ value: b, label: b })), { value: bot, label: "Bot to copy to", onchange: (v) => { bot = v; syncSel(); } }),
    el("div", { class: "mg-actions" }, copyBtn, clearBtn),
    el("div", { class: "mg-copy-result" }, copyNote.node, undoBtn), storeView);
  copyNote.set("Copied memories land in the Bot's own memory.", "info");

  function syncSel() {
    dotNodes.forEach(({ g }, k) => { g.classList.toggle("is-selected", selected.has(k)); g.classList.toggle("is-dim", selected.size > 0 && !selected.has(k)); });
    selInfo.textContent = selected.size ? `${selected.size} selected` : "Nothing selected yet.";
    selList.replaceChildren(...[...selected].map((id) => el("li", {}, el("code", {}, id))));
    copyBtn.textContent = `Copy to ${bot}`;
    copyBtn.disabled = !selected.size;
    clearBtn.disabled = !selected.size;
    storeView.replaceChildren(...[...store].map(([b, s]) => el("li", { class: b === bot ? "is-target" : "" },
      el("span", {}, b), el("span", { class: "mg-store-count" }, `${s.size} memor${s.size === 1 ? "y" : "ies"} copied`))));
  }
  function doCopy() {
    const target = store.get(bot);
    const added = [...selected].filter((id) => !target.has(id));
    added.forEach((id) => target.add(id));
    lastCopy = added.length ? { bot, added } : null;
    copyNote.set(added.length ? `Copied ${added.length} memor${added.length === 1 ? "y" : "ies"} to ${bot}.` : `${bot} already has these memories.`, added.length ? "ok" : "info");
    undoBtn.hidden = !added.length;
    selected.clear(); syncSel();
  }
  function undoCopy() {
    if (!lastCopy) return;
    const target = store.get(lastCopy.bot);
    lastCopy.added.forEach((id) => { target.delete(id); selected.add(id); });
    copyNote.set(`Undone. ${lastCopy.bot} no longer has those ${lastCopy.added.length}.`, "info");
    lastCopy = null; undoBtn.hidden = true; syncSel();
  }

  // Box select: drag on the graph in the Copy tab (mouse or one finger).
  let dragFrom = null;
  const toSvg = (e) => { const pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY; return pt.matrixTransform(svg.getScreenCTM().inverse()); };
  const setBox = (o) => Object.entries(o).forEach(([k, v]) => marquee.setAttribute(k, v));
  svg.addEventListener("pointerdown", (e) => {
    if (tab !== "copy" || e.target.closest(".mg-dot")) return;
    dragFrom = toSvg(e); svg.setPointerCapture(e.pointerId);
    setBox({ x: dragFrom.x, y: dragFrom.y, width: 0, height: 0, visibility: "visible" });
  });
  svg.addEventListener("pointermove", (e) => {
    if (!dragFrom) return;
    const p = toSvg(e);
    setBox({ x: Math.min(p.x, dragFrom.x), y: Math.min(p.y, dragFrom.y), width: Math.abs(p.x - dragFrom.x), height: Math.abs(p.y - dragFrom.y) });
  });
  svg.addEventListener("pointerup", (e) => {
    if (!dragFrom) return;
    const p = toSvg(e);
    const x1 = Math.min(p.x, dragFrom.x), x2 = Math.max(p.x, dragFrom.x), y1 = Math.min(p.y, dragFrom.y), y2 = Math.max(p.y, dragFrom.y);
    if (x2 - x1 > 4 || y2 - y1 > 4) pos.forEach((q, id) => { if (q.x >= x1 && q.x <= x2 && q.y >= y1 && q.y <= y2) selected.add(id); });
    dragFrom = null; setBox({ visibility: "hidden" }); syncSel();
  });
  svg.addEventListener("pointercancel", () => { dragFrom = null; setBox({ visibility: "hidden" }); });

  function onDot(id) {
    if (tab === "copy") { selected.has(id) ? selected.delete(id) : selected.add(id); syncSel(); return; }
    showDetail(id);
  }

  // ── Tabs ──
  const panels = { recall, search, copy };
  function setTab(v) {
    tab = v; stop(); resetDots(); closeDetail();
    Object.entries(panels).forEach(([k, p]) => { p.hidden = k !== v; });
    root.classList.toggle("mg-is-copy", v === "copy");
    play.hidden = v !== "recall";
    if (v === "recall") { hitList.replaceChildren(); renderQuery(); recallNote.set("Press Play to watch recall read your memories.", "info"); step = 0; play.setIcon("play", "Play"); }
    if (v === "search") runSearch();
    if (v === "copy") syncSel();
  }
  const tabs = chips([{ value: "recall", label: "Recall" }, { value: "search", label: "Search" }, { value: "copy", label: "Copy" }],
    { value: "recall", label: "What to try", onchange: setTab });
  tabs.classList.add("mg-tabs");
  head.append(tabs, play);

  body.classList.add("mg-body");
  body.append(el("div", { class: "mg-layout" }, stage, el("div", { class: "mg-side" }, recall, search, copy)), detail);
  setTab("recall");
});
