import { mount, el, chips } from "./widget-base.js";

mount("notification-flow", ({ body, head, data }) => {
  const states = data.states;
  const sources = data.sources;
  const outcomes = data.outcomes;
  const durations = data.durations;

  let currentState = "normal";
  let currentDuration = durations[0].value;

  // State selector chips
  const stateChips = chips(
    states.map(s => ({ value: s.id, label: s.label })),
    {
      value: currentState,
      label: "Notification state",
      onchange: (val) => {
        currentState = val;
        updateStateDesc();
        updateDisplay();
      }
    }
  );

  // Duration selector and its held line (shown only in DND)
  const durationBox = el("div", { class: "nf-duration", hidden: true });
  const durationRow = el("div", { class: "nf-duration-row" });
  const durationLabel = el("span", { class: "nf-duration-label" }, "Duration:");
  const heldText = el("p", { class: "nf-held", "aria-live": "polite" });
  const durationChips = chips(
    durations.map(d => ({ value: d.value, label: d.label })),
    {
      value: currentDuration,
      label: "DND duration",
      onchange: (val) => {
        currentDuration = val;
        updateHeldText();
      }
    }
  );
  durationRow.append(durationLabel, durationChips);
  durationBox.append(durationRow, heldText);

  function updateHeldText() {
    const d = durations.find(x => x.value === currentDuration);
    heldText.textContent = d ? d.held : "";
  }

  // Notification flow display
  const flowGrid = el("div", { class: "nf-grid" });

  function getIcon(name) {
    const icons = {
      bell: '<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/>',
      "bell-slash": '<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/><line x1="1" y1="1" x2="23" y2="23"/>',
      inbox: '<polyline points="22 12 16 12 14 15 10 15 8 12 2 12"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/>',
      check: '<polyline points="20 6 9 17 4 12"/>',
      shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
      alert: '<path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>',
      bot: '<rect x="3" y="11" width="18" height="10" rx="2"/><circle cx="12" cy="5" r="2"/><path d="M12 7v4"/><line x1="8" y1="16" x2="8" y2="16"/><line x1="16" y1="16" x2="16" y2="16"/>',
      question: '<circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/>'
    };
    return icons[name] || icons.check;
  }

  function buildSourceRow(source) {
    const outcome = outcomes.find(o => o.source === source.id) || { normal: "shows", dnd: "held" };
    const result = currentState === "dnd" ? outcome.dnd : outcome.normal;
    const isCritical = source.type === "critical";

    const row = el("div", { class: "nf-row" });
    row.classList.toggle("nf-row--held", result === "held");
    row.classList.toggle("nf-row--critical", isCritical);

    const iconSvg = el("span", { class: "nf-icon" });
    iconSvg.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${getIcon(source.icon)}</svg>`;

    const label = el("span", { class: "nf-label" }, source.label);
    const badge = el("span", { class: "nf-badge" });
    badge.classList.add(result === "shows" ? "nf-badge--shows" : "nf-badge--held");
    badge.textContent = result === "shows" ? "Shows" : "Held";

    row.append(iconSvg, label, badge);
    return row;
  }

  function updateDisplay() {
    flowGrid.innerHTML = "";
    durationBox.hidden = currentState !== "dnd";

    for (const source of sources) {
      flowGrid.append(buildSourceRow(source));
    }
  }

  // Build state description
  const stateDesc = el("p", { class: "nf-state-desc", "aria-live": "polite" });
  function updateStateDesc() {
    const state = states.find(s => s.id === currentState);
    stateDesc.textContent = state ? state.desc : "";
  }

  head.append(stateChips);
  body.append(stateDesc, durationBox, flowGrid);

  updateDisplay();
  updateStateDesc();
  updateHeldText();
});
