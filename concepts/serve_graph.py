#!/usr/bin/env python3
"""
Local server for the interactive concept learning graph.

Usage:
  cd concepts
  python generate_graph_viz.py   # rebuild graph.html after template changes
  python serve_graph.py          # open http://127.0.0.1:8765

Persists learned/unlearned state to deduplicated.json via POST API.
Serves lecture PDFs from the parent folder for "Open source" links.
"""

from __future__ import annotations

import json
import mimetypes
import os
import sys
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlparse

from graph_payload import build_payload

from config import HOST, PORT, JSON_PATH, PDFS_DIR
CONCEPTS_DIR = Path(__file__).parent
GRAPH_HTML = CONCEPTS_DIR / "graph.html"


def load_concepts() -> list[dict]:
    with open(JSON_PATH, encoding="utf-8") as f:
        data = json.load(f)
    if isinstance(data, dict) and "concepts" in data:
        return data["concepts"]
    return data


def save_concepts(concepts: list[dict]) -> None:
    try:
        with open(JSON_PATH, encoding="utf-8") as f:
            original = json.load(f)
    except Exception:
        original = None
    if isinstance(original, dict) and "concepts" in original:
        original["concepts"] = concepts
        payload = original
    else:
        payload = concepts
    tmp = JSON_PATH.with_suffix(".json.tmp")
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(payload, f, ensure_ascii=False, indent=2)
        f.write("\n")
    os.replace(tmp, JSON_PATH)


def set_learned(concept_name: str, learned: int) -> dict | None:
    concepts = load_concepts()
    for item in concepts:
        if item["concept"] == concept_name:
            item["learned"] = 1 if learned else 0
            save_concepts(concepts)
            enriched = build_payload(concepts)
            for c in enriched["concepts"]:
                if c["concept"] == concept_name:
                    return c
            return item
    return None


class GraphHandler(BaseHTTPRequestHandler):
    def log_message(self, format: str, *args) -> None:
        sys.stderr.write("%s - %s\n" % (self.address_string(), format % args))

    def _send_json(self, status: int, payload: object) -> None:
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def _send_bytes(self, status: int, body: bytes, content_type: str) -> None:
        self.send_response(status)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def _read_json_body(self) -> dict:
        length = int(self.headers.get("Content-Length", 0))
        raw = self.rfile.read(length) if length else b"{}"
        return json.loads(raw.decode("utf-8"))

    def do_GET(self) -> None:
        path = urlparse(self.path).path

        if path == "/api/concepts":
            payload = build_payload(load_concepts())
            self._send_json(200, payload)
            return

        if path == "/" or path == "/graph.html":
            if not GRAPH_HTML.is_file():
                self._send_json(404, {"error": "graph.html not found; run generate_graph_viz.py"})
                return
            body = GRAPH_HTML.read_bytes()
            self._send_bytes(200, body, "text/html; charset=utf-8")
            return

        if path.startswith("/pdfs/"):
            filename = unquote(path[len("/pdfs/") :])
            if ".." in filename or filename.startswith("/"):
                self.send_error(403)
                return
            pdf_path = PDFS_DIR / filename
            if not pdf_path.is_file():
                self.send_error(404)
                return
            body = pdf_path.read_bytes()
            content_type = mimetypes.guess_type(filename)[0] or "application/pdf"
            self._send_bytes(200, body, content_type)
            return

        self.send_error(404)

    def do_POST(self) -> None:
        path = urlparse(self.path).path
        prefix = "/api/concepts/"
        suffix = "/learned"

        if path.startswith(prefix) and path.endswith(suffix):
            encoded_name = path[len(prefix) : -len(suffix)]
            concept_name = unquote(encoded_name)
            try:
                body = self._read_json_body()
            except json.JSONDecodeError:
                self._send_json(400, {"error": "Invalid JSON body"})
                return
            learned = body.get("learned")
            if learned not in (0, 1):
                self._send_json(400, {"error": "learned must be 0 or 1"})
                return
            updated = set_learned(concept_name, learned)
            if updated is None:
                self._send_json(404, {"error": f"Concept not found: {concept_name}"})
                return
            self._send_json(200, updated)
            return

        self.send_error(404)


def main() -> None:
    if not JSON_PATH.is_file():
        print(f"Missing {JSON_PATH}", file=sys.stderr)
        sys.exit(1)
    if not GRAPH_HTML.is_file():
        print("Warning: graph.html missing; run generate_graph_viz.py first", file=sys.stderr)

    server = ThreadingHTTPServer((HOST, PORT), GraphHandler)
    url = f"http://{HOST}:{PORT}"
    print(f"Serving {url}")
    print(f"  JSON: {JSON_PATH}")
    print(f"  PDFs: {PDFS_DIR}")
    print("Press Ctrl+C to stop.")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nStopped.")
        server.server_close()


if __name__ == "__main__":
    main()
