#!/usr/bin/env python3
"""
Freeze or restore a project before/after a review round (cross-platform copy, no shell commands).

  python snapshot_project.py --slug my-char --round 2            # save public/projects/<slug> -> assets/<slug>/snapshots/round-2
  python snapshot_project.py --slug my-char --round 2 --restore  # put that snapshot back
  python snapshot_project.py --slug my-char --list
"""

from __future__ import annotations

import argparse
import shutil
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from jl2d_paths import add_common_args, resolve  # noqa: E402


def main() -> None:
    parser = argparse.ArgumentParser(description="Snapshot or restore a Jeff Live 2d project.")
    add_common_args(parser)
    parser.add_argument("--round", default=None, help="Round label, e.g. 1, 2, 3, 3b")
    parser.add_argument("--restore", action="store_true", help="Restore the snapshot instead of saving one")
    parser.add_argument("--list", action="store_true", help="List snapshots")
    args = parser.parse_args()
    paths = resolve(args)

    if args.list:
        snaps = sorted(p.name for p in paths.snapshots.glob("round-*") if p.is_dir()) if paths.snapshots.exists() else []
        print("\n".join(snaps) or "(no snapshots)")
        return
    if not args.round:
        raise SystemExit("[ERROR] --round is required")

    snap = paths.snapshots / f"round-{args.round}"
    if args.restore:
        if not snap.is_dir():
            raise SystemExit(f"[ERROR] no snapshot at {paths.rel(snap)}")
        if paths.project_dir.exists():
            backup = paths.snapshots / f"before-restore-{args.round}"
            if backup.exists():
                shutil.rmtree(backup)
            shutil.copytree(paths.project_dir, backup)
            shutil.rmtree(paths.project_dir)
            print(f"[INFO] current project kept at {paths.rel(backup)}")
        shutil.copytree(snap, paths.project_dir)
        print(f"[OK] restored {paths.rel(snap)} -> {paths.rel(paths.project_dir)}")
        return

    if not paths.project_dir.is_dir():
        raise SystemExit(f"[ERROR] {paths.rel(paths.project_dir)} does not exist yet")
    if snap.exists():
        shutil.rmtree(snap)
    shutil.copytree(paths.project_dir, snap)
    print(f"[OK] snapshot saved to {paths.rel(snap)}")


if __name__ == "__main__":
    main()
