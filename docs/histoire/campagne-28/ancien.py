"""Contrôle hors ligne des fichiers acquis, Python 3.10+ avec xlrd 2.0.2."""
from collections import Counter
import hashlib
import json
from pathlib import Path

import xlrd

here = Path(__file__).resolve()
docs = json.loads(here.with_suffix(".json").read_text(encoding="utf-8"))["documents"]
assert len({d["sha256"] for d in docs}) == len(docs) == 9
sets = {}
for doc in docs:
    path = here.parents[3] / doc["fichier"]
    raw = path.read_bytes()
    assert hashlib.sha256(raw).hexdigest() == doc["sha256"], path
    if path.suffix != ".xls":
        continue
    sheet = xlrd.open_workbook(file_contents=raw).sheet_by_index(0)
    cols = sheet.row_values(0)
    # Deux champs voisins portent des noms proches. Conserver les espaces.
    rows = [dict(zip(cols, sheet.row_values(i))) for i in range(1, sheet.nrows)
            if sheet.cell_value(i, cols.index("Ville")) == "Champigneulles"]
    assert {row["Numéro"] for row in rows} == {25}
    if "RefInvent" not in cols:
        tessons = {r["N°"]: r["Céramique grossière"] for r in rows}
        assert len(tessons) == len(rows) == 480
        assert Counter(tessons.values()) == {0: 320, 1: 160}
        continue
    assert len(rows) == (231 if "position" in path.name else 306)
    assert {r["NePasDécompter"] for r in rows} == {0}
    assert {r["Inventaire"] for r in rows if r["Ne pas décompter"]} == {309, 367, 442, 488, 496}
    assert len({r["RefInvent"] for r in rows}) == 222
    sets[path.name] = {(r["RefInvent"], r["Inventaire"]) for r in rows if not r["Ne pas décompter"]}

a, b = sets.values()
assert a == b and len(a) == len({ref for ref, _ in a}) == 217
assert Counter(tessons[n] for _, n in a) == {0: 157, 1: 60}
print("9 empreintes conformes. 480 individus, dont 217 décorés selon le tableau.")
