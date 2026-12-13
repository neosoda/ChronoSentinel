#!/usr/bin/env python3
"""Déclinaisons Web des restitutions publiées (hors runtime, à relancer après publication).

Lit data/seed/corpus.json, retient les médias IA au statut « publie » servis sous
/media/(reconstitutions|illustrations)/, et écrit dans public/ trois WebP par image :
la version pleine (largeur d'origine, max. 1672 px), -1280 et -640 (sans agrandissement).
Les originaux restent dans resources/reconstitutions et prototype/media (non servis).

Usage : python3 -I scripts/restitutions-web.py   (Pillow requis, outil de développement uniquement)
"""
import json
import pathlib
import sys

from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parent.parent
# URL publique -> fichier source du dépôt.
SOURCES = {
    '/media/illustrations/bellefontaine-1350.webp': 'prototype/media/bellefontaine.webp',
    '/media/illustrations/fourasse.webp': 'prototype/media/fourasse.webp',
}
for i in range(1, 17):
    SOURCES[f'/media/reconstitutions/lot-complementaire-2026-12-12/image-{i:02d}.webp'] = (
        f'resources/reconstitutions/lot-complementaire-2026-12-12/image-{i:02d}.webp'
    )
for i in range(1, 9):
    SOURCES[f'/media/reconstitutions/lot-huit-2026-12-12/image-{i:02d}.webp'] = (
        f'resources/reconstitutions/lot-huit-2026-12-12/image-{i:02d}.png'
    )

# Lot paléolithique : les entrées ne sont rendues que si le corpus les publie.
manifest = json.loads((ROOT / 'resources/reconstitutions/paleolithique-superieur/manifest.json').read_text(encoding='utf-8'))
for item in manifest['items']:
    SOURCES[f"/media/reconstitutions/paleolithique-superieur/{item['webStem']}.webp"] = (
        f"resources/reconstitutions/paleolithique-superieur/{item['file']}"
    )

corpus = json.loads((ROOT / 'data/seed/corpus.json').read_text(encoding='utf-8'))
done = 0
for m in corpus['media']:
    if not m.get('aiGenerated') or m.get('status') != 'publie':
        continue
    src = SOURCES.get(m['url'])
    if not src:
        sys.exit(f"Source inconnue pour {m['id']} ({m['url']}) : compléter SOURCES.")
    img = Image.open(ROOT / src).convert('RGB')
    out = ROOT / 'public' / m['url'].lstrip('/')
    out.parent.mkdir(parents=True, exist_ok=True)
    for suffix, width, quality in (('', 1672, 70), ('-1280', 1280, 70), ('-640', 640, 68)):
        im = img.copy()
        if im.width > width:
            im = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
        im.save(out.with_name(out.stem + suffix + '.webp'), 'WEBP', quality=quality, method=6)
    done += 1
print(f'{done} restitution(s) déclinée(s) dans public/media/.')
