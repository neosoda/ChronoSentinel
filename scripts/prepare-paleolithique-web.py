#!/usr/bin/env python3
"""Build non-public previews for the Upper Paleolithic intake."""
import hashlib
import json
from pathlib import Path
from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "resources/reconstitutions/paleolithique-superieur"
OUT = ROOT / "assets-source/paleolithique-superieur"
manifest = json.loads((SOURCE / "manifest.json").read_text(encoding="utf-8"))
OUT.mkdir(parents=True, exist_ok=True)
for item in manifest["items"]:
    path = SOURCE / item["file"]
    raw = path.read_bytes()
    blob = hashlib.sha1(f"blob {len(raw)}\0".encode() + raw).hexdigest()
    if blob != item["gitBlobSha"]:
        raise ValueError(f"Original changed: {path.name}")
    with Image.open(path) as source:
        original = ImageOps.exif_transpose(source).convert("RGB")
        for suffix, width, quality in (("", 1672, 70), ("-1280", 1280, 70), ("-640", 640, 68)):
            image = original.copy()
            if image.width > width:
                image = image.resize((width, round(image.height * width / image.width)), Image.Resampling.LANCZOS)
            image.save(OUT / (item["webStem"] + suffix + ".webp"), "WEBP", quality=quality, method=6)
print(f"{len(manifest['items']) * 3} previews: {OUT}")
