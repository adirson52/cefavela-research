"""Build a static Pages artifact from an explicit public allowlist; no dependencies."""
from __future__ import annotations
import argparse
import hashlib
import json
from pathlib import Path, PurePosixPath
import shutil

# .nojekyll is a legacy build marker, not a public URL served by GitHub Pages.
ROOT_FILES = {"index.html", "contribuir.html", "studies.json", "README.md"}
PUBLIC_DIRS = {"assets", "data", "docs"}

def is_public(name: str) -> bool:
    p = PurePosixPath(name)
    if p.is_absolute() or ".." in p.parts:
        return False
    if name in ROOT_FILES:
        return True
    return (len(p.parts) > 1 and p.parts[0] in PUBLIC_DIRS
            and not any(x.startswith(".") for x in p.parts)
            and p.parts[:2] != ("assets", "brand")
            and p.parts[:2] != ("docs", "superpowers")
            and (p.name == "LICENSE" or p.suffix.lower() in {".html", ".css", ".js", ".json", ".geojson", ".md", ".png", ".svg", ".woff2", ".txt"}))

def build(root: Path, destination: Path) -> dict:
    root, destination = root.resolve(), destination.resolve()
    if root == destination or root in destination.parents:
        raise ValueError("Use an output directory outside the source repository")
    if destination.exists() and any(destination.iterdir()):
        raise ValueError("Output directory must be empty; no implicit deletion")
    files = [p for p in root.rglob("*") if p.is_file() and is_public(p.relative_to(root).as_posix())]
    available = {p.relative_to(root).as_posix() for p in files}
    if not ROOT_FILES - {"README.md"} <= available:
        raise ValueError("Required public entry files are missing")
    manifest = []
    for p in sorted(files, key=lambda item: item.relative_to(root).as_posix()):
        if p.is_symlink() or root not in p.resolve().parents:
            raise ValueError("Symbolic links are not allowed in the public artifact")
        relative = p.relative_to(root)
        out = destination / relative
        out.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(p, out)
        raw = out.read_bytes()
        manifest.append({"path": relative.as_posix(), "bytes": len(raw), "sha256": hashlib.sha256(raw).hexdigest()})
    report = {"files": manifest, "count": len(manifest), "bytes": sum(x["bytes"] for x in manifest)}
    (destination / "public-manifest.json").write_text(json.dumps(report, ensure_ascii=False, indent=2)+"\n", encoding="utf-8", newline="\n")
    return report

if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--root", type=Path, default=Path(__file__).resolve().parents[1])
    parser.add_argument("--output", required=True, type=Path)
    args = parser.parse_args()
    report = build(args.root, args.output)
    print(json.dumps({k: v for k, v in report.items() if k != "files"}))
