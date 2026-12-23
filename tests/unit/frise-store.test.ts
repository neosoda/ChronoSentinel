import { mkdtemp, readFile, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import { Store } from '../../server/store';
import { Corpus } from '../../shared/schema';
import { checkIntegrity, toPublicCorpus } from '../../shared/logic';
import { eventsOfPeriod, periodOfEvent } from '../../src/app/content';

const SEED = 'data/seed/corpus.json';

it('les nouveaux jalons sont sourcés, publics et visibles dans une époque', async () => {
  const seed = Corpus.parse(JSON.parse(await readFile(SEED, 'utf8')));
  const publicCorpus = toPublicCorpus(seed);
  const added = publicCorpus.events.filter(e => e.id.startsWith('evt-frise-'));
  expect(added).toHaveLength(47);
  expect(checkIntegrity(seed).filter(i => i.level === 'error')).toEqual([]);
  for (const event of added) {
    expect(event.sourceIds.length).toBeGreaterThan(0);
    expect(event.sourceIds.every(id => publicCorpus.sources.some(s => s.id === id))).toBe(true);
    expect(publicCorpus.periods.some(p => eventsOfPeriod(publicCorpus, p).some(e => e.id === event.id))).toBe(true);
    for (const id of event.placeIds) expect(publicCorpus.places.find(p => p.id === id)?.eventIds).toContain(event.id);
  }
  expect(added.find(e => e.id === 'evt-frise-disparition-sb')?.certainty).toBe('hypothetique');
});

it('classe chaque événement dans une seule époque, celle qui recouvre le mieux ses dates', async () => {
  const c = toPublicCorpus(Corpus.parse(JSON.parse(await readFile(SEED, 'utf8'))));
  for (const e of c.events) expect(c.periods.filter(p => eventsOfPeriod(c, p).includes(e)), e.id).toHaveLength(1);
  const of = (start: number | null, end: number | null) => periodOfEvent(c.periods, { start, end })?.id;
  expect(of(401, 700)).toBe('haut-moyen-age');
  expect(of(1201, 1400)).toBe('bas-moyen-age');
  expect(of(1888, null)).toBe('xixe');
  expect(of(null, null)).toBeUndefined();
});

it('migre le lot sans écraser les textes, ni réintroduire les événements ou sources supprimés', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'chrono-frise-'));
  try {
    const seed = Corpus.parse(JSON.parse(await readFile(SEED, 'utf8')));
    const previous = structuredClone(seed);
    const removed = previous.events.filter(e => e.id.startsWith('evt-frise-'));
    const preserved = removed.find(e => e.id === 'evt-frise-plan-1832')!;
    preserved.summary = 'Texte administré à préserver.';
    previous.events = previous.events.filter(e => !e.id.startsWith('evt-frise-') || e.id === preserved.id);
    previous.sources = previous.sources.filter(s => !s.id.startsWith('src-frise-'));
    for (const place of previous.places) place.eventIds = place.eventIds.filter(id => !id.startsWith('evt-frise-') || id === preserved.id);
    const city = previous.places.find(p => p.id === 'champigneulles')!;
    city.history = 'Récit administré à préserver.';
    await writeFile(join(dir, 'corpus.json'), JSON.stringify(previous));
    await writeFile(join(dir, 'history.jsonl'), [
      JSON.stringify({ action: 'update' }),
      JSON.stringify({ action: 'delete', id: 'evt-frise-lavocat-1707' }),
      JSON.stringify({ action: 'delete', id: 'src-frise-prouve-1917' }),
    ].join('\n') + '\n');
    const store = new Store(dir, SEED);
    await store.init();
    expect(store.corpus.events.find(e => e.id === preserved.id)?.summary).toBe(preserved.summary);
    expect(store.corpus.places.find(p => p.id === city.id)?.history).toBe(city.history);
    expect(store.corpus.events.some(e => e.id === 'evt-frise-sarrazin-1969')).toBe(true);
    expect(store.corpus.events.some(e => e.id === 'evt-frise-lavocat-1707')).toBe(false);
    expect(store.corpus.events.some(e => e.id === 'evt-frise-prouve-1917')).toBe(false);
    expect(store.corpus.sources.some(s => s.id === 'src-frise-prouve-1917')).toBe(false);
    expect(store.corpus.sources.some(s => s.id === 'src-frise-faience-histoire')).toBe(true);
    expect(checkIntegrity(store.corpus).filter(i => i.level === 'error')).toEqual([]);
    const count = store.corpus.events.length;
    await store.init();
    expect(store.corpus.events).toHaveLength(count);
    expect(store.corpus.events.filter(e => e.id === 'evt-frise-sarrazin-1969')).toHaveLength(1);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
