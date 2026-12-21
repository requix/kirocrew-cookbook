import { mount, el, chips, reducedMotion } from "./widget-base.js";

mount("memory-graph", ({ body, head, data }) => {
  const topics = data.topics;
  const modes = data.modes;
  const demo = data.demo;

  let currentMode = demo.mode;
  let recalledIds = new Set();
  let selectedMemory = null;

  // Mode selector
  const modeChips = chips(
    modes.map(m => ({ value: m.id, label: m.label })),
    {
      value: currentMode,
      label: "Search mode",
      onchange: (val) => {
        currentMode = val;
        updateModeDesc();
      }
    }
  );

  // Search input
  const searchRow = el("div", { class: "mg-search" });
  const searchLabel = el("span", { class: "mg-search-label" }, "Query:");
  const searchInput = el("input", {
    type: "text",
    class: "mg-search-input",
    value: demo.query,
    placeholder: "Type to search...",
    "aria-label": "Memory search query"
  });

  const runSearchBtn = el("button", {
    type: "button",
    class: "kw-chip",
    onclick: runSearch
  }, "Search");

  searchRow.append(searchLabel, searchInput, modeChips, runSearchBtn);

  // Mode description
  const modeDesc = el("p", { class: "mg-mode-desc" });
  function updateModeDesc() {
    const mode = modes.find(m => m.id === currentMode);
    modeDesc.textContent = mode ? mode.desc : "";
  }

  // Graph visualization
  const graph = el("div", { class: "mg-graph" });

  // Topic positions (arranged in a triangle)
  const positions = [
    { x: 15, y: 20 },   // top left
    { x: 55, y: 20 },   // top right
    { x: 35, y: 70 },   // bottom center
  ];

  // Build all memories map
  const memoryMap = new Map();
  topics.forEach(t => {
    t.memories.forEach(m => {
      memoryMap.set(m.id, { ...m, topic: t });
    });
  });

  function buildGraph() {
    graph.innerHTML = "";

    topics.forEach((topic, i) => {
      const pos = positions[i % positions.length];
      const topicEl = el("div", { class: "mg-topic" });
      topicEl.style.left = `${pos.x}%`;
      topicEl.style.top = `${pos.y}%`;
      topicEl.style.transform = "translate(-50%, 0)";

      const label = el("span", { class: "mg-topic-label" }, topic.label);
      const memories = el("div", { class: "mg-memories" });

      topic.memories.forEach(m => {
        const dot = el("button", {
          type: "button",
          class: `mg-memory mg-memory--${topic.color}`,
          "aria-label": m.label,
          title: m.label,
          tabindex: "0",
          onclick: () => showDetail(m)
        });

        if (m.strength === "fading") dot.classList.add("mg-memory--fading");
        if (m.strength === "faded") dot.classList.add("mg-memory--faded");
        if (recalledIds.has(m.id)) dot.classList.add("mg-memory--recalled");

        dot.dataset.memoryId = m.id;
        memories.append(dot);
      });

      topicEl.append(label, memories);
      graph.append(topicEl);
    });
  }

  // Detail panel
  const detail = el("div", { class: "mg-detail" });

  function showDetail(memory) {
    selectedMemory = memory;
    detail.innerHTML = "";

    if (!memory) {
      detail.append(el("span", { class: "mg-detail-empty" }, "Click a memory dot to see details"));
      return;
    }

    const topic = memoryMap.get(memory.id)?.topic;
    const labelEl = el("p", { class: "mg-detail-label" }, memory.label);
    const meta = el("div", { class: "mg-detail-meta" });

    const typeBadge = el("span", { class: `mg-type-badge mg-type-badge--${memory.type}` }, memory.type);
    const strength = el("span", {}, `Strength: ${memory.strength}`);
    const topicLabel = topic ? el("span", {}, `Topic: ${topic.label}`) : null;

    meta.append(typeBadge, strength);
    if (topicLabel) meta.append(topicLabel);

    detail.append(labelEl, meta);
  }

  function runSearch() {
    const query = searchInput.value.trim().toLowerCase();
    recalledIds.clear();

    if (query) {
      // Simple word match for demo
      memoryMap.forEach((m, id) => {
        if (m.label.toLowerCase().includes(query)) {
          recalledIds.add(id);
        }
      });

      // Also add demo recalls if query matches demo
      if (query === demo.query.toLowerCase()) {
        demo.recalls.forEach(id => recalledIds.add(id));
      }
    }

    buildGraph();
  }

  // Container
  const container = el("div", { class: "mg-container" });
  container.append(searchRow, modeDesc, graph, detail);

  head.innerHTML = "";
  head.append(el("p", { class: "kw-title" }, data.title));
  body.append(container);

  buildGraph();
  showDetail(null);
  updateModeDesc();

  // Auto-run demo search
  setTimeout(() => {
    recalledIds = new Set(demo.recalls);
    buildGraph();
  }, 500);
});
