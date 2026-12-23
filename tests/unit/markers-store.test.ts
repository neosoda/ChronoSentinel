import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { Store } from '../../server/store';
import { markerPoints } from '../../src/map/markers';

const SEED = 'data/seed/corpus.json';
const square = (lon: number, lat: number, d: number): GeoJSON.Polygon => ({
  type: 'Polygon',
  coordinates: [[[lon, lat], [lon + d, lat], [lon + d, lat + d], [lon, lat + d], [lon, lat]]],
});
const feat = (id: string, geometry: GeoJSON.Geometry): GeoJSON.Feature => ({ type: 'Feature', properties: { id }, geometry });

describe('repères ponctuels de la carte', () => {
  it('garde les points, pose un repère sur les petits polygones, ignore lignes et grandes zones', () => {
    const out = markerPoints({
      type: 'FeatureCollection',
      features: [
        feat('point', { type: 'Point', coordinates: [6.18, 48.73] }),
        feat('batiment', square(6.18, 48.73, 0.0003)),
        feat('foret', square(6.1, 48.7, 0.05)),
        feat('canal', { type: 'LineString', coordinates: [[6.18, 48.73], [6.19, 48.74]] }),
      ],
    });
    expect(out.features.map((f) => f.properties?.id)).toEqual(['point', 'batiment']);
    const c = (out.features[1].geometry as GeoJSON.Point).coordinates;
    expect(c[0]).toBeCloseTo(6.18012, 4);
    expect(c[1]).toBeCloseTo(48.73012, 4);
  });
});

describe('rafraîchissement du corpus initial', () => {
  const seedAt = JSON.parse(readFileSync(SEED, 'utf8')).generatedAt as string;
  const oldCorpus = () => {
    const c = JSON.parse(readFileSync(SEED, 'utf8'));
    c.generatedAt = '2000-01-01T00:00:00.000Z';
    c.places = c.places.slice(0, 3);
    return JSON.stringify(c);
  };

  it('remplace un corpus plus ancien si aucune modification n’a été journalisée', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'cs-seed-'));
    writeFileSync(join(dir, 'corpus.json'), oldCorpus());
    const s = new Store(dir, SEED);
    await s.init();
    expect(s.corpus.generatedAt).toBe(seedAt);
    expect(JSON.parse(readFileSync(join(dir, 'corpus.json'), 'utf8')).generatedAt).toBe(seedAt);
  });

  it('ne confond pas une connexion, même refusée, avec une modification', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'cs-seed-'));
    writeFileSync(join(dir, 'corpus.json'), oldCorpus());
    const login = JSON.stringify({ at: '2026-12-20', action: 'status', summary: 'échec de connexion administrateur' });
    writeFileSync(join(dir, 'history.jsonl'), login + '\n');
    const s = new Store(dir, SEED);
    await s.init();
    expect(s.corpus.generatedAt).toBe(seedAt);
  });
  it('conserve le corpus si l’administration l’a modifié', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'cs-seed-'));
    writeFileSync(join(dir, 'corpus.json'), oldCorpus());
    writeFileSync(join(dir, 'history.jsonl'), '{"action":"update"}\n');
    const s = new Store(dir, SEED);
    await s.init();
    expect(s.corpus.places).toHaveLength(3);
  });

  it('ajoute les illustrations validées au volume édité sans écraser ses modifications', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'cs-seed-'));
    const c = JSON.parse(readFileSync(SEED, 'utf8'));
    c.media = c.media.filter((m: { id: string }) => !m.id.startsWith('ia-lot-complementaire-'));
    c.reconstructions = c.reconstructions.filter((r: { id: string }) => !r.id.startsWith('rec-lot-complementaire-'));
    for (const p of c.places) {
      p.mediaIds = p.mediaIds.filter((id: string) => !id.startsWith('ia-lot-complementaire-'));
      p.reconstructionIds = p.reconstructionIds.filter((id: string) => !id.startsWith('rec-lot-complementaire-'));
    }
    c.places.find((p: { id: string }) => p.id === 'saint-barthelemy').summary = 'Modification locale';
    writeFileSync(join(dir, 'corpus.json'), JSON.stringify(c));
    writeFileSync(join(dir, 'history.jsonl'), '{"action":"update"}\n');
    const s = new Store(dir, SEED);
    await s.init();
    expect(s.corpus.places.find((p) => p.id === 'saint-barthelemy')?.summary).toBe('Modification locale');
    expect(s.corpus.media.filter((m) => m.id.startsWith('ia-lot-complementaire-'))).toHaveLength(16);
    expect(s.corpus.places.find((p) => p.id === 'saint-barthelemy')?.mediaIds).toContain('ia-lot-complementaire-09');
  });

  it('ajoute le nouveau lot à un corpus déjà administré', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'cs-seed-'));
    const c = JSON.parse(readFileSync(SEED, 'utf8'));
    c.media = c.media.filter((m: { id: string }) => !m.id.startsWith('ia-lot-huit-'));
    c.reconstructions = c.reconstructions.filter((r: { id: string }) => !r.id.startsWith('rec-lot-huit-'));
    for (const p of c.places) {
      p.mediaIds = p.mediaIds.filter((id: string) => !id.startsWith('ia-lot-huit-'));
      p.reconstructionIds = p.reconstructionIds.filter((id: string) => !id.startsWith('rec-lot-huit-'));
    }
    writeFileSync(join(dir, 'corpus.json'), JSON.stringify(c));
    writeFileSync(join(dir, 'history.jsonl'), '{"action":"update"}\n');
    const s = new Store(dir, SEED);
    await s.init();
    expect(s.corpus.media.filter((m) => m.id.startsWith('ia-lot-huit-'))).toHaveLength(8);
    expect(s.corpus.places.find((p) => p.id === 'fort-de-frouard')?.mediaIds).toContain('ia-lot-huit-07');
  });

  /** Volume administré antérieur au fonds de la maison forestière. */
  const withoutForestLot = () => {
    const c = JSON.parse(readFileSync(SEED, 'utf8'));
    const mf = (id: string) => /^(photo|doc|evt|cmp)-mf-/.test(id);
    c.media = c.media.filter((m: { id: string }) => !mf(m.id));
    c.documents = c.documents.filter((d: { id: string }) => !mf(d.id));
    c.events = c.events.filter((e: { id: string }) => !mf(e.id));
    for (const p of c.places) {
      for (const key of ['mediaIds', 'documentIds', 'eventIds']) p[key] = p[key].filter((id: string) => !mf(id));
      p.comparisons = p.comparisons.filter((x: { id: string }) => !mf(x.id));
    }
    c.places.find((p: { id: string }) => p.id === 'maison-forestiere').history = 'Texte édité dans l’administration';
    return c;
  };

  it('ajoute le fonds de la maison forestière sans écraser les textes administrés', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'cs-seed-'));
    writeFileSync(join(dir, 'corpus.json'), JSON.stringify(withoutForestLot()));
    writeFileSync(join(dir, 'history.jsonl'), '{"action":"update"}\n');
    const s = new Store(dir, SEED);
    await s.init();
    const house = s.corpus.places.find((p) => p.id === 'maison-forestiere');
    expect(house?.history).toBe('Texte édité dans l’administration');
    expect(s.corpus.media.filter((m) => m.id.startsWith('photo-mf-'))).toHaveLength(10);
    expect(s.corpus.media.filter((m) => m.id.startsWith('photo-mf-')).every((m) => !m.aiGenerated)).toBe(true);
    expect(s.corpus.documents.filter((d) => d.id.startsWith('doc-mf-'))).toHaveLength(5);
    expect(s.corpus.events.filter((e) => e.id.startsWith('evt-mf-'))).toHaveLength(5);
    expect(house?.mediaIds).toContain('photo-mf-maison-vue-parc');
    expect(house?.documentIds).toContain('doc-mf-riston-1896');
    expect(house?.comparisons.map((x) => x.id)).toContain('cmp-mf-1870-documentaire');
    expect(s.corpus.sources.some((x) => x.id === 'src-mf-riston-1896')).toBe(true);
  });

  it('ne réintroduit pas un média du fonds supprimé dans l’administration', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'cs-seed-'));
    writeFileSync(join(dir, 'corpus.json'), JSON.stringify(withoutForestLot()));
    writeFileSync(join(dir, 'history.jsonl'), '{"action":"delete","type":"media","id":"photo-mf-arbre-tortueux"}\n');
    const s = new Store(dir, SEED);
    await s.init();
    expect(s.corpus.media.some((m) => m.id === 'photo-mf-arbre-tortueux')).toBe(false);
    expect(s.corpus.media.some((m) => m.id === 'photo-mf-maison-vue-parc')).toBe(true);
  });
});

describe('nouveaux lieux du corpus', () => {
  const c = JSON.parse(readFileSync(SEED, 'utf8'));
  const sourceIds = new Set(c.sources.map((s: { id: string }) => s.id));
  it.each(['monument-aux-morts', 'parc-chateau-de-bas', 'canal-marne-au-rhin', 'paves-memoire-dago', 'faiencerie'])(
    '%s est publié et ses sources existent',
    (id) => {
      const p = c.places.find((x: { id: string }) => x.id === id);
      expect(p).toBeTruthy();
      expect(p.status).toBe('publie');
      expect(p.sourceIds.length).toBeGreaterThan(0);
      for (const s of p.sourceIds) expect(sourceIds.has(s)).toBe(true);
    },
  );
});

describe('étiquettes de la carte', () => {
  it('raccourcit les noms longs à un mot et retire les parenthèses', async () => {
    const { shortLabel } = await import('../../src/map/labels');
    expect(shortLabel('Château de Haut (hôtel de ville)')).toBe('Château de Haut');
    expect(shortLabel('Pépinière, arboretum et pisciculture de Bellefontaine')).toBe('Pépinière, arboretum et…');
    expect(shortLabel('Bel\'Étang')).toBe('Bel\'Étang');
  });
});
