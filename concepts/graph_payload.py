#!/usr/bin/env python3
"""Build API payload for the concept dependency graph viewer."""

from __future__ import annotations

from collections import defaultdict

from source_links import attach_source_links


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

    return {
        "concepts": enriched,
        "levels": levels,
        "layers": layers,
        "dependents": dependents,
        "stats": {
            "nodes": len(enriched),
            "edges": sum(len(c.get("depends_on", [])) for c in enriched),
            "layers": len(layers),
            "roots": len(layers[0]) if layers else 0,
            "learned": learned_count,
        },
    }
