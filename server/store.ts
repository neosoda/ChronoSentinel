import { existsSync } from 'node:fs';
import { appendFile, mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { Corpus } from '../shared/schema';
import { checkIntegrity, type IntegrityIssue } from '../shared/logic';

/** Lots de restitutions IA validés par Neo (D-24) : `ia-<lot>` et `rec-<lot>`. */
const APPROVED_LOTS = ['lot-complementaire-', 'lot-huit-'];
/** Fonds documentaire de la maison forestière de Bellefontaine (13/12/2026). */
const DOCUMENTARY_LOTS = {
  media: ['photo-mf-'],
  documents: ['doc-mf-'],
  events: ['evt-mf-'],
  comparisons: ['cmp-mf-'],
};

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
    else await this.addApprovedIllustrations();
  }

  /**
   * Ajoute les lots validés du corpus initial sans remplacer les modifications du
   * volume administré : seules les entités absentes (par identifiant) sont ajoutées,
   * avec leurs liens vers les lieux existants. Les textes des lieux restent ceux de
   * l'administration, et une entité supprimée dans l'administration n'est pas recréée.
   */
  private async addApprovedIllustrations() {
    if (!existsSync(this.seedFile)) return;
    const seed = Corpus.parse(JSON.parse(await readFile(this.seedFile, 'utf8')));
    const deleted = await this.deletedIds();
    const fresh = <T extends { id: string; status: string }>(list: T[], current: T[], lots: string[]) =>
      list.filter((x) => x.status === 'publie' && lots.some((p) => x.id.startsWith(p)) && !deleted.has(x.id) && !current.some((y) => y.id === x.id));
    const c = this.corpus;
    const media = fresh(seed.media, c.media, [...APPROVED_LOTS.map((p) => `ia-${p}`), ...DOCUMENTARY_LOTS.media]);
    const recs = fresh(seed.reconstructions, c.reconstructions, APPROVED_LOTS.map((p) => `rec-${p}`));
    const documents = fresh(seed.documents, c.documents, DOCUMENTARY_LOTS.documents);
    const events = fresh(seed.events, c.events, DOCUMENTARY_LOTS.events);
    if (!media.length && !recs.length && !documents.length && !events.length) return;
    const draft = structuredClone(c);
    const sourceIds = new Set([...media, ...recs, ...documents, ...events].flatMap((x) => x.sourceIds));
    for (const source of seed.sources) if (sourceIds.has(source.id) && !draft.sources.some((x) => x.id === source.id)) draft.sources.push(source);
    draft.media.push(...media);
    draft.reconstructions.push(...recs);
    draft.documents.push(...documents);
    draft.events.push(...events);
    const link = (ids: string[], id: string) => { if (!ids.includes(id)) ids.push(id); };
    for (const place of draft.places) {
      for (const m of media) if (m.placeIds.includes(place.id)) link(place.mediaIds, m.id);
      for (const r of recs) if (r.placeIds.includes(place.id)) link(place.reconstructionIds, r.id);
      for (const d of documents) if (d.placeIds.includes(place.id)) link(place.documentIds, d.id);
      for (const e of events) if (e.placeIds.includes(place.id)) link(place.eventIds, e.id);
      // Comparaison du lot : ajoutée une seule fois, avec l'arrivée de ses images
      // (une comparaison retirée ensuite dans l'administration n'est pas recréée).
      const seedPlace = seed.places.find((p) => p.id === place.id);
      for (const cmp of seedPlace?.comparisons ?? []) {
        const ids = [cmp.before.mediaId, cmp.after.mediaId].filter((id): id is string => Boolean(id));
        const ok = DOCUMENTARY_LOTS.comparisons.some((p) => cmp.id.startsWith(p))
          && !place.comparisons.some((x) => x.id === cmp.id)
          && ids.some((id) => media.some((m) => m.id === id))
          && ids.every((id) => draft.media.some((m) => m.id === id));
        if (ok) place.comparisons.push(cmp);
      }
    }
    if (checkIntegrity(draft).some((i) => i.level === 'error')) return;
    this.corpus = draft;
    await this.persist();
  }

  /** Identifiants supprimés dans l'administration, pour ne jamais les réintroduire. */
  private async deletedIds(): Promise<Set<string>> {
    const ids = new Set<string>();
    if (!existsSync(this.historyFile)) return ids;
    for (const line of (await readFile(this.historyFile, 'utf8')).split('\n')) {
      try {
        const e = JSON.parse(line) as Partial<HistoryEntry>;
        if (e.action === 'delete' && e.id) ids.add(e.id);
      } catch { /* ligne vide ou tronquée */ }
    }
    return ids;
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
