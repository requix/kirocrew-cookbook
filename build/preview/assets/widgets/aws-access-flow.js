import { mount, el, verdict } from "./widget-base.js";

mount("aws-access-flow", ({ body, data }) => {
  const steps = data.steps;
  const detail = verdict();
  const list = el("ol", { class: "af-row", "aria-label": data.title });

  const btns = steps.map((s, i) => {
    const b = el("button", { type: "button", class: "af-step", "aria-pressed": "false", onclick: () => show(i) },
      el("span", { class: "af-num" }, `${data.labels.step} ${i + 1}`),
      el("span", { class: "af-name" }, s.label),
      el("span", { class: "af-short" }, s.short));
    list.append(el("li", { class: "af-item" }, b));
    return b;
  });

  function show(i) {
    btns.forEach((b, k) => {
      b.setAttribute("aria-pressed", String(k === i));
      b.classList.toggle("is-done", k < i);
    });
    detail.set(steps[i].detail, i === steps.length - 1 ? "ok" : i === 1 ? "stop" : "info");
  }

  body.append(list, detail.node);
  if (data.notes.length) body.append(el("ul", { class: "af-notes" }, data.notes.map((n) => el("li", {}, n))));
  show(data.start);
});
