#!/usr/bin/env python3
"""Parse concept source strings into PDF links."""

from __future__ import annotations

import re
from pathlib import Path
from urllib.parse import quote

LECTURE_PDFS: dict[str, str] = {
    "wyk1": "SIiIW-przeszukiwanie-wyk1.pdf",
    "wyk2": "SIiIW_wyk2-gry logiczne.pdf",
    "wyk3": "SIiIW_wyk3-CSP.pdf",
    "wyk4": "SIiIW_wyk4-planowanie.pdf",
    "wyk5": "SIiIW_wyk5-wnioskowanie i RW.pdf",
    "wyk6": "SIiIW_wyk6-wprowadzenie do UM i drzew decyzyjnych.pdf",
    "wyk8": "SIiIW_wyk8-Statystyczne uczenie - prosta klasyfikacja tekstu.pdf",
    "lec7": "AIKE-lec7-ML frameworks and unsupervised ML.pdf",
    "lec9": "SIiIW-lec9-_sieci_neuronowe.pdf",
    "lec10": "SIiIW_10 Uczenie ze wzmocnieniem-skrócone.pdf",
    "lec11": "AIKE_lect11- LLMs.pdf",
    "lec12": "AIKE_lec12--semantic retrieval - RAG-agents.pdf",
}

SEGMENT_RE = re.compile(
    r"(wyk\d+|lec\d+)\s+p\.?\s*([\d\s,\-p\.]+)",
    re.IGNORECASE,
)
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
    if lecture.startswith("lec"):
        lecture = lecture.replace("lec", "lec", 1)
    page = first_page_number(match.group(2))
    if page is None:
        return None
    filename = LECTURE_PDFS.get(lecture)
    if not filename:
        return None
    encoded = quote(filename)
    return {
        "lecture": lecture,
        "page": page,
        "filename": filename,
        "url": f"/pdfs/{encoded}#page={page}",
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
