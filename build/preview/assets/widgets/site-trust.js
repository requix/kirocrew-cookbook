// What does a site grant let the browser do?
// A grid: one row per site, one column per browser step. Each cell is a tile that says
// runs, asks on a card, or refused. Picking a grant flips every tile whose outcome changed,
// left to right; the address gate stands in front of the sites it refuses. Play walks the
// grants from none to YOLO. Click a tile for its rule and source; click a tally to pick out
// its tiles.
import { mount, el, chips, pillSwitch, iconButton, verdict, reducedMotion } from "./widget-base.js";

const SVG = "http://www.w3.org/2000/svg";
const W = 720, LEFT = 262, RIGHT = 672, TOP = 50, ROW = 46, TILE_W = 70, TILE_H = 30, GATE_X = 222;
const svgEl = (tag, attrs = {}) => {
  const n = document.createElementNS(SVG, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  return n;
};

// The rule from url_gate.py, op_classes.py, browser_host_trust.py and browser_card_ask.py (0.16.1).
const BLOCKED = new Set(["unlisted", "private_ip"]);
const READ_CLASS = new Set(["open", "read"]);
function route(kind, op, grant, asking) {
  if (BLOCKED.has(kind)) return { out: "refused", rule: "gate" };
  if (grant === "trust" || grant === "yolo") return { out: "runs", rule: "all_tools" };
  const here = kind === "granted";
  if (op === "cdp") return { out: "asks", rule: "card_only" };
  if (op === "upload" || op === "js") return here && grant === "act" ? { out: "runs", rule: "site_act" } : { out: "asks", rule: "card_op" };
  if (!asking) return { out: "runs", rule: "default_agent" };
  if (here && grant === "act") return { out: "runs", rule: "site_act" };
  if (here && grant === "read" && READ_CLASS.has(op)) return { out: "runs", rule: "site_read" };
  return { out: "asks", rule: "step_card" };
}

const SHORT = { runs: "Runs", asks: "Asks", refused: "Refused" };
const GLYPH = { runs: "M-4,0.5L-1.2,3.2L4,-3", refused: "M-3.5,-3.5L3.5,3.5M3.5,-3.5L-3.5,3.5", asks: "" };

mount("site-trust", ({ head, body, data }) => {
  const sites = data.sites, ops = data.ops;
  const colX = (j) => LEFT + (j * (RIGHT - LEFT)) / (ops.length - 1);
  const rowY = (i) => TOP + i * ROW + ROW / 2;
  const H = TOP + sites.length * ROW + 12;
  const grantById = Object.fromEntries(data.grants.map((g) => [g.id, g]));

  let grant = "none", asking = false, active = null, focusOut = null, timers = [], prev = null;

  // ── Controls ──
  let grantChips;
  const makeChips = () => chips(data.grants.map((g) => ({ value: g.id, label: g.label })), {
    value: grant, label: "This chat's grant", onchange: (v) => { stopPlay(); grant = v; redraw(true); },
  });
  grantChips = makeChips();
  const chipBox = el("div", { class: "st-control" }, el("p", { class: "kw-label" }, "This chat's grant"), grantChips);
  const askSwitch = pillSwitch(data.asking.label, false, (v) => { asking = v; redraw(true); });
  const controls = el("div", { class: "st-controls" }, chipBox, el("div", { class: "st-control st-control--switch" }, askSwitch));

  // ── Grant card ──
  const gDesc = el("p", { class: "st-grant-desc" });
  const gAgent = el("p", { class: "st-grant-agent" });
  const gScope = el("dd", {}), gEnds = el("dd", {});
  const grantCard = el("div", { class: "st-grant" },
    el("div", { class: "st-grant-main" }, gDesc, gAgent),
    el("dl", { class: "st-facts" },
      el("div", { class: "st-fact" }, el("dt", {}, "Applies to"), gScope),
      el("div", { class: "st-fact" }, el("dt", {}, "Ends"), gEnds)));

  // ── Tallies ──
  const counts = {}, tallyNodes = {};
  const tallies = el("div", { class: "st-tallies", role: "group", "aria-label": "Totals" },
    ...Object.entries(data.outcomes).map(([k, label]) => {
      counts[k] = el("span", { class: "st-count" }, "0");
      tallyNodes[k] = el("button", { type: "button", class: `st-tally st-tally--${k}`, "aria-pressed": "false",
        onclick: () => { focusOut = focusOut === k ? null : k; redraw(false); } },
        counts[k], el("span", { class: "st-tally-label" }, label));
      return tallyNodes[k];
    }));

  // ── Grid ──
  const svg = svgEl("svg", { class: "st-svg", viewBox: `0 0 ${W} ${H}`, role: "group", "aria-label": "Browser steps by site" });
  const gBands = svgEl("g"), gHead = svgEl("g"), gCells = svgEl("g");
  svg.append(gBands, gHead, gCells);

  const siteHead = svgEl("text", { class: "st-colhead st-colhead--site", x: 14, y: 28 }); siteHead.textContent = "Site";
  gHead.append(siteHead);
  ops.forEach((o, j) => {
    const t = svgEl("text", { class: "st-colhead", x: colX(j), y: 28, "text-anchor": "middle" });
    t.textContent = o.label;
    gHead.append(t);
  });
  const headRule = svgEl("line", { class: "st-headrule", x1: 8, x2: W - 8, y1: TOP - 6, y2: TOP - 6 });
  gHead.append(headRule);

  const bands = sites.map((s, i) => {
    const y = rowY(i);
    const g = svgEl("g", { class: `st-band st-band--${s.kind}` });
    const r = svgEl("rect", { class: "st-band-bg", x: 6, y: y - ROW / 2 + 2, width: W - 12, height: ROW - 4 });
    const host = svgEl("text", { class: "st-host", x: 14, y: y - 2 }); host.textContent = s.host;
    const hint = svgEl("text", { class: "st-hint", x: 14, y: y + 13 }); hint.textContent = s.hint;
    const tag = svgEl("text", { class: "st-tag", x: GATE_X - 8, y: y - 2, "text-anchor": "end" });
    g.append(r, host, hint, tag);
    gBands.append(g);
    return { g, tag };
  });

  // The address gate: a barrier in front of every site it refuses.
  const blockedIdx = sites.map((s, i) => (BLOCKED.has(s.kind) ? i : -1)).filter((i) => i >= 0);
  if (blockedIdx.length) {
    const y1 = rowY(Math.min(...blockedIdx)) - ROW / 2 + 6, y2 = rowY(Math.max(...blockedIdx)) + ROW / 2 - 6;
    const gate = svgEl("g", { class: "st-gate" });
    const bar = svgEl("line", { class: "st-gate-bar", x1: GATE_X, x2: GATE_X, y1, y2 });
    const t = svgEl("title"); t.textContent = data.rules.gate.text;
    gate.append(t, bar);
    gBands.append(gate);
  }

  const cells = [];
  sites.forEach((s, i) => ops.forEach((o, j) => {
    const outer = svgEl("g", { class: "st-cell", tabindex: "0", role: "button" });
    outer.style.transform = `translate(${colX(j)}px, ${rowY(i)}px)`;
    const inner = svgEl("g", { class: "st-tile" });
    const rect = svgEl("rect", { class: "st-tile-bg", x: -TILE_W / 2, y: -TILE_H / 2, width: TILE_W, height: TILE_H, rx: 4 });
    const dot = svgEl("circle", { class: "st-dot", cx: -TILE_W / 2 + 14, cy: 0, r: 8 });
    const glyph = svgEl("path", { class: "st-glyph", transform: `translate(${-TILE_W / 2 + 14},0)` });
    const q = svgEl("text", { class: "st-q", x: -TILE_W / 2 + 14, y: 4, "text-anchor": "middle" });
    const word = svgEl("text", { class: "st-word", x: -TILE_W / 2 + 27, y: 4 });
    inner.append(rect, dot, glyph, q, word);
    outer.append(inner);
    const cell = { s, o, i, j, outer, inner, glyph, q, word, out: null };
    outer.addEventListener("click", () => showDetail(cell));
    outer.addEventListener("keydown", (ev) => { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); showDetail(cell); } });
    gCells.append(outer);
    cells.push(cell);
  }));

  const legend = el("div", { class: "st-legend", "aria-hidden": "true" },
    ...Object.entries(data.outcomes).map(([k, v]) => el("span", { class: `st-key st-key--${k}` }, v)));

  // ── Detail ──
  const detail = el("div", { class: "st-detail", hidden: true, "aria-live": "polite" });
  function showDetail(c) {
    active = c;
    cells.forEach((x) => x.outer.classList.toggle("is-active", x === c));
    const now = route(c.s.kind, c.o.id, grant, asking), rule = data.rules[now.rule];
    const lines = [el("p", { class: "st-detail-rule" }, rule.text)];
    const note = data.site_notes[c.s.kind];
    if (note) lines.push(el("p", { class: "st-detail-note" }, note));
    lines.push(el("p", { class: "st-detail-src" }, "Source: ", el("code", {}, rule.source)));
    const mini = (g) => {
      const r = route(c.s.kind, c.o.id, g.id, asking);
      return el("div", { class: `st-mini st-mini--${r.out}${g.id === grant ? " is-current" : ""}` },
        el("span", { class: "st-mini-name" }, g.label), el("span", { class: "st-mini-out" }, data.outcomes[r.out]));
    };
    detail.replaceChildren(
      el("div", { class: "st-detail-main" },
        el("p", { class: "st-detail-head" },
          el("span", { class: `st-badge st-badge--${now.out}` }, data.outcomes[now.out]),
          el("span", {}, `${c.o.label} on `), el("code", {}, c.s.host)),
        ...lines),
      el("div", { class: "st-minis", role: "group", "aria-label": "Outcome under each grant" }, ...data.grants.map(mini)),
      el("button", { type: "button", class: "st-close", onclick: closeDetail }, "Close"));
    detail.hidden = false;
  }
  function closeDetail() { active = null; detail.hidden = true; cells.forEach((x) => x.outer.classList.remove("is-active")); }

  const summary = verdict();

  // ── Drawing ──
  function drawCell(c, animate, order) {
    const { out } = route(c.s.kind, c.o.id, grant, asking);
    const changed = c.out !== null && c.out !== out;
    const apply = () => {
      ["runs", "asks", "refused"].forEach((k) => c.outer.classList.toggle(`is-${k}`, k === out));
      c.glyph.setAttribute("d", GLYPH[out]);
      c.q.textContent = out === "asks" ? "?" : "";
      c.word.textContent = SHORT[out];
    };
    c.outer.classList.toggle("is-dim", !!focusOut && focusOut !== out);
    c.outer.setAttribute("aria-label", `${c.o.label} on ${c.s.host}: ${data.outcomes[out]}`);
    c.out = out;
    if (changed && animate && !reducedMotion()) {
      c.inner.classList.remove("is-flip");
      c.inner.getBoundingClientRect();
      const delay = 40 + order * 28;
      c.inner.style.animationDelay = `${delay}ms`;
      c.inner.classList.add("is-flip");
      timers.push(setTimeout(apply, delay + 160));
    } else apply();
    return out;
  }
  function drawGrant() {
    const g = grantById[grant];
    gDesc.textContent = g.desc;
    gAgent.textContent = asking ? data.asking.on : data.asking.off;
    gScope.textContent = g.scope;
    gEnds.textContent = g.ends;
    const siteGrant = grant === "read" || grant === "act";
    bands.forEach((b, i) => {
      const s = sites[i];
      const blocked = BLOCKED.has(s.kind);
      const mark = blocked ? "Gate" : s.kind === "granted" && siteGrant ? (grant === "read" ? "Read grant" : "Act grant") : grant === "trust" || grant === "yolo" ? "Trusted" : "";
      b.tag.textContent = mark;
      b.g.classList.toggle("is-granted", !!mark && !blocked);
    });
  }
  function setSummary(t) {
    Object.entries(t).forEach(([k, n]) => { counts[k].textContent = String(n); });
    Object.entries(tallyNodes).forEach(([k, n]) => { n.setAttribute("aria-pressed", String(focusOut === k)); n.classList.toggle("is-on", focusOut === k); });
    const open = t.runs + t.asks;
    const refused = `${t.refused} refused by the address gate whatever you grant`;
    if (grant === "trust" || grant === "yolo") {
      summary.set(`No step on a site that opens stops on a card, cdp and http_get included. ${refused}.`, "stop");
    } else if (grant === "read" && !asking) {
      summary.set(`The read grant changes nothing here: the default agent already reads without asking. ${t.asks} of ${open} steps still stop on a card.`, "info");
    } else {
      summary.set(`${t.asks} of ${open} steps on sites that open would stop on a card; ${refused}.`, t.asks > open / 2 ? "info" : "ok");
    }
  }
  function redraw(animate) {
    timers.forEach(clearTimeout); timers = [];
    drawGrant();
    const t = { runs: 0, asks: 0, refused: 0 };
    cells.forEach((c) => { t[drawCell(c, animate, c.j * 2 + c.i)]++; });
    setSummary(t);
    if (active) showDetail(active);
  }

  // ── Play: walk the grants from none to YOLO ──
  let playing = false, playTimers = [];
  function stopPlay() { playing = false; playTimers.forEach(clearTimeout); playTimers = []; play.setIcon("play", "Walk through the grants"); }
  function selectGrant(id) {
    grant = id;
    grantChips.querySelectorAll(".kw-chip").forEach((b) => b.setAttribute("aria-checked", String(b.dataset.value === id)));
    redraw(true);
  }
  const play = iconButton("play", "Walk through the grants", () => {
    if (playing) { stopPlay(); return; }
    if (reducedMotion()) { selectGrant("yolo"); return; }
    playing = true;
    play.setIcon("pause", "Stop");
    data.grants.forEach((g, k) => playTimers.push(setTimeout(() => {
      selectGrant(g.id);
      if (k === data.grants.length - 1) stopPlay();
    }, k * 1600)));
  });
  head.append(play);

  body.classList.add("st-body");
  body.append(controls, grantCard, tallies, el("div", { class: "st-stage" }, svg, legend), detail, summary.node);
  redraw(false);
});
