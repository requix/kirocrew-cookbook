// One Bot's day, and what a pause holds back.
// Two Bots on one timeline: Heartbeats, check-ins, schedules, messages from people, turns.
// Pick who is paused and the window; every event in the window shows what the pause does to
// it: skipped for good, held until Resume (and moved to the Resume line), or still run.
// A credits line under each Bot piles up as the day runs. Play sweeps the day; a held event
// slides to the Resume line when the playhead gets there. Click an event for its detail.
// A side panel shows the layers a Bot reads in every turn and where its Soul sits.
import { mount, el, chips, pillSwitch, iconButton, verdict, reducedMotion } from "./widget-base.js";

const SVG = "http://www.w3.org/2000/svg";
const W = 720, LEFT = 132, RIGHT = 704, AXIS = 20, TRACK = 15, PAD_T = 14, SPARK = 26, GAP = 12;
const svgEl = (tag, attrs = {}) => {
  const n = document.createElementNS(SVG, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  return n;
};
const hhmm = (m) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

// The routing rule from bot_pause.py, crew_pause.py, cron_fire.py and goal_reminder.py (0.16.1).
// Returns {out: ran|held|skipped, why: plain|paused|running|notheld}.
function route(kind, at, end, paused, w0, w1) {
  if (!paused) return { out: "ran", why: "plain" };
  const inWin = w0 <= at && at < w1;
  const spans = end != null && at < w0 && w0 < end;
  if (kind === "relay" || kind === "elsewhere") return { out: "ran", why: inWin ? "notheld" : "plain" };
  if (kind === "heartbeat" || kind === "checkin" || kind === "oneshot") return inWin ? { out: "skipped", why: "paused" } : { out: "ran", why: "plain" };
  if (kind === "schedule") return inWin ? { out: "skipped", why: "paused" } : { out: "ran", why: spans ? "running" : "plain" };
  if (kind === "message") return inWin ? { out: "held", why: "paused" } : { out: "ran", why: "plain" };
  if (kind === "turn") return inWin ? { out: "held", why: "paused" } : spans ? { out: "held", why: "running" } : { out: "ran", why: "plain" };
  if (kind === "approval") return inWin ? { out: "held", why: "paused" } : { out: "ran", why: spans ? "running" : "plain" };
  return { out: "ran", why: "plain" };
}
const isPaused = (scope, bi) => scope === "all" || (scope === "one" && bi === 0);

// Marker shapes, drawn around (0,0).
const SHAPE = {
  heartbeat: "M0,4.5C-6,0.5,-5.5,-5,-2.6,-5C-1.2,-5,0,-3.8,0,-2.8C0,-3.8,1.2,-5,2.6,-5C5.5,-5,6,0.5,0,4.5Z",
  checkin: "M0,-6L6,0L0,6L-6,0Z",
  schedule: "M-5,-5H5V5H-5Z",
  oneshot: "M-5,-5H5V5H-5Z M-1.6,0A1.6,1.6 0 1 0 1.6,0A1.6,1.6 0 1 0 -1.6,0Z",
  message: "M-6,-4.5H6V3H-1L-4,6V3H-6Z",
  turn: "M-5,0A5,5 0 1 0 5,0A5,5 0 1 0 -5,0Z",
  approval: "M-5,0A5,5 0 1 0 5,0A5,5 0 1 0 -5,0Z",
  relay: "M-6,5L0,-5.5L6,5Z",
  elsewhere: "M-5.5,-4H5.5V4H-5.5Z",
};

mount("bot-day", ({ head, body, data }) => {
  const d0 = data.day.start, d1 = data.day.end;
  const X = (m) => LEFT + ((m - d0) / (d1 - d0)) * (RIGHT - LEFT);
  const kinds = data.kinds;

  let scope = "one", win = data.windows[0], activeKey = null, focusOut = null, t = d1, raf = 0, voice = true;

  // ── Lay out tracks: pack events so markers and bars never overlap ──
  const bots = data.bots.map((b, bi) => {
    const tracks = [];
    const events = b.events.map((e, ei) => {
      const lo = X(e.at) - 9, hi = Math.max(X(e.at) + 9, e.end != null ? X(e.end) + 4 : 0);
      let tr = tracks.findIndex((endX) => endX < lo);
      if (tr < 0) { tracks.push(hi); tr = tracks.length - 1; } else tracks[tr] = hi;
      return { ...e, bi, ei, key: `${bi}:${ei}`, track: tr };
    });
    return { ...b, bi, events, nTracks: Math.max(tracks.length, 2) };
  });
  let y = AXIS + 8;
  bots.forEach((b) => {
    b.top = y;
    b.evTop = y + PAD_T;
    b.sparkTop = b.evTop + b.nTracks * TRACK + 6;
    b.bottom = b.sparkTop + SPARK + 4;
    y = b.bottom + GAP;
  });
  const H = y - GAP + 6;
  const trackY = (b, tr) => b.evTop + tr * TRACK + TRACK / 2;

  // Usage scale: the busiest Bot's day with no pause.
  const fullCredits = (b) => b.events.reduce((s, e) => s + (kinds[e.kind].usage ? e.credits : 0), 0);
  const maxCredits = Math.max(1, ...bots.map(fullCredits));

  // ── Controls ──
  const scopeChips = chips(data.scopes.map((s) => ({ value: s.id, label: s.label })), {
    value: scope, label: "Who is paused", onchange: (v) => { scope = v; stopPlay(); redraw(); },
  });
  const winChips = chips(data.windows.map((w) => ({ value: w.id, label: w.label })), {
    value: win.id, label: "Pause window", onchange: (v) => { win = data.windows.find((w) => w.id === v); stopPlay(); redraw(); },
  });
  const winControl = el("div", { class: "bd-control" }, el("p", { class: "kw-label" }, "Paused from"), winChips);
  const controls = el("div", { class: "bd-controls" },
    el("div", { class: "bd-control" }, el("p", { class: "kw-label" }, "Who is paused"), scopeChips), winControl);
  const scopeDesc = el("p", { class: "bd-scope" });

  // ── Tallies ──
  const counts = {}, tallyNodes = {};
  const tallies = el("div", { class: "bd-tallies", role: "group", "aria-label": "Totals" },
    ...Object.entries(data.outcomes).map(([k, label]) => {
      counts[k] = el("span", { class: "bd-count" }, "0");
      tallyNodes[k] = el("button", { type: "button", class: `bd-tally bd-tally--${k}`, "aria-pressed": "false",
        onclick: () => { focusOut = focusOut === k ? null : k; redraw(); } },
        counts[k], el("span", { class: "bd-tally-label" }, label));
      return tallyNodes[k];
    }));

  // ── Timeline ──
  const svg = svgEl("svg", { class: "bd-svg", viewBox: `0 0 ${W} ${H}`, role: "group", "aria-label": "Each Bot's events over the day" });
  const defs = svgEl("defs");
  const clip = svgEl("clipPath", { id: `bd-clip-${Math.random().toString(36).slice(2, 8)}` });
  const clipRect = svgEl("rect", { x: 0, y: 0, width: W, height: H });
  clip.append(clipRect); defs.append(clip);
  const pat = svgEl("pattern", { id: `${clip.id}-hatch`, width: 6, height: 6, patternUnits: "userSpaceOnUse", patternTransform: "rotate(45)" });
  pat.append(svgEl("line", { class: "bd-hatch", x1: 0, y1: 0, x2: 0, y2: 6 }));
  defs.append(pat);
  svg.append(defs);

  const gAxis = svgEl("g", { class: "bd-axis" });
  for (let m = Math.ceil(d0 / 60) * 60; m <= d1; m += 60) {
    gAxis.append(svgEl("line", { class: "bd-grid", x1: X(m), x2: X(m), y1: AXIS + 2, y2: H - 4 }));
    const lab = svgEl("text", { class: "bd-hour", x: X(m), y: AXIS - 6, "text-anchor": "middle" });
    lab.textContent = hhmm(m).slice(0, 2);
    gAxis.append(lab);
  }
  svg.append(gAxis);

  const gBands = svgEl("g");
  const gLanes = svgEl("g");
  const gPlay = svgEl("g", { "clip-path": `url(#${clip.id})` });
  svg.append(gLanes, gBands, gPlay);

  const lanes = bots.map((b) => {
    const g = svgEl("g", { class: "bd-lane" });
    const bg = svgEl("rect", { class: "bd-lane-bg", x: 4, y: b.top, width: W - 8, height: b.bottom - b.top });
    const name = svgEl("text", { class: "bd-name", x: 12, y: b.top + 16 }); name.textContent = b.name;
    const hb = svgEl("text", { class: "bd-sub", x: 12, y: b.top + 30 });
    hb.textContent = `Heartbeat every ${b.heartbeat >= 60 ? `${b.heartbeat / 60} h` : `${b.heartbeat} min`}`;
    const paused = svgEl("text", { class: "bd-paused-since", x: 12, y: b.top + 44 });
    const used = svgEl("text", { class: "bd-used", x: 12, y: b.sparkTop + SPARK - 2 });
    const base = svgEl("line", { class: "bd-spark-base", x1: X(d0), x2: X(d1), y1: b.sparkTop + SPARK, y2: b.sparkTop + SPARK });
    for (let tr = 0; tr < b.nTracks; tr++) g.append(svgEl("line", { class: "bd-track", x1: X(d0), x2: X(d1), y1: trackY(b, tr), y2: trackY(b, tr) }));
    g.append(bg, name, hb, paused, used, base);
    g.insertBefore(bg, g.firstChild);
    gLanes.append(g);

    const band = svgEl("g", { class: "bd-band" });
    const bandRect = svgEl("rect", { class: "bd-band-rect", y: b.top + 2, height: b.bottom - b.top - 4, fill: `url(#${pat.id})` });
    const bandLab = svgEl("text", { class: "bd-band-label", y: b.top + 12 }); bandLab.textContent = "Paused";
    const resumeLine = svgEl("line", { class: "bd-resume", y1: b.top + 2, y2: b.bottom - 2 });
    const resumeLab = svgEl("text", { class: "bd-resume-label", y: b.top + 12 }); resumeLab.textContent = "Resume";
    band.append(bandRect, bandLab, resumeLine, resumeLab);
    gBands.append(band);

    const spark = svgEl("path", { class: "bd-spark" });
    const sparkFill = svgEl("path", { class: "bd-spark-fill" });
    gPlay.append(sparkFill, spark);
    return { b, band, bandRect, bandLab, resumeLine, resumeLab, paused, used, spark, sparkFill };
  });

  const evNodes = {};
  bots.forEach((b) => b.events.forEach((e) => {
    const yy = trackY(b, e.track);
    const g = svgEl("g", { class: `bd-ev bd-ev--${e.kind}`, tabindex: "0", role: "button" });
    const hit = svgEl("rect", { class: "bd-ev-hit", x: X(e.at) - 9, y: yy - 7, width: Math.max(18, (e.end != null ? X(e.end) : X(e.at)) - X(e.at) + 18), height: 14 });
    const barA = svgEl("line", { class: "bd-bar", y1: yy, y2: yy });
    const barB = svgEl("line", { class: "bd-bar bd-bar--cont", y1: yy, y2: yy });
    const link = svgEl("path", { class: "bd-link" });
    const ghost = svgEl("path", { class: "bd-ghost", d: SHAPE[e.kind], transform: `translate(${X(e.at)},${yy})` });
    const marker = svgEl("g", { class: "bd-marker" });
    const shape = svgEl("path", { class: "bd-shape", d: SHAPE[e.kind], "fill-rule": "evenodd" });
    const cross = svgEl("path", { class: "bd-cross", d: "M-3.2,-3.2L3.2,3.2M3.2,-3.2L-3.2,3.2" });
    const tip = svgEl("title"); tip.textContent = `${hhmm(e.at)} ${e.what}`;
    marker.append(shape, cross);
    marker.style.transform = `translate(${X(e.at)}px, ${yy}px)`;
    g.append(hit, barA, barB, link, ghost, marker, tip);
    g.addEventListener("click", () => showDetail(e.key));
    g.addEventListener("keydown", (ev) => { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); showDetail(e.key); } });
    gPlay.append(g);
    evNodes[e.key] = { e, b, g, barA, barB, link, ghost, marker, cross, y: yy };
  }));

  const playhead = svgEl("line", { class: "bd-playhead", y1: AXIS, y2: H - 2 });
  svg.append(playhead);

  const legend = el("div", { class: "bd-legend", "aria-hidden": "true" },
    ...Object.entries(data.outcomes).map(([k, v]) => el("span", { class: `bd-key bd-key--${k}` }, v)),
    el("span", { class: "bd-key bd-key--band" }, "Paused window"),
    el("span", { class: "bd-key bd-key--spark" }, "Credits used"));

  // ── Detail ──
  const detail = el("div", { class: "bd-detail", hidden: true, "aria-live": "polite" });
  const allEvents = bots.flatMap((b) => b.events);
  const byKey = Object.fromEntries(allEvents.map((e) => [e.key, e]));
  const routeOf = (e, sc = scope, w = win) => route(e.kind, e.at, e.end, isPaused(sc, e.bi), w.start, w.end);

  function nowText(e, r) {
    const k = kinds[e.kind];
    if (r.why === "plain") return isPaused(scope, e.bi) ? "Outside the pause window, so it ran as usual." : "This Bot is not paused, so it ran as usual.";
    if (r.why === "running") return k.running;
    return k.paused;
  }
  function usageText(e, r) {
    const k = kinds[e.kind];
    if (!k.usage) return null;
    const cr = plural(e.credits, "credit", "credits");
    if (r.out === "skipped") return "Adds nothing to its Usage card: it never ran.";
    if (r.out === "held") return `Adds ${cr} to its Usage card once it runs after Resume.`;
    return `Adds ${cr} to its Usage card.`;
  }
  function showDetail(key) {
    activeKey = key;
    const e = byKey[key], k = kinds[e.kind], r = routeOf(e), bot = bots[e.bi];
    Object.values(evNodes).forEach((n) => n.g.classList.toggle("is-active", n.e.key === key));
    const lines = [el("p", { class: "bd-detail-now" }, nowText(e, r))];
    if (r.why !== "plain") {
      const res = r.why === "running" && e.kind === "schedule" ? "Nothing to do." : k.resume;
      lines.push(el("p", { class: "bd-detail-resume" }, el("strong", {}, "On Resume: "), res));
    }
    const u = usageText(e, r);
    if (u) lines.push(el("p", { class: "bd-detail-usage" }, u));
    const cell = (s) => {
      const rr = routeOf(e, s.id);
      return el("div", { class: `bd-cell bd-cell--${rr.out}${s.id === scope ? " is-current" : ""}` },
        el("span", { class: "bd-cell-name" }, s.label), el("span", { class: "bd-cell-out" }, data.outcomes[rr.out]));
    };
    const when = e.end != null ? `${hhmm(e.at)} to ${hhmm(e.end)}` : hhmm(e.at);
    detail.replaceChildren(
      el("div", { class: "bd-detail-main" },
        el("p", { class: "bd-detail-head" },
          el("span", { class: `bd-badge bd-badge--${r.out}` }, k.label),
          el("span", { class: "bd-detail-what" }, e.what)),
        el("p", { class: "bd-detail-when" }, `${bot.name}, ${when}`),
        ...lines),
      el("div", { class: "bd-cells", role: "group", "aria-label": `Outcome for each choice, paused ${win.label}` }, ...data.scopes.map(cell)),
      el("button", { type: "button", class: "bd-close", onclick: closeDetail }, "Close"));
    detail.hidden = false;
  }
  function closeDetail() { activeKey = null; detail.hidden = true; Object.values(evNodes).forEach((n) => n.g.classList.remove("is-active")); }

  // ── Soul panel ──
  const soulList = el("ol", { class: "bd-layers" });
  const soulSwitch = pillSwitch(data.soul.switch, voice, (v) => { voice = v; drawSoul(); });
  const soul = el("section", { class: "bd-soul", "aria-label": data.soul.title },
    el("div", { class: "bd-soul-head" }, el("p", { class: "bd-soul-title" }, data.soul.title), soulSwitch),
    el("p", { class: "bd-soul-text" }, el("span", { class: "bd-soul-tag" }, "Soul"), data.soul.text),
    soulList,
    el("p", { class: "bd-soul-note" }, `The Soul reaches the Bot under this line: "${data.soul.header}"`));
  function drawSoul() {
    soulList.replaceChildren(...data.soul.layers.map((l) => {
      const off = l.id === "project_soul" || (l.id === "style" && voice);
      const lead = l.id === "soul";
      return el("li", { class: `bd-layer${off ? " is-off" : ""}${lead ? " is-soul" : ""}` },
        el("span", { class: "bd-layer-name" }, l.label), el("span", { class: "bd-layer-text" }, voice ? l.voice_on : l.voice_off));
    }));
  }

  const summary = verdict();

  // ── Drawing ──
  // When each event lands on the Usage card (null when it never counts).
  function usageAt(e, r) {
    if (!kinds[e.kind].usage || r.out === "skipped") return null;
    if (r.out === "held") {
      const rest = e.end != null ? (r.why === "running" ? e.end - win.start : e.end - e.at) : 0;
      return Math.min(d1, win.end + rest);
    }
    return e.end != null ? e.end : e.at;
  }
  function sparkPath(b, upTo) {
    const pts = b.events.map((e) => ({ at: usageAt(e, routeOf(e)), c: e.credits })).filter((p) => p.at != null).sort((a, c) => a.at - c.at);
    const yOf = (v) => b.sparkTop + SPARK - (v / maxCredits) * (SPARK - 2);
    let sum = 0, d = `M${X(d0)},${yOf(0)}`;
    for (const p of pts) {
      if (p.at > upTo) break;
      d += `H${X(p.at)}V${yOf(sum += p.c)}`;
    }
    d += `H${X(upTo)}`;
    return { d, fill: `${d}V${yOf(0)}H${X(d0)}Z`, sum, total: pts.reduce((s, p) => s + p.c, 0) };
  }

  function draw() {
    const tally = { ran: 0, held: 0, skipped: 0 };
    clipRect.setAttribute("width", String(X(t) + 10));
    playhead.setAttribute("x1", X(t)); playhead.setAttribute("x2", X(t));
    playhead.classList.toggle("is-on", t < d1);

    lanes.forEach((L) => {
      const paused = isPaused(scope, L.b.bi);
      L.band.classList.toggle("is-on", paused);
      const x0 = X(win.start), x1 = X(win.end);
      L.bandRect.setAttribute("x", x0); L.bandRect.setAttribute("width", x1 - x0);
      L.bandLab.setAttribute("x", x0 + 4);
      L.resumeLine.setAttribute("x1", x1); L.resumeLine.setAttribute("x2", x1);
      L.resumeLab.setAttribute("x", x1 + 4);
      L.paused.textContent = paused && t >= win.start && t < win.end ? `Paused since ${hhmm(win.start)}` : "";
      const sp = sparkPath(L.b, t);
      L.spark.setAttribute("d", sp.d); L.sparkFill.setAttribute("d", sp.fill);
      L.used.textContent = `Used ${plural(sp.sum, "credit", "credits")}`;
    });

    Object.values(evNodes).forEach((n) => {
      const { e, g } = n, r = routeOf(e);
      tally[r.out]++;
      const pending = e.at > t;
      ["ran", "held", "skipped"].forEach((o) => g.classList.toggle(`is-${o}`, !pending && r.out === o));
      g.classList.toggle("is-notheld", !pending && (r.why === "notheld" || (r.why === "running" && r.out === "ran")));
      g.classList.toggle("is-pending", pending);
      g.classList.toggle("is-dim", !!focusOut && focusOut !== r.out);
      g.setAttribute("aria-label", `${n.b.name}, ${hhmm(e.at)}, ${e.what}: ${data.outcomes[r.out]}`);

      // Bars: a stopped turn is cut at the pause and continued from Resume.
      const xa = X(e.at);
      if (e.end != null) {
        if (r.out === "held" && r.why === "running") {
          n.barA.setAttribute("x1", xa); n.barA.setAttribute("x2", X(win.start));
          const rest = e.end - win.start;
          n.barB.setAttribute("x1", X(win.end)); n.barB.setAttribute("x2", X(Math.min(d1, win.end + rest)));
          n.barB.style.display = t >= win.end ? "" : "none";
        } else if (r.out === "held") {
          n.barA.setAttribute("x1", xa); n.barA.setAttribute("x2", xa);
          n.barB.setAttribute("x1", X(win.end)); n.barB.setAttribute("x2", X(Math.min(d1, win.end + e.end - e.at)));
          n.barB.style.display = t >= win.end ? "" : "none";
        } else if (r.out === "skipped") {
          n.barA.setAttribute("x1", xa); n.barA.setAttribute("x2", xa); n.barB.style.display = "none";
        } else {
          n.barA.setAttribute("x1", xa); n.barA.setAttribute("x2", X(e.end)); n.barB.style.display = "none";
        }
      } else { n.barA.setAttribute("x1", xa); n.barA.setAttribute("x2", xa); n.barB.style.display = "none"; }

      // A held message or turn moves to the Resume line once the day reaches it.
      const moved = r.out === "held" && r.why === "paused" && t >= win.end;
      const mx = moved ? X(win.end) + 8 : xa;
      n.marker.style.transform = `translate(${mx}px, ${n.y}px)`;
      n.ghost.style.display = moved ? "" : "none";
      if (r.out === "held") {
        const tx = X(win.end) + (r.why === "paused" ? 8 : 0);
        const fx = r.why === "running" ? X(win.start) : xa;
        n.link.setAttribute("d", `M${fx},${n.y}C${fx + 20},${n.y - 9} ${tx - 20},${n.y - 9} ${tx},${n.y}`);
        n.link.style.display = t >= win.start ? "" : "none";
      } else n.link.style.display = "none";
    });
    return tally;
  }

  function setSummary(tally) {
    Object.entries(tally).forEach(([k, n]) => { counts[k].textContent = String(n); });
    Object.entries(tallyNodes).forEach(([k, n]) => { n.setAttribute("aria-pressed", String(focusOut === k)); n.classList.toggle("is-on", focusOut === k); });
    if (scope === "none") {
      const used = bots.map((b) => `${b.name} used ${plural(sparkPath(b, d1).total, "credit", "credits")}`).join(", ");
      summary.set(`Nothing paused: all ${allEvents.length} events ran. ${used}.`, "ok");
      return;
    }
    const inPause = allEvents.filter((e) => isPaused(scope, e.bi)).map((e) => ({ e, r: routeOf(e) })).filter(({ r }) => r.why !== "plain");
    const skipped = inPause.filter(({ r }) => r.out === "skipped").length;
    const stopped = inPause.filter(({ e, r }) => r.out === "held" && r.why === "running").length;
    const waited = inPause.filter(({ e, r }) => r.out === "held" && r.why === "paused").length;
    const still = inPause.filter(({ r }) => r.out === "ran").length;
    const oneshot = inPause.some(({ e, r }) => e.kind === "oneshot" && r.out === "skipped");
    let text = `Paused ${win.label}: ${skipped} skipped for good, ${stopped + waited} held until Resume, ${still} not held. `
      + `Resume at ${hhmm(win.end)} continues ${plural(stopped, "stopped turn", "stopped turns")} and sends ${plural(waited, "waiting item", "waiting items")}.`;
    if (oneshot) text += " A one-time job was turned off: run it again by hand.";
    summary.set(text, oneshot ? "stop" : "info");
  }

  function redraw() {
    scopeDesc.textContent = data.scopes.find((s) => s.id === scope).desc;
    winControl.classList.toggle("is-off", scope === "none");
    const tally = draw();
    setSummary(tally);
    if (activeKey) showDetail(activeKey);
  }

  // ── Play: sweep the day ──
  function stopPlay() { if (raf) { clearInterval(raf); raf = 0; } t = d1; play.setIcon("play", "Run the day"); }
  const play = iconButton("play", "Run the day", () => {
    if (raf) { stopPlay(); redraw(); return; }
    if (reducedMotion()) { t = d1; redraw(); return; }
    t = d0; redraw();
    play.setIcon("pause", "Stop");
    const step = (d1 - d0) / 140;
    raf = setInterval(() => {
      t = Math.min(d1, t + step);
      draw();
      if (t >= d1) { clearInterval(raf); raf = 0; play.setIcon("replay", "Run the day again"); redraw(); }
    }, 45);
  });
  head.append(play);

  body.classList.add("bd-body");
  body.append(controls, scopeDesc, tallies, el("div", { class: "bd-stage" }, svg, legend), detail, summary.node, soul);
  drawSoul();
  redraw();
});
