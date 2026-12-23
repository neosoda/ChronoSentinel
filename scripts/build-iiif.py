#!/usr/bin/env python3
"""Prépare une pyramide IIIF statique, sans service ni téléchargement externe."""
import argparse
import json
import math
import re
import tempfile
from pathlib import Path
from urllib.parse import urlsplit
from PIL import Image, ImageOps

TILE = 512
MAX_PIXELS = 80_000_000
RIGHTS = {'Domaine public': 'http://creativecommons.org/publicdomain/mark/1.0/',
          'CC0 1.0': 'http://creativecommons.org/publicdomain/zero/1.0/',
          **{f'CC BY {v}': f'https://creativecommons.org/licenses/by/{v}/' for v in ('3.0', '4.0')},
          **{f'CC BY-SA {v}': f'https://creativecommons.org/licenses/by-sa/{v}/' for v in ('3.0', '4.0')}}


def write_jpeg(image, path):
    path.parent.mkdir(parents=True, exist_ok=True)
    image.save(path, 'JPEG', quality=90, optimize=True)


def build(root, media_id, origin, confirmed):
    if not confirmed or not re.fullmatch(r'[a-z0-9][a-z0-9-]{1,79}', media_id):
        raise ValueError('Identifiant valide et confirmation explicite des droits requis.')
    u = urlsplit(origin)
    if u.scheme != 'https' or not u.netloc or u.username or u.password or u.path not in ('', '/') or u.query or u.fragment:
        raise ValueError('Origine HTTPS canonique attendue, sans chemin.')
    root = root.resolve()
    corpus = json.loads((root / 'data/seed/curation.json').read_text(encoding='utf-8'))
    media = next((m for m in corpus['media'] if m['id'] == media_id), None)
    if not media or media.get('status') != 'publie' or media.get('aiGenerated') is not False or media.get('licence') not in RIGHTS:
        raise ValueError('Média authentique publié sous licence ouverte vérifiée requis.')
    if not media.get('url', '').startswith('/media/'):
        raise ValueError('Source locale requise.')
    public = (root / 'public/media').resolve()
    source = (root / 'public' / media['url'].lstrip('/')).resolve()
    if not source.is_relative_to(public) or not source.is_file():
        raise ValueError('Fichier source local absent ou hors du répertoire autorisé.')
    out = public / 'iiif' / media_id
    if out.exists():
        raise FileExistsError(f'Pyramide existante : {out}. Ne pas écraser automatiquement.')
    with Image.open(source) as raw:
        if raw.width * raw.height > MAX_PIXELS:
            raise ValueError('Image trop grande pour cette génération bornée.')
        image = ImageOps.exif_transpose(raw).convert('RGB')
    w, h = image.size
    factors = [1]
    while math.ceil(max(w, h) / factors[-1]) > TILE:
        factors.append(factors[-1] * 2)
    base = origin.rstrip('/') + '/media/iiif/' + media_id
    rights = RIGHTS[media['licence']]
    credit = ' · '.join(dict.fromkeys(x for x in (media.get('author'), media.get('credit'), media['licence']) if x))
    out.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=out.parent) as temp:
        stage = Path(temp) / media_id
        stage.mkdir()
        for f in factors:
            step = TILE * f
            for y in range(0, h, step):
                for x in range(0, w, step):
                    rw, rh = min(step, w - x), min(step, h - y)
                    size = (math.ceil(rw / f), math.ceil(rh / f))
                    tile = image.crop((x, y, x + rw, y + rh)).resize(size, Image.Resampling.LANCZOS)
                    write_jpeg(tile, stage / f'{x},{y},{rw},{rh}' / f'{size[0]},' / '0/default.jpg')
        sizes = []
        for f in reversed(factors):
            size = (math.ceil(w / f), math.ceil(h / f))
            sizes.append({'width': size[0], 'height': size[1]})
            write_jpeg(image.resize(size, Image.Resampling.LANCZOS), stage / 'full' / f'{size[0]},' / '0/default.jpg')
        write_jpeg(image, stage / 'full/full/0/default.jpg')
        info = {'@context': 'http://iiif.io/api/image/2/context.json', '@id': base,
                'protocol': 'http://iiif.io/api/image', 'width': w, 'height': h,
                'profile': ['http://iiif.io/api/image/2/level0.json'], 'sizes': sizes,
                'tiles': [{'width': TILE, 'scaleFactors': factors}], 'license': rights,
                'attribution': credit}
        (stage / 'info.json').write_text(json.dumps(info, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
        canvas = base + '/canvas'
        manifest = {'@context': 'http://iiif.io/api/presentation/3/context.json',
                    'id': base + '/manifest.json', 'type': 'Manifest',
                    'label': {'fr': [media['title']]}, 'rights': rights,
                    'requiredStatement': {'label': {'fr': ['Crédit']}, 'value': {'fr': [credit]}},
                    'items': [{'id': canvas, 'type': 'Canvas', 'width': w, 'height': h,
                               'items': [{'id': canvas + '/page', 'type': 'AnnotationPage',
                                          'items': [{'id': canvas + '/annotation', 'type': 'Annotation',
                                                     'motivation': 'painting', 'target': canvas,
                                                     'body': {'id': base + '/full/full/0/default.jpg', 'type': 'Image',
                                                              'format': 'image/jpeg', 'width': w, 'height': h,
                                                              'service': [{'id': base, 'type': 'ImageService2',
                                                                           'profile': 'level0'}]}}]}]}]}
        (stage / 'manifest.json').write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
        stage.rename(out)
    return '/media/iiif/' + media_id + '/info.json'


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('id')
    p.add_argument('--origin', required=True)
    p.add_argument('--confirm-rights', action='store_true')
    p.add_argument('--root', type=Path, default=Path(__file__).resolve().parents[1])
    a = p.parse_args()
    print(build(a.root, a.id, a.origin, a.confirm_rights))


if __name__ == '__main__':
    main()
