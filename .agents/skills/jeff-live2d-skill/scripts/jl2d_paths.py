#!/usr/bin/env python3
"""
Shared, OS-independent path helpers for the jeff-live2d-skill scripts.

Every script resolves paths from the repository root, so the same command works on
Windows, macOS and Linux, from any current directory, and with spaces or non-ASCII
characters in the path.

Repository root resolution order:
  1. --root argument (if the script exposes it)
  2. JEFF_LIVE2D_ROOT environment variable
  3. Walk up from this file until a folder containing package.json + public/projects is found

Working layout (all relative to the repository root):
  assets/<slug>/master.png            original still (00_master)
  assets/<slug>/layer_plan.json       part breakdown + prompts + initial physics
  assets/<slug>/raw/<layer_id>.png    transparent layers produced by Nano Banana 3
  assets/<slug>/qa/round-<n>/         QA sheets and reports for each review round
  assets/<slug>/review_log.md         review round log
  public/projects/<slug>/project.json runtime project loaded by the studio
  public/projects/<slug>/layers/      cleaned runtime layers
"""

from __future__ import annotations

import os
import sys
from pathlib import Path


def force_utf8_stdout() -> None:
    """Avoid UnicodeEncodeError on Windows consoles (cp936/cp1252) when printing paths."""
    for stream in (sys.stdout, sys.stderr):
        try:
            stream.reconfigure(encoding="utf-8", errors="replace")  # type: ignore[attr-defined]
        except Exception:
            pass


def _looks_like_repo(path: Path) -> bool:
    return (path / "package.json").is_file() and (path / "public" / "projects").is_dir()


def find_repo_root(explicit: str | None = None) -> Path:
    if explicit:
        root = Path(explicit).expanduser().resolve()
        if not _looks_like_repo(root):
            raise SystemExit(f"[ERROR] --root does not look like the Jeff Live 2d repository: {root}")
        return root
    env = os.environ.get("JEFF_LIVE2D_ROOT")
    if env:
        root = Path(env).expanduser().resolve()
        if not _looks_like_repo(root):
            raise SystemExit(f"[ERROR] JEFF_LIVE2D_ROOT does not look like the Jeff Live 2d repository: {root}")
        return root
    here = Path(__file__).resolve()
    for parent in [here.parent, *here.parents]:
        if _looks_like_repo(parent):
            return parent
    cwd = Path.cwd().resolve()
    for parent in [cwd, *cwd.parents]:
        if _looks_like_repo(parent):
            return parent
    raise SystemExit(
        "[ERROR] Could not find the Jeff Live 2d repository root. "
        "Run the script from inside the repository, pass --root, or set JEFF_LIVE2D_ROOT."
    )


class ProjectPaths:
    """All paths for one character slug."""

    def __init__(self, root: Path, slug: str):
        if not slug or any(c in slug for c in '\\/:*?"<>| ') or not slug.isascii():
            raise SystemExit(f"[ERROR] Slug must be plain ASCII without spaces or path separators: {slug!r}")
        self.root = root
        self.slug = slug
        self.work = root / "assets" / slug
        self.master = self.work / "master.png"
        self.plan = self.work / "layer_plan.json"
        self.raw = self.work / "raw"
        self.qa_root = self.work / "qa"
        self.review_log = self.work / "review_log.md"
        self.snapshots = self.work / "snapshots"
        self.project_dir = root / "public" / "projects" / slug
        self.layers = self.project_dir / "layers"
        self.project_json = self.project_dir / "project.json"

    def qa_round(self, round_no: int | str) -> Path:
        out = self.qa_root / f"round-{round_no}"
        out.mkdir(parents=True, exist_ok=True)
        return out

    def rel(self, path: Path) -> str:
        """Repository-relative path with forward slashes (stable across operating systems)."""
        try:
            return path.resolve().relative_to(self.root).as_posix()
        except ValueError:
            return path.as_posix()


def add_common_args(parser) -> None:
    parser.add_argument("--slug", required=True, help="Character slug, e.g. starlit-reaper")
    parser.add_argument("--root", default=None, help="Repository root (optional, auto-detected)")


def resolve(args) -> ProjectPaths:
    force_utf8_stdout()
    return ProjectPaths(find_repo_root(getattr(args, "root", None)), args.slug)
