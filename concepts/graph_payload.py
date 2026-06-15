#!/usr/bin/env python3
"""Build API payload for the concept dependency graph viewer."""

from __future__ import annotations

from collections import defaultdict

from source_links import LECTURE_PDFS, attach_source_links

LECTURE_ORDER = [
    "wyk1", "wyk2", "wyk3", "wyk4", "wyk5", "wyk6", "wyk8", "lec7", "lec9", "lec10",
]

LECTURE_LABELS: dict[str, str] = {
    "wyk1": "wyk1 — Przeszukiwanie",
    "wyk2": "wyk2 — Gry logiczne",
    "wyk3": "wyk3 — CSP",
    "wyk4": "wyk4 — Planowanie",
    "wyk5": "wyk5 — Wnioskowanie",
    "wyk6": "wyk6 — UM i drzewa",
    "wyk8": "wyk8 — Klasyfikacja tekstu",
    "lec7": "lec7 — UM nienadzorowane",
    "lec9": "lec9 — Sieci neuronowe",
    "lec10": "lec10 — RL",
}


def build_lecture_index(concepts: list[dict]) -> dict[str, list[str]]:
    lecture_concepts: dict[str, list[str]] = {lec: [] for lec in LECTURE_ORDER}
    for item in concepts:
        name = item["concept"]
        lectures = {link["lecture"] for link in item.get("source_links", [])}
        for lec in lectures:
            if lec in lecture_concepts:
                lecture_concepts[lec].append(name)
    for lec in lecture_concepts:
        lecture_concepts[lec].sort(key=str.lower)
    return lecture_concepts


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


def build_payload(concepts: list[dict]) -> dict:
    enriched = attach_source_links(concepts)
    by_name, deps, dependents = build_indexes(enriched)
    levels = assign_layers(deps)
    max_level = max(levels.values()) if levels else 0

    layers: list[list[str]] = [[] for _ in range(max_level + 1)]
    for name, level in levels.items():
        layers[level].append(name)
    for group in layers:
        group.sort(key=str.lower)

    learned_count = sum(1 for c in enriched if c.get("learned") == 1)
    lecture_concepts = build_lecture_index(enriched)

    return {
        "concepts": enriched,
        "levels": levels,
        "layers": layers,
        "dependents": dependents,
        "lectures": {
            "order": LECTURE_ORDER,
            "labels": LECTURE_LABELS,
            "concepts": lecture_concepts,
            "pdfs": LECTURE_PDFS,
        },
        "stats": {
            "nodes": len(enriched),
            "edges": sum(len(c.get("depends_on", [])) for c in enriched),
            "layers": len(layers),
            "roots": len(layers[0]) if layers else 0,
            "learned": learned_count,
        },
    }
