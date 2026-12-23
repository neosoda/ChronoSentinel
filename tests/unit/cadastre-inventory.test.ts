import { mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, it, expect } from 'vitest';
import { Corpus } from '../../shared/schema';
import { Store } from '../../server/store';

const seedFile = 'data/seed/corpus.json';
const documentId = 'doc-cadastre-napoleonien';
const sourceId = 'src-ad54-cadastre-inventaire';
const fixture = () => {
  const c = Corpus.parse(JSON.parse(readFileSync(seedFile, 'utf8')));
  c.sources = c.sources.filter(s => s.id !== sourceId);
  const d = c.documents.find(d => d.id === documentId)!;
  Object.assign(d, {
    title: "Cadastre napoléonien de Champigneulles : tableau d'assemblage et sections A à F",
    date: null, url: 'https://france-cadastre.fr/cadastre-ancien/54/champigneulles/',
    reference: 'Cote AD54 FRAD054 2 Num 162/01 à 10 (tableau d’assemblage et sections A à F, non géoréférencées)',
    rights: 'Documents publics (à confirmer)', sourceIds: ['src-france-cadastre'],
  });
  return c;
};

describe('inventaire cadastral AD54', () => {
  it('contient une notice sourcée, pas une couche cartographique inventée', () => {
    const c = Corpus.parse(JSON.parse(readFileSync(seedFile, 'utf8')));
    const d = c.documents.find(d => d.id === documentId)!;
    expect(d.sourceIds).toContain(sourceId);
    expect(d.title).toContain('10 feuilles');
    expect(d.url).toContain('#page=9');
    expect(c.sources.some(s => s.id === sourceId && s.status === 'publie')).toBe(true);
    expect(c.mapLayers.some(l => l.id === documentId)).toBe(false);
  });
  it.each(['intact', 'modifie', 'retire'] as const)('respecte le corpus administré (%s)', async mode => {
    const dir = mkdtempSync(join(tmpdir(), 'cs-cadastre-'));
    try {
      const c = fixture();
      const d = c.documents.find(d => d.id === documentId)!;
      if (mode === 'modifie') d.title = 'Titre corrigé en administration';
      if (mode === 'retire') d.status = 'a_verifier';
      writeFileSync(join(dir, 'corpus.json'), JSON.stringify(c));
      // Empêche une substitution générale du seed, comme sur un volume administré.
      writeFileSync(join(dir, 'history.jsonl'), JSON.stringify({ action: 'update', at: '2026-12-22', id: 'autre' }) + '\n');
      const store = new Store(dir, seedFile);
      await store.init();
      const actual = store.corpus.documents.find(d => d.id === documentId)!;
      expect(actual.sourceIds.includes(sourceId)).toBe(mode === 'intact');
      if (mode === 'modifie') expect(actual.title).toBe(d.title);
      if (mode === 'retire') expect(actual.status).toBe('a_verifier');
      if (mode === 'intact') {
        expect(actual.title).toContain('10 feuilles');
        const restarted = new Store(dir, seedFile);
        await restarted.init();
        expect(restarted.corpus.sources.filter(s => s.id === sourceId)).toHaveLength(1);
      }
    } finally { rmSync(dir, { recursive: true, force: true }); }
  });
});
