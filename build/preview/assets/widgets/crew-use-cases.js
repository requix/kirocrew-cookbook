import { mount, el, chips } from "./widget-base.js";

mount("crew-use-cases", ({ body, data }) => {
  let i = data.default;

  const name = el("p", { class: "cu-name" });
  const what = el("p", { class: "cu-what" });
  const can = el("p", { class: "cu-can" });
  const cannot = el("p", { class: "cu-cannot" });
  const schedule = el("p", { class: "cu-schedule" });

  function update() {
    const c = data.cases[i];
    name.textContent = c.name;
    what.textContent = c.what;
    can.textContent = "Can: " + c.can;
    cannot.textContent = "Cannot: " + c.cannot;
    schedule.textContent = "Runs: " + c.schedule;
  }

  body.append(
    chips(data.cases.map((c, k) => ({ value: k, label: c.name })), {
      value: i, label: "Crew type", onchange: (v) => { i = v; update(); }
    }),
    el("div", { class: "cu-card" }, name, what, el("div", { class: "cu-perms" }, can, cannot), schedule)
  );
  update();
});
