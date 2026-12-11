#!/usr/bin/env python3
"""Collect an image the agent just downloaded from Google Flow into the project.

The agent drives Google Flow in the browser and clicks Download; the browser saves the file
to the Downloads folder. This script takes the newest image there (optionally newer than
--since seconds ago), converts it to PNG (keeping alpha if present), writes it to the target
path inside assets/<slug>/ and removes the downloaded original.

  python .agents/skills/jeff-live2d-skill/scripts/flow_collect.py --slug <slug> --to master_candidates/A.png
  python .agents/skills/jeff-live2d-skill/scripts/flow_collect.py --slug <slug> --to raw/08b_bang_left.png --require-alpha

A batch download (zip, from x2/x4 outputs) is read in memory and saved as <name>_1.png, <name>_2.png ...

Works on Windows / macOS / Linux. The Downloads folder defaults to ~/Downloads; override with
--downloads or the JEFF_DOWNLOADS_DIR environment variable.
"""
from __future__ import annotations

import argparse
import os
import sys
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from jl2d_paths import add_common_args, force_utf8_stdout, resolve  # noqa: E402

IMAGE_EXT = {".png", ".jpg", ".jpeg", ".webp"}
ARCHIVE_EXT = {".zip"}  # Flow's "Download batch" (x2 / x4 outputs) saves a zip


def newest_image(folder: Path, since: float | None) -> Path | None:
    files = [p for p in folder.iterdir() if p.is_file() and p.suffix.lower() in IMAGE_EXT | ARCHIVE_EXT
             and not p.name.endswith((".crdownload", ".part", ".download"))]
    if since is not None:
        files = [p for p in files if p.stat().st_mtime >= time.time() - since]
    return max(files, key=lambda p: p.stat().st_mtime, default=None)


def convert(im, require_alpha: bool, name: str):
    has_alpha = im.mode in ("RGBA", "LA") or (im.mode == "P" and "transparency" in im.info)
    if require_alpha and not has_alpha:
        raise SystemExit(f"[ERROR] {name} has no alpha channel: regenerate it with a transparent background in Flow")
    if has_alpha:
        im = im.convert("RGBA")
        if require_alpha and im.getextrema()[3][0] == 255:
            raise SystemExit(f"[ERROR] {name} is fully opaque: regenerate it with a transparent background")
    else:
        im = im.convert("RGB")
    return im, has_alpha


def save_batch(src: Path, target: Path, args, paths) -> None:
    """Read the images of a Flow batch zip in memory (no extraction to disk) and save <stem>_1.png, <stem>_2.png ..."""
    import io
    import zipfile
    from PIL import Image

    with zipfile.ZipFile(src) as zf:
        members = sorted(n for n in zf.namelist()
                         if not n.endswith("/") and Path(n).suffix.lower() in IMAGE_EXT)
        if not members:
            raise SystemExit(f"[ERROR] {src.name} contains no images")
        for i, name in enumerate(members, 1):
            im = Image.open(io.BytesIO(zf.read(name)))
            im, has_alpha = convert(im, args.require_alpha, Path(name).name)
            out = target.with_name(f"{target.stem}_{i}.png")
            out.parent.mkdir(parents=True, exist_ok=True)
            im.save(out)
            print(f"[OK] {src.name}:{Path(name).name} ({im.size[0]}x{im.size[1]}, "
                  f"{'RGBA' if has_alpha else 'RGB'}) -> {paths.rel(out)}")


def main() -> None:
    force_utf8_stdout()
    ap = argparse.ArgumentParser(description="Move the newest Flow download into assets/<slug>/ as PNG.")
    add_common_args(ap)
    ap.add_argument("--to", required=True, help="Target path relative to assets/<slug>/, e.g. master_candidates/A.png")
    ap.add_argument("--downloads", default=os.environ.get("JEFF_DOWNLOADS_DIR", str(Path.home() / "Downloads")))
    ap.add_argument("--since", type=float, default=600, help="Only accept files downloaded in the last N seconds")
    ap.add_argument("--wait", type=float, default=20, help="Seconds to wait for the download to appear")
    ap.add_argument("--require-alpha", action="store_true", help="Fail if the image has no transparency (layers)")
    ap.add_argument("--keep", action="store_true", help="Keep the original file in Downloads")
    args = ap.parse_args()

    from PIL import Image

    paths = resolve(args)
    target = (paths.work / args.to).resolve()
    if paths.work.resolve() not in target.parents:
        raise SystemExit("[ERROR] --to must stay inside assets/<slug>/")
    folder = Path(args.downloads).expanduser()
    deadline = time.time() + args.wait
    src = None
    while time.time() <= deadline:
        src = newest_image(folder, args.since)
        if src is not None:
            size = src.stat().st_size
            time.sleep(0.5)
            if src.exists() and src.stat().st_size == size:
                break
        time.sleep(1)
    if src is None:
        raise SystemExit(f"[ERROR] no image downloaded to {folder} in the last {args.since:.0f}s")

    if src.suffix.lower() in ARCHIVE_EXT:
        save_batch(src, target, args, paths)
        if not args.keep:
            src.unlink()
        return

    im = Image.open(src)
    has_alpha = im.mode in ("RGBA", "LA") or (im.mode == "P" and "transparency" in im.info)
    if args.require_alpha and not has_alpha:
        raise SystemExit(f"[ERROR] {src.name} has no alpha channel: regenerate it with a transparent background in Flow")
    if has_alpha:
        im = im.convert("RGBA")
        if im.getextrema()[3][0] == 255 and args.require_alpha:
            raise SystemExit(f"[ERROR] {src.name} is fully opaque: regenerate it with a transparent background")
    else:
        im = im.convert("RGB")
    target.parent.mkdir(parents=True, exist_ok=True)
    im.save(target)
    if not args.keep:
        src.unlink()
    print(f"[OK] {src.name} ({im.size[0]}x{im.size[1]}, {'RGBA' if has_alpha else 'RGB'}) -> {paths.rel(target)}")


if __name__ == "__main__":
    main()
