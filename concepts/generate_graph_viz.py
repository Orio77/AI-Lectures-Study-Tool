#!/usr/bin/env python3
"""Generate graph.html for the interactive concept learning viewer."""

from __future__ import annotations

from pathlib import Path

CONCEPTS_DIR = Path(__file__).parent
OUTPUT_HTML = CONCEPTS_DIR / "graph.html"

HTML = r"""<!DOCTYPE html>
<html lang="pl">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>AI concepts — learning graph</title>
  <style>
    :root {
      --bg: #f6f7f9;
      --panel: #ffffff;
      --text: #1a1d21;
      --muted: #5c6570;
      --border: #dde2e8;
      --accent: #2563eb;
      --accent-soft: #dbeafe;
      --tag-bg: #eef2f7;
      --tag-hover: #dce4ef;
      --highlight: #fef3c7;
      --highlight-border: #f59e0b;
      --prereq: #059669;
      --path-end: #7c3aed;
      --path-end-soft: #ede9fe;
      --learned-bg: #ecfdf5;
      --learned-border: #10b981;
      --locked-opacity: 0.42;
      --danger: #dc2626;
      --danger-soft: #fee2e2;
    }

    * { box-sizing: border-box; }
    html, body { height: 100%; margin: 0; }
    body {
      font-family: "Segoe UI", system-ui, -apple-system, sans-serif;
      background: var(--bg);
      color: var(--text);
      display: flex;
      overflow: hidden;
    }

    #sidebar {
      width: 340px;
      min-width: 300px;
      background: var(--panel);
      border-right: 1px solid var(--border);
      display: flex;
      flex-direction: column;
      overflow: hidden;
    }

    #sidebar header {
      padding: 1rem 1rem 0.75rem;
      border-bottom: 1px solid var(--border);
    }

    h1 { font-size: 1.05rem; margin: 0 0 0.35rem; font-weight: 650; }

    .stats { font-size: 0.82rem; color: var(--muted); line-height: 1.45; }

    #search {
      width: 100%;
      margin-top: 0.75rem;
      padding: 0.55rem 0.7rem;
      border: 1px solid var(--border);
      border-radius: 8px;
      font-size: 0.92rem;
    }

    .toolbar {
      padding: 0.65rem 1rem;
      border-bottom: 1px solid var(--border);
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
    }

    .progress-wrap {
      height: 8px;
      background: var(--tag-bg);
      border-radius: 999px;
      overflow: hidden;
    }

    .progress-bar {
      height: 100%;
      background: var(--learned-border);
      width: 0%;
      transition: width 0.25s;
    }

    #lecture-progress {
      padding: 0.5rem 1rem;
      border-bottom: 1px solid var(--border);
      overflow-y: auto;
      max-height: 220px;
      flex-shrink: 0;
    }

    #lecture-progress h2 {
      margin: 0 0 0.5rem;
      font-size: 0.78rem;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: var(--muted);
      font-weight: 650;
    }

    .lecture-row {
      display: grid;
      grid-template-columns: 3.2rem 1fr auto;
      gap: 0.45rem;
      align-items: center;
      margin-bottom: 0.55rem;
      padding: 0.35rem 0.4rem;
      border-radius: 8px;
      cursor: pointer;
      transition: background 0.15s;
    }

    .lecture-row:hover { background: var(--tag-bg); }
    .lecture-row.active { background: var(--accent-soft); outline: 1px solid var(--accent); }

    .lecture-id {
      font-size: 0.72rem;
      font-weight: 700;
      color: var(--muted);
      line-height: 1.2;
    }

    .lecture-track {
      position: relative;
      height: 10px;
      background: var(--tag-bg);
      border-radius: 999px;
      overflow: hidden;
    }

    .lecture-bar {
      position: absolute;
      left: 0;
      top: 0;
      height: 100%;
      border-radius: 999px;
      transition: width 0.25s ease;
      pointer-events: none;
    }

    .lecture-bar.exam-adjusted { opacity: 0.38; z-index: 1; }
    .lecture-bar.actual { z-index: 2; box-shadow: 0 0 0 1px rgba(255,255,255,0.35) inset; }

    .lecture-pct {
      font-size: 0.68rem;
      color: var(--muted);
      white-space: nowrap;
      font-variant-numeric: tabular-nums;
      text-align: right;
      line-height: 1.25;
    }

    .lecture-legend {
      display: flex;
      justify-content: space-between;
      gap: 0.5rem;
      margin: 0 0 0.45rem;
      font-size: 0.68rem;
      color: var(--muted);
      line-height: 1.35;
    }

    .lecture-legend-cols {
      display: grid;
      grid-template-columns: 3.2rem 1fr 3.6rem;
      gap: 0.45rem;
      align-items: center;
      flex-shrink: 0;
    }

    .lecture-legend-cols span:last-child { text-align: right; }

    .card.lecture-highlight {
      border-width: 2px;
      box-shadow: 0 2px 10px rgba(0,0,0,0.06);
    }

    .card.lecture-auto { border-style: dashed; }

    label.toggle {
      font-size: 0.82rem;
      color: var(--muted);
      display: flex;
      align-items: center;
      gap: 0.4rem;
      cursor: pointer;
    }

    .sort-control {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 0.6rem;
    }

    .sort-label {
      font-size: 0.82rem;
      color: var(--muted);
      font-weight: 500;
      flex-shrink: 0;
    }

    .sort-options {
      display: flex;
      flex: 1;
      padding: 3px;
      background: var(--tag-bg);
      border: 1px solid var(--border);
      border-radius: 999px;
      gap: 2px;
    }

    .sort-btn {
      flex: 1;
      border: none;
      background: transparent;
      color: var(--muted);
      font-size: 0.78rem;
      font-weight: 600;
      padding: 0.35rem 0.55rem;
      border-radius: 999px;
      cursor: pointer;
      transition: background 0.15s, color 0.15s, box-shadow 0.15s;
      white-space: nowrap;
    }

    .sort-btn:hover:not(.active) {
      color: var(--text);
      background: rgba(255, 255, 255, 0.55);
    }

    .sort-btn.active {
      background: var(--panel);
      color: var(--accent);
      box-shadow: 0 1px 3px rgba(15, 23, 42, 0.08);
    }

    .sort-btn:focus-visible {
      outline: 2px solid var(--accent);
      outline-offset: 1px;
    }

    #layer-nav {
      padding: 0.5rem 1rem;
      border-bottom: 1px solid var(--border);
      display: flex;
      flex-wrap: wrap;
      gap: 0.35rem;
    }

    .layer-btn {
      border: 1px solid var(--border);
      background: var(--tag-bg);
      border-radius: 999px;
      padding: 0.2rem 0.55rem;
      font-size: 0.78rem;
      cursor: pointer;
    }

    .layer-btn:hover { background: var(--tag-hover); }

    #detail {
      flex: 1;
      overflow-y: auto;
      padding: 1rem;
      font-size: 0.9rem;
    }

    #detail h2 { font-size: 1rem; margin: 0 0 0.5rem; line-height: 1.35; }
    #detail .source { color: var(--muted); font-size: 0.82rem; margin-bottom: 0.85rem; }
    #detail h3 {
      font-size: 0.78rem;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: var(--muted);
      margin: 0.85rem 0 0.4rem;
    }

    .actions { display: flex; flex-wrap: wrap; gap: 0.4rem; margin: 0.75rem 0; }

    button.btn {
      border: 1px solid var(--border);
      background: var(--panel);
      border-radius: 8px;
      padding: 0.4rem 0.7rem;
      font-size: 0.82rem;
      cursor: pointer;
    }

    button.btn:hover { background: var(--tag-bg); }
    button.btn.primary { background: var(--accent); color: #fff; border-color: var(--accent); }
    button.btn.primary:hover { filter: brightness(1.05); }
    button.btn.danger { background: var(--danger-soft); color: var(--danger); border-color: #fecaca; }
    button.btn:disabled { opacity: 0.45; cursor: not-allowed; }

    #main { flex: 1; overflow-y: auto; padding: 1rem 1.25rem 2rem; }

    .banner {
      background: #fff7ed;
      border: 1px solid #fed7aa;
      color: #9a3412;
      padding: 0.65rem 0.85rem;
      border-radius: 8px;
      margin-bottom: 1rem;
      font-size: 0.85rem;
    }

    .layer-section { margin-bottom: 1.75rem; }

    .layer-header {
      position: sticky;
      top: 0;
      z-index: 2;
      background: linear-gradient(var(--bg) 70%, transparent);
      padding: 0.25rem 0 0.65rem;
      margin-bottom: 0.5rem;
    }

    .layer-header h2 { margin: 0; font-size: 0.95rem; font-weight: 650; color: var(--muted); }
    .layer-header span { font-weight: 500; color: var(--text); }

    .cards {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
      gap: 0.65rem;
    }

    .card {
      background: var(--panel);
      border: 1px solid var(--border);
      border-radius: 10px;
      padding: 0.75rem 0.85rem;
      cursor: pointer;
      transition: border-color 0.15s, box-shadow 0.15s, opacity 0.15s;
    }

    .card:hover { border-color: #b8c4d4; box-shadow: 0 2px 8px rgba(0,0,0,0.05); }
    .card.selected {
      border-color: var(--highlight-border);
      background: var(--highlight);
      opacity: 1;
      border-width: 2px;
      box-shadow: 0 2px 10px rgba(245, 158, 11, 0.2);
    }
    .card.related-prereq {
      opacity: 1;
      border-color: var(--prereq);
      border-width: 2px;
      background: #ecfdf5;
      filter: none;
    }
    .card.related-unlock {
      opacity: 1;
      border-color: var(--accent);
      border-width: 2px;
      background: var(--accent-soft);
      filter: none;
    }
    .card.related-path-end {
      opacity: 1;
      border-color: var(--path-end);
      border-width: 2px;
      background: var(--path-end-soft);
      filter: none;
      box-shadow: 0 2px 10px rgba(124, 58, 237, 0.18);
    }
    .card.path-completed {
      opacity: 1;
      border-color: var(--path-end);
      border-width: 2px;
      background: var(--path-end-soft);
      filter: none;
      box-shadow: 0 2px 10px rgba(124, 58, 237, 0.18);
    }
    .card.learned.path-completed {
      background: var(--path-end-soft);
      border-color: var(--path-end);
    }
    .card.selected.related-path-end {
      border-color: var(--path-end);
      background: var(--path-end-soft);
      box-shadow: 0 2px 10px rgba(124, 58, 237, 0.22);
    }
    .card.learned { background: var(--learned-bg); border-color: var(--learned-border); }
    .card.locked { opacity: var(--locked-opacity); }
    .card.dimmed,
    .card.dimmed.locked,
    .card.dimmed.exam-unlikely-card,
    .card.dimmed.learned { opacity: 0.35; }

    .card-title { font-size: 0.92rem; font-weight: 600; line-height: 1.35; margin-bottom: 0.35rem; }

    .badge {
      display: inline-block;
      font-size: 0.68rem;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.03em;
      padding: 0.1rem 0.4rem;
      border-radius: 4px;
      margin-bottom: 0.35rem;
    }

    .badge.learned { background: #d1fae5; color: #065f46; }
    .badge.available { background: var(--accent-soft); color: #1e40af; }
    .badge.locked { background: #f3f4f6; color: #6b7280; }
    .badge.blocked { background: #fef3c7; color: #92400e; }
    .badge.exam-unlikely { background: #f3e8ff; color: #6b21a8; }

    .card.exam-unlikely-card { border-style: dashed; }

    .card.lecture-dimmed,
    .card.lecture-dimmed.locked,
    .card.lecture-dimmed.exam-unlikely-card,
    .card.lecture-dimmed.learned { opacity: 0.22; filter: grayscale(0.15); }

    .card-source { font-size: 0.76rem; color: var(--muted); margin-bottom: 0.45rem; line-height: 1.35; }
    .tags { display: flex; flex-wrap: wrap; gap: 0.25rem; }
    .tag {
      display: inline-block;
      background: var(--tag-bg);
      border-radius: 6px;
      padding: 0.12rem 0.45rem;
      font-size: 0.74rem;
    }
    .tag.prereq { color: var(--prereq); }
    .tag.bridge {
      color: var(--path-end);
      border: 1px dashed var(--path-end);
      background: var(--path-end-soft);
    }
    .tag.path-end { color: var(--path-end); font-weight: 600; }
    .tag.count { color: var(--muted); }
    .empty { color: var(--muted); font-size: 0.9rem; padding: 2rem 0; text-align: center; }
    .linkish { color: var(--accent); cursor: pointer; }
    .linkish:hover { text-decoration: underline; }
    .source-link-list { list-style: none; padding: 0; margin: 0; }
    .source-link-list li { margin: 0.25rem 0; }

    @media (max-width: 900px) {
      body { flex-direction: column; }
      #sidebar {
        width: 100%;
        max-height: 45vh;
        border-right: none;
        border-bottom: 1px solid var(--border);
      }
    }
  </style>
</head>
<body>
  <aside id="sidebar">
    <header>
      <h1>AI concepts — learning graph</h1>
      <div class="stats" id="stats">Loading…</div>
      <input id="search" type="search" placeholder="Search concept…" autocomplete="off" />
    </header>
    <div class="toolbar">
      <div class="progress-wrap"><div class="progress-bar" id="progress-bar"></div></div>
      <label class="toggle">
        <input type="checkbox" id="filter-exam-unlikely" />
        Hide exam-unlikely concepts
      </label>
      <label class="toggle">
        <input type="checkbox" id="filter-available" />
        Show only available + learned
      </label>
      <div class="sort-control" role="group" aria-label="Sort concepts by">
        <span class="sort-label">Sort by</span>
        <div class="sort-options">
          <button type="button" class="sort-btn active" data-sort="lecture">Lecture</button>
          <button type="button" class="sort-btn" data-sort="name">Name</button>
        </div>
      </div>
    </div>
    <div id="lecture-progress">
      <h2>Lecture progress</h2>
      <div class="lecture-legend">
        <span>Solid bar = learned · faded bar behind = incl. exam-unlikely</span>
        <span class="lecture-legend-cols" aria-hidden="true"><span></span><span></span><span>learned · exam</span></span>
      </div>
      <div id="lecture-bars"></div>
    </div>
    <div id="layer-nav"></div>
    <div id="detail"><p class="stats">Loading graph…</p></div>
  </aside>
  <main id="main"><div class="empty">Loading…</div></main>

  <script>
    let DATA = null;
    let byName = {};
    let selected = null;
    let filter = "";
    let filterAvailableOnly = false;
    let hideExamUnlikely = false;
    let offline = false;
    let selectedLecture = null;
    let sortMode = "lecture";
    let pathRelated = null;
    let completedPathNodes = new Set();

    const LECTURE_ORDER = ["wyk1", "wyk2", "wyk3", "wyk4", "wyk5", "wyk6", "wyk8", "lec7", "lec9", "lec10", "lec11", "lec12"];
    const LECTURE_LABELS = {
      wyk1: "wyk1 — Przeszukiwanie",
      wyk2: "wyk2 — Gry logiczne",
      wyk3: "wyk3 — CSP",
      wyk4: "wyk4 — Planowanie",
      wyk5: "wyk5 — Wnioskowanie",
      wyk6: "wyk6 — UM i drzewa",
      wyk8: "wyk8 — Klasyfikacja tekstu",
      lec7: "lec7 — UM nienadzorowane",
      lec9: "lec9 — Sieci neuronowe",
      lec10: "lec10 — RL",
      lec11: "lec11 — LLM",
      lec12: "lec12 — RAG / wyszukiwanie semantyczne",
    };
    const LECTURE_COLORS = {
      wyk1: "#2563eb", wyk2: "#059669", wyk3: "#d97706", wyk4: "#7c3aed",
      wyk5: "#db2777", wyk6: "#0891b2", wyk8: "#4f46e5", lec7: "#65a30d",
      lec9: "#ea580c", lec10: "#be123c", lec11: "#0d9488", lec12: "#9333ea",
    };

    const statsEl = document.getElementById("stats");
    const searchEl = document.getElementById("search");
    const layerNavEl = document.getElementById("layer-nav");
    const lectureBarsEl = document.getElementById("lecture-bars");
    const detailEl = document.getElementById("detail");
    const mainEl = document.getElementById("main");
    const progressBar = document.getElementById("progress-bar");
    const filterAvailableEl = document.getElementById("filter-available");
    const filterExamUnlikelyEl = document.getElementById("filter-exam-unlikely");
    const sortButtons = Array.from(document.querySelectorAll(".sort-btn"));

    function escapeHtml(s) {
      return String(s)
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;");
    }

    function cssId(name) {
      return name.replace(/[^a-zA-Z0-9_-]/g, "_");
    }

    function isLearned(name) {
      return byName[name]?.learned === 1;
    }

    function prerequisitesMet(name) {
      const deps = byName[name]?.depends_on || [];
      return deps.every(isLearned);
    }

    function conceptState(name) {
      const c = byName[name];
      if (!c) return "locked";
      if (c.learned === 1) {
        if (!prerequisitesMet(name)) return "blocked";
        return "learned";
      }
      if (prerequisitesMet(name)) return "available";
      return "locked";
    }

    function matchesFilter(name) {
      if (!filter) return true;
      return name.toLowerCase().includes(filter.toLowerCase());
    }

    function shouldShowCard(name) {
      if (!matchesFilter(name)) return false;
      if (hideExamUnlikely && byName[name]?.exam_unlikely === 1) return false;
      if (selected && pathRelated?.all.has(name)) return true;
      if (selectedLecture && !belongsToLecture(name, selectedLecture)) return false;
      if (!filterAvailableOnly) return true;
      const state = conceptState(name);
      return state === "available" || state === "learned" || state === "blocked";
    }

    function lectureSortKey(name) {
      const links = byName[name]?.source_links || [];
      if (!links.length) return [LECTURE_ORDER.length, 0, name.toLowerCase()];
      let bestIdx = LECTURE_ORDER.length;
      let bestPage = 0;
      for (const link of links) {
        const idx = LECTURE_ORDER.indexOf(link.lecture);
        const lecIdx = idx >= 0 ? idx : LECTURE_ORDER.length;
        const page = link.page || 0;
        if (lecIdx < bestIdx || (lecIdx === bestIdx && page < bestPage)) {
          bestIdx = lecIdx;
          bestPage = page;
        }
      }
      return [bestIdx, bestPage, name.toLowerCase()];
    }

    function sortCardNames(names) {
      const copy = [...names];
      if (sortMode === "name") {
        copy.sort((a, b) => a.localeCompare(b, undefined, { sensitivity: "base" }));
      } else {
        copy.sort((a, b) => {
          const ka = lectureSortKey(a);
          const kb = lectureSortKey(b);
          return ka[0] - kb[0] || ka[1] - kb[1] || ka[2].localeCompare(kb[2], undefined, { sensitivity: "base" });
        });
      }
      return copy;
    }

    function setSortMode(mode) {
      sortMode = mode;
      sortButtons.forEach(btn => {
        btn.classList.toggle("active", btn.dataset.sort === mode);
      });
      renderMain();
    }

    function examUnlikelyBadge(c) {
      if (c?.exam_unlikely === 1) {
        return '<span class="badge exam-unlikely" title="' + escapeHtml(c.exam_unlikely_reason || "Unlikely on theory exam") + '">Exam-unlikely</span>';
      }
      return "";
    }

    function conceptLectures(name) {
      const links = byName[name]?.source_links || [];
      return new Set(links.map(l => l.lecture));
    }

    function belongsToLecture(name, lecture) {
      return conceptLectures(name).has(lecture);
    }

    function getLecturesMeta() {
      if (DATA?.lectures?.order?.length) return DATA.lectures;
      const concepts = Object.fromEntries(LECTURE_ORDER.map(lec => [lec, []]));
      for (const c of DATA?.concepts || []) {
        for (const link of c.source_links || []) {
          if (concepts[link.lecture]) concepts[link.lecture].push(c.concept);
        }
      }
      for (const lec of LECTURE_ORDER) {
        concepts[lec].sort((a, b) => a.localeCompare(b, "pl"));
      }
      return { order: LECTURE_ORDER, labels: LECTURE_LABELS, concepts };
    }

    function lectureProgress(lecture, lecturesMeta) {
      const names = lecturesMeta?.concepts?.[lecture] || [];
      let learned = 0, examAdjusted = 0;
      for (const name of names) {
        const c = byName[name];
        if (!c) continue;
        if (c.learned === 1) learned++;
        if (c.learned === 1 || c.exam_unlikely === 1) examAdjusted++;
      }
      const total = names.length;
      return {
        total,
        learned,
        examAdjusted,
        learnedPct: total ? (learned / total) * 100 : 0,
        examPct: total ? (examAdjusted / total) * 100 : 0,
      };
    }

    function renderLectureProgress() {
      if (!DATA || !lectureBarsEl) return;
      const lecturesMeta = getLecturesMeta();
      const order = lecturesMeta.order || LECTURE_ORDER;
      lectureBarsEl.innerHTML = order.map(lec => {
        const p = lectureProgress(lec, lecturesMeta);
        const color = LECTURE_COLORS[lec] || "#64748b";
        const active = selectedLecture === lec ? " active" : "";
        const label = lecturesMeta.labels?.[lec] || LECTURE_LABELS[lec] || lec;
        const learnedTitle = `${p.learned} of ${p.total} learned`;
        const examTitle = `${p.examAdjusted} of ${p.total} counted for exam prep (learned + exam-unlikely)`;
        return `
          <div class="lecture-row${active}" data-lecture="${lec}" title="${escapeHtml(label)} — click to filter by lecture">
            <div class="lecture-id">${escapeHtml(lec)}</div>
            <div class="lecture-track" title="${escapeHtml(learnedTitle)} · ${escapeHtml(examTitle)}">
              <div class="lecture-bar exam-adjusted" style="width:${p.examPct}%;background:${color}"></div>
              <div class="lecture-bar actual" style="width:${Math.max(p.learnedPct, p.learnedPct > 0 ? 1.5 : 0)}%;background:${color}"></div>
            </div>
            <div class="lecture-pct" title="${escapeHtml(learnedTitle)} · ${escapeHtml(examTitle)}">
              <div>${Math.round(p.learnedPct)}%</div>
              <div>${Math.round(p.examPct)}%</div>
            </div>
          </div>`;
      }).join("");

      lectureBarsEl.querySelectorAll(".lecture-row").forEach(row => {
        row.onclick = () => {
          const lec = row.dataset.lecture;
          selectedLecture = selectedLecture === lec ? null : lec;
          renderLectureProgress();
          renderMain();
        };
      });
    }

    function lectureCardStyle(name, state) {
      if (!selectedLecture || !belongsToLecture(name, selectedLecture)) return null;
      const color = LECTURE_COLORS[selectedLecture] || "#64748b";
      const c = byName[name];
      if (state === "learned") {
        return { borderColor: color, background: color + "22", classExtra: "lecture-highlight" };
      }
      if (c?.exam_unlikely === 1 && c.learned !== 1) {
        return { borderColor: color, background: color + "14", classExtra: "lecture-highlight lecture-auto" };
      }
      if (state === "available") {
        return { borderColor: color, background: color + "0d", classExtra: "lecture-highlight" };
      }
      if (state === "blocked") {
        return { borderColor: color, background: color + "18", classExtra: "lecture-highlight" };
      }
      return { borderColor: color + "88", background: "transparent", classExtra: "lecture-highlight" };
    }

    function isExamUnlikely(name) {
      return byName[name]?.exam_unlikely === 1;
    }

    function canTraverseNode(name) {
      if (!hideExamUnlikely) return true;
      return !isExamUnlikely(name);
    }

    function collectReachable(seedNames, getNeighbors) {
      const queue = [...seedNames];
      const visited = new Set();
      const reached = new Set();

      while (queue.length) {
        const current = queue.shift();
        if (!current || visited.has(current)) continue;
        visited.add(current);
        if (!byName[current]) continue;

        if (canTraverseNode(current)) {
          reached.add(current);
        }

        for (const next of getNeighbors(current) || []) {
          if (!visited.has(next)) queue.push(next);
        }
      }
      return reached;
    }

    function traverseForward(seedNames) {
      const queue = [...seedNames];
      const visited = new Set();
      const forward = new Set();
      const bridges = new Set();

      while (queue.length) {
        const current = queue.shift();
        if (!current || visited.has(current)) continue;
        visited.add(current);
        if (!byName[current]) continue;

        if (isExamUnlikely(current)) {
          bridges.add(current);
          if (!hideExamUnlikely) forward.add(current);
        } else {
          forward.add(current);
        }

        for (const next of DATA.dependents[current] || []) {
          if (!visited.has(next)) queue.push(next);
        }
      }
      return { forward, bridges };
    }

    function hasNonExamSuccessor(name) {
      const queue = [...(DATA.dependents[name] || [])];
      const visited = new Set();
      while (queue.length) {
        const current = queue.shift();
        if (!current || visited.has(current)) continue;
        visited.add(current);
        if (!byName[current]) continue;
        if (!isExamUnlikely(current)) return true;
        for (const next of DATA.dependents[current] || []) {
          if (!visited.has(next)) queue.push(next);
        }
      }
      return false;
    }

    function buildExamPath(name) {
      const unlockSeeds = DATA.dependents[name] || [];
      const { forward, bridges } = traverseForward(unlockSeeds);
      const endpoints = new Set();
      for (const node of forward) {
        if (!hasNonExamSuccessor(node)) endpoints.add(node);
      }
      const isDeadEnd = hideExamUnlikely && forward.size === 0;
      if (isDeadEnd) endpoints.add(name);
      return { forward, bridges, endpoints, isDeadEnd };
    }

    function getExamEndpoints() {
      const endpoints = new Set();
      for (const name of Object.keys(byName)) {
        if (hideExamUnlikely && isExamUnlikely(name)) continue;
        const hasForward = hideExamUnlikely
          ? hasNonExamSuccessor(name)
          : (DATA.dependents[name] || []).length > 0;
        if (!hasForward) endpoints.add(name);
      }
      return endpoints;
    }

    function recomputeCompletedPathNodes() {
      const completed = new Set();
      for (const ep of getExamEndpoints()) {
        if (!isLearned(ep)) continue;
        const ancestors = collectReachable(
          byName[ep]?.depends_on || [],
          node => byName[node]?.depends_on || []
        );
        let allLearned = true;
        for (const a of ancestors) {
          if (!isLearned(a)) {
            allLearned = false;
            break;
          }
        }
        if (!allLearned) continue;
        completed.add(ep);
        for (const a of ancestors) completed.add(a);
      }
      completedPathNodes = completed;
      return completed;
    }

    function relatedSets(name) {
      const prereqSeeds = byName[name]?.depends_on || [];
      const prereqs = collectReachable(prereqSeeds, node => byName[node]?.depends_on || []);
      const examPath = buildExamPath(name);
      const unlocks = examPath.forward;
      const all = new Set([name, ...prereqs, ...unlocks]);
      return {
        prereqs,
        unlocks,
        endpoints: examPath.endpoints,
        bridges: examPath.bridges,
        isDeadEnd: examPath.isDeadEnd,
        all,
        examPath,
      };
    }

    function updateStats() {
      let learned = 0, available = 0, locked = 0, blocked = 0, unlikely = 0;
      for (const name of Object.keys(byName)) {
        const s = conceptState(name);
        if (byName[name]?.exam_unlikely === 1) unlikely++;
        if (s === "learned") learned++;
        else if (s === "available") available++;
        else if (s === "blocked") blocked++;
        else locked++;
      }
      const total = Object.keys(byName).length;
      const pct = total ? Math.round((learned / total) * 100) : 0;
      progressBar.style.width = pct + "%";
      renderLectureProgress();
      statsEl.textContent =
        `${learned} learned · ${available} available · ${locked} locked` +
        (blocked ? ` · ${blocked} blocked` : "") +
        ` · ${unlikely} exam-unlikely · ${total} total`;
      if (DATA?.stats) {
        DATA.stats.learned = learned;
      }
      recomputeCompletedPathNodes();
    }

    async function loadData() {
      try {
        const res = await fetch("/api/concepts");
        if (!res.ok) throw new Error("API " + res.status);
        DATA = await res.json();
        offline = false;
      } catch (e) {
        offline = true;
        mainEl.innerHTML =
          '<div class="banner">Cannot reach server. Run <code>python serve_graph.py</code> in the concepts folder, then open <code>http://127.0.0.1:8765</code>.</div>';
        detailEl.innerHTML = "<p class='stats'>Server required for learn/unlearn and PDF links.</p>";
        statsEl.textContent = "Offline";
        return;
      }
      byName = Object.fromEntries(DATA.concepts.map(c => [c.concept, c]));
      renderLayerNav();
      renderLectureProgress();
      updateStats();
      renderMain();
      if (selected && byName[selected]) renderDetail(selected);
      else detailEl.innerHTML = "<p class='stats'>Click a concept to learn, unlearn, or open its PDF.</p>";
    }

    function renderLayerNav() {
      layerNavEl.innerHTML = "";
      (DATA.layers || []).forEach((_, i) => {
        const btn = document.createElement("button");
        btn.className = "layer-btn";
        btn.textContent = "L" + i;
        btn.onclick = () => document.getElementById("layer-" + i)?.scrollIntoView({ behavior: "smooth", block: "start" });
        layerNavEl.appendChild(btn);
      });
    }

    function stateBadge(state) {
      const labels = { learned: "Learned", available: "Available", locked: "Locked", blocked: "Blocked" };
      return `<span class="badge ${state}">${labels[state] || state}</span>`;
    }

    function renderDetail(name) {
      const c = byName[name];
      if (!c) return;
      const state = conceptState(name);
      const prereqs = c.depends_on || [];
      const unlocks = DATA.dependents[name] || [];
      const links = c.source_links || [];
      const examPath = buildExamPath(name);
      const forwardOrdered = sortCardNames([...examPath.forward]);
      const bridgesOrdered = sortCardNames([...examPath.bridges]);

      const canLearn = state === "available" && !offline;
      const canUnlearn = c.learned === 1 && !offline;

      let examPathSection = "";
      if (hideExamUnlikely) {
        if (examPath.isDeadEnd) {
          examPathSection = `
            <h3>Exam path forward (0)</h3>
            <div class="stats">No exam-relevant concepts ahead on this branch — path ends here.</div>
            ${bridgesOrdered.length
              ? `<div class="stats">Skipped bridges (exam-unlikely):</div>
                 <div class="tags">${bridgesOrdered.map(b =>
                   `<span class="tag bridge linkish" data-jump="${escapeHtml(b)}">${escapeHtml(b)}</span>`
                 ).join("")}</div>`
              : ""}`;
        } else {
          examPathSection = `
            <h3>Exam path forward (${forwardOrdered.length})</h3>
            <div class="tags">${forwardOrdered.length
              ? forwardOrdered.map(d => {
                  const isEnd = examPath.endpoints.has(d);
                  const cls = isEnd ? "tag path-end linkish" : "tag linkish";
                  return `<span class="${cls}" data-jump="${escapeHtml(d)}">${escapeHtml(d)}</span>`;
                }).join("")
              : "<span class='tag count'>none</span>"}</div>`;
        }
      }

      detailEl.innerHTML = `
        <h2>${escapeHtml(name)}</h2>
        ${stateBadge(state)}
        ${examUnlikelyBadge(c)}
        <div class="source">${escapeHtml(c.source || "")}</div>
        ${c.exam_unlikely === 1 && c.exam_unlikely_reason
          ? `<div class="stats">Exam-unlikely: ${escapeHtml(c.exam_unlikely_reason)}</div>` : ""}
        <div class="stats">Layer ${DATA.levels[name]}</div>
        <div class="actions">
          <button class="btn primary" id="btn-learn" ${canLearn ? "" : "disabled"}>Learn</button>
          <button class="btn danger" id="btn-unlearn" ${canUnlearn ? "" : "disabled"}>Unlearn</button>
          <button class="btn" id="btn-open" ${links.length ? "" : "disabled"}>Open source</button>
        </div>
        <h3>Prerequisites (${prereqs.length})</h3>
        <div class="tags">${prereqs.length
          ? prereqs.map(p => {
              const ps = conceptState(p);
              return `<span class="tag prereq linkish" data-jump="${escapeHtml(p)}" title="${ps}">${escapeHtml(p)}</span>`;
            }).join("")
          : "<span class='tag count'>none — root</span>"}</div>
        <h3>Unlocks (${unlocks.length})</h3>
        <div class="tags">${unlocks.length
          ? unlocks.map(d => `<span class="tag linkish" data-jump="${escapeHtml(d)}">${escapeHtml(d)}</span>`).join("")
          : "<span class='tag count'>none</span>"}</div>
        ${examPathSection}
        ${links.length ? `<h3>Sources</h3><ul class="source-link-list">${links.map(l =>
          `<li><span class="linkish" data-pdf="${escapeHtml(l.url)}">${escapeHtml(l.label)}</span></li>`
        ).join("")}</ul>` : ""}
      `;

      detailEl.querySelector("#btn-learn")?.addEventListener("click", e => { e.stopPropagation(); setLearned(name, 1); });
      detailEl.querySelector("#btn-unlearn")?.addEventListener("click", e => { e.stopPropagation(); setLearned(name, 0); });
      detailEl.querySelector("#btn-open")?.addEventListener("click", e => { e.stopPropagation(); openPdf(links[0]?.url); });
      detailEl.querySelectorAll("[data-jump]").forEach(el => {
        el.onclick = e => { e.stopPropagation(); selectConcept(el.dataset.jump); };
      });
      detailEl.querySelectorAll("[data-pdf]").forEach(el => {
        el.onclick = e => { e.stopPropagation(); openPdf(el.dataset.pdf); };
      });
    }

    function openPdf(url) {
      if (url) window.open(url, "_blank");
    }

    async function setLearned(name, learned) {
      if (offline) return;
      const encoded = encodeURIComponent(name);
      try {
        const res = await fetch(`/api/concepts/${encoded}/learned`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ learned }),
        });
        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          alert(err.error || "Failed to update");
          return;
        }
        const updated = await res.json();
        byName[name] = { ...byName[name], ...updated };
        const idx = DATA.concepts.findIndex(c => c.concept === name);
        if (idx >= 0) DATA.concepts[idx] = byName[name];
        updateStats();
        renderLectureProgress();
        renderMain();
        renderDetail(name);
      } catch (e) {
        alert("Network error");
      }
    }

    function renderMain() {
      if (!DATA) return;
      mainEl.innerHTML = offline ? mainEl.innerHTML : "";
      let visible = 0;
      pathRelated = selected ? relatedSets(selected) : null;
      const related = pathRelated;
      recomputeCompletedPathNodes();

      DATA.layers.forEach((names, level) => {
        const filtered = sortCardNames(names.filter(shouldShowCard));
        if (!filtered.length) return;

        const section = document.createElement("section");
        section.className = "layer-section";
        section.id = "layer-" + level;

        const header = document.createElement("div");
        header.className = "layer-header";
        const lectureNote = selectedLecture
          ? ` · <span style="color:${LECTURE_COLORS[selectedLecture]}">${escapeHtml(selectedLecture)}</span>`
          : "";
        header.innerHTML = `<h2>Layer <span>${level}</span> · ${filtered.length} concept${filtered.length === 1 ? "" : "s"}${lectureNote}</h2>`;
        section.appendChild(header);

        const cards = document.createElement("div");
        cards.className = "cards";

        filtered.forEach(name => {
          const c = byName[name];
          const state = conceptState(name);
          const card = document.createElement("article");
          card.className = "card " + state;
          if (c.exam_unlikely === 1) card.classList.add("exam-unlikely-card");
          card.id = "card-" + cssId(name);

          if (selectedLecture && belongsToLecture(name, selectedLecture)) {
            const conceptFocus = related?.all.has(name) || completedPathNodes.has(name);
            if (!conceptFocus) {
              const style = lectureCardStyle(name, state);
              if (style) {
                card.classList.add(style.classExtra);
                card.style.borderColor = style.borderColor;
                card.style.background = style.background;
              }
            }
          }

          if (selected === name) {
            card.classList.add("selected");
            if (related?.isDeadEnd && hideExamUnlikely) {
              card.classList.add("related-path-end");
            }
          } else if (completedPathNodes.has(name)) {
            card.classList.add("path-completed");
          } else if (related?.endpoints.has(name)) {
            card.classList.add("related-path-end");
          } else if (related?.unlocks.has(name)) {
            card.classList.add("related-unlock");
          } else if (related?.prereqs.has(name)) {
            card.classList.add("related-prereq");
          } else if (related && !related.all.has(name)) {
            card.classList.add("dimmed");
          }

          const prereqCount = (c.depends_on || []).length;
          const unlockCount = (DATA.dependents[name] || []).length;

          card.innerHTML = `
            ${stateBadge(state)}
            ${examUnlikelyBadge(c)}
            <div class="card-title">${escapeHtml(name)}</div>
            <div class="card-source">${escapeHtml(c.source || "")}</div>
            <div class="tags">
              <span class="tag count">${prereqCount} prereq</span>
              <span class="tag count">${unlockCount} unlocks</span>
            </div>
          `;
          card.onclick = () => selectConcept(name);
          cards.appendChild(card);
          visible++;
        });

        section.appendChild(cards);
        mainEl.appendChild(section);
      });

      if (!visible && !offline) {
        mainEl.innerHTML = `<div class="empty">No concepts match current filters.</div>`;
      }
    }

    function selectConcept(name) {
      if (!byName[name]) return;
      if (selected === name) {
        selected = null;
        detailEl.innerHTML = "<p class='stats'>Click a concept to learn, unlearn, or open its PDF.</p>";
        renderMain();
        return;
      }
      selected = name;
      renderDetail(name);
      renderMain();
      document.getElementById("card-" + cssId(name))?.scrollIntoView({ behavior: "smooth", block: "center" });
    }

    searchEl.addEventListener("input", () => {
      filter = searchEl.value.trim();
      renderMain();
    });

    filterAvailableEl.addEventListener("change", () => {
      filterAvailableOnly = filterAvailableEl.checked;
      renderMain();
    });

    filterExamUnlikelyEl.addEventListener("change", () => {
      hideExamUnlikely = filterExamUnlikelyEl.checked;
      renderMain();
      if (selected && byName[selected]) renderDetail(selected);
    });

    sortButtons.forEach(btn => {
      btn.addEventListener("click", () => setSortMode(btn.dataset.sort));
    });

    loadData();
  </script>
</body>
</html>
"""


def main() -> None:
    OUTPUT_HTML.write_text(HTML, encoding="utf-8")
    print(f"Written {OUTPUT_HTML}")
    print("Start server: python serve_graph.py")


if __name__ == "__main__":
    main()
