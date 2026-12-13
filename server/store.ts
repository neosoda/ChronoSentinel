import { existsSync } from 'node:fs';
import { appendFile, mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { Corpus } from '../shared/schema';
import { checkIntegrity, type IntegrityIssue } from '../shared/logic';
import { refreshEditorialCaptions } from './editorialCaptions';

export class IntegrityError extends Error {
  constructor(readonly issues: IntegrityIssue[]) {
    super('intégrité du corpus');
  }
}

export interface HistoryEntry {
  at: string;
  action: 'create' | 'update' | 'delete' | 'status' | 'import' | 'upload';
  type?: string;
  id?: string;
  summary: string;
  before?: unknown;
  after?: unknown;
}

/**
 * Stockage fichier : corpus.json (écriture atomique), history.jsonl (journal
 * append-only des modifications) et uploads/. Les écritures sont sérialisées.
 */
export class Store {
  corpus!: Corpus;
  private queue: Promise<unknown> = Promise.resolve();
  private publicCache: { version: number; body: string } | null = null;
  version = 0;

  constructor(readonly dataDir: string, private seedFile: string) {}

  get corpusFile() { return join(this.dataDir, 'corpus.json'); }
  get historyFile() { return join(this.dataDir, 'history.jsonl'); }
  get uploadDir() { return join(this.dataDir, 'uploads'); }

  async init() {
    await mkdir(this.uploadDir, { recursive: true });
    let file = existsSync(this.corpusFile) ? this.corpusFile : this.seedFile;
    if (file === this.corpusFile && (await this.seedSupersedes())) file = this.seedFile;
    const raw = JSON.parse(await readFile(file, 'utf8'));
    this.corpus = Corpus.parse(raw);
    if (file === this.seedFile) await this.persist();
    else {
      await this.addApprovedIllustrations();
      await this.addApprovedCharter();
      await this.refreshCaptions();
    }
  }

  /** Ajoute le lot validé sans remplacer les modifications du volume administré. */
  private async addApprovedIllustrations() {
    if (!existsSync(this.seedFile)) return;
    const seed = Corpus.parse(JSON.parse(await readFile(this.seedFile, 'utf8')));
    const prefixes = ['lot-complementaire-', 'lot-huit-'];
    const media = seed.media.filter((m) => m.status === 'publie' && prefixes.some((p) => m.id.startsWith(`ia-${p}`)) && !this.corpus.media.some((x) => x.id === m.id));
    const recs = seed.reconstructions.filter((r) => r.status === 'publie' && prefixes.some((p) => r.id.startsWith(`rec-${p}`)) && !this.corpus.reconstructions.some((x) => x.id === r.id));
    if (!media.length && !recs.length) return;
    const draft = structuredClone(this.corpus);
    const sourceIds = new Set([...media, ...recs].flatMap((x) => x.sourceIds));
    for (const source of seed.sources) if (sourceIds.has(source.id) && !draft.sources.some((x) => x.id === source.id)) draft.sources.push(source);
    draft.media.push(...media);
    draft.reconstructions.push(...recs);
    for (const place of draft.places) {
      for (const m of media) if (m.placeIds.includes(place.id) && !place.mediaIds.includes(m.id)) place.mediaIds.push(m.id);
      for (const r of recs) if (r.placeIds.includes(place.id) && !place.reconstructionIds.includes(r.id)) place.reconstructionIds.push(r.id);
    }
    if (checkIntegrity(draft).some((i) => i.level === 'error')) return;
    this.corpus = draft;
    await this.persist();
  }

  /** Ajout ciblé de la charte autorisée, sans écraser un corpus administré. */
  private async addApprovedCharter() {
    if (!existsSync(this.seedFile)) return;
    const seed = Corpus.parse(JSON.parse(await readFile(this.seedFile, 'utf8')));
    const id = 'doc-charte-gauzelin-938';
    const original = seed.documents.find(d => d.id === id && d.status === 'publie');
    const photo = seed.media.find(m => m.id === original?.reading?.imageMediaId && m.status === 'publie' && !m.aiGenerated);
    if (!original || !photo || !this.corpus.places.some(p => p.id === 'champigneulles')) return;
    const draft = structuredClone(this.corpus);
    const existing = draft.documents.find(d => d.id === id);
    if (existing && (existing.status !== 'publie' || !existing.reading || existing.reading.imageMediaId)) return;
    // Seules les références de cette nouvelle pièce sont ajoutées ; aucun
    // document, média ou récit modifié dans l'administration n'est remplacé.
    const add = <T extends { id: string }>(list: T[], item: T) => {
      if (!list.some(x => x.id === item.id)) list.push(item);
    };
    for (const source of seed.sources.filter(s => original.sourceIds.includes(s.id) || photo.sourceIds.includes(s.id))) add(draft.sources, source);
    add(draft.media, photo);
    if (existing?.reading) {
      existing.reading.imageMediaId = photo.id;
      existing.rights = original.rights;
    } else add(draft.documents, original);
    const claim = seed.claims.find(c => c.id === 'claim-ch-14');
    const event = seed.events.find(e => e.id === 'evt-charte-gauzelin-938');
    if (claim) add(draft.claims, claim);
    if (event) add(draft.events, event);
    const place = draft.places.find(p => p.id === 'champigneulles')!;
    const union = (list: string[], ids: string[]) => [...new Set([...list, ...ids])];
    place.documentIds = union(place.documentIds, [original.id]);
    place.mediaIds = union(place.mediaIds, [photo.id]);
    place.sourceIds = union(place.sourceIds, original.sourceIds);
    if (claim) place.claimIds = union(place.claimIds, [claim.id]);
    if (event) place.eventIds = union(place.eventIds, [event.id]);
    const reference = seed.places.find(p => p.id === place.id);
    const name = reference?.altNames.find(n => n.name === 'Campiniola');
    if (name && !place.altNames.some(n => n.name === name.name)) place.altNames.push(name);
    // Corriger uniquement le texte ancien connu, pas un récit édité.
    const old = "La plus ancienne mention identifiée du nom figure dans un acte d'octobre 1130 (TELMA 118146), qui cite Saint-Epvre à Champigneulles.";
    if (place.history.includes(old)) {
      const replacement = reference?.history.split('\n\n')[0]?.split(' Une donation vers 940')[0];
      if (replacement) place.history = place.history.replace(old, replacement);
      place.dates = place.dates.map(d => d.start === 1130 && d.label === 'Nom attesté depuis octobre 1130' ? { ...d, start: 938, label: 'Nom attesté depuis le 13 janvier 938' } : d);
    }
    if (checkIntegrity(draft).some(i => i.level === 'error')) return;
    this.corpus = draft;
    await this.persist();
  }

  private async refreshCaptions() {
    if (!existsSync(this.seedFile)) return;
    const seed = Corpus.parse(JSON.parse(await readFile(this.seedFile, 'utf8')));
    const draft = structuredClone(this.corpus);
    if (!refreshEditorialCaptions(draft, seed)) return;
    if (checkIntegrity(draft).some(i => i.level === 'error')) return;
    this.corpus = draft;
    await this.persist();
  }

  /**
   * Un volume persistant conserve le corpus d'un déploiement précédent. Le corpus
   * initial livré avec une nouvelle version le remplace seulement s'il est plus
   * récent et si aucune modification n'a été faite dans l'administration
   * (journal vide) : les éditions humaines ne sont jamais écrasées.
   */
  private async seedSupersedes(): Promise<boolean> {
    if (!existsSync(this.seedFile)) return false;
    if (existsSync(this.historyFile) && (await readFile(this.historyFile, 'utf8')).trim()) return false;
    try {
      const stored = JSON.parse(await readFile(this.corpusFile, 'utf8')) as { generatedAt?: string };
      const seed = JSON.parse(await readFile(this.seedFile, 'utf8')) as { generatedAt?: string };
      return Boolean(seed.generatedAt && (!stored.generatedAt || seed.generatedAt > stored.generatedAt));
    } catch {
      return false;
    }
  }

  private async persist() {
    const tmp = `${this.corpusFile}.${process.pid}.tmp`;
    await writeFile(tmp, JSON.stringify(this.corpus));
    await rename(tmp, this.corpusFile);
    this.version++;
    this.publicCache = null;
  }

  /** Exécute une mutation sérialisée, valide le corpus complet puis l'enregistre. */
  mutate<T>(fn: (c: Corpus) => { result: T; history: Omit<HistoryEntry, 'at'> }): Promise<T> {
    const run = async () => {
      const draft = structuredClone(this.corpus);
      const { result, history } = fn(draft);
      const next = Corpus.parse(draft);
      const errors = checkIntegrity(next).filter((i) => i.level === 'error');
      if (errors.length) throw new IntegrityError(errors);
      this.corpus = next;
      await this.persist();
      await this.log(history);
      return result;
    };
    const p = this.queue.then(run, run);
    this.queue = p.catch(() => undefined);
    return p;
  }

  async log(entry: Omit<HistoryEntry, 'at'>) {
    await appendFile(this.historyFile, JSON.stringify({ at: new Date().toISOString(), ...entry }) + '\n');
  }

  async history(filter: { type?: string; id?: string; limit?: number }) {
    if (!existsSync(this.historyFile)) return [];
    const lines = (await readFile(this.historyFile, 'utf8')).trim().split('\n').filter(Boolean);
    const out: HistoryEntry[] = [];
    for (let i = lines.length - 1; i >= 0 && out.length < (filter.limit ?? 100); i--) {
      let e: HistoryEntry;
      try {
        e = JSON.parse(lines[i]) as HistoryEntry;
      } catch {
        continue; // ligne tronquée (arrêt brutal pendant une écriture) : ignorée
      }
      if (filter.type && e.type !== filter.type) continue;
      if (filter.id && e.id !== filter.id) continue;
      out.push(e);
    }
    return out;
  }

  cachedPublic(build: () => string): string {
    if (!this.publicCache || this.publicCache.version !== this.version) {
      this.publicCache = { version: this.version, body: build() };
    }
    return this.publicCache.body;
  }
}
