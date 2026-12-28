"""Contrôle hors ligne depuis la racine. Python 3.11+, originaux locaux requis."""
from collections import Counter
import hashlib
import json
from pathlib import Path
import subprocess

root = Path(__file__).parent


def read(name):
    return json.loads((root / (name + ".json")).read_text(encoding="utf8"))


def digest(path):
    with path.open("rb") as stream:
        return hashlib.file_digest(stream, "sha256").hexdigest()


records = read("ancien")["documents"] + read("iconographie") + read("presse")
atlas = read("atlas")
for group in ["sources", "mnt", "cartes", "clichés"]:
    for entry in atlas[group]:
        file = Path(atlas["base"]) / entry["fichier"]
        if entry.get("existant"):
            assert digest(file) == entry["sha256"]
        else:
            records.append({**entry, "fichier": str(file)})
records.append({
    "fichier": "resources/raw/28/iconographie/revue.pdf",
    "octets": 12218502,
    "sha256": "b6ca4a7b90bd049cd0755829ddb9ef96f03e03df9551d77f12d5ef88a8367593",
})
seen = set()
sizes = set()
for row in records:
    file = Path(row["fichier"])
    assert file.stat().st_size == row["octets"], file
    key = digest(file)
    assert key == row["sha256"] and key not in seen, file
    seen.add(key)
    sizes.add(row["octets"])
for name in subprocess.check_output(["git", "ls-files", "-z"]).decode().split("\0"):
    path = Path(name)
    if path.is_file() and path.stat().st_size in sizes:
        assert digest(path) not in seen, path
print(len(seen), sum(row["octets"] for row in records))
print(Counter(Path(row["fichier"]).suffix for row in records))
