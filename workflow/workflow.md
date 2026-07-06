Here is a complete workflow you can reuse for a lecture → concept graph → interactive study tool.

---

## Workflow: PDF lectures → learning graph

### 0. Prerequisites

- One PDF per lecture in a folder (e.g. `0_wykłady/`)
- A `concepts/` subfolder for JSON + scripts
- A local HTTP server (required for learn/unlearn and PDF links — `file://` will not work)

---

### 1. Extract concepts (one agent per PDF)

Run **one subagent per lecture PDF**. Each agent reads one file and outputs a JSON array.

**Agent prompt (template):**

> Extract every concept a student should learn from this lecture PDF. Output a JSON array. Each item:
> - `"concept"`: short Polish title (canonical wording you’d use on flashcards)
> - `"source"`: lecture id + page(s), e.g. `"wyk5 p.2"`, `"wyk1 p.13-14"`, `"wyk5 p.2; wyk6 p.5"` if the idea spans lectures
> - `"depends_on"`: list of **exact** `concept` strings from **this same JSON** that should be understood first (empty `[]` for roots)
>
> Rules:
> - Granularity: one examinable idea per concept, not whole sections
> - `depends_on` = pedagogical order, not just mention order
> - Only reference concepts that exist in the output
> - Prefer fewer, well-linked concepts over a flat list
> - Include page numbers from the PDF for every concept

**Output:** one file per lecture, e.g. `SIiIW_wyk1.json`, `AIKE-lec7.json`.

**Minimal schema:**

```json
[
  {
    "concept": "Formalizacja problemu jako przestrzeń stanów",
    "source": "wyk1 p.21",
    "depends_on": ["Komponenty problemu rozwiązywania"]
  }
]
```

**Naming:** use stable lecture ids (`wyk1`…`wyk6`, `wyk8`, `lec7`, `lec9`, `lec10`) matching filenames.

---

### 2. Deduplicate across lectures

Different lectures will name the same idea differently. Merge manually.

1. Read all per-lecture JSON files side by side.
2. Build a **`MERGE_MAP`**: `original title → canonical title`.
3. When merging:
   - Union `source` strings (semicolon-separated)
   - Union `depends_on`, rewriting through the map
   - Drop duplicate concepts after merge
4. Write **`deduplicated.json`** — single source of truth, wrapped in a unified data-driven format:

```json
{
  "meta": {
    "title": "AI concepts — learning graph",
    "groups": [
      { "id": "wyk1", "label": "wyk1 — Przeszukiwanie", "color": "#2563eb" },
      ...
    ],
    "pdfs": {
      "wyk1": "SIiIW-przeszukiwanie-wyk1.pdf",
      ...
    }
  },
  "concepts": [
    {
      "concept": "Formalizacja problemu jako przestrzeń stanów",
      "source": "wyk1 p.21",
      "depends_on": ["Komponenty problemu rozwiązywania"],
      "learned": 0,
      "exam_unlikely": 0
    }
  ]
}
```

**Tip:** keep merge decisions in code (`deduplicate.py`), not hand-edited JSON, so re-runs are reproducible.

---

### 3. Validate the dependency graph (DAG)

```bash
python verify_graph.py              # report errors, cycles, missing refs
python verify_graph.py --fix        # break known bad edges
```

Checks:
- every `depends_on` entry exists
- graph is **acyclic** (required for unlock logic)
- no self-loops

Cycles often appear after merges (e.g. A merged into B but both had edges to each other). Fix by dropping the weaker edge and encoding that in `KNOWN_ACYCLIC_FIXES` / `DROP_DEPENDS_ON`.

---

### 4. Optional: mark exam-unlikely concepts

Curate concepts unlikely on a theory exam (tool trivia, history, implementation detail):

```bash
python mark_exam_unlikely.py        # sets exam_unlikely: 1 + reason
```

Review `exam_unlikely_review.md`, then adjust the script’s list. These count as “done” in exam-adjusted progress bars but stay visually distinct.

---

### 5. Wire sources to PDFs

`source_links.py` parses `"wyk5 p.2"` → lecture id, page, PDF filename, URL `/pdfs/...#page=N`.

Maintain a **`LECTURE_PDFS`** map: `wyk1` → actual filename in the parent folder.

---

### 6. Build the API payload

`graph_payload.py` takes `deduplicated.json` and produces:

| Field | Purpose |
|-------|---------|
| `concepts` | enriched with `source_links` |
| `layers` | topological layers (roots = layer 0) |
| `dependents` | reverse index for “unlocks” |
| `lectures` | per-lecture concept lists + labels |
| `stats` | counts |

---

### 7. Generate the UI

```bash
python generate_graph_viz.py    # writes graph.html
```

Template includes:
- card grid by dependency layer
- learn / unlearn (persists to JSON)
- unlock states: locked → available → learned
- click concept → highlight prereqs (green) + unlocks (blue)
- lecture progress bars (solid = learned, faded = learned + exam-unlikely)
- click lecture row → tint cards from that PDF
- search, filters, open PDF at page

Regenerate after any template/JS/CSS change.

---

### 8. Run locally

```bash
python serve_graph.py           # http://127.0.0.1:8765
```

Server responsibilities:
- `GET /api/concepts` — full payload
- `POST /api/concepts/<name>/learned` — write `learned: 0|1` to `deduplicated.json`
- `GET /pdfs/<filename>` — serve lecture PDFs
- `GET /` — serve `graph.html`

**Restart the server** after Python changes (`graph_payload.py`, etc.).

---

### 9. Daily study loop

1. Open `http://127.0.0.1:8765`
2. Filter “available + learned” to focus on what you can act on now
3. Click a concept → see what it unlocks
4. **Learn** when done → unlocks become available
5. **Open source** → jump to PDF page
6. Track lecture progress in the sidebar

Progress persists in `deduplicated.json` (`learned` field).

---

## File map (reference project)

```
.env                     # local configuration settings (PORT, JSON path, PDF dir)
concepts/
  config.py              # parses configuration settings from .env
  SIiIW_wyk*.json          # per-lecture extractions (step 1)
  deduplicate.py           # merge map → deduplicated.json (step 2)
  deduplicated.json        # canonical graph + learned state + meta block
  verify_graph.py          # DAG validation/fix (step 3)
  mark_exam_unlikely.py    # optional exam tuning (step 4)
  source_links.py          # source → PDF URLs (step 5)
  graph_payload.py         # API shape (step 6)
  generate_graph_viz.py    # HTML template (step 7)
  graph.html               # generated viewer
  serve_graph.py           # local server (step 8)
```

---

## Agent + automation tips

| Step | Human vs agent |
|------|----------------|
| Extract per PDF | **Agent** (parallel, one per file) |
| Deduplicate / merge | **Human review** + scripted map |
| Fix cycles | **Human decision**, scripted `--fix` |
| Exam-unlikely | **Human curation** |
| UI / server | **Code once**, regenerate as needed |

**Extraction quality checklist:**
- [ ] Roots have `depends_on: []`
- [ ] No `depends_on` references to missing concepts
- [ ] Pages present on every concept
- [ ] Cross-lecture deps only after dedup (or use provisional names you’ll merge)

**Common pitfalls:**
- Opening `graph.html` directly — API calls fail; always use `serve_graph.py`
- Stale server process — missing API fields (e.g. `lectures`); restart after code changes
- Merge artifacts creating **cycles** — always run `verify_graph.py`
- `depends_on` strings must match `concept` **exactly** (including Polish diacritics)

---

## One-liner command sequence

```bash
cd concepts
python deduplicate.py
python verify_graph.py --fix
python mark_exam_unlikely.py      # optional
python generate_graph_viz.py
python serve_graph.py
```

---

