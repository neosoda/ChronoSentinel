import { existsSync } from 'node:fs';
import { appendFile, mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { Corpus } from '../shared/schema';
import { checkIntegrity, type IntegrityIssue } from '../shared/logic';
import { refreshEditorialCaptions } from './editorialCaptions';

/** Lots de restitutions IA validés par Neo (D-24) : `ia-<lot>` et `rec-<lot>`. */
const APPROVED_LOTS = ['lot-complementaire-', 'lot-huit-', 'pal-sup-'];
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
  private approvedAi = new Map<string, { url: string; thumbUrl?: string | null }>();
  private approvedAiUrls = new Set<string>();
  private publicCache: { version: number; body: string } | null = null;
  version = 0;

  constructor(readonly dataDir: string, private seedFile: string) {}

  get corpusFile() { return join(this.dataDir, 'corpus.json'); }
  get historyFile() { return join(this.dataDir, 'history.jsonl'); }
  get uploadDir() { return join(this.dataDir, 'uploads'); }

  async init() {
    await mkdir(this.uploadDir, { recursive: true });
    // Le seed est le catalogue des restitutions approuvées et filigranées au build.
    if (existsSync(this.seedFile)) {
      const seed = Corpus.parse(JSON.parse(await readFile(this.seedFile, 'utf8')));
      for (const media of seed.media.filter(m => m.aiGenerated && m.status === 'publie')) {
        this.approvedAi.set(media.id, { url: media.url, thumbUrl: media.thumbUrl });
        this.approvedAiUrls.add(media.url);
      }
    }
    let file = existsSync(this.corpusFile) ? this.corpusFile : this.seedFile;
    if (file === this.corpusFile && (await this.seedSupersedes())) file = this.seedFile;
    const raw = JSON.parse(await readFile(file, 'utf8'));
    this.corpus = Corpus.parse(raw);
    if (file === this.seedFile) await this.persist();
    else {
      await this.addApprovedIllustrations();
      await this.addApprovedCharter();
      await this.addApprovedTimeline();
      await this.refreshCadastreInventory();
      await this.addNaudinNotices();
      await this.refreshNaudinReadings();
      await this.addNaudinMedia();
      await this.refreshCaptions();
      await this.withdrawSelectedPhotos();
    }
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

  /** Lot chronologique validé pour le portail : ajouts par ID, sans écraser les éditions. */
  private async addApprovedTimeline() {
    if (!existsSync(this.seedFile)) return;
    const seed = Corpus.parse(JSON.parse(await readFile(this.seedFile, 'utf8')));
    const deleted = await this.deletedIds();
    const draft = structuredClone(this.corpus);
    let changed = false;
    for (const event of seed.events) {
      if (!event.id.startsWith('evt-frise-') || event.status !== 'publie'
        || deleted.has(event.id) || draft.events.some(e => e.id === event.id)) continue;
      // Un lieu retiré, masqué du public ou une source retirée bloque ce jalon :
      // ne pas recréer ni republier des données volontairement retirées.
      if (event.placeIds.some(id => deleted.has(id) || !draft.places.some(p => p.id === id && p.status === 'publie'))) continue;
      if (event.claimIds.some(id => deleted.has(id) || !draft.claims.some(c => c.id === id && c.status === 'publie'))
        || event.personIds.some(id => deleted.has(id) || !draft.people.some(p => p.id === id && p.status === 'publie'))) continue;
      const available = event.sourceIds.every(id => {
        if (deleted.has(id)) return false;
        const existing = draft.sources.find(s => s.id === id);
        return existing ? existing.status === 'publie' : seed.sources.some(s => s.id === id && s.status === 'publie');
      });
      if (!available || !event.sourceIds.length) continue;
      for (const source of seed.sources) {
        if (event.sourceIds.includes(source.id) && !draft.sources.some(s => s.id === source.id)) draft.sources.push(source);
      }
      draft.events.push(event);
      for (const place of draft.places) {
        if (event.placeIds.includes(place.id) && !place.eventIds.includes(event.id)) place.eventIds.push(event.id);
      }
      changed = true;
    }
    if (!changed || checkIntegrity(draft).some(i => i.level === 'error')) return;
    this.corpus = draft;
    await this.persist();
  }

  /** Mise à jour documentaire ciblée, seulement si la notice d'origine est intacte. */
  private async refreshCadastreInventory() {
    const id = 'doc-cadastre-napoleonien';
    const sourceId = 'src-ad54-cadastre-inventaire';
    const existing = this.corpus.documents.find(d => d.id === id);
    if (!existing || existing.status !== 'publie' || existing.sourceIds.includes(sourceId)
      || existing.title !== "Cadastre napoléonien de Champigneulles : tableau d'assemblage et sections A à F"
      || existing.date !== null || existing.url !== 'https://france-cadastre.fr/cadastre-ancien/54/champigneulles/'
      || existing.reference !== 'Cote AD54 FRAD054 2 Num 162/01 à 10 (tableau d’assemblage et sections A à F, non géoréférencées)'
      || existing.rights !== 'Documents publics (à confirmer)'
      || existing.sourceIds.length !== 1 || existing.sourceIds[0] !== 'src-france-cadastre') return;
    if (!existsSync(this.seedFile)) return;
    const deleted = await this.deletedIds();
    if (deleted.has(id) || deleted.has(sourceId)) return;
    const seed = Corpus.parse(JSON.parse(await readFile(this.seedFile, 'utf8')));
    const updated = seed.documents.find(d => d.id === id && d.status === 'publie' && d.sourceIds.includes(sourceId));
    const source = seed.sources.find(d => d.id === sourceId && d.status === 'publie');
    const storedSource = this.corpus.sources.find(d => d.id === sourceId);
    if (!updated || !source || (storedSource && storedSource.status !== 'publie')) return;
    const draft = structuredClone(this.corpus);
    const target = draft.documents.find(d => d.id === id)!;
    if (!storedSource) draft.sources.push(source);
    // Les autres champs (notamment les liens aux lieux et les notes privées) restent inchangés.
    Object.assign(target, { title: updated.title, date: updated.date, url: updated.url,
      reference: updated.reference, rights: updated.rights,
      sourceIds: [...target.sourceIds, sourceId], updatedAt: updated.updatedAt });
    if (checkIntegrity(draft).some(i => i.level === 'error')) return;
    this.corpus = draft;
    await this.persist();
  }

  /** Notices publiques seules : aucun fichier image ni géoréférencement de travail. */
  private async addNaudinNotices() {
    if (!existsSync(this.seedFile)) return;
    const seed = Corpus.parse(JSON.parse(await readFile(this.seedFile, 'utf8')));
    const deleted = await this.deletedIds();
    const draft = structuredClone(this.corpus);
    let changed = false;
    for (const id of ['doc-naudin-c05-z03-03', 'doc-naudin-c06-z03-01', 'doc-naudin-c42-z01-01']) {
      if (deleted.has(id) || draft.documents.some(d => d.id === id)) continue;
      const doc = seed.documents.find(d => d.id === id && d.status === 'publie');
      if (!doc || !doc.sourceIds.length || doc.placeIds.some(id => deleted.has(id) || !draft.places.some(p => p.id === id && p.status === 'publie'))) continue;
      if (!doc.sourceIds.every(id => {
        if (deleted.has(id)) return false;
        const source = draft.sources.find(s => s.id === id);
        return source ? source.status === 'publie' : seed.sources.some(s => s.id === id && s.status === 'publie');
      })) continue;
      for (const source of seed.sources) {
        if (doc.sourceIds.includes(source.id) && !draft.sources.some(s => s.id === source.id)) draft.sources.push(source);
      }
      draft.documents.push(doc);
      for (const place of draft.places) {
        if (doc.placeIds.includes(place.id) && !place.documentIds.includes(id)) place.documentIds.push(id);
      }
      changed = true;
    }
    if (!changed || checkIntegrity(draft).some(i => i.level === 'error')) return;
    this.corpus = draft;
    await this.persist();
  }

  /** Lectures des extraits : enrichit les notices d'origine sans écraser une édition locale. */
  private async refreshNaudinReadings() {
    if (!existsSync(this.seedFile)) return;
    const seed = Corpus.parse(JSON.parse(await readFile(this.seedFile, 'utf8')));
    const deleted = await this.deletedIds();
    const draft = structuredClone(this.corpus);
    const previous: Record<string, string[]> = {
      'src-naudin-c05-z03-03': [
        "Extrait JPEG fourni par Neo le 23/12/2026, 2000 × 1444 pixels ; notice de zone du Comité d’Histoire Régionale consultée. Campagne de levés de l’atelier des Naudin : 1728–1739 ; date individuelle non établie. Le Bois de Haye, les vallées et le réseau de chemins autour de Nancy et Toul sont figurés. Champigneulles est répertorié dans l’index de cette zone ; le bourg n’est pas localisé avec certitude sur l’extrait.",
      ],
      'src-naudin-c06-z03-01': [
        "Extrait JPEG fourni par Neo le 23/12/2026, 2000 × 1444 pixels ; notice de zone du Comité d’Histoire Régionale consultée. Campagne de levés de l’atelier des Naudin : 1728–1739 ; date individuelle non établie. On distingue Champigneulles au débouché d’un vallon boisé, à proximité de la Meurthe. Le bourg, les chemins et les zones humides sont figurés. La lecture des inscriptions du vallon reste à préciser.",
        "Extrait JPEG fourni par Neo le 23/12/2026, 2000 × 1444 pixels ; notice de zone du Comité d’Histoire Régionale consultée. Campagne de levés de l’atelier des Naudin : 1728–1739 ; date individuelle non établie. Le bourg est figuré au débouché du vallon boisé, près de la Meurthe. Au nord du bourg, on lit « N. D. de Pitié » ; à l’ouest, « M. à Papier ». Au sud, l’inscription semble désigner une tuilerie (lecture à confirmer). Les symboles ne permettent pas de fixer l’emprise actuelle de ces bâtiments.",
      ],
      'src-naudin-c42-z01-01': [
        "Extrait JPEG fourni par Neo le 23/12/2026, 2000 × 1443 pixels ; notice de zone du Comité d’Histoire Régionale consultée. Campagne de levés de l’atelier des Naudin : 1728–1739 ; date individuelle non établie. Le village est nommé « Champigneule ». Un moulin à papier est indiqué à l’ouest du bourg ; le tracé des chemins, le relief et la vallée de la Meurthe sont figurés. La position exacte des bâtiments n’est pas établie.",
        "Extrait JPEG fourni par Neo le 23/12/2026, 2000 × 1443 pixels ; notice de zone du Comité d’Histoire Régionale consultée. Campagne de levés de l’atelier des Naudin : 1728–1739 ; date individuelle non établie. Le village est nommé « Champigneule ». Au nord, la mention « N. D. de Pitié » accompagne un symbole ; à l’ouest, « Moulin à Papier » apparaît dans le vallon. Les chemins, les reliefs et la Meurthe sont figurés. Les deux feuilles ne constituent pas nécessairement des témoignages indépendants.",
      ],
    };
    let changed = false;
    for (const [sourceId, texts] of Object.entries(previous)) {
      const current = draft.sources.find(s => s.id === sourceId && s.status === 'publie');
      const revised = seed.sources.find(s => s.id === sourceId && s.status === 'publie');
      const docId = sourceId.replace(/^src-/, 'doc-');
      const doc = draft.documents.find(d => d.id === docId && d.status === 'publie');
      const next = seed.documents.find(d => d.id === docId && d.status === 'publie');
      if (!current || !revised || !doc || !next || deleted.has(sourceId) || deleted.has(docId)
        || !texts.includes(current.access) || current.access === revised.access || !doc.sourceIds.includes(sourceId)) continue;
      current.access = revised.access;
      current.updatedAt = revised.updatedAt;
      changed = true;
      // Rattachements complétés seulement s'ils n'ont pas été modifiés depuis l'import initial.
      if (doc.placeIds.length !== 1 || doc.placeIds[0] !== 'champigneulles') continue;
      for (const id of next.placeIds) {
        const place = draft.places.find(p => p.id === id && p.status === 'publie');
        if (!place || deleted.has(id)) continue;
        if (!doc.placeIds.includes(id)) doc.placeIds.push(id);
        if (!place.documentIds.includes(docId)) place.documentIds.push(docId);
      }
      doc.updatedAt = next.updatedAt;
    }
    if (!changed || checkIntegrity(draft).some(i => i.level === 'error')) return;
    this.corpus = draft;
    await this.persist();
  }

  /** Import de reproductions documentaires explicitement publiées dans le seed. */
  private async addNaudinMedia() {
    if (!existsSync(this.seedFile)) return;
    const seed = Corpus.parse(JSON.parse(await readFile(this.seedFile, 'utf8')));
    const deleted = await this.deletedIds();
    const draft = structuredClone(this.corpus);
    let changed = false;
    for (const key of ['c05-z03-03', 'c06-z03-01', 'c42-z01-01']) {
      const id = 'media-naudin-' + key;
      if (deleted.has(id) || draft.media.some(m => m.id === id)) continue;
      const media = seed.media.find(m => m.id === id && m.status === 'publie' && m.kind === 'carte' && !m.aiGenerated);
      if (!media || !media.sourceIds.length || media.sourceIds.some(id => deleted.has(id) || !draft.sources.some(s => s.id === id && s.status === 'publie'))) continue;
      if (!draft.documents.some(d => d.id === 'doc-naudin-' + key && d.status === 'publie')) continue;
      const placeIds = media.placeIds.filter(id => !deleted.has(id) && draft.places.some(p => p.id === id && p.status === 'publie'));
      if (!placeIds.length) continue;
      draft.media.push({ ...media, placeIds });
      for (const place of draft.places) {
        if (placeIds.includes(place.id) && !place.mediaIds.includes(id)) place.mediaIds.push(id);
      }
      changed = true;
    }
    if (!changed || checkIntegrity(draft).some(i => i.level === 'error')) return;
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

  /** Retrait de deux photos demandé par Neo, y compris sur un volume déjà initialisé. */
  private async withdrawSelectedPhotos() {
    const ids = new Set(['photo-mf-lorentz-vue-2', 'photo-boite-livres-bellefontaine']);
    const draft = structuredClone(this.corpus);
    let changed = false;
    for (const media of draft.media) {
      if (!ids.has(media.id) || media.status !== 'publie') continue;
      media.status = 'brouillon';
      changed = true;
    }
    if (!changed) return;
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
   * récent et si aucune modification n'a été faite dans l'administration :
   * les éditions humaines ne sont jamais écrasées.
   */
  private async seedSupersedes(): Promise<boolean> {
    if (!existsSync(this.seedFile)) return false;
    if (await this.hasEditorialHistory()) return false;
    try {
      const stored = JSON.parse(await readFile(this.corpusFile, 'utf8')) as { generatedAt?: string };
      const seed = JSON.parse(await readFile(this.seedFile, 'utf8')) as { generatedAt?: string };
      return Boolean(seed.generatedAt && (!stored.generatedAt || seed.generatedAt > stored.generatedAt));
    } catch {
      return false;
    }
  }

  /**
   * Vrai si le journal contient autre chose que des connexions. Une tentative de
   * connexion (même refusée) ne modifie pas le corpus et ne doit pas bloquer les
   * mises à jour ; une ligne illisible est traitée comme une modification.
   */
  private async hasEditorialHistory(): Promise<boolean> {
    if (!existsSync(this.historyFile)) return false;
    const lines = (await readFile(this.historyFile, 'utf8')).split('\n').filter((l) => l.trim());
    return lines.some((line) => {
      try {
        const e = JSON.parse(line) as Partial<HistoryEntry>;
        return !(e.action === 'status' && !e.type && !e.id);
      } catch {
        return true;
      }
    });
  }

  private async persist() {
    const tmp = `${this.corpusFile}.${process.pid}.tmp`;
    await writeFile(tmp, JSON.stringify(this.corpus));
    await rename(tmp, this.corpusFile);
    this.version++;
    this.publicCache = null;
  }

  /** Refuse les publications IA hors pipeline (y compris les modifications d’URL et imports). */
  publicationIssues(corpus: Corpus): IntegrityIssue[] {
    return corpus.media.flatMap((m): IntegrityIssue[] => {
      if (m.status !== 'publie') return [];
      const approved = this.approvedAi.get(m.id);
      if (!m.aiGenerated && !approved && !this.approvedAiUrls.has(m.url)) return [];
      if (m.aiGenerated && approved?.url === m.url && (approved.thumbUrl ?? null) === (m.thumbUrl ?? null)) return [];
      return [{ level: 'error', entity: `media/${m.id}`, message: 'Restitution IA : publication via le catalogue validé et le pipeline de filigrane obligatoire.' }];
    });
  }

  /** Masque aussi les anciennes entrées non couvertes, sans modifier le volume administré. */
  publicInput(): Corpus {
    const rejected = new Set(this.publicationIssues(this.corpus).map(i => i.entity));
    return { ...this.corpus, media: this.corpus.media.filter(m => !rejected.has(`media/${m.id}`)) };
  }

  /** Exécute une mutation sérialisée, valide le corpus complet puis l'enregistre. */
  mutate<T>(fn: (c: Corpus) => { result: T; history: Omit<HistoryEntry, 'at'> }): Promise<T> {
    const run = async () => {
      const draft = structuredClone(this.corpus);
      const { result, history } = fn(draft);
      const next = Corpus.parse(draft);
      // Une ancienne entrée hors catalogue est déjà masquée du public : elle ne doit pas bloquer
      // les autres modifications, sinon deux entrées de ce type figeraient toute l’administration.
      const known = new Set(this.publicationIssues(this.corpus).map((i) => i.entity));
      const errors = [
        ...checkIntegrity(next),
        ...this.publicationIssues(next).filter((i) => !known.has(i.entity)),
      ].filter((i) => i.level === 'error');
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
