#!/usr/bin/env python3
"""Package the built extension with its manifest at the ZIP root."""
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile
import sys

root = Path("dist")
if not (root / "manifest.json").is_file() or not (root / "content.js").is_file():
    sys.exit("build dist/ before packaging the release")
files = sorted(path for path in root.rglob("*") if path.is_file())
with ZipFile(sys.argv[1], "w", ZIP_DEFLATED) as archive:
    for path in files:
        archive.write(path, path.relative_to(root))
print(f"Packed {len(files)} extension files into {sys.argv[1]}")
