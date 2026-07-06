#!/usr/bin/env python3
"""Verify and repair the concept dependency graph in deduplicated.json.

Only validates depends_on edges; extra fields such as learned are ignored.
"""

from __future__ import annotations

import argparse
import json
import sys
from collections import defaultdict, deque
from pathlib import Path
from config import JSON_PATH

CONCEPTS_DIR = Path(__file__).parent
DEFAULT_JSON = JSON_PATH

# Edges removed because they created cycles or reversed pedagogical order.
# Applied by `verify_graph.py --fix` and encoded in deduplicate.py DROP_DEPENDS_ON.
KNOWN_ACYCLIC_FIXES: list[tuple[str, str]] = [
    ("Uczenie nadzorowane (klasyfikacja)", "Drzewa decyzyjne – wprowadzenie i zastosowania"),
    ("Zbiory trenujący, walidacyjny i testowy oraz k-krotna walidacja krzyżowa", "Drzewa decyzyjne – wprowadzenie i zastosowania"),
    ("Zbiory trenujący, walidacyjny i testowy oraz k-krotna walidacja krzyżowa", "Uczenie nadzorowane (klasyfikacja)"),
    ("Algorytm Hill Climbing", "Algorytm ID3"),
    ("Algorytm Hill Climbing", "Zysk informacyjny (Information Gain)"),
]


class GraphReport:
    def __init__(self) -> None:
        self.errors: list[str] = []
        self.warnings: list[str] = []
        self.cycles: list[list[str]] = []

    @property
    def ok(self) -> bool:
        return not self.errors and not self.cycles


def load_concepts(path: Path) -> list[dict]:
    with open(path, encoding="utf-8") as f:
        data = json.load(f)
    if isinstance(data, dict) and "concepts" in data:
        return data["concepts"]
    if isinstance(data, list):
        return data
    raise ValueError("Expected a JSON array of concept objects or an object containing 'concepts'.")


def build_graph(concepts: list[dict]) -> tuple[dict[str, list[str]], dict[str, dict]]:
    by_name: dict[str, dict] = {}
    graph: dict[str, list[str]] = {}

    for item in concepts:
        if "concept" not in item:
            raise ValueError(f"Missing 'concept' field: {item!r}")
        name = item["concept"]
        if name in by_name:
            raise ValueError(f"Duplicate concept name: {name!r}")
        deps = item.get("depends_on", [])
        if not isinstance(deps, list):
            raise ValueError(f"'depends_on' must be a list for {name!r}")
        by_name[name] = item
        graph[name] = list(deps)

    return graph, by_name


def verify_structure(graph: dict[str, list[str]], report: GraphReport) -> None:
    names = set(graph)

    for name, deps in graph.items():
        if name in deps:
            report.errors.append(f"Self-dependency: {name!r}")
        for dep in deps:
            if dep not in names:
                report.errors.append(f"Missing dependency: {name!r} -> {dep!r}")

    roots = sorted(n for n, deps in graph.items() if not deps)
    report.warnings.append(f"Nodes: {len(graph)}, roots: {len(roots)}")
    if not roots:
        report.warnings.append("No root concepts (every node has at least one dependency).")


def find_cycles(graph: dict[str, list[str]]) -> list[list[str]]:
    """Find elementary cycles. Edge direction: node depends_on prerequisite."""
    cycles: list[list[str]] = []
    seen_keys: set[tuple[str, ...]] = set()
    state = {node: 0 for node in graph}
    stack: list[str] = []

    def normalize(nodes: list[str]) -> tuple[str, ...]:
        if not nodes:
            return tuple()
        start = min(range(len(nodes)), key=lambda i: nodes[i])
        rotated = nodes[start:] + nodes[:start]
        return tuple(rotated)

    def dfs(node: str) -> None:
        state[node] = 1
        stack.append(node)
        for dep in graph[node]:
            if dep not in graph:
                continue
            if state[dep] == 0:
                dfs(dep)
            elif state[dep] == 1:
                idx = stack.index(dep)
                cycle_nodes = stack[idx:] + [dep]
                key = normalize(cycle_nodes[:-1])
                if key not in seen_keys:
                    seen_keys.add(key)
                    cycles.append(cycle_nodes)
        stack.pop()
        state[node] = 2

    for node in sorted(graph):
        if state[node] == 0:
            dfs(node)

    return cycles


def topological_order(graph: dict[str, list[str]]) -> list[str] | None:
    """
    Return prerequisites-before-concept ordering (Kahn's algorithm).
    Edge: concept -> prerequisite means prerequisite must appear first.
    """
    in_degree = {node: len(deps) for node, deps in graph.items()}
    dependents: dict[str, list[str]] = defaultdict(list)
    for node, deps in graph.items():
        for dep in deps:
            if dep in graph:
                dependents[dep].append(node)

    ready = deque(sorted(node for node, deg in in_degree.items() if deg == 0))
    order: list[str] = []

    while ready:
        node = ready.popleft()
        order.append(node)
        for child in sorted(dependents[node]):
            in_degree[child] -= 1
            if in_degree[child] == 0:
                ready.append(child)

    return order if len(order) == len(graph) else None


def choose_edge_to_break(cycle: list[str]) -> tuple[str, str]:
    """Pick the edge most likely to be a merge artifact."""
    nodes = cycle[:-1]
    preferences = set(KNOWN_ACYCLIC_FIXES)

    for i, node in enumerate(nodes):
        dep = nodes[(i + 1) % len(nodes)]
        if (node, dep) in preferences:
            return node, dep

    # Prefer breaking edges pointing to broad foundational topics from specific methods
    ranked = []
    for i, node in enumerate(nodes):
        dep = nodes[(i + 1) % len(nodes)]
        score = 0
        if "Drzewa decyzyjne" in node or "Drzewa decyzyjne" in dep:
            score -= 1
        if dep.startswith("Uczenie nadzorowane"):
            score += 1
        ranked.append((score, node, dep))
    ranked.sort()
    return ranked[0][1], ranked[0][2]


def break_cycles(graph: dict[str, list[str]]) -> list[tuple[str, str]]:
    working = {k: list(v) for k, v in graph.items()}
    removed: list[tuple[str, str]] = []

    while True:
        cycles = find_cycles(working)
        if not cycles:
            break
        node, dep = choose_edge_to_break(cycles[0])
        if dep not in working.get(node, []):
            raise RuntimeError(f"Cannot break cycle: {' -> '.join(cycles[0])}")
        working[node].remove(dep)
        removed.append((node, dep))

    return removed


def apply_removals(concepts: list[dict], removed: list[tuple[str, str]]) -> list[dict]:
    removal_set = set(removed)
    return [
        {
            **item,
            "depends_on": [
                d for d in item.get("depends_on", []) if (item["concept"], d) not in removal_set
            ],
        }
        for item in concepts
    ]


def analyze(path: Path) -> GraphReport:
    concepts = load_concepts(path)
    graph, _ = build_graph(concepts)
    report = GraphReport()
    verify_structure(graph, report)
    report.cycles = find_cycles(graph)
    return report


def print_report(path: Path, report: GraphReport, graph_size: int) -> None:
    print(f"File: {path}")
    print(f"Nodes: {graph_size}")

    if report.errors:
        print(f"\nERRORS ({len(report.errors)}):")
        for err in report.errors:
            print(f"  - {err}")

    if report.warnings:
        print("\nINFO:")
        for msg in report.warnings:
            print(f"  - {msg}")

    if report.cycles:
        print(f"\nCYCLES ({len(report.cycles)}):")
        for i, cycle in enumerate(report.cycles, 1):
            print(f"  {i}. {' -> '.join(cycle)}")
    else:
        print("\nGraph is a DAG (no cycles).")


def main() -> int:
    if hasattr(sys.stdout, "reconfigure"):
        try:
            sys.stdout.reconfigure(encoding="utf-8")
        except Exception:
            pass

    parser = argparse.ArgumentParser(description="Verify concept dependency graph.")
    parser.add_argument("--json", type=Path, default=DEFAULT_JSON, help="Input JSON file.")
    parser.add_argument("--fix", action="store_true", help="Remove cyclic edges and write output.")
    parser.add_argument("--output", type=Path, help="Output path (--fix only; default: overwrite input).")
    parser.add_argument("--show-order", action="store_true", help="Print one valid topological order.")
    args = parser.parse_args()

    concepts = load_concepts(args.json)
    graph, _ = build_graph(concepts)
    report = analyze(args.json)

    print_report(args.json, report, len(graph))

    order = topological_order(graph)
    if order:
        print(f"\nTopological sort: OK ({len(order)} nodes)")
        if args.show_order:
            for i, name in enumerate(order, 1):
                print(f"  {i:3}. {name}")
    elif not report.cycles:
        print("\nTopological sort: FAILED (unknown reason)")

    if args.fix and report.cycles:
        removed = break_cycles(graph)
        fixed = apply_removals(concepts, removed)
        out = args.output or args.json
        with open(args.json, encoding="utf-8") as f:
            original_data = json.load(f)
        if isinstance(original_data, dict) and "concepts" in original_data:
            original_data["concepts"] = fixed
            save_payload = original_data
        else:
            save_payload = fixed
        with open(out, "w", encoding="utf-8") as f:
            json.dump(save_payload, f, ensure_ascii=False, indent=2)
            f.write("\n")
        print(f"\nRemoved {len(removed)} edge(s):")
        for node, dep in removed:
            print(f"  - {node!r} -/-> {dep!r}")
        print(f"Written: {out}")

        if find_cycles(dict(build_graph(fixed)[0])):
            print("WARNING: cycles remain after automatic fix.")
            return 1
        print("Re-verification: acyclic.")
        return 0

    return 0 if report.ok else 1


if __name__ == "__main__":
    sys.exit(main())
