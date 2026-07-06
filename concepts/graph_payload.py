#!/usr/bin/env python3
"""Build API payload for the concept dependency graph viewer."""

from __future__ import annotations

from collections import defaultdict

import json
from config import JSON_PATH
from source_links import LECTURE_PDFS, attach_source_links, parse_source

def _load_meta_config():
    try:
        with open(JSON_PATH, encoding="utf-8") as f:
            data = json.load(f)
            if isinstance(data, dict):
                meta = data.get("meta", {})
                groups = meta.get("groups", [])
                order = [g["id"] for g in groups]
                labels = {g["id"]: g["label"] for g in groups}
                pdfs = meta.get("pdfs", {})
                title = meta.get("title", "Concept learning graph")
                return order, labels, pdfs, title, groups
    except Exception:
        pass
    return [], {}, {}, "Concept learning graph", []

LECTURE_ORDER, LECTURE_LABELS, LECTURE_PDFS, TITLE, GROUPS = _load_meta_config()

def lecture_sort_key(concept: dict) -> tuple[int, int, str]:
    """Sort by earliest source lecture, then page, then concept name."""
    links = concept.get("source_links") or parse_source(concept.get("source", ""))
    if not links:
        return len(LECTURE_ORDER), 0, concept.get("concept", "").lower()
    best = min(
        links,
        key=lambda link: (
            LECTURE_ORDER.index(link["lecture"]) if link["lecture"] in LECTURE_ORDER else len(LECTURE_ORDER),
            link.get("page") or 0,
        ),
    )
    lec_idx = LECTURE_ORDER.index(best["lecture"]) if best["lecture"] in LECTURE_ORDER else len(LECTURE_ORDER)
    return lec_idx, best.get("page") or 0, concept.get("concept", "").lower()


def build_lecture_index(concepts: list[dict]) -> dict[str, list[str]]:
    lecture_concepts: dict[str, list[str]] = {lec: [] for lec in LECTURE_ORDER}
    for item in concepts:
        name = item["concept"]
        lectures = {link["lecture"] for link in item.get("source_links", [])}
        for lec in lectures:
            if lec in lecture_concepts:
                lecture_concepts[lec].append(name)
    concept_by_name = {item["concept"]: item for item in concepts}
    for lec in lecture_concepts:
        lecture_concepts[lec].sort(
            key=lambda name: lecture_sort_key(concept_by_name.get(name, {"concept": name}))
        )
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
        group.sort(key=lambda name: lecture_sort_key(by_name[name]))

    learned_count = sum(1 for c in enriched if c.get("learned") == 1)
    lecture_concepts = build_lecture_index(enriched)

    return {
        "concepts": enriched,
        "levels": levels,
        "layers": layers,
        "dependents": dependents,
        "meta": {
            "title": TITLE,
            "groups": GROUPS,
        },
        "lectures": {
            "order": LECTURE_ORDER,
            "labels": LECTURE_LABELS,
            "concepts": lecture_concepts,
            "pdfs": LECTURE_PDFS,
            "colors": {g["id"]: g["color"] for g in GROUPS},
        },
        "stats": {
            "nodes": len(enriched),
            "edges": sum(len(c.get("depends_on", [])) for c in enriched),
            "layers": len(layers),
            "roots": len(layers[0]) if layers else 0,
            "learned": learned_count,
        },
    }
