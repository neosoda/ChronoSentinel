import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { Corpus, Media } from '../../shared/schema';
import { coverOf, srcSet, thumbOf, urlOf } from '../../src/app/content';

const photo = (url: string, thumbUrl?: string) => Media.parse({
  id: 'photo-test', kind: 'photo_contemporaine', title: 'Document',
  url, thumbUrl, alt: 'Document', licence: 'CC BY 3.0',
});

describe('photothèque responsive', () => {
  it('ne déclare que les largeurs réellement produites, sans agrandir', () => {
    const m = photo('/media/phototheque/photo-test-w960.webp', '/media/phototheque/photo-test-w640.webp');
    expect(srcSet(m)).toBe('/media/phototheque/photo-test-w640.webp 640w, /media/phototheque/photo-test-w960.webp 960w');
    expect(thumbOf(m)).toBe('/media/phototheque/photo-test-w640.webp');
    expect(srcSet(photo('/media/phototheque/photo-test-w2560.webp'))).toContain('-w1280.webp 1280w');
    expect(srcSet(photo('/media/phototheque/photo-test-w400.webp'))).toBe('/media/phototheque/photo-test-w400.webp 400w');
  });
  it('conserve le comportement des restitutions et des médias distants', () => {
    expect(srcSet(photo('/media/reconstitutions/test.webp'))).toMatch(/-1280\.webp\?v=filigrane-\d+ 1280w/);
    expect(srcSet(photo('https://example.org/a.jpg'))).toBeUndefined();
  });
});

describe('fonds de la maison forestière', () => {
  const corpus = Corpus.parse(JSON.parse(readFileSync('data/seed/corpus.json', 'utf8')));
  const mf = corpus.media.filter((m) => m.id.startsWith('photo-mf-'));

  it('distingue photographies réelles, document historique et restitution IA', () => {
    expect(mf).toHaveLength(11);
    expect(mf.every((m) => !m.aiGenerated && m.credit && m.licence && m.sourceIds.length)).toBe(true);
    // Lien vers la provenance, sauf les deux vues du fonds transmis dont l'origine reste inconnue.
    expect(mf.filter((m) => !m.pageUrl).map((m) => m.sourceIds)).toEqual([['src-mf-fonds-local'], ['src-mf-fonds-local']]);
    expect(mf.filter((m) => m.kind === 'document').map((m) => m.id)).toEqual(['photo-mf-morius-1868']);
    // Aucune date inventée pour les photographies non datées.
    expect(mf.filter((m) => m.kind === 'photo_contemporaine').every((m) => m.year === null && m.dateLabel === '')).toBe(true);
    // Une photo retirée ne doit plus être accessible par son adresse directe.
    for (const m of mf) for (const u of [m.url, m.thumbUrl!]) expect(existsSync(join('public', u))).toBe(m.status === 'publie');
  });

  it('ne sert aucun fichier d’un média non publié', () => {
    for (const m of corpus.media.filter((x) => x.status !== 'publie' && x.url.startsWith('/media/')))
      expect(existsSync(join('public', m.url)), m.id).toBe(false);
  });

  it('ne met pas en couverture un dessin dont le sujet reste à confirmer', () => {
    const stele = corpus.places.find((p) => p.id === 'stele-lorentz')!;
    expect(coverOf(corpus, stele)?.id).toBe('photo-mf-lorentz-vue-1');
  });

  it('présente la comparaison sans prétendre à un cadrage commun', () => {
    const house = corpus.places.find((p) => p.id === 'maison-forestiere')!;
    const cmp = house.comparisons.find((c) => c.id === 'cmp-mf-1870-documentaire')!;
    expect(cmp.mode).toBe('documentary');
    expect(corpus.media.find((m) => m.id === cmp.before.mediaId)?.aiGenerated).toBe(true);
    expect(corpus.media.find((m) => m.id === cmp.after.mediaId)?.aiGenerated).toBe(false);
  });
});

it('versionne les restitutions filigranées pour ne pas ressortir une copie en cache, sans toucher aux archives', () => {
  const corpus = Corpus.parse(JSON.parse(readFileSync('data/seed/corpus.json', 'utf8')));
  const published = corpus.media.filter(m => m.status === 'publie');
  const ai = published.filter(m => m.aiGenerated);
  expect(ai).toHaveLength(55);
  for (const m of ai) {
    const urls = [urlOf(m), thumbOf(m), ...srcSet(m)!.split(', ').map(x => x.split(' ')[0])];
    for (const url of urls) expect(url).toMatch(/\.webp\?v=filigrane-\d+$/);
  }
  for (const m of published.filter(m => !m.aiGenerated)) expect(urlOf(m)).toBe(m.url);
});
