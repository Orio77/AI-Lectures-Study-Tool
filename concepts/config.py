import os
from pathlib import Path

CONCEPTS_DIR = Path(__file__).parent
WORKTREE_DIR = CONCEPTS_DIR.parent

def load_env():
    env_path = WORKTREE_DIR / ".env"
    env_vars = {}
    if env_path.is_file():
        with open(env_path, "r", encoding="utf-8") as f:
            for line in f:
                line = line.strip()
                if not line or line.startswith("#"):
                    continue
                if "=" in line:
                    key, val = line.split("=", 1)
                    env_vars[key.strip()] = val.strip()
    return env_vars

env = load_env()

PORT = int(env.get("PORT", os.environ.get("PORT", 8765)))
HOST = env.get("HOST", os.environ.get("HOST", "127.0.0.1"))
json_rel = env.get("CONCEPTS_JSON", os.environ.get("CONCEPTS_JSON", "concepts/deduplicated.json"))
JSON_PATH = (WORKTREE_DIR / json_rel).resolve()

pdfs_rel = env.get("PDFS_DIR", os.environ.get("PDFS_DIR", "."))
PDFS_DIR = (WORKTREE_DIR / pdfs_rel).resolve()
