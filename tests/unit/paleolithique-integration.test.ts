import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Corpus } from '../../shared/schema';
import { checkIntegrity, toPublicCorpus } from '../../shared/logic';
import { restitutionsOfPeriod } from '../../src/app/content';

const seed = Corpus.parse(JSON.parse(readFileSync('data/seed/corpus.json', 'utf8')));
const manifest = JSON.parse(readFileSync('resources/reconstitutions/paleolithique-superieur/manifest.json', 'utf8')) as {
  items: { id: string; file: string; webStem: string }[];
};
const lot = seed.media.filter(m => m.id.startsWith('ia-pal-sup-'));

describe('lot Paléolithique supérieur publié (validation Neo du 13/12/2026)', () => {
  it('conserve les 29 originaux et leurs notices hypothétiques, sans année précise', () => {
    expect(lot).toHaveLength(29);
    for (const item of manifest.items) {
      expect(existsSync('resources/reconstitutions/paleolithique-superieur/' + item.file)).toBe(true);
      const m = lot.find(x => x.id === 'ia-' + item.id)!;
      const r = seed.reconstructions.find(x => x.id === 'rec-' + item.id)!;
      expect(m.status).toBe('publie');
      expect(m.aiGenerated).toBe(true);
      expect(m.year).toBeNull();
      expect(m.viewpoint).toBeNull();
      expect(m.placeIds).toEqual(['champigneulles']);
      expect(m.url).toBe(`/media/reconstitutions/paleolithique-superieur/${item.webStem}.webp`);
      expect(r.mediaIds).toEqual([m.id]);
      expect(r.status).toBe('publie');
      expect(r.certainty).toBe('hypothetique');
      expect(r.placement).toBeNull();
      expect(r.footprint).toBeNull();
      expect(r.dates?.start).toBe(-45000);
      expect(r.dates?.end).toBe(-12000);
    }
    expect(checkIntegrity(seed).filter(i => i.level === 'error')).toEqual([]);
  });

  it('diffuse les notices publiées et les fichiers WebP générés hors runtime', () => {
    const pub = toPublicCorpus(seed);
    expect(pub.media.filter(m => m.id.startsWith('ia-pal-sup-'))).toHaveLength(29);
    for (const m of lot) {
      expect(existsSync('public' + m.url)).toBe(true);
      expect(existsSync('public' + m.url.replace(/\.webp$/, '-640.webp'))).toBe(true);
      expect(existsSync('public' + m.url.replace(/\.webp$/, '-1280.webp'))).toBe(true);
    }
  });

  it('la galerie Préhistoire affiche les 29 restitutions, et aucune autre époque', () => {
    const pub = toPublicCorpus(seed);
    const period = pub.periods.find(p => p.id === 'prehistoire')!;
    expect(restitutionsOfPeriod(pub, period)).toHaveLength(30);
    expect(restitutionsOfPeriod(pub, period).filter(m => m.id.startsWith('ia-pal-sup-'))).toHaveLength(29);
    for (const other of pub.periods.filter(p => p.id !== period.id)) {
      expect(restitutionsOfPeriod(pub, other).some(m => m.id.startsWith('ia-pal-sup-'))).toBe(false);
    }
  });
});
