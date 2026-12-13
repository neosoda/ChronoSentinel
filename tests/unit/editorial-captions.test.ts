import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { Corpus } from '../../shared/schema';
import { previousCaptions, refreshEditorialCaptions } from '../../server/editorialCaptions';

it('actualise les anciennes légendes sans écraser les retouches humaines', () => {
  const seed = Corpus.parse(JSON.parse(readFileSync('data/seed/corpus.json', 'utf8')));
  const current = structuredClone(seed);
  const old = current.media.find(m => m.id === 'ia-lot-huit-01')!;
  const edited = current.media.find(m => m.id === 'ia-lot-huit-02')!;
  old.caption = previousCaptions[old.id];
  edited.caption = 'Légende personnalisée';
  expect(refreshEditorialCaptions(current, seed)).toBe(true);
  expect(old.caption).toBe(seed.media.find(m => m.id === old.id)?.caption);
  expect(edited.caption).toBe('Légende personnalisée');
  expect(refreshEditorialCaptions(current, seed)).toBe(false);
});
