#!/usr/bin/env python3
"""Catalogue iconographique centralisé de ChronoSentinel (hors runtime).

Parcourt le dépôt, classe chaque fichier image et écrit
resources/catalogue-iconographique.json, exploitable automatiquement
(par l'application, les tests et la revue humaine).

Statuts :
- publie : servi depuis public/ et référencé par un média « publie » du corpus ;
- en_attente_validation : référencé par un média « a_verifier »/« brouillon »
  ou couvert par un manifeste de lot en revue (ex. Paléolithique supérieur) ;
- archive_documentaire : original conservé dans resources/ ou docs/, référencé
  par une notice (document, source, manifeste) mais non diffusé dans l'application ;
- interne_projet : visuel de marque, maquette, capture d'écran, texture du livre de l'accueil ou média du prototype ;
- orphelin : aucun rattachement trouvé (doit rester vide ; signalé sinon).

Usage : python3 -I scripts/audit-iconographie.py
"""
import json
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
CATALOG = ROOT / 'resources/catalogue-iconographique.json'
IMG = re.compile(r'\.(png|jpe?g|webp|gif|svg|tiff?)$', re.I)
SKIP_DIRS = {'.git', 'node_modules', 'dist', '.vibe', 'test-results', 'playwright-report', 'var', 'qa'}
INTERNAL_PREFIXES = (
    'assets/', 'docs/app-captures/', 'docs/captures/', 'docs/design/',
    'prototype/', 'frontend/public/', 'public/favicon.svg', 'src/ui/livre/assets/',
)


def excluded(path):
    relative = path.relative_to(ROOT)
    return relative.is_relative_to('resources/raw') or bool(SKIP_DIRS.intersection(relative.parts))


def load_json(path):
    return json.loads(path.read_text(encoding='utf-8'))


def base_stem(name):
    """Nom de base sans suffixe de largeur : image-w1600.webp -> image.webp."""
    return re.sub(r'(-w\d+|-640|-1280)(?=\.webp$)', '', name)


def main():
    curation = load_json(ROOT / 'data/seed/curation.json')

    media_by_stem = {}
    for m in curation.get('media', []):
        url = m.get('url') or ''
        if url.startswith('/media/'):
            media_by_stem.setdefault(base_stem(url[len('/media/'):]), []).append(m)

    # Références documentaires : curation + notices JSON/Markdown des dossiers sources.
    ref_parts = [json.dumps(curation, ensure_ascii=False)]
    for pattern in ('resources/**/*.json', 'resources/**/*.md', 'docs/**/*.json', 'docs/**/*.md'):
        for p in ROOT.glob(pattern):
            if excluded(p):
                continue
            try:
                ref_parts.append(p.read_text(encoding='utf-8'))
            except (UnicodeDecodeError, OSError):
                pass
    ref_blob = '\n'.join(ref_parts)

    manifests = {}
    for manifest_path in ROOT.rglob('manifest.json'):
        rel = manifest_path.relative_to(ROOT).as_posix()
        if excluded(manifest_path):
            continue
        try:
            data = load_json(manifest_path)
        except json.JSONDecodeError:
            continue
        entries = data.get('items', []) if isinstance(data, dict) else data
        files = set()
        for item in entries:
            name = item.get('file') or item.get('original')
            if name:
                files.add((manifest_path.parent / name).relative_to(ROOT).as_posix())
        manifests[rel] = files

    pal_manifest = manifests.get('resources/reconstitutions/paleolithique-superieur/manifest.json', set())

    items = []
    for path in sorted(ROOT.rglob('*'), key=lambda p: p.parts):
        if not path.is_file():
            continue
        rel = path.relative_to(ROOT).as_posix()
        if not IMG.search(path.name):
            continue
        if excluded(path):
            continue

        base = path.name
        status = None
        ref = ''

        if rel.startswith('public/media/'):
            hits = media_by_stem.get(base_stem(rel[len('public/media/'):]), [])
            pub = [m for m in hits if m.get('status') == 'publie']
            if pub:
                status = 'publie'
                ref = ', '.join(m['id'] for m in pub)
            elif hits:
                status = 'en_attente_validation'
                ref = ', '.join(m['id'] for m in hits)
            else:
                status = 'orphelin'
                ref = 'fichier public/media non référencé par le corpus'
        elif rel in pal_manifest:
            status = 'archive_documentaire'
            ref = 'original du lot Paléolithique supérieur, publié après validation de Neo (13/12/2026) ; seul le WebP public est servi'
        elif any(rel.startswith(p) for p in INTERNAL_PREFIXES):
            status = 'interne_projet'
            ref = 'visuel interne (marque, maquette, capture ou prototype)'
        else:
            stem_no_ext = re.sub(r'\.[^.]+$', '', base)
            pending = any(m.get('status') in ('a_verifier', 'brouillon') and stem_no_ext in (m.get('url') or '')
                          for m in curation.get('media', []))
            covered = [mrel for mrel, files in manifests.items() if rel in files]
            if pending or (rel.startswith('resources/reconstitutions/revue-') and (base in ref_blob or stem_no_ext in ref_blob)):
                status = 'en_attente_validation'
                ref = 'lot en revue humaine, non publié (dossier de travail documenté)'
            elif base in ref_blob or stem_no_ext in ref_blob or covered:
                status = 'archive_documentaire'
                ref = 'référencé par une notice du dépôt (document, source, manifeste ou README)' + (
                    '; couvert par ' + ', '.join(covered) if covered else '')
            else:
                status = 'orphelin'
                ref = 'aucun rattachement trouvé'

        items.append({'path': rel, 'status': status, 'reference': ref})

    counts = {}
    for it in items:
        counts[it['status']] = counts.get(it['status'], 0) + 1

    catalog = {
        'format': 'chronosentinel-catalogue-iconographique',
        'version': 1,
        'generatedBy': 'scripts/audit-iconographie.py',
        'counts': counts,
        'items': items,
    }
    CATALOG.write_text(json.dumps(catalog, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')

    orphans = [it for it in items if it['status'] == 'orphelin']
    print(f"catalogue-iconographique.json : {len(items)} fichiers, {counts}, {len(orphans)} orphelin(s)")
    for it in orphans:
        print('  ORPHELIN:', it['path'])
    if orphans:
        sys.exit(1)


if __name__ == '__main__':
    main()
