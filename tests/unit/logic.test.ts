import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Corpus, letterToCertainty, Place } from '../../shared/schema';
import { checkIntegrity, overlaps, placeInWindow, placesToGeoJSON, toPublicCorpus } from '../../shared/logic';

const seed = Corpus.parse(JSON.parse(readFileSync('data/seed/corpus.json', 'utf8')));

describe('corpus initial', () => {
  it('respecte le schéma et l’intégrité référentielle', () => {
    expect(checkIntegrity(seed).filter((i) => i.level === 'error')).toEqual([]);
  });
  it('contient les 11 périodes, des lieux et le catalogue de couches', () => {
    expect(seed.periods).toHaveLength(11);
    expect(seed.places.length).toBeGreaterThan(15);
    for (const id of ['plan-ign', 'ortho-ign', 'osm', 'cassini-bnf', 'etat-major-40', 'lidar-hd-ombrage', 'terrain-3d']) {
      expect(seed.mapLayers.some((l) => l.id === id)).toBe(true);
    }
  });
  it('chaque couche a crédit, licence et date ou mention', () => {
    for (const l of seed.mapLayers) {
      expect(l.attribution.length).toBeGreaterThan(3);
      expect(l.licence.length).toBeGreaterThan(3);
      expect(l.verification.length).toBeGreaterThan(3);
    }
  });
  it('les images IA sont marquées et non publiées sans revue', () => {
    for (const m of seed.media.filter((x) => x.kind === 'reconstitution_ia')) {
      expect(m.aiGenerated).toBe(true);
      expect(m.status).not.toBe('publie');
    }
    for (const r of seed.reconstructions) expect(r.status).not.toBe('publie');
  });
  it('la charte de 1156 est un jalon rejeté, jamais un fait', () => {
    const e = seed.events.find((x) => x.date.start === 1156)!;
    expect(e.kind).toBe('jalon_rejete');
    expect(e.certainty).toBe('rejete');
  });
  it('la maison forestière n’est pas présentée comme le village', () => {
    const p = seed.places.find((x) => x.id === 'maison-forestiere')!;
    expect(p.category).toBe('repere_contemporain');
  });
  it('aucun lieu de Saint-Barthélemy n’utilise l’emprise de la dalle LiDAR de la Fourasse', () => {
    const legacy = JSON.parse(readFileSync('docs/cartographie/reperes.geojson', 'utf8'));
    const dalle = JSON.stringify(legacy.features.find((f: { properties: { id: string } }) => f.properties.id === 'dalle-ign').geometry.coordinates);
    for (const p of seed.places) expect(JSON.stringify(p.geometry?.coordinates ?? null)).not.toBe(dalle);
  });
});

describe('toPublicCorpus', () => {
  const pub = toPublicCorpus(seed);
  const text = JSON.stringify(pub);
  it('ne garde que les éléments publiés', () => {
    for (const k of ['places', 'events', 'sources', 'media', 'reconstructions'] as const) {
      for (const e of pub[k] as { status: string }[]) expect(e.status).toBe('publie');
    }
  });
  it('ne divulgue ni notes privées ni notes de recherche', () => {
    expect(pub.researchNotes).toEqual([]);
    expect(text).not.toContain('privateNotes');
    expect(pub.meta.notes).toBe('');
  });
  it('masque ou généralise les localisations sensibles', () => {
    expect(pub.places.find((p) => p.id === 'fourasse-rempart-hypothese')).toBeUndefined();
    for (const p of pub.places.filter((x) => x.sensitivity === 'generalise')) {
      const orig = seed.places.find((x) => x.id === p.id)!;
      expect(p.geometry).toEqual(orig.publicGeometry);
      expect(p.publicGeometry).toBeNull();
    }
    const masked = Place.parse({ id: 'secret', name: 'Secret', category: 'site_archeologique', status: 'publie', sensitivity: 'masque', geometry: { type: 'Point', coordinates: [6.1, 48.7] } });
    const out = toPublicCorpus({ ...seed, places: [...seed.places, masked] });
    expect(out.places.find((p) => p.id === 'secret')!.geometry).toBeNull();
  });
  it('ne référence aucun élément non publié', () => {
    const ids = new Set(pub.media.map((m) => m.id));
    for (const p of pub.places) {
      for (const id of p.mediaIds) expect(ids.has(id)).toBe(true);
      for (const c of p.comparisons) if (c.before.mediaId) expect(ids.has(c.before.mediaId)).toBe(true);
    }
    expect(checkIntegrity(pub).filter((i) => i.level === 'error')).toEqual([]);
  });
});

describe('logique temporelle et intégrité', () => {
  it('chevauchement d’intervalles ouverts', () => {
    expect(overlaps({ start: 1130, end: 1130 }, 1100, 1200)).toBe(true);
    expect(overlaps({ start: null, end: 1000 }, 1100, 1200)).toBe(false);
    expect(overlaps({ start: 1900, end: null }, 2000, 2026)).toBe(true);
  });
  it('lieux non datés selon le choix', () => {
    const p = Place.parse({ id: 'x1', name: 'X', category: 'lieu_dit' });
    expect(placeInWindow(p, 0, 10, true)).toBe(true);
    expect(placeInWindow(p, 0, 10, false)).toBe(false);
  });
  it('détecte une référence orpheline et une image IA mal déclarée', () => {
    const bad = structuredClone(seed);
    bad.places[0].sourceIds.push('src-inexistante');
    bad.media.push({ ...bad.media[0], id: 'faux-ia', kind: 'reconstitution_ia', aiGenerated: false });
    const issues = checkIntegrity(bad).filter((i) => i.level === 'error').map((i) => i.message);
    expect(issues.some((m) => m.includes('src-inexistante'))).toBe(true);
    expect(issues.some((m) => m.includes('IA'))).toBe(true);
  });
  it('correspondance des niveaux de preuve', () => {
    expect(letterToCertainty.A).toBe('atteste');
    expect(letterToCertainty.X).toBe('rejete');
  });
  it('export GeoJSON des lieux', () => {
    const fc = placesToGeoJSON(seed);
    expect(fc.type).toBe('FeatureCollection');
    expect(fc.features.every((f) => f.properties.id && f.geometry)).toBe(true);
  });
});
