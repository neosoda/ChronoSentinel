import { mkdtemp, readFile, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import { Store } from '../../server/store';
import { Corpus } from '../../shared/schema';

it('ajoute le parchemin autorisé à un volume administré sans écraser ses modifications', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'chrono-charte-'));
  try {
    const seed = Corpus.parse(JSON.parse(await readFile('data/seed/corpus.json', 'utf8')));
    const previous = structuredClone(seed);
    const doc = previous.documents.find(d => d.id === 'doc-charte-gauzelin-938')!;
    const mediaId = doc.reading!.imageMediaId!;
    delete doc.reading!.imageMediaId;
    previous.media = previous.media.filter(m => m.id !== mediaId);
    const place = previous.places.find(p => p.id === 'champigneulles')!;
    place.mediaIds = place.mediaIds.filter(id => id !== mediaId);
    place.history = 'Récit administré à préserver.';
    await writeFile(join(dir, 'corpus.json'), JSON.stringify(previous));
    await writeFile(join(dir, 'history.jsonl'), '{"action":"update"}\n');
    const store = new Store(dir, 'data/seed/corpus.json');
    await store.init();
    expect(store.corpus.documents.find(d => d.id === doc.id)?.reading?.imageMediaId).toBe(mediaId);
    expect(store.corpus.places.find(p => p.id === place.id)?.history).toBe(place.history);
    expect(store.corpus.media.filter(m => m.id === mediaId)).toHaveLength(1);
    await store.init();
    expect(store.corpus.media.filter(m => m.id === mediaId)).toHaveLength(1);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
