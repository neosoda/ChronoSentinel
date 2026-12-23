import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { Corpus } from '../../shared/schema';
import { toPublicCorpus } from '../../shared/logic';
import { nextBasemap, normalizeBasemap } from '../../src/map/basemapFallback';

const corpus = Corpus.parse(JSON.parse(readFileSync('data/seed/corpus.json', 'utf8')));
describe('fonds de carte après blocage OSM', () => {
  it('ne revient jamais au serveur de tuiles OSM', () => {
    expect(normalizeBasemap('osm')).toBe('plan-ign');
    expect(nextBasemap('plan-ign', 'plan-ign', corpus.mapLayers)).toBe('ortho-ign');
    expect(nextBasemap('plan-ign', 'ortho-ign', corpus.mapLayers)).toBeNull();
    expect(nextBasemap('ortho-ign', 'ortho-ign', corpus.mapLayers)).toBe('plan-ign');
    expect(nextBasemap('ortho-ign', 'plan-ign', corpus.mapLayers)).toBeNull();
  });
  it('masque aussi les anciennes couches OSM d’un volume persistant', () => {
    const plan = corpus.mapLayers.find(l => l.id === 'plan-ign')!;
    const osm = { ...plan, id: 'osm', tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'] };
    const custom = { ...osm, id: 'old-custom-osm' };
    const result = toPublicCorpus({ ...corpus, mapLayers: [...corpus.mapLayers, osm, custom] });
    expect(result.mapLayers.some(l => l.id === osm.id || l.id === custom.id)).toBe(false);
    expect(result.mapLayers.some(l => l.id === 'plan-ign')).toBe(true);
  });
});
