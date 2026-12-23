#!/usr/bin/env python3
"""Déclinaisons Web des restitutions publiées (hors runtime, à relancer après publication).

Lit data/seed/corpus.json, retient les médias IA au statut « publie » servis sous
/media/(reconstitutions|illustrations)/, et écrit dans public/ trois WebP par image :
la version pleine (largeur d'origine, max. 1672 px), -1280 et -640 (sans agrandissement).
Chaque variante reçoit un filigrane incrusté « Restitution historique · Générée par IA ».
Les originaux restent dans resources/reconstitutions et prototype/media (non servis).

Usage : python3 -I scripts/restitutions-web.py   (Pillow requis, outil de développement uniquement)
"""
import argparse
import json
import pathlib
import sys

from PIL import Image, ImageDraw, ImageFont

ROOT = pathlib.Path(__file__).resolve().parent.parent
LABEL = 'Restitution historique · Générée par IA'


def watermark(image):
    """Incruste une mention lisible après redimensionnement, sans toucher à la source."""
    draw = ImageDraw.Draw(image)
    width, height = image.size
    margin = max(4, round(width * 0.018))
    padding = max(3, round(width * 0.012))
    size = max(12, round(width * 0.026))
    while True:
        # Pas de police de repli : celle de Pillow n'a pas les accents (« G□n□r□e »).
        try:
            font = ImageFont.truetype('DejaVuSans.ttf', size)
        except OSError:
            sys.exit('Police DejaVu Sans introuvable : installer font-dejavu (Alpine) ou fonts-dejavu-core (Debian).')
        left, top, right, bottom = draw.textbbox((0, 0), LABEL, font=font)
        tw, th = right - left, bottom - top
        if tw + 2 * padding + 2 * margin <= width or size <= 8:
            break
        size -= 1
    x = width - margin - tw - 2 * padding
    y = height - margin - th - 2 * padding
    if x < 0 or y < 0:
        raise ValueError(f'Image trop petite pour une mention lisible : {image.size}')
    draw.rounded_rectangle((x, y, width - margin, height - margin), radius=padding, fill=(18, 19, 17))
    draw.text((x + padding - left, y + padding - top), LABEL, font=font, fill=(255, 255, 255))
    return image


parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--output', type=pathlib.Path, default=ROOT / 'public', help='Racine des variantes web')
parser.add_argument('--self-test', action='store_true', help='Vérifie le filigrane sur des images synthétiques')
args = parser.parse_args()
if args.self_test:
    for width in (640, 1280, 1672):
        source = Image.new('RGB', (width, width * 9 // 16), 'white')
        marked = watermark(source.copy())
        assert source.getpixel((width - round(width * 0.018) - 5, source.height - round(width * 0.018) - 5)) == (255, 255, 255)
        assert marked.tobytes() != source.tobytes()
        assert marked.getpixel((0, 0)) == (255, 255, 255)
        assert marked.size == source.size
    print('Filigrane : 3 formats contrôlés.')
    sys.exit(0)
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
    if m.get('thumbUrl'):
        sys.exit(f"Vignette IA spécifique non prise en charge : {m['id']}. Utiliser les variantes automatiques.")
    src = SOURCES.get(m['url'])
    if not src:
        sys.exit(f"Source inconnue pour {m['id']} ({m['url']}) : compléter SOURCES.")
    img = Image.open(ROOT / src).convert('RGB')
    out = args.output / m['url'].lstrip('/')
    out.parent.mkdir(parents=True, exist_ok=True)
    for suffix, width, quality in (('', 1672, 70), ('-1280', 1280, 70), ('-640', 640, 68)):
        im = img.copy()
        if im.width > width:
            im = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
        watermark(im).save(out.with_name(out.stem + suffix + '.webp'), 'WEBP', quality=quality, method=6)
    done += 1
print(f'{done} restitution(s) filigranée(s) dans {args.output / "media"}.')
