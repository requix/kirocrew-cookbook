import { mount, el, iconButton, reducedMotion } from "./widget-base.js";

mount("shared-crew-flow", ({ body, head, data }) => {
  const steps = data.steps;
  const flow = data.flow;
  let pos = 0;
  let playing = false;
  let timer = null;

  const stepEl = el("div", { class: "sf-step" });
  const actor = el("span", { class: "sf-actor" });
  const action = el("span", { class: "sf-action" });
  const result = el("span", { class: "sf-result" });
  const note = el("span", { class: "sf-note" });

  // Clickable dots
  const trackNode = el("ol", { class: "kw-dots sf-dots", "aria-label": "Progress" });
  const dotBtns = flow.map((_, i) => {
    const btn = el("button", {
      type: "button",
      class: "kw-dot sf-dot-btn",
      "aria-label": `Step ${i + 1}: ${steps[flow[i]].actor}`,
      onclick: () => { stop(); show(i); }
    });
    trackNode.append(el("li", {}, btn));
    return btn;
  });

  function updateDots(i) {
    dotBtns.forEach((b, k) => {
      b.classList.toggle("is-done", k < i);
      b.classList.toggle("is-current", k === i);
    });
  }

  function show(i) {
    pos = i;
    const s = steps[flow[i]];
    stepEl.classList.toggle("is-accent", s.accent);
    actor.textContent = s.actor;
    action.textContent = s.action;
    result.textContent = s.result;
    note.textContent = s.note || "";
    note.hidden = !s.note;
    updateDots(i);
  }

  function stop() {
    if (playing) {
      playing = false;
      playBtn.setIcon("play", "Play");
      clearInterval(timer);
      timer = null;
    }
  }

  function advance() {
    if (pos < flow.length - 1) show(pos + 1);
    else { playing = false; playBtn.setIcon("replay", "Replay"); clearInterval(timer); timer = null; }
  }

  function toggle() {
    if (reducedMotion()) { advance(); return; }
    playing = !playing;
    playBtn.setIcon(playing ? "pause" : "play", playing ? "Pause" : "Play");
    if (playing) {
      if (pos >= flow.length - 1) show(0);
      timer = setInterval(advance, 2000);
    } else {
      clearInterval(timer);
      timer = null;
    }
  }

  const playBtn = iconButton("play", "Play", toggle);
  head.append(playBtn);

  stepEl.append(
    el("span", { class: "sf-row" }, actor, el("span", { class: "sf-arrow" }, "→"), action),
    el("span", { class: "sf-eq" }, "="),
    result,
    note
  );
  body.append(stepEl, trackNode);
  show(data.highlight);
});
