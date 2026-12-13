import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Corpus, letterToCertainty, Media, Place, Reconstruction, Relationship, Source } from '../../shared/schema';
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
  it('les images IA sont marquées ; seule la sélection revue par Neo est publiée', () => {
    // Liste fermée validée le 12/12/2026 (refonte v3, décision D-24). Toute nouvelle image IA
    // reste « À vérifier » tant qu'elle n'est pas ajoutée ici après revue humaine.
    const lot = (name: string, n: number) => Array.from({ length: n }, (_, i) => `ia-${name}-${String(i + 1).padStart(2, '0')}`);
    const reviewed = new Set(['ia-bellefontaine-1350', 'ia-fourasse', ...lot('lot-complementaire', 16), ...lot('lot-huit', 8), ...lot('pal-sup', 29)]);
    expect(seed.media.filter((m) => m.aiGenerated && m.status === 'publie')).toHaveLength(reviewed.size);
    for (const m of seed.media.filter((x) => x.kind === 'reconstitution_ia' || x.aiGenerated)) {
      expect(m.aiGenerated).toBe(true);
      expect(m.kind).toBe('reconstitution_ia');
      if (m.status === 'publie') {
        expect(reviewed.has(m.id), m.id).toBe(true);
        expect(m.url.startsWith('/media/'), m.id).toBe(true);
        expect(m.alt, m.id).toMatch(/hypoth|évocation|restitution|générée par IA/i);
      }
    }
    for (const r of seed.reconstructions.filter((x) => x.status === 'publie')) {
      expect(r.hypotheses.length, r.id).toBeGreaterThan(0);
    }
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
  it('retire les deux photos demandées sans retirer la première vue de l’obélisque', () => {
    for (const id of ['photo-mf-lorentz-vue-2', 'photo-boite-livres-bellefontaine']) {
      expect(seed.media.find(m => m.id === id)?.status).toBe('brouillon');
      expect(text).not.toContain(id);
    }
    expect(pub.media.some(m => m.id === 'photo-mf-lorentz-vue-1')).toBe(true);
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
  it('filtre les sources non publiées des noms anciens et des relations', () => {
    const hidden = Source.parse({ id: 'src-cachee', title: 'Source interne', status: 'brouillon' });
    const base = seed.places.find((p) => p.status === 'publie')!;
    const place = { ...base, altNames: [{ name: 'Ancien nom', date: '', sourceIds: ['src-cachee'] }] };
    const rel = Relationship.parse({
      id: 'rel-test', status: 'publie', kind: 'lie_a', sourceIds: ['src-cachee'],
      from: { type: 'place', id: base.id }, to: { type: 'place', id: base.id },
    });
    const out = toPublicCorpus({
      ...seed,
      sources: [...seed.sources, hidden],
      places: seed.places.map((p) => (p.id === base.id ? place : p)),
      relationships: [...seed.relationships, rel],
    });
    expect(JSON.stringify(out)).not.toContain('src-cachee');
  });
  it('ne révèle pas un lieu sensible par le point de vue d’un média ou l’emprise d’une reconstitution', () => {
    const masked = Place.parse({ id: 'secret', name: 'Secret', category: 'site_archeologique', status: 'publie', sensitivity: 'masque', geometry: { type: 'Point', coordinates: [6.1234, 48.7654] } });
    const media = Media.parse({
      id: 'photo-secret', status: 'publie', kind: 'photo_contemporaine', title: 'Vue', url: 'https://example.org/a.jpg', alt: 'vue', licence: 'CC BY',
      viewpoint: { lon: 6.1234, lat: 48.7654, source: 'GPS' }, placeIds: ['secret'],
    });
    const rec = Reconstruction.parse({
      id: 'rec-secret', status: 'publie', title: 'Restitution', kind: 'illustration', periodLabel: 'XIVe', placeIds: ['secret'],
      placement: { lon: 6.1234, lat: 48.7654 }, footprint: { type: 'Point', coordinates: [6.1234, 48.7654] },
    });
    const out = toPublicCorpus({ ...seed, places: [...seed.places, masked], media: [...seed.media, media], reconstructions: [...seed.reconstructions, rec] });
    expect(JSON.stringify(out)).not.toContain('6.1234');
    expect(out.media.find((m) => m.id === 'photo-secret')!.viewpoint).toBeNull();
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
  it('contrôle les références des personnages, documents, relations et noms anciens', () => {
    const c = structuredClone(seed);
    c.people.push({ ...c.people[0] ?? { id: 'x', status: 'brouillon', name: 'X', roles: [], dates: null, summary: '', certainty: 'inconnu', placeIds: [], sourceIds: [] }, id: 'personne-test', placeIds: ['lieu-absent'] });
    c.relationships.push(Relationship.parse({ id: 'rel-orph', kind: 'lie_a', sourceIds: ['src-absente'], from: { type: 'place', id: c.places[0].id }, to: { type: 'place', id: c.places[0].id } }));
    c.places[0] = { ...c.places[0], altNames: [{ name: 'n', date: '', sourceIds: ['src-absente-2'] }] };
    const msgs = checkIntegrity(c).filter((i) => i.level === 'error').map((i) => i.message);
    expect(msgs).toContain('référence places/lieu-absent introuvable');
    expect(msgs).toContain('référence sources/src-absente introuvable');
    expect(msgs).toContain('référence sources/src-absente-2 introuvable');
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

describe('charte de Gauzelin', () => {
  it('relie la première mention de 938 au dossier et aux sources', () => {
    const p = seed.places.find(x => x.id === 'champigneulles')!;
    const doc = seed.documents.find(x => x.id === 'doc-charte-gauzelin-938')!;
    expect(p.altNames.some(x => x.name === 'Campiniola' && x.date.includes('938'))).toBe(true);
    expect(p.documentIds).toContain(doc.id);
    expect(doc.reading?.transcription).toContain('Campiniola');
    expect(doc.date?.start).toBe(938);
    expect(doc.reading?.imageMediaId).toBe('media-charte-gauzelin-938');
    const photo = seed.media.find(x => x.id === doc.reading?.imageMediaId)!;
    expect(photo.aiGenerated).toBe(false);
    expect(photo.status).toBe('publie');
    expect(readFileSync('public' + photo.url).subarray(0, 4).toString()).toBe('RIFF');
    expect(toPublicCorpus(seed).documents.find(x => x.id === doc.id)?.reading).toBeDefined();
  });
  it('ne divulgue pas un média de lecture non publié', () => {
    const copy = structuredClone(seed);
    const doc = copy.documents.find(x => x.id === 'doc-charte-gauzelin-938')!;
    const m = copy.media[0];
    m.status = 'brouillon';
    doc.reading!.imageMediaId = m.id;
    expect(toPublicCorpus(copy).documents.find(x => x.id === doc.id)?.reading?.imageMediaId).toBeUndefined();
  });
});
