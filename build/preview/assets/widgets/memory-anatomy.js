import { mount, el } from "./widget-base.js";

mount("memory-anatomy", ({ body, data }) => {
  const buttons = [];
  const label = el("p", { class: "kw-label" });
  const detail = el("p", { class: "kw-verdict ma-detail", "aria-live": "polite" });

  function pick(i) {
    buttons.forEach((b, k) => b.setAttribute("aria-pressed", String(k === i)));
    label.textContent = `${data.labels.part}: ${data.parts[i].label}`;
    detail.textContent = data.parts[i].detail;
  }

  const grid = el("div", { class: "ma-grid", role: "group", "aria-label": data.title },
    data.parts.map((p, i) => {
      const b = el("button", { type: "button", class: "ma-region", "data-region": p.region, "aria-pressed": "false",
        onclick: () => pick(i), onmouseenter: () => pick(i), onfocus: () => pick(i) }, p.label);
      buttons[i] = b;
      return b;
    }));

  body.append(grid, el("div", {}, label, detail));
  pick(data.start);
});
