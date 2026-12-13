import { describe, expect, it } from 'vitest';
import { Media } from '../../shared/schema';
import { srcSet, thumbOf } from '../../src/app/content';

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
    expect(srcSet(photo('/media/reconstitutions/test.webp'))).toContain('-1280.webp 1280w');
    expect(srcSet(photo('https://example.org/a.jpg'))).toBeUndefined();
  });
});
