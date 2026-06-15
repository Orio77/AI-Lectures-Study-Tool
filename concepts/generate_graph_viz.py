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

    label.toggle {
      font-size: 0.82rem;
      color: var(--muted);
      display: flex;
      align-items: center;
      gap: 0.4rem;
      cursor: pointer;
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
    .card.selected { border-color: var(--highlight-border); background: var(--highlight); }
    .card.learned { background: var(--learned-bg); border-color: var(--learned-border); }
    .card.locked { opacity: var(--locked-opacity); }
    .card.dimmed { opacity: 0.35; }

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

    .card.exam-unlikely-card { border-style: dashed; opacity: 0.88; }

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

    const statsEl = document.getElementById("stats");
    const searchEl = document.getElementById("search");
    const layerNavEl = document.getElementById("layer-nav");
    const detailEl = document.getElementById("detail");
    const mainEl = document.getElementById("main");
    const progressBar = document.getElementById("progress-bar");
    const filterAvailableEl = document.getElementById("filter-available");
    const filterExamUnlikelyEl = document.getElementById("filter-exam-unlikely");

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
      if (!filterAvailableOnly) return true;
      const state = conceptState(name);
      return state === "available" || state === "learned" || state === "blocked";
    }

    function examUnlikelyBadge(c) {
      if (c?.exam_unlikely === 1) {
        return '<span class="badge exam-unlikely" title="' + escapeHtml(c.exam_unlikely_reason || "Unlikely on theory exam") + '">Exam-unlikely</span>';
      }
      return "";
    }

    function relatedSet(name) {
      const set = new Set([name]);
      (byName[name]?.depends_on || []).forEach(n => set.add(n));
      (DATA.dependents[name] || []).forEach(n => set.add(n));
      return set;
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
      statsEl.textContent =
        `${learned} learned · ${available} available · ${locked} locked` +
        (blocked ? ` · ${blocked} blocked` : "") +
        ` · ${unlikely} exam-unlikely · ${total} total`;
      if (DATA?.stats) {
        DATA.stats.learned = learned;
      }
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

      const canLearn = state === "available" && !offline;
      const canUnlearn = c.learned === 1 && !offline;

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
      const highlight = selected ? relatedSet(selected) : null;

      DATA.layers.forEach((names, level) => {
        const filtered = names.filter(shouldShowCard);
        if (!filtered.length) return;

        const section = document.createElement("section");
        section.className = "layer-section";
        section.id = "layer-" + level;

        const header = document.createElement("div");
        header.className = "layer-header";
        header.innerHTML = `<h2>Layer <span>${level}</span> · ${filtered.length} concept${filtered.length === 1 ? "" : "s"}</h2>`;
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
          if (selected === name) card.classList.add("selected");
          else if (highlight && !highlight.has(name)) card.classList.add("dimmed");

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
