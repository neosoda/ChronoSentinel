/**
 * Construit data/seed/corpus.json à partir :
 *  - de la curation éditoriale (data/seed/curation.json) ;
 *  - du registre historique existant (docs/histoire/donnees/*.json, docs/histoire/SOURCES.md) ;
 *  - des géométries vérifiées (data/geo/*) ;
 *  - du catalogue de couches cartographiques (scripts/layers.ts).
 *
 * Usage : npm run seed
 * Le script échoue si le corpus produit ne respecte pas le schéma ou l'intégrité.
 */
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Corpus, letterToCertainty, type Geometry } from '../shared/schema';
import { checkIntegrity } from '../shared/logic';
import { MAP_LAYERS } from './layers';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const readJson = (p: string) => JSON.parse(readFileSync(resolve(root, p), 'utf8'));
const now = new Date().toISOString().slice(0, 10);

const curation = readJson('data/seed/curation.json');
const legacySources = readJson('docs/histoire/donnees/sources.json').sources as {
  id: string; title: string; url: string | null; access: string; status?: string;
}[];
const legacyClaims = readJson('docs/histoire/donnees/affirmations.json').claims as {
  id: string; confidence: 'A' | 'B' | 'C' | 'D' | 'E' | 'X'; site: string; statement: string; sourceIds: string[]; limits: string;
}[];
const timeline = readJson('docs/histoire/donnees/chronologie.json').timeline as {
  id: string; period: string; site: string; claimIds: string[]; confidence: 'A' | 'B' | 'C' | 'D' | 'E' | 'X'; eventType?: string;
}[];
const commune = readJson('data/geo/commune-54115.geojson');
const osm = readJson('data/geo/raw/osm-reperes.geojson');
const zones = readJson('data/geo/raw/zones.json');
const legacyGeo = readJson('docs/cartographie/reperes.geojson');

// ---------------------------------------------------------------------------
// Sources
// ---------------------------------------------------------------------------
const srcId = (legacy: string) => `src-${legacy.toLowerCase()}`;

function guessKind(id: string, url: string | null, title: string): string {
  if (id.startsWith('A')) return 'archive';
  if (/pop\.culture|merimee/i.test(url ?? '')) return 'notice';
  if (/telma|persee|academia|sciencesconf|propylaeum|aprab/i.test(url ?? '')) return 'edition';
  if (/rapport|plan de gestion/i.test(title)) return 'rapport';
  if (/lidar|data\.gouv|openstreetmap/i.test(url ?? '')) return 'base_de_donnees';
  if (url) return 'site_web';
  return 'autre';
}

const sources: Record<string, unknown>[] = [];
const seenSources = new Set<string>();
for (const s of legacySources) {
  sources.push({
    id: srcId(s.id),
    status: 'publie',
    legacyId: s.id,
    title: s.title,
    url: s.url,
    kind: guessKind(s.id, s.url, s.title),
    access: s.access,
    superseded: s.status === 'superseded_for_authenticity',
    rights: '',
    createdAt: now,
    updatedAt: now,
  });
  seenSources.add(s.id);
}

// Lignes complémentaires du registre SOURCES.md (premier tableau, colonnes : ID | titre | apport | état).
const md = readFileSync(resolve(root, 'docs/histoire/SOURCES.md'), 'utf8');
for (const line of md.split('\n')) {
  const m = line.trimEnd().match(/^\| *([SA]\d+b?) *\| *(.+?) *\| *(.+?) *\| *(.+?) *\|$/);
  if (!m || seenSources.has(m[1])) continue;
  const [, id, ref, contrib, state] = m;
  const link = ref.match(/\[([^\]]+)\]\((https:[^)]+)\)/);
  const title = (link ? ref.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1') : ref).replace(/\s+/g, ' ').trim();
  sources.push({
    id: srcId(id),
    status: 'publie',
    legacyId: id,
    title,
    url: link ? link[2] : null,
    kind: guessKind(id, link ? link[2] : null, title),
    // « corpus » est un repère interne du registre, sans intérêt pour le visiteur.
    access: state === 'corpus' ? contrib : `${contrib} — ${state}`,
    superseded: false,
    rights: '',
    createdAt: now,
    updatedAt: now,
  });
  seenSources.add(id);
}
for (const s of curation.extraSources) sources.push({ status: 'publie', createdAt: now, updatedAt: now, ...s });

// ---------------------------------------------------------------------------
// Affirmations
// ---------------------------------------------------------------------------
const SITE_TO_PLACE: Record<string, string[]> = {
  'Pestiférés': ['pestiferes'],
  Fourasse: ['fourasse'],
  'Au Sarrazin': ['au-sarrazin'],
  Champigneulles: ['champigneulles'],
  'Noirval-Bonnefontaine': ['noirval-bonnefontaine'],
  'Saint-Barthélemy': ['saint-barthelemy'],
  Bellefontaine: ['vallon-de-bellefontaine'],
  'Champigneulles et Saint-Barthélemy': ['champigneulles', 'saint-barthelemy'],
};
const claimId = (legacy: string) => `claim-${legacy.toLowerCase()}`;
const claims = legacyClaims.map((c) => ({
  id: claimId(c.id),
  status: 'publie',
  legacyId: c.id,
  statement: c.statement,
  confidence: c.confidence,
  certainty: letterToCertainty[c.confidence],
  placeIds: SITE_TO_PLACE[c.site] ?? [],
  sourceIds: c.sourceIds.map(srcId),
  limits: c.limits ?? '',
  createdAt: now,
  updatedAt: now,
}));

// ---------------------------------------------------------------------------
// Événements issus de la chronologie
// Les bornes des périodes archéologiques sont les chronologies conventionnelles
// (repères de navigation) ; le libellé d'origine est conservé tel quel.
// ---------------------------------------------------------------------------
const TIMELINE_YEARS: Record<string, [number, number]> = {
  T01: [-40000, -10000], // Paléolithique supérieur (convention)
  T02: [-9600, -5500], // Mésolithique (convention)
  T03: [-4700, -3500], // Néolithique moyen (convention)
  T04: [-1600, -1350], // Bronze moyen (convention)
  T05: [-1350, -1150], // Bronze final I (convention large)
  T06: [-620, -450], // Hallstatt final (convention)
  T07: [-450, -250], // La Tène ancienne (convention)
  T08: [-50, 475], // Antiquité gallo-romaine (convention)
  T09: [201, 400], // IIIe–IVe siècles
  T10: [930, 950], // vers 940
  T11: [1130, 1130],
  T12: [1156, 1156], // date fictive (faux de 1580)
  T13: [1201, 1400],
  T14: [1320, 1320],
  T15: [1580, 1580],
  T16: [401, 700], // Ve–VIIe siècles
  T17: [935, 935], // date revendiquée, contestée
  T18: [1060, 1080], // vers 1070
  T19: [1116, 1116], // date portée par un faux
  T20: [1184, 1184], // charte longtemps datée de 1188 par erreur
  T21: [1391, 1391],
  T22: [1407, 1407],
};
const claimById = new Map(legacyClaims.map((c) => [c.id, c]));
const timelineEvents = timeline.map((t) => {
  const years = TIMELINE_YEARS[t.id];
  if (!years) throw new Error(`chronologie : bornes manquantes pour ${t.id} dans TIMELINE_YEARS`);
  const [start, end] = years;
  const certainty = letterToCertainty[t.confidence];
  const kind = t.eventType === 'rejected_claim' ? 'jalon_rejete' : t.eventType === 'document_forgery' ? 'document' : 'jalon';
  const statements = t.claimIds.map((c) => claimById.get(c)?.statement).filter(Boolean);
  return {
    id: `evt-${t.id.toLowerCase()}`,
    // Une période « inconnue » (E) n'est pas publiée comme événement.
    status: t.confidence === 'E' ? 'recherche' : 'publie',
    title: `${t.period} — ${t.site}`,
    date: { start, end, label: t.period, certainty },
    summary: statements.length ? statements.join(' ; ') : 'Aucune attestation documentée pour cette période.',
    kind,
    certainty,
    placeIds: SITE_TO_PLACE[t.site] ?? [],
    personIds: [],
    claimIds: t.claimIds.map(claimId),
    sourceIds: [...new Set(t.claimIds.flatMap((c) => claimById.get(c)?.sourceIds ?? []))].map(srcId),
    createdAt: now,
    updatedAt: now,
  };
});

// ---------------------------------------------------------------------------
// Géométries
// ---------------------------------------------------------------------------
type Feature = { id?: string; properties: Record<string, unknown>; geometry: Geometry };
const osmById = new Map<string, Feature>((osm.features as Feature[]).map((f) => [String(f.properties.id ?? f.id), f]));
const legacyById = new Map<string, Feature>((legacyGeo.features as Feature[]).map((f) => [String(f.properties.id), f]));

function toMulti(geoms: Geometry[]): Geometry {
  const types = new Set(geoms.map((g) => g.type.replace('Multi', '')));
  if (types.size !== 1) throw new Error('multi: géométries hétérogènes');
  const t = [...types][0];
  const parts: unknown[] = [];
  for (const g of geoms) {
    if (g.type.startsWith('Multi')) parts.push(...(g.coordinates as unknown[]));
    else parts.push(g.coordinates);
  }
  return { type: `Multi${t}`, coordinates: parts } as Geometry;
}

function resolveRef(ref: string): Geometry {
  if (ref === 'commune') return commune.features?.[0]?.geometry ?? commune.geometry;
  if (ref === 'vallon') return { type: 'Polygon', coordinates: [zones.vallon] };
  if (ref.startsWith('multi:')) return toMulti(ref.slice(6).split('|').map(resolveRef));
  if (ref.startsWith('point:')) {
    const [lon, lat] = ref.slice(6).split(',').map(Number);
    return { type: 'Point', coordinates: [lon, lat] };
  }
  if (ref.startsWith('osm:')) {
    const f = osmById.get(ref.slice(4));
    if (!f) throw new Error(`OSM introuvable : ${ref}`);
    return f.geometry;
  }
  if (ref.startsWith('legacy:')) {
    const f = legacyById.get(ref.slice(7));
    if (!f) throw new Error(`repère historique introuvable : ${ref}`);
    return f.geometry;
  }
  if (ref.startsWith('ld:')) {
    const name = ref.slice(3);
    const fs = (zones.ld as Feature[]).filter((f) => f.properties.nom === name);
    if (!fs.length) throw new Error(`lieu-dit introuvable : ${name}`);
    return fs.length === 1 ? fs[0].geometry : toMulti(fs.map((f) => f.geometry));
  }
  if (ref.startsWith('vc:')) {
    const f = (zones.vc as Feature[]).find((x) => x.properties.nom === ref.slice(3));
    if (!f) throw new Error(`zone BD TOPO introuvable : ${ref}`);
    return f.geometry;
  }
  throw new Error(`référence géométrique inconnue : ${ref}`);
}

// ---------------------------------------------------------------------------
// Lieux et liens inverses
// ---------------------------------------------------------------------------
const events = [...curation.events.map((e: object) => ({ createdAt: now, updatedAt: now, ...e })), ...timelineEvents];
const reverse = (list: { id: string; placeIds?: string[] }[], placeId: string) =>
  list.filter((x) => x.placeIds?.includes(placeId)).map((x) => x.id);

const places = curation.places.map((raw: Record<string, unknown>) => {
  const { geometryRef, publicGeometryRef, ...p } = raw as Record<string, unknown> & {
    geometryRef?: string; publicGeometryRef?: string; id: string;
  };
  const id = p.id;
  const union = (a: unknown, b: string[]) => [...new Set([...((a as string[]) ?? []), ...b])];
  return {
    createdAt: now,
    updatedAt: now,
    ...p,
    geometry: geometryRef ? resolveRef(geometryRef) : null,
    publicGeometry: publicGeometryRef ? resolveRef(publicGeometryRef) : null,
    claimIds: union(p.claimIds, reverse(claims, id)),
    mediaIds: union(p.mediaIds, reverse(curation.media, id)),
    documentIds: union(p.documentIds, reverse(curation.documents, id)),
    eventIds: union(p.eventIds, reverse(events, id)),
    storyIds: union(p.storyIds, reverse(curation.stories, id)),
    personIds: union(p.personIds, reverse(curation.people, id)),
    reconstructionIds: union(p.reconstructionIds, reverse(curation.reconstructions, id)),
  };
});

const stamp = (arr: object[]) => arr.map((x) => ({ createdAt: now, updatedAt: now, ...x }));
const media = (curation.media as Record<string, unknown>[]).map(({ status_note: _n, ...m }) => ({
  ...m,
  aiGenerated: m.kind === 'reconstitution_ia' || m.kind === 'illustration' ? true : Boolean(m.aiGenerated),
}));

const corpusInput = {
  format: 'chronosentinel-corpus',
  version: 1,
  generatedAt: new Date().toISOString(),
  meta: {
    title: 'ChronoSentinel — Champigneulles',
    commune: { name: 'Champigneulles', insee: '54115', boundaryFile: '/geo/commune-54115.geojson' },
    notes:
      'Corpus initial généré par scripts/build-seed.ts. Les données publiques ne contiennent que les entités au statut « publie ».',
  },
  places,
  events,
  people: stamp(curation.people),
  periods: curation.periods,
  stories: stamp(curation.stories),
  sources,
  claims,
  documents: stamp(curation.documents),
  media: stamp(media),
  reconstructions: stamp(curation.reconstructions),
  mapLayers: stamp(MAP_LAYERS),
  researchNotes: stamp(curation.researchNotes),
  relationships: stamp(curation.relationships),
};

const parsed = Corpus.safeParse(corpusInput);
if (!parsed.success) {
  console.error(JSON.stringify(parsed.error.issues.slice(0, 20), null, 2));
  process.exit(1);
}
const issues = checkIntegrity(parsed.data);
for (const i of issues) console.log(`[${i.level}] ${i.entity} : ${i.message}`);
if (issues.some((i) => i.level === 'error')) process.exit(1);

writeFileSync(resolve(root, 'data/seed/corpus.json'), JSON.stringify(parsed.data, null, 1) + '\n');

// Fichier public statique : limite communale.
mkdirSync(resolve(root, 'public/geo'), { recursive: true });
copyFileSync(resolve(root, 'data/geo/commune-54115.geojson'), resolve(root, 'public/geo/commune-54115.geojson'));
// Les illustrations IA (prototype/media) ne sont PAS copiées dans public/ : non validées,
// elles ne doivent pas être servies. Après revue humaine, les téléverser via l'administration.

const c = parsed.data;
console.log(
  `corpus.json : ${c.places.length} lieux, ${c.events.length} événements, ${c.sources.length} sources, ` +
    `${c.claims.length} affirmations, ${c.media.length} médias, ${c.mapLayers.length} couches, ` +
    `${issues.filter((i) => i.level === 'warning').length} avertissement(s).`,
);
