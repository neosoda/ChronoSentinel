import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { Corpus } from '../../shared/schema';
import { toPublicCorpus } from '../../shared/logic';
import { planches } from '../../src/ui/livre/planches';

const corpus = toPublicCorpus(JSON.parse(readFileSync('data/seed/corpus.json', 'utf8')) as Corpus) as Corpus;
const pages = planches(corpus);

describe('livre de l’accueil', () => {
  it('ouvre une double page par époque, dans l’ordre du temps', () => {
    expect(pages.map((p) => p.id)).toEqual([...corpus.periods].sort((a, b) => a.order - b.order).map((p) => p.id));
    for (const p of pages) {
      expect(p.texte).not.toBe('');
      expect(p.lieux.length + p.evenements.length).toBeGreaterThan(0);
    }
  });

  it('signale chaque restitution IA et ne dessine que des images du site', () => {
    for (const p of pages) {
      expect(p.image, p.id).not.toBeNull();
      expect(p.image!.src).toMatch(/^\/media\//);
      const m = corpus.media.find((x) => p.image!.src.startsWith(x.url.replace(/\.webp$/, '')))!;
      expect(p.image!.ia).toBe(m.aiGenerated);
      if (m.aiGenerated) expect(p.image!.mention).toMatch(/Restitution IA/);
      else expect(p.image!.mention).not.toBe('');
    }
  });

  it('ne renvoie qu’à des lieux publiés, sans titre répété', () => {
    const publics = new Set(corpus.places.map((p) => `/lieux/${p.id}`));
    for (const p of pages) {
      for (const e of [...p.lieux, ...p.evenements]) expect(publics.has(e.href), e.href).toBe(true);
      expect(new Set(p.evenements.map((e) => e.titre)).size).toBe(p.evenements.length);
    }
  });
});
