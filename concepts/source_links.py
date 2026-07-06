#!/usr/bin/env python3
"""Parse concept source strings into PDF links."""

from __future__ import annotations

import json
import re
from pathlib import Path
from urllib.parse import quote
from config import JSON_PATH

def _load_pdfs_and_keys():
    try:
        with open(JSON_PATH, encoding="utf-8") as f:
            data = json.load(f)
            if isinstance(data, dict):
                meta = data.get("meta", {})
                pdfs = meta.get("pdfs", {})
                keys = list(pdfs.keys())
                if "groups" in meta:
                    for g in meta["groups"]:
                        if g["id"] not in keys:
                            keys.append(g["id"])
                return pdfs, keys
    except Exception:
        pass
    return {}, []

LECTURE_PDFS, LECTURE_KEYS = _load_pdfs_and_keys()

if LECTURE_KEYS:
    keys_sorted = sorted(LECTURE_KEYS, key=len, reverse=True)
    pattern = r"\b(" + "|".join(re.escape(k) for k in keys_sorted) + r")\s+p\.?\s*([\d\s,\-p\.]+)"
else:
    pattern = r"(wyk[1-8]|lec(?:7|9|10))\s+p\.?\s*([\d\s,\-p\.]+)"

SEGMENT_RE = re.compile(pattern, re.IGNORECASE)
FIRST_PAGE_RE = re.compile(r"\d+")


def first_page_number(page_part: str) -> int | None:
    match = FIRST_PAGE_RE.search(page_part.replace(" ", ""))
    return int(match.group()) if match else None


def parse_source_segment(segment: str) -> dict | None:
    segment = segment.strip()
    if not segment:
        return None
    match = SEGMENT_RE.search(segment)
    if not match:
        return None
    lecture = match.group(1).lower()
    page = first_page_number(match.group(2))
    if page is None:
        return None
    filename = LECTURE_PDFS.get(lecture)
    if filename:
        encoded = quote(filename)
        url = f"/pdfs/{encoded}#page={page}"
    else:
        filename = ""
        url = ""
    return {
        "lecture": lecture,
        "page": page,
        "filename": filename,
        "url": url,
        "label": f"{lecture} p.{page}",
    }


def parse_source(source: str) -> list[dict]:
    if not source:
        return []
    links: list[dict] = []
    seen: set[tuple[str, int]] = set()
    for segment in source.split(";"):
        link = parse_source_segment(segment)
        if not link:
            continue
        key = (link["lecture"], link["page"])
        if key in seen:
            continue
        seen.add(key)
        links.append(link)
    return links


def attach_source_links(concepts: list[dict]) -> list[dict]:
    enriched = []
    for item in concepts:
        copy = dict(item)
        copy["source_links"] = parse_source(item.get("source", ""))
        enriched.append(copy)
    return enriched


def resolve_pdf_path(lectures_dir: Path, filename: str) -> Path | None:
    path = lectures_dir / filename
    return path if path.is_file() else None
