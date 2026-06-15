#!/usr/bin/env python3
"""Add learned: 0 to concepts missing the field (idempotent)."""

import json
from pathlib import Path

CONCEPTS_DIR = Path(__file__).parent
JSON_PATH = CONCEPTS_DIR / "deduplicated.json"


def main() -> None:
    with open(JSON_PATH, encoding="utf-8") as f:
        concepts = json.load(f)

    updated = 0
    for item in concepts:
        if "learned" not in item:
            item["learned"] = 0
            updated += 1
        elif item["learned"] not in (0, 1):
            item["learned"] = 1 if item["learned"] else 0
            updated += 1

    with open(JSON_PATH, "w", encoding="utf-8") as f:
        json.dump(concepts, f, ensure_ascii=False, indent=2)
        f.write("\n")

    print(f"Updated {updated} concept(s) in {JSON_PATH} ({len(concepts)} total)")


if __name__ == "__main__":
    main()
