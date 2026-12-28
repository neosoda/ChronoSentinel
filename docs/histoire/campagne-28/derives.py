"""Depuis la racine du dépôt, avec Pillow et les originaux locaux inventoriés."""
import hashlib
import json
from pathlib import Path
from PIL import Image, ImageOps

here = Path(__file__).parent
out = Path("public/media/archives")
atlas = json.loads((here / "atlas.json").read_text("utf8"))
photos = json.loads((here / "iconographie.json").read_text("utf8"))


def derive(record, name, base="", level=0):
    path = Path(base) / record["fichier"]
    with path.open("rb") as stream:
        assert hashlib.file_digest(stream, "sha256").hexdigest() == record["sha256"]
    with Image.open(path) as original:
        original.seek(level)
        image = ImageOps.exif_transpose(original).convert("RGB")
        image.thumbnail((1800, 1800), Image.Resampling.LANCZOS)
        target = out / (name + ".webp")
        image.save(target, quality=86)
        with Image.open(target) as check:
            check.load()
            assert check.size == image.size
        print(target, image.size, target.stat().st_size)


for item in photos:
    if item["id"] in {"WM-139290507", "WM-146761456", "WM-146761798"}:
        derive(item, item["id"].lower())
for item in atlas["clichés"]:
    number = item["numero_image"]
    # Le cliché 640 contient une pyramide TIFF. Lire directement le niveau 1/8.
    if number == 640:
        Image.MAX_IMAGE_PIXELS = 220_000_000
    derive(item, f"ign-pva-{number}", atlas["base"], 3 if number == 640 else 0)
for item in atlas["cartes"]:
    if item["fichier"] != "plan.png":
        derive(item, "ign-" + Path(item["fichier"]).stem.lower().replace(".", "-"), atlas["base"])
