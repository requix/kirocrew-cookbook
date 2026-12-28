// How does the agent add one task in a desktop app?
// Left: a drawn app window whose controls get a number once the agent has read it. Right: the
// agent's calls in order. Play walks the calls; click a call for its text and reply, or a control
// for its line. Three choices change the run: approval mode, desktop, and what happens in between.
// The runs are worked out in build/preview/widgets/desktop_run.py; this file only draws them.
import { mount, el, chips, iconButton, verdict, reducedMotion } from "./widget-base.js";

const STEP_MS = 2600;

mount("desktop-run", ({ head, body, data }) => {
  const L = data.labels;
  let approval = "normal", desktop = "x11", event = "calm";
  let at = -1;        // index of the current call, -1 before the first
  let picked = null;  // id of a clicked control
  let timer = null;

  const run = () => data.runs[`${desktop}:${event}`];
  const byId = (list, id) => list.find((x) => x.id === id);
  // Before the first call nothing is read; after call i the window is what its reply shows.
  const screen = () => (at < 0 ? data.start : run()[at].screen);

  // ── Controls ──
  // Another approval mode keeps the place in the run; another desktop or event is another run.
  const pick = (label, list, value, set) => el("div", { class: "dr-control" },
    el("p", { class: "kw-label" }, label),
    chips(list.map((o) => ({ value: o.id, label: o.label })), { value, label, onchange: (v) => { stop(); picked = null; set(v); draw(); } }));
  const controls = el("div", { class: "dr-controls" },
    pick(L.approval, data.approvals, approval, (v) => { approval = v; }),
    pick(L.desktop, data.desktops, desktop, (v) => { desktop = v; at = -1; }),
    pick(L.event, data.events, event, (v) => { event = v; at = -1; }));
  const hint = el("p", { class: "dr-hint" });

  // ── The app window ──
  const win = el("div", { class: "dr-win", role: "group", "aria-label": `${data.app} window` });
  const caption = el("p", { class: "dr-caption" });

  function control(r, numbered) {
    const s = at < 0 ? null : run()[at];
    const hit = !!s && s.target === r.id;
    const cls = ["dr-el", `dr-el--${r.role}`, hit && (s.outcome === "refused" ? "is-refused" : "is-target"),
      picked === r.id && "is-picked", r.name === data.entry && "is-new"].filter(Boolean).join(" ");
    const name = `${r.role}, ${r.name}${r.value ? `, holds ${r.value}` : ""}`;
    return el("button", { type: "button", class: cls, disabled: !numbered, "data-el": r.id,
      "aria-pressed": numbered ? String(picked === r.id) : null,
      "aria-label": numbered ? `Number ${r.n}, ${name}` : name,
      onclick: () => {
        stop(); picked = picked === r.id ? null : r.id; draw();
        win.querySelector(`[data-el="${r.id}"]`)?.focus();
      } },
      numbered && el("span", { class: "dr-num", "aria-hidden": "true" }, String(r.n)),
      el("span", { class: `dr-text${r.value ? " has-value" : ""}` }, r.value || r.name));
  }

  function drawWindow() {
    const rows = screen(), numbered = at >= 0;
    const row = (cls, ...ids) => {
      const kids = ids.map((id) => byId(rows, id)).filter(Boolean).map((r) => control(r, numbered));
      return kids.length ? el("div", { class: `dr-row dr-row--${cls}` }, ...kids) : null;
    };
    win.replaceChildren(...[
      row("title", "window"),
      row("banner", "banner", "dismiss"),
      row("bar", "new"),
      row("form", "name", "add"),
      row("search", "search"),
      row("list", "list"),
      ...rows.filter((r) => r.role === "listitem").map((r) => row("item", r.id)),
    ].filter(Boolean));
    caption.textContent = numbered ? L.read : L.unread;
  }

  // ── The calls ──
  const list = el("ol", { class: "dr-steps", "aria-label": "Calls" });
  function drawSteps() {
    const hadFocus = list.contains(document.activeElement);
    list.replaceChildren(...run().map((s, i) => el("li", {},
      el("button", { type: "button", "aria-current": i === at ? "step" : null,
        class: `dr-step dr-step--${s.outcome}${i === at ? " is-current" : ""}${i < at ? " is-past" : ""}`,
        onclick: () => { stop(); at = i; picked = null; draw(); } },
        el("span", { class: "dr-step-n" }, String(i + 1)),
        el("span", { class: "dr-step-main" },
          el("span", { class: "dr-step-title" }, data.steps[s.id].title),
          el("span", { class: "dr-step-tool" }, s.tool)),
        el("span", { class: "dr-tags" },
          approval === "normal" && el("span", { class: "dr-tag dr-tag--card" }, "Card"),
          el("span", { class: `dr-tag dr-tag--${s.outcome}` }, data.outcomes[s.outcome]))))));
    if (hadFocus) list.querySelector(".is-current")?.focus();
  }

  // ── Detail ──
  const detail = el("div", { class: "dr-detail" });
  const line = (cls, text) => el("p", { class: cls }, text);
  const block = (label, text, cls) => el("div", { class: "dr-block" },
    line("dr-block-label", label),
    el("pre", { class: `dr-pre ${cls}`, tabindex: "0", "aria-label": label }, text));
  // A call that fits a control's role; a label or a list entry has nothing to press.
  function useCall(r) {
    const a = `app="${data.app}", element_index=${r.n}`;
    if (r.role === "button") return `computer_click(${a})`;
    if (r.role === "textfield") return `computer_set_value(${a}, value="...")`;
    return null;
  }
  function drawDetail() {
    let kids;
    if (picked) {
      const r = byId(screen(), picked), use = useCall(r);
      kids = [line("dr-detail-head", `Number ${r.n}: ${r.name}`), block(L.line, r.line, ""),
        use && block(L.use, use, ""),
        line("dr-note", use ? "The number belongs to this reading. The next reply can renumber the window."
          : "The agent reads this line. It has no reason to act on it here.")];
    } else if (at < 0) {
      kids = [line("dr-detail-head", data.task),
        line("dr-note", "Press Play, or pick a call to see what the agent sends and what comes back.")];
    } else {
      const s = run()[at], t = data.steps[s.id];
      kids = [line("dr-detail-head", `${at + 1}. ${t.title}`), line("dr-note", t.note),
        block(L.call, s.call, ""),
        block(L.reply, s.reply, `dr-pre--reply${s.outcome === "refused" ? " is-refused" : ""}`),
        line("dr-small", byId(data.approvals, approval).note)];
    }
    detail.replaceChildren(...kids.filter(Boolean));
  }

  // ── Verdict ──
  const summary = verdict();
  function drawVerdict() {
    const r = run(), v = data.verdict, refused = r.filter((s) => s.outcome === "refused").length;
    const text = refused === 0 ? v.none : refused === 1 ? v.one : v.many;
    summary.set(text.replace("{cards}", v[`cards_${approval}`]).replaceAll("{calls}", r.length)
      .replace("{refused}", refused), refused ? "info" : "ok");
  }

  function draw() {
    hint.textContent = `${byId(data.desktops, desktop).note} ${byId(data.events, event).note}`;
    drawWindow(); drawSteps(); drawDetail(); drawVerdict();
  }

  // ── Play ──
  const play = iconButton("play", "Play the calls", () => {
    if (timer) { stop(); return; }
    if (at >= run().length - 1) at = -1;
    if (reducedMotion()) { at += 1; picked = null; draw(); return; }  // one call per press
    play.setIcon("pause", "Pause");
    tick();
  });
  function stop() { clearTimeout(timer); timer = null; play.setIcon("play", "Play the calls"); }
  function tick() {
    at += 1; picked = null; draw();
    if (at >= run().length - 1) stop();
    else timer = setTimeout(tick, STEP_MS);
  }
  head.append(play);

  body.classList.add("dr-body");
  body.append(controls, hint, el("div", { class: "dr-stage" }, el("div", { class: "dr-left" }, win, caption), list), detail, summary.node);
  draw();
});
