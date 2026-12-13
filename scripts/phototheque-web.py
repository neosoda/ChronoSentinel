#!/usr/bin/env python3
"""Prépare la photothèque réelle à partir des acquisitions vérifiées.
Aucun réseau, aucune modification des originaux, aucune publication de nouveau média.
Usage : python scripts/phototheque-web.py ; npm run seed
"""
import hashlib
import io
import json
from pathlib import Path
from tempfile import TemporaryDirectory
from urllib.parse import unquote

from PIL import Image, ImageCms, ImageOps

ROOT = Path(__file__).resolve().parents[1]
CATALOG = "docs/histoire/archives/acquisition/catalogue.json"
CURATION = "data/seed/curation.json"
OUT = "public/media/phototheque"
# Identifiants existants : uniquement des photos déjà publiées. Pour les deux
# nouvelles vues de 2022, la notice sera créée à vérifier, pas publiée.
APPROVED = (
    "photo-cpa-champigneulles-1904", "photo-cpa-rue-charlemagne",
    "photo-cpa-rue-bellefontaine", "photo-gare-2009", "photo-gare-2022",
    "photo-mairie-arriere-2010", "photo-boite-livres-bellefontaine",
    "photo-brasserie-2022", "photo-gambrinus-2007",
)
DRAFTS = (
    ("photo-brasserie-2022-1307332", "Brasserie_Champigneulles_1307332.jpg",
     "La brasserie en 2022 — vue complémentaire", "photo_contemporaine",
     "24 février 2022", 2022, "Vue de la brasserie ; cadrage exact à vérifier."),
    ("photo-brasserie-2022-1307328", "Brasserie_Champigneulles_1307328.jpg",
     "Champigneulles en 2022 — vue associée à la brasserie", "photo_contemporaine",
     "24 février 2022", 2022, "Notice peu descriptive : sujet et cadrage à confirmer visuellement."),
    ("photo-brasserie-aerienne-non-datee", "Brasserie_de_Champigneulles,_vue_générale_d'ensemble,_photo.jpg",
     "Vue aérienne ancienne de la brasserie — non datée", "photo_ancienne",
     "", None, "Reproduction historique créditée à une publication de 2010 ; date de prise de vue et droits d'origine à vérifier."),
)
CHANGE_NOTE = "Version web : orientation et conversion colorimétrique si nécessaires, redimensionnement et compression ; original conservé."

def read(path):
    return json.loads(path.read_text(encoding="utf-8"))

def canonical(url):
    return unquote(url).replace(" ", "_")

def digest(path):
    with path.open("rb") as stream:
        return hashlib.file_digest(stream, "sha256").hexdigest()

def verified_original(root, row):
    path = (root / row["path"]).resolve()
    if not path.is_relative_to(root.resolve()) or not path.is_file():
        raise ValueError(f"Original absent ou hors dépôt : {path}")
    if path.stat().st_size != row["bytes"] or digest(path) != row["sha256"]:
        raise ValueError(f"Intégrité SHA-256/volume invalide : {path}")
    return path

def variants(path, ident, target):
    """Conserve le cadre entier, sans agrandissement, sans métadonnées GPS."""
    with Image.open(path) as src:
        src.verify()
    with Image.open(path) as src:
        src.seek(0)  # MPO : première image, conforme à l'affichage JPEG standard.
        im = ImageOps.exif_transpose(src)
        profile = im.info.get("icc_profile")
        if profile:
            im = ImageCms.profileToProfile(
                im, ImageCms.ImageCmsProfile(io.BytesIO(profile)),
                ImageCms.createProfile("sRGB"), outputMode="RGB")
        else:
            im = im.convert("RGB")
        widths = sorted({min(im.width, w) for w in (640, 1280, 2560)})
        target.mkdir(parents=True, exist_ok=True)
        for width in widths:
            size = (width, max(1, round(im.height * width / im.width)))
            # Nouveau tampon sans EXIF, XMP ou autre métadonnée de l'original.
            rgb = Image.new("RGB", size)
            rgb.paste(im.resize(size, Image.Resampling.LANCZOS))
            dest = target / f"{ident}-w{width}.webp"
            rgb.save(dest, format="WEBP", quality=86 if width > 1280 else 82, method=6)
            with Image.open(dest) as check:
                if check.format != "WEBP" or check.size != size:
                    raise ValueError(f"Dérivé invalide : {dest}")
                check.load()
                if check.getexif():
                    raise ValueError(f"EXIF inattendu : {dest}")
        return widths

def main(root=ROOT):
    catalog = read(root / CATALOG)
    data = read(root / CURATION)
    rows = {
        canonical(f["source"]): f
        for r in catalog["resources"] if r["status"] == "acquired"
        for f in r.get("files", []) if f["status"] in ("downloaded", "exact_duplicate")
    }
    by_id = {m["id"]: m for m in data["media"]}
    available = {p["id"] for p in data["places"]}
    if not {"champigneulles", "brasserie", "centre-ancien"} <= available:
        raise ValueError("Identifiants de lieux attendus absents")
    # Préparation intégrale en répertoire temporaire : aucune curation ne pointe
    # vers des fichiers non générés en cas d'erreur pendant le traitement.
    manifest = []
    with TemporaryDirectory(dir=root) as tmp:
        target = Path(tmp)
        for ident in APPROVED:
            m = by_id[ident]
            if m["status"] != "publie" or m.get("aiGenerated"):
                raise ValueError(f"Statut inattendu : {ident}")
            row = rows[canonical(m["pageUrl"])]
            if row["license"] not in ("Public domain", "CC BY 3.0", "CC BY-SA 3.0", "CC BY-SA 4.0", "CC0"):
                raise ValueError(f"Licence non prévue : {ident}")
            path = verified_original(root, row)
            widths = variants(path, ident, target)
            m["url"] = f"/media/phototheque/{ident}-w{widths[-1]}.webp"
            m["thumbUrl"] = f"/media/phototheque/{ident}-w{widths[0]}.webp"
            if CHANGE_NOTE not in m.get("caption", ""):
                m["caption"] = (m.get("caption", "") + " " + CHANGE_NOTE).strip()
            if row["license"] == "Public domain":
                m["licence"] = "Domaine public"
                m["licenceUrl"] = "https://creativecommons.org/publicdomain/mark/1.0/"
            else:
                m["licence"] = row["license"]
                if row.get("license_url"):
                    m["licenceUrl"] = row["license_url"].replace("http://", "https://", 1)
            manifest.append({"id": ident, "original": row["path"], "sha256": row["sha256"],
                             "source": row["source"], "license": row["license"],
                             "variants": [{"width": w, "url": f"/media/phototheque/{ident}-w{w}.webp",
                                           "bytes": (target / f"{ident}-w{w}.webp").stat().st_size,
                                           "sha256": digest(target / f"{ident}-w{w}.webp")} for w in widths]})
        # Dates de cartes postales : intervalle éditorial, pas année de prise de vue.
        for ident in APPROVED[:3]:
            by_id[ident]["year"] = None
        # Cette rue ne constitue pas une photographie du village médiéval disparu.
        street = by_id["photo-cpa-rue-bellefontaine"]
        street["placeIds"] = ["champigneulles"]
        for p in data["places"]:
            if p["id"] != "champigneulles":
                p["mediaIds"] = [i for i in p.get("mediaIds", []) if i != street["id"]]
        for ident, filename, title, kind, date, year, caption in DRAFTS:
            row = rows[canonical("https://commons.wikimedia.org/wiki/File:" + filename)]
            verified_original(root, row)
            if ident in by_id:
                continue  # Respecte les éventuelles décisions éditoriales suivantes.
            m = {"id": ident, "status": "a_verifier", "kind": kind, "title": title,
                 "url": row["direct"].split("?")[0], "pageUrl": row["source"],
                 "alt": title, "caption": caption, "dateLabel": date, "year": year,
                 "author": row["author"], "licence": row["license"],
                 "licenceUrl": row["license_url"].replace("http://", "https://", 1),
                 "credit": "" if row["credit"] == "Own work" else row["credit"],
                 "aiGenerated": False, "viewpoint": None, "placeIds": ["brasserie"],
                 "sourceIds": ["src-commons"]}
            data["media"].append(m)
        # Conservation des originaux d'Épinal dans le catalogue : aucun nouveau
        # média local créé pour ces vues hors commune. La notice existante les
        # distingue déjà explicitement du site industriel de Champigneulles.
        out = root / OUT
        out.mkdir(parents=True, exist_ok=True)
        for f in target.iterdir():
            f.replace(out / f.name)
        report = {"format": "chronosentinel-phototheque-web", "images": manifest,
                  "review": [d[0] for d in DRAFTS],
                  "context": "Deux scans BnF d'entrepôts à Épinal conservés comme contexte, pas comme vues locales."}
        (root / "docs/histoire/archives/acquisition/phototheque-web.json").write_text(
            json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        tmpcuration = root / (CURATION + ".tmp")
        tmpcuration.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        tmpcuration.replace(root / CURATION)
    print(f"{len(manifest)} images déjà publiées traitées ; {sum(len(m['variants']) for m in manifest)} dérivés WebP.")
    print("3 nouvelles notices à vérifier ; originaux inchangés. Relancer npm run seed.")

if __name__ == "__main__":
    main()
