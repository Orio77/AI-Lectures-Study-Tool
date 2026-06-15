#!/usr/bin/env python3
"""Generate a self-contained scrollable HTML viewer for the concept dependency graph."""

from __future__ import annotations

import json
from collections import defaultdict
from pathlib import Path

CONCEPTS_DIR = Path(__file__).parent
INPUT_JSON = CONCEPTS_DIR / "deduplicated.json"
OUTPUT_HTML = CONCEPTS_DIR / "graph.html"


def load_concepts() -> list[dict]:
    with open(INPUT_JSON, encoding="utf-8") as f:
        return json.load(f)


def build_indexes(concepts: list[dict]) -> tuple[dict[str, dict], dict[str, list[str]], dict[str, list[str]]]:
    by_name = {c["concept"]: c for c in concepts}
    deps: dict[str, list[str]] = {c["concept"]: list(c.get("depends_on", [])) for c in concepts}
    dependents: dict[str, list[str]] = defaultdict(list)
    for name, prerequisites in deps.items():
        for pre in prerequisites:
            if pre in by_name:
                dependents[pre].append(name)
    for key in dependents:
        dependents[key].sort()
    return by_name, deps, dict(dependents)


def assign_layers(deps: dict[str, list[str]]) -> dict[str, int]:
    level: dict[str, int] = {}
    visiting: set[str] = set()

    def depth(name: str) -> int:
        if name in level:
            return level[name]
        if name in visiting:
            return 0
        visiting.add(name)
        prerequisites = deps.get(name, [])
        value = 0 if not prerequisites else 1 + max(depth(p) for p in prerequisites)
        visiting.remove(name)
        level[name] = value
        return value

    for name in sorted(deps):
        depth(name)
    return level


def main() -> None:
    concepts = load_concepts()
    by_name, deps, dependents = build_indexes(concepts)
    levels = assign_layers(deps)
    max_level = max(levels.values()) if levels else 0

    layers: list[list[str]] = [[] for _ in range(max_level + 1)]
    for name, level in levels.items():
        layers[level].append(name)
    for group in layers:
        group.sort(key=str.lower)

    payload = {
        "concepts": concepts,
        "levels": levels,
        "layers": layers,
        "dependents": dependents,
        "stats": {
            "nodes": len(concepts),
            "edges": sum(len(c.get("depends_on", [])) for c in concepts),
            "layers": len(layers),
            "roots": len(layers[0]) if layers else 0,
        },
    }

    data_json = json.dumps(payload, ensure_ascii=False)
    html = HTML_TEMPLATE.replace("__DATA__", data_json)

    OUTPUT_HTML.write_text(html, encoding="utf-8")
    print(f"Written {OUTPUT_HTML} ({len(concepts)} concepts, {len(layers)} layers)")


HTML_TEMPLATE = r"""<!DOCTYPE html>
<html lang="pl">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Concept dependency graph</title>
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
      --dependent: #7c3aed;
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
      width: 320px;
      min-width: 280px;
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

    h1 {
      font-size: 1.05rem;
      margin: 0 0 0.35rem;
      font-weight: 650;
    }

    .stats {
      font-size: 0.82rem;
      color: var(--muted);
      line-height: 1.45;
    }

    #search {
      width: 100%;
      margin-top: 0.75rem;
      padding: 0.55rem 0.7rem;
      border: 1px solid var(--border);
      border-radius: 8px;
      font-size: 0.92rem;
    }

    #layer-nav {
      padding: 0.75rem 1rem;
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
    .layer-btn.active {
      background: var(--accent-soft);
      border-color: var(--accent);
      color: #1e40af;
    }

    #detail {
      flex: 1;
      overflow-y: auto;
      padding: 1rem;
      font-size: 0.9rem;
    }

    #detail h2 {
      font-size: 1rem;
      margin: 0 0 0.5rem;
      line-height: 1.35;
    }

    #detail .source {
      color: var(--muted);
      font-size: 0.82rem;
      margin-bottom: 0.85rem;
    }

    #detail h3 {
      font-size: 0.78rem;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: var(--muted);
      margin: 0.85rem 0 0.4rem;
    }

    #main {
      flex: 1;
      overflow-y: auto;
      padding: 1rem 1.25rem 2rem;
    }

    .layer-section {
      margin-bottom: 1.75rem;
    }

    .layer-header {
      position: sticky;
      top: 0;
      z-index: 2;
      background: linear-gradient(var(--bg) 70%, transparent);
      padding: 0.25rem 0 0.65rem;
      margin-bottom: 0.5rem;
    }

    .layer-header h2 {
      margin: 0;
      font-size: 0.95rem;
      font-weight: 650;
      color: var(--muted);
    }

    .layer-header span {
      font-weight: 500;
      color: var(--text);
    }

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
      transition: border-color 0.15s, box-shadow 0.15s;
    }

    .card:hover {
      border-color: #b8c4d4;
      box-shadow: 0 2px 8px rgba(0,0,0,0.05);
    }

    .card.selected {
      border-color: var(--highlight-border);
      background: var(--highlight);
    }

    .card.dimmed { opacity: 0.35; }

    .card-title {
      font-size: 0.92rem;
      font-weight: 600;
      line-height: 1.35;
      margin-bottom: 0.35rem;
    }

    .card-source {
      font-size: 0.76rem;
      color: var(--muted);
      margin-bottom: 0.45rem;
      line-height: 1.35;
    }

    .tags { display: flex; flex-wrap: wrap; gap: 0.25rem; }

    .tag {
      display: inline-block;
      background: var(--tag-bg);
      border-radius: 6px;
      padding: 0.12rem 0.45rem;
      font-size: 0.74rem;
      line-height: 1.35;
      max-width: 100%;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .tag.prereq { color: var(--prereq); }
    .tag.count { color: var(--muted); }

    .empty {
      color: var(--muted);
      font-size: 0.9rem;
      padding: 2rem 0;
      text-align: center;
    }

    .linkish {
      color: var(--accent);
      cursor: pointer;
      text-decoration: none;
    }

    .linkish:hover { text-decoration: underline; }

    @media (max-width: 900px) {
      body { flex-direction: column; }
      #sidebar {
        width: 100%;
        max-height: 42vh;
        border-right: none;
        border-bottom: 1px solid var(--border);
      }
    }
  </style>
</head>
<body>
  <aside id="sidebar">
    <header>
      <h1>AI concepts — dependency graph</h1>
      <div class="stats" id="stats"></div>
      <input id="search" type="search" placeholder="Search concept…" autocomplete="off" />
    </header>
    <div id="layer-nav"></div>
    <div id="detail">
      <p class="stats">Click a concept to see prerequisites and dependents.</p>
    </div>
  </aside>
  <main id="main"></main>

  <script>
    const DATA = __DATA__;
    const byName = Object.fromEntries(DATA.concepts.map(c => [c.concept, c]));
    let selected = null;
    let filter = "";

    const statsEl = document.getElementById("stats");
    const searchEl = document.getElementById("search");
    const layerNavEl = document.getElementById("layer-nav");
    const detailEl = document.getElementById("detail");
    const mainEl = document.getElementById("main");

    statsEl.textContent =
      `${DATA.stats.nodes} concepts · ${DATA.stats.edges} dependencies · ${DATA.stats.layers} layers · ${DATA.stats.roots} roots`;

    function matchesFilter(name) {
      if (!filter) return true;
      return name.toLowerCase().includes(filter.toLowerCase());
    }

    function relatedSet(name) {
      const set = new Set([name]);
      (byName[name]?.depends_on || []).forEach(n => set.add(n));
      (DATA.dependents[name] || []).forEach(n => set.add(n));
      return set;
    }

    function renderLayerNav() {
      layerNavEl.innerHTML = "";
      DATA.layers.forEach((_, i) => {
        const btn = document.createElement("button");
        btn.className = "layer-btn";
        btn.textContent = `L${i}`;
        btn.title = `Layer ${i}`;
        btn.onclick = () => {
          document.getElementById(`layer-${i}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
        };
        layerNavEl.appendChild(btn);
      });
    }

    function renderDetail(name) {
      const c = byName[name];
      if (!c) return;
      const prereqs = c.depends_on || [];
      const deps = DATA.dependents[name] || [];

      detailEl.innerHTML = `
        <h2>${escapeHtml(name)}</h2>
        <div class="source">${escapeHtml(c.source || "")}</div>
        <div class="stats">Layer ${DATA.levels[name]}</div>
        <h3>Prerequisites (${prereqs.length})</h3>
        <div class="tags">${prereqs.length
          ? prereqs.map(p => `<span class="tag prereq linkish" data-jump="${escapeAttr(p)}">${escapeHtml(p)}</span>`).join("")
          : "<span class='tag count'>none — root concept</span>"}</div>
        <h3>Unlocks (${deps.length})</h3>
        <div class="tags">${deps.length
          ? deps.map(d => `<span class="tag linkish" data-jump="${escapeAttr(d)}">${escapeHtml(d)}</span>`).join("")
          : "<span class='tag count'>none</span>"}</div>
      `;

      detailEl.querySelectorAll("[data-jump]").forEach(el => {
        el.onclick = (e) => {
          e.stopPropagation();
          selectConcept(el.dataset.jump);
        };
      });
    }

    function renderMain() {
      mainEl.innerHTML = "";
      let visible = 0;
      const highlight = selected ? relatedSet(selected) : null;

      DATA.layers.forEach((names, level) => {
        const filtered = names.filter(matchesFilter);
        if (!filtered.length) return;

        const section = document.createElement("section");
        section.className = "layer-section";
        section.id = `layer-${level}`;

        const header = document.createElement("div");
        header.className = "layer-header";
        header.innerHTML = `<h2>Layer <span>${level}</span> · ${filtered.length} concept${filtered.length === 1 ? "" : "s"}</h2>`;
        section.appendChild(header);

        const cards = document.createElement("div");
        cards.className = "cards";

        filtered.forEach(name => {
          const c = byName[name];
          const prereqCount = (c.depends_on || []).length;
          const unlockCount = (DATA.dependents[name] || []).length;
          const card = document.createElement("article");
          card.className = "card";
          if (selected === name) card.classList.add("selected");
          else if (highlight && !highlight.has(name)) card.classList.add("dimmed");

          card.id = `card-${cssId(name)}`;
          card.innerHTML = `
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

      if (!visible) {
        mainEl.innerHTML = `<div class="empty">No concepts match “${escapeHtml(filter)}”.</div>`;
      }
    }

    function selectConcept(name) {
      if (!byName[name]) return;
      selected = name;
      renderDetail(name);
      renderMain();
      document.getElementById(`card-${cssId(name)}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
      const level = DATA.levels[name];
      document.getElementById(`layer-${level}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
    }

    function cssId(name) {
      return name.replace(/[^a-zA-Z0-9_-]/g, "_");
    }

    function escapeHtml(s) {
      return String(s)
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;");
    }

    function escapeAttr(s) {
      return escapeHtml(s).replaceAll("'", "&#39;");
    }

    searchEl.addEventListener("input", () => {
      filter = searchEl.value.trim();
      renderMain();
    });

    renderLayerNav();
    renderMain();
  </script>
</body>
</html>
"""


if __name__ == "__main__":
    main()
