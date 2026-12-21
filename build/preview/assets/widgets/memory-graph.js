import { mount, el, reducedMotion } from "./widget-base.js";

mount("memory-graph", ({ body, head, data }) => {
  const { topics, modes } = data;
  
  let activeMode = "words";
  let query = "";
  let selectedMem = null;
  let matchedIds = new Set();
  let orderedMatches = [];

  // Build flat memory lookup
  const allMemories = [];
  topics.forEach(t => {
    t.memories.forEach(m => {
      allMemories.push({ ...m, topic: t });
    });
  });

  // ═══════════════════════════════════════════
  // LAYOUT: Two columns — graph left, panel right
  // ═══════════════════════════════════════════
  
  const layout = el("div", { class: "mg-layout" });
  const graphCol = el("div", { class: "mg-graph-col" });
  const panelCol = el("div", { class: "mg-panel-col" });
  layout.append(graphCol, panelCol);

  // ═══════════════════════════════════════════
  // SEARCH BAR
  // ═══════════════════════════════════════════
  
  const searchBox = el("div", { class: "mg-search" });
  const searchIcon = el("span", { class: "mg-search-icon", "aria-hidden": "true" }, "⌕");
  const searchInput = el("input", {
    type: "text",
    class: "mg-search-input",
    placeholder: "Search memories…",
    "aria-label": "Search memories",
    oninput: (e) => {
      query = e.target.value.trim().toLowerCase();
      runSearch();
    }
  });
  searchBox.append(searchIcon, searchInput);

  // ═══════════════════════════════════════════
  // MODE TABS
  // ═══════════════════════════════════════════
  
  // Caption: these are the agent's memory_recall modes, not graph buttons
  const modeCaption = el("p", { class: "mg-modes-caption", id: "mg-modes-caption" },
    data.modes_caption || "How the agent's memory_recall searches (example data)");
  const modeTabs = el("div", {
    class: "mg-modes",
    role: "tablist",
    "aria-labelledby": "mg-modes-caption"
  });
  
  modes.forEach((m, i) => {
    const tab = el("button", {
      type: "button",
      class: "mg-mode",
      role: "tab",
      "aria-selected": m.id === activeMode ? "true" : "false",
      "data-mode": m.id,
      onclick: () => selectMode(m.id)
    }, m.label);
    modeTabs.append(tab);
  });

  function selectMode(id) {
    activeMode = id;
    modeTabs.querySelectorAll(".mg-mode").forEach(btn => {
      btn.setAttribute("aria-selected", btn.dataset.mode === id ? "true" : "false");
    });
    updateModeHint();
    runSearch();
  }

  // Mode hint
  const modeHint = el("p", { class: "mg-mode-hint" });
  function updateModeHint() {
    const mode = modes.find(m => m.id === activeMode);
    modeHint.textContent = mode?.hint || "";
  }

  // ═══════════════════════════════════════════
  // GRAPH CANVAS (SVG)
  // ═══════════════════════════════════════════
  
  const svgNS = "http://www.w3.org/2000/svg";
  const graphWrap = el("div", { class: "mg-graph-wrap" });
  const svg = document.createElementNS(svgNS, "svg");
  svg.setAttribute("class", "mg-svg");
  svg.setAttribute("viewBox", "0 0 400 280");
  svg.setAttribute("aria-label", "Memory graph visualization");
  
  // Topic positions (spread nicely)
  const topicPositions = [
    { x: 100, y: 80 },
    { x: 300, y: 80 },
    { x: 200, y: 200 },
  ];

  // Connection lines (drawn first, behind nodes)
  const linesGroup = document.createElementNS(svgNS, "g");
  linesGroup.setAttribute("class", "mg-lines");
  svg.append(linesGroup);

  // Draw connections between topics
  for (let i = 0; i < topicPositions.length; i++) {
    for (let j = i + 1; j < topicPositions.length; j++) {
      const line = document.createElementNS(svgNS, "line");
      line.setAttribute("x1", topicPositions[i].x);
      line.setAttribute("y1", topicPositions[i].y);
      line.setAttribute("x2", topicPositions[j].x);
      line.setAttribute("y2", topicPositions[j].y);
      line.setAttribute("class", "mg-line");
      linesGroup.append(line);
    }
  }

  // Topic nodes group
  const nodesGroup = document.createElementNS(svgNS, "g");
  nodesGroup.setAttribute("class", "mg-nodes");
  svg.append(nodesGroup);

  // Create topic nodes
  const topicEls = [];
  topics.forEach((topic, i) => {
    const pos = topicPositions[i % topicPositions.length];
    const g = document.createElementNS(svgNS, "g");
    g.setAttribute("class", "mg-topic-node");
    g.setAttribute("data-topic", topic.id);
    g.setAttribute("transform", `translate(${pos.x}, ${pos.y})`);

    // Topic circle (background)
    const circle = document.createElementNS(svgNS, "circle");
    circle.setAttribute("r", "45");
    circle.setAttribute("class", `mg-topic-bg mg-topic-bg--${topic.color}`);
    g.append(circle);

    // Topic label
    const label = document.createElementNS(svgNS, "text");
    label.setAttribute("class", "mg-topic-label");
    label.setAttribute("y", "-28");
    label.setAttribute("text-anchor", "middle");
    label.textContent = topic.label;
    g.append(label);

    // Memory dots inside the topic
    const dotPositions = getDotPositions(topic.memories.length);
    topic.memories.forEach((mem, j) => {
      const dp = dotPositions[j];
      const dot = document.createElementNS(svgNS, "circle");
      dot.setAttribute("cx", dp.x);
      dot.setAttribute("cy", dp.y);
      dot.setAttribute("r", "8");
      dot.setAttribute("class", `mg-dot mg-dot--${mem.type}`);
      dot.setAttribute("data-id", mem.id);
      dot.setAttribute("tabindex", "0");
      dot.setAttribute("role", "button");
      dot.setAttribute("aria-label", mem.text);
      
      dot.addEventListener("click", () => selectMemory(mem, topic));
      dot.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          selectMemory(mem, topic);
        }
      });
      
      g.append(dot);
    });

    nodesGroup.append(g);
    topicEls.push({ el: g, topic, pos });
  });

  graphWrap.append(svg);

  // Helper: arrange dots in a small cluster
  function getDotPositions(count) {
    const positions = [];
    if (count === 1) {
      positions.push({ x: 0, y: 5 });
    } else if (count === 2) {
      positions.push({ x: -12, y: 5 }, { x: 12, y: 5 });
    } else if (count === 3) {
      positions.push({ x: -15, y: 0 }, { x: 15, y: 0 }, { x: 0, y: 18 });
    } else {
      // Grid layout for more
      const cols = Math.ceil(Math.sqrt(count));
      for (let i = 0; i < count; i++) {
        const col = i % cols;
        const row = Math.floor(i / cols);
        positions.push({
          x: (col - (cols - 1) / 2) * 18,
          y: row * 18 - 5
        });
      }
    }
    return positions;
  }

  // ═══════════════════════════════════════════
  // LEGEND
  // ═══════════════════════════════════════════
  
  const legend = el("div", { class: "mg-legend" });
  const legendItems = [
    { type: "fact", label: "Fact" },
    { type: "lesson", label: "Lesson" },
    { type: "episode", label: "Episode" },
  ];
  legendItems.forEach(item => {
    const li = el("span", { class: "mg-legend-item" },
      el("span", { class: `mg-legend-dot mg-legend-dot--${item.type}` }),
      item.label
    );
    legend.append(li);
  });

  // ═══════════════════════════════════════════
  // DETAIL PANEL
  // ═══════════════════════════════════════════
  
  const panel = el("div", { class: "mg-panel" });
  const panelTitle = el("h4", { class: "mg-panel-title" }, "Select a memory");
  const panelContent = el("div", { class: "mg-panel-content" });
  panel.append(panelTitle, panelContent);

  function selectMemory(mem, topic) {
    selectedMem = mem;
    
    // Update dots selection
    svg.querySelectorAll(".mg-dot").forEach(d => {
      d.classList.toggle("is-selected", d.dataset.id === mem.id);
    });

    // Update panel
    panelTitle.textContent = mem.text;
    panelContent.innerHTML = "";
    
    const badge = el("span", { class: `mg-panel-badge mg-panel-badge--${mem.type}` }, mem.type);
    const topic_el = el("p", { class: "mg-panel-meta" }, `Topic: ${topic.label}`);
    const strength = el("p", { class: "mg-panel-meta" }, `Strength: ${mem.strength}`);
    const id_el = el("p", { class: "mg-panel-id" }, `ID: ${mem.id}`);
    
    panelContent.append(badge, topic_el, strength);
    if (mem.date) {
      panelContent.append(el("p", { class: "mg-panel-meta" }, `Date: ${mem.date}`));
    }
    panelContent.append(id_el);
  }

  // ═══════════════════════════════════════════
  // SEARCH LOGIC
  // ═══════════════════════════════════════════
  
  // Identifier tokens: runs of letters, digits and . _ - / (trailing dots trimmed)
  function tokens(str) {
    return str.toLowerCase().split(/[^a-z0-9_.\-\/]+/)
      .map(t => t.replace(/\.+$/, ""))
      .filter(Boolean);
  }

  function holdsWords(mem, words) {
    const hay = (mem.text + " " + mem.topic.label).toLowerCase();
    return words.every(w => hay.includes(w));
  }

  function newestFirst(a, b) {
    return (b.date || "").localeCompare(a.date || "");
  }

  function runSearch() {
    matchedIds.clear();
    orderedMatches = [];

    if (query) {
      const qWords = query.split(/\s+/).filter(Boolean);
      let found = allMemories.filter(mem => {
        switch (activeMode) {
          case "words":
          case "latest":
            // Memories that hold every word of the query
            return holdsWords(mem, qWords);
          case "meaning": {
            // Stand-in for meaning: any word overlap
            const hay = (mem.text + " " + mem.topic.label).toLowerCase();
            return qWords.some(w => hay.includes(w));
          }
          case "exact": {
            // Memories that name the identifier as a whole token, in text or key
            const q = query.replace(/\.+$/, "");
            return mem.id.toLowerCase() === q ||
                   tokens(mem.text).includes(q) ||
                   tokens(mem.id).includes(q);
          }
          case "browse":
            // Memory keys under a prefix, such as "pref."
            return mem.id.toLowerCase().startsWith(query);
          default:
            return false;
        }
      });

      if (activeMode === "browse") {
        found.sort((a, b) => a.id.localeCompare(b.id));
      } else if (activeMode !== "meaning") {
        found.sort(newestFirst);
      }
      orderedMatches = found;
      found.forEach(mem => matchedIds.add(mem.id));
    }

    // Update visual state
    const newestId = activeMode === "latest" && orderedMatches.length
      ? orderedMatches[0].id : null;
    svg.querySelectorAll(".mg-dot").forEach(dot => {
      const isMatch = matchedIds.has(dot.dataset.id);
      dot.classList.toggle("is-matched", isMatch);
      dot.classList.toggle("is-dimmed", Boolean(query) && !isMatch);
      dot.classList.toggle("is-newest", dot.dataset.id === newestId);
    });

    svg.querySelectorAll(".mg-topic-node").forEach(node => {
      const topicId = node.dataset.topic;
      const topic = topics.find(t => t.id === topicId);
      const hasMatch = topic?.memories.some(m => matchedIds.has(m.id));
      node.classList.toggle("has-match", Boolean(hasMatch));
    });

    // Update result count and list
    updateResultCount();
    updateResultList();
  }

  // Ordered result list (newest first for words and latest, by key for browse)
  const resultList = el("ol", { class: "mg-results", "aria-label": "Matching memories" });
  function updateResultList() {
    resultList.innerHTML = "";
    orderedMatches.forEach(mem => {
      const label = activeMode === "browse" ? mem.id : mem.text;
      const item = el("li", {},
        el("button", {
          type: "button",
          class: "mg-result",
          onclick: () => selectMemory(mem, mem.topic)
        },
          mem.date ? el("span", { class: "mg-result-date" }, mem.date) : null,
          el("span", { class: "mg-result-text" }, label)
        )
      );
      resultList.append(item);
    });
  }

  // Result count
  const resultCount = el("p", { class: "mg-result-count" });
  function updateResultCount() {
    if (!query) {
      resultCount.textContent = `${allMemories.length} memories`;
    } else if (matchedIds.size === 0) {
      resultCount.textContent = "No matches";
    } else {
      resultCount.textContent = `${matchedIds.size} match${matchedIds.size === 1 ? "" : "es"}`;
    }
  }

  // ═══════════════════════════════════════════
  // ASSEMBLE
  // ═══════════════════════════════════════════
  
  graphCol.append(searchBox, modeCaption, modeTabs, modeHint, graphWrap, legend, resultCount, resultList);
  panelCol.append(panel);

  head.innerHTML = "";
  head.append(el("p", { class: "kw-title" }, data.title));
  body.append(layout);

  // Initialize
  updateModeHint();
  updateResultCount();
});
