import { readFileSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, it, expect } from 'vitest';
import { Corpus } from '../../shared/schema';
import { Store } from '../../server/store';
const seedFile = 'data/seed/corpus.json';
const ids = ['doc-naudin-c05-z03-03', 'doc-naudin-c06-z03-01', 'doc-naudin-c42-z01-01'];
const load = () => Corpus.parse(JSON.parse(readFileSync(seedFile, 'utf8')));
describe('collection documentaire Naudin', () => {
  it('référence exactement trois cartes avec leurs notices externes', () => {
    const c = load();
    const docs = c.documents.filter(d => ids.includes(d.id));
    expect(docs).toHaveLength(3);
    for (const d of docs) {
      expect(d.url).toMatch(/^https:\/\/chr\.grandest\.fr\/ressources\/cartes-des-naudin\/\?zone=/);
      expect(d.date).toBeNull();
      expect(d.rights).toContain('accord préalable');
      expect(c.places.find(p => p.id === 'champigneulles')?.documentIds).toContain(d.id);
      expect(c.sources.some(s => d.sourceIds.includes(s.id))).toBe(true);
    }
    for (const placeId of ['centre-ancien', 'papeterie', 'chapelle-notre-dame-de-pitie']) {
      const place = c.places.find(p => p.id === placeId)!;
      for (const id of ids.slice(1)) {
        expect(place.documentIds).toContain(id);
        expect(c.documents.find(d => d.id === id)?.placeIds).toContain(placeId);
      }
    }
    const images = c.media.filter(m => m.id.startsWith('media-naudin-'));
    expect([0, 3]).toContain(images.length);
    for (const image of images) {
      expect(image.aiGenerated).toBe(false);
      expect(image.kind).toBe('carte');
      expect(image.credit).toContain('Comité d’Histoire Régionale');
      expect(readFileSync('public' + image.url).length).toBeGreaterThan(0);
    }
    expect(c.mapLayers.some(m => m.id.includes('naudin'))).toBe(false);
  });
  it('complète un volume existant sans réintroduire une notice supprimée', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'cs-naudin-'));
    try {
      const c = load();
      c.documents = c.documents.filter(d => !ids.includes(d.id));
      c.sources = c.sources.filter(s => !s.id.startsWith('src-naudin-'));
      c.media = c.media.filter(m => !m.id.startsWith('media-naudin-'));
      for (const p of c.places) p.mediaIds = p.mediaIds.filter(id => !id.startsWith('media-naudin-'));
      for (const p of c.places) p.documentIds = p.documentIds.filter(id => !ids.includes(id));
      writeFileSync(join(dir, 'corpus.json'), JSON.stringify(c));
      writeFileSync(join(dir, 'history.jsonl'), JSON.stringify({ action: 'delete', id: ids[0], at: '2026-12-23' }) + '\n');
      const store = new Store(dir, seedFile);
      await store.init();
      expect(store.corpus.documents.filter(d => ids.includes(d.id)).map(d => d.id).sort()).toEqual(ids.slice(1).sort());
      const restart = new Store(dir, seedFile);
      await restart.init();
      expect(restart.corpus.documents.filter(d => ids.includes(d.id))).toHaveLength(2);
    } finally { rmSync(dir, { recursive: true, force: true }); }
  });
});
