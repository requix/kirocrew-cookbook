import { mount, el, chips } from "./widget-base.js";

mount("search-modes", ({ body, data }) => {
  const mac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
  let i = data.start.mode;

  const shortcut = el("p", { class: "sm-shortcut" });
  const desc = el("p", { class: "sm-desc" });
  const result = el("p", { class: "sm-result" });

  function update() {
    const m = data.modes[i];
    shortcut.textContent = mac ? m.shortcut : m.shortcut_win;
    desc.textContent = m.description;
    result.textContent = m.result;
  }

  body.append(
    el("p", { class: "kw-label" }, data.labels.mode),
    chips(data.modes.map((m, k) => ({ value: k, label: m.label })), {
      value: i, label: data.labels.mode, onchange: (v) => { i = v; update(); } }),
    el("div", { class: "sm-card" }, el("div", { class: "sm-keys" }, shortcut), desc, result),
  );
  update();
});
