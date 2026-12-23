import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { Corpus } from '../../shared/schema';
import { thumbOf } from '../../src/app/content';

it('résout la miniature photothèque sans ajouter de suffixe de restitution', () => {
  const corpus = Corpus.parse(JSON.parse(readFileSync('data/seed/corpus.json', 'utf8')));
  const photo = corpus.media.find(m => m.url.startsWith('/media/phototheque/'))!;
  expect(thumbOf({ ...photo, thumbUrl: undefined, url: '/media/phototheque/exemple-w1280.webp' })).toBe('/media/phototheque/exemple-w640.webp');
  expect(thumbOf({ ...photo, thumbUrl: undefined, url: '/media/phototheque/exemple-w400.webp' })).toBe('/media/phototheque/exemple-w400.webp');
});
