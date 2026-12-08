import type { Certainty, Corpus, DateRange, EntityType, Geometry, Place } from './schema';
import { ENTITY_TYPES } from './schema';

export const CERTAINTY_LABELS: Record<Certainty, string> = {
  atteste: 'Attesté',
  plausible: 'Plausible',
  hypothetique: 'Hypothétique',
  inconnu: 'Inconnu',
  rejete: 'Rejeté',
};

export const PRECISION_LABELS: Record<string, string> = {
  exacte: 'Localisation exacte',
  batiment: 'Bâtiment actuel',
  approximative: 'Localisation approximative',
  zone: "Zone d'incertitude",
  commune: 'Commune entière',
  inconnue: 'Localisation inconnue',
};

export const STATUS_LABELS: Record<string, string> = {
  brouillon: 'Brouillon',
  recherche: 'Recherche en cours',
  a_verifier: 'À vérifier',
  valide: 'Validé',
  publie: 'Publié',
};

export const CATEGORY_LABELS: Record<string, string> = {
  commune: 'Commune',
  site_archeologique: 'Site archéologique',
  batiment_ancien: 'Bâtiment ancien',
  village_disparu: 'Village disparu',
  monument: 'Monument',
  patrimoine_religieux: 'Patrimoine religieux',
  patrimoine_industriel: 'Patrimoine industriel',
  patrimoine_naturel: 'Patrimoine naturel',
  ancien_chemin: 'Ancien chemin',
  ancien_commerce: 'Ancien commerce',
  itineraire: 'Itinéraire',
  quartier: 'Quartier',
  lieu_dit: 'Lieu-dit',
  repere_contemporain: 'Repère contemporain',
  decouverte_archeologique: 'Découverte archéologique',
  reconstitution: 'Reconstitution',
};

/** Formate une année pour l'affichage (avant notre ère). */
export function formatYear(y: number | null | undefined): string {
  if (y === null || y === undefined) return '?';
  if (y < 0) return `${Math.abs(y).toLocaleString('fr-FR')} av. J.-C.`;
  return String(y);
}

/** Vrai si l'intervalle [a1,a2] chevauche [b1,b2] ; null = ouvert. */
export function overlaps(range: Pick<DateRange, 'start' | 'end'>, from: number, to: number): boolean {
  const s = range.start ?? -Infinity;
  const e = range.end ?? Infinity;
  return s <= to && e >= from;
}

/** Un lieu est visible dans une fenêtre temporelle si l'une de ses dates la chevauche. */
export function placeInWindow(place: Place, from: number, to: number, includeUndated: boolean): boolean {
  if (!place.dates.length) return includeUndated;
  return place.dates.some((d) => overlaps(d, from, to));
}

/**
 * Corpus public : uniquement les entités « publie », sans notes privées ni
 * notes de recherche, avec géométries sensibles généralisées ou masquées, et
 * sans aucune référence vers une entité non publiée.
 */
export function toPublicCorpus(corpus: Corpus): Corpus {
  const pub = <T extends { status?: string; privateNotes?: string }>(arr: T[]): T[] =>
    arr
      .filter((e) => e.status === 'publie')
      .map((e) => {
        const { privateNotes: _p, ...rest } = e;
        return rest as T;
      });

  const places0 = pub(corpus.places).map((p) => {
    if (p.sensitivity === 'masque') return { ...p, geometry: null, publicGeometry: null };
    if (p.sensitivity === 'generalise') return { ...p, geometry: p.publicGeometry ?? null, publicGeometry: null };
    return { ...p, publicGeometry: null };
  });
  const lists = {
    places: places0,
    events: pub(corpus.events),
    people: pub(corpus.people),
    stories: pub(corpus.stories),
    sources: pub(corpus.sources),
    claims: pub(corpus.claims),
    documents: pub(corpus.documents),
    media: pub(corpus.media),
    reconstructions: pub(corpus.reconstructions),
    mapLayers: pub(corpus.mapLayers),
    relationships: pub(corpus.relationships),
  };
  const ok: Record<string, Set<string>> = {};
  for (const [k, v] of Object.entries(lists)) ok[k] = new Set(v.map((e) => e.id));
  ok.periods = new Set(corpus.periods.map((p) => p.id));
  const keep = (kind: string) => (ids: string[] | undefined) => (ids ?? []).filter((id) => ok[kind].has(id));
  const P = keep('places'), S = keep('sources'), C = keep('claims'), M = keep('media'), E = keep('events');
  const singular: Record<string, string> = {
    place: 'places', event: 'events', person: 'people', period: 'periods', story: 'stories', source: 'sources',
    claim: 'claims', document: 'documents', media: 'media', reconstruction: 'reconstructions', mapLayer: 'mapLayers',
  };
  const sideOk = (s: { layerId?: string; mediaId?: string }) =>
    (!s.layerId || ok.mapLayers.has(s.layerId)) && (!s.mediaId || ok.media.has(s.mediaId));

  return {
    ...corpus,
    meta: { ...corpus.meta, notes: '' },
    places: lists.places.map((p) => ({
      ...p,
      relatedPlaceIds: P(p.relatedPlaceIds),
      sourceIds: S(p.sourceIds),
      claimIds: C(p.claimIds),
      mediaIds: M(p.mediaIds),
      documentIds: keep('documents')(p.documentIds),
      storyIds: keep('stories')(p.storyIds),
      eventIds: E(p.eventIds),
      personIds: keep('people')(p.personIds),
      reconstructionIds: keep('reconstructions')(p.reconstructionIds),
      location: { ...p.location, sourceIds: S(p.location.sourceIds) },
      present: { ...p.present, sourceIds: S(p.present.sourceIds) },
      comparisons: p.comparisons.filter((c) => sideOk(c.before) && sideOk(c.after)),
    })),
    events: lists.events.map((e) => ({ ...e, placeIds: P(e.placeIds), claimIds: C(e.claimIds), sourceIds: S(e.sourceIds), personIds: keep('people')(e.personIds) })),
    people: lists.people.map((x) => ({ ...x, placeIds: P(x.placeIds), sourceIds: S(x.sourceIds) })),
    periods: corpus.periods,
    stories: lists.stories.map((x) => ({ ...x, placeIds: P(x.placeIds), sourceIds: S(x.sourceIds) })),
    sources: lists.sources,
    claims: lists.claims.map((c) => ({ ...c, placeIds: P(c.placeIds), sourceIds: S(c.sourceIds) })),
    documents: lists.documents.map((x) => ({ ...x, placeIds: P(x.placeIds), sourceIds: S(x.sourceIds) })),
    media: lists.media.map((x) => ({ ...x, placeIds: P(x.placeIds), sourceIds: S(x.sourceIds) })),
    reconstructions: lists.reconstructions.map((x) => ({ ...x, placeIds: P(x.placeIds), mediaIds: M(x.mediaIds), sourceIds: S(x.sourceIds) })),
    mapLayers: lists.mapLayers,
    researchNotes: [],
    relationships: lists.relationships.filter(
      (r) => ok[singular[r.from.type]]?.has(r.from.id) && ok[singular[r.to.type]]?.has(r.to.id),
    ),
  };
}

export interface IntegrityIssue {
  level: 'error' | 'warning';
  entity: string;
  message: string;
}

/** Contrôles d'intégrité référentielle et de cohérence au-delà du schéma. */
export function checkIntegrity(corpus: Corpus): IntegrityIssue[] {
  const issues: IntegrityIssue[] = [];
  const ids: Record<string, Set<string>> = {};
  for (const t of ENTITY_TYPES) {
    const seen = new Set<string>();
    for (const e of corpus[t] as { id: string }[]) {
      if (seen.has(e.id)) issues.push({ level: 'error', entity: `${t}/${e.id}`, message: 'identifiant dupliqué' });
      seen.add(e.id);
    }
    ids[t] = seen;
  }
  const ref = (owner: string, kind: EntityType, list: string[] | undefined) => {
    for (const id of list ?? []) {
      if (!ids[kind].has(id)) issues.push({ level: 'error', entity: owner, message: `référence ${kind}/${id} introuvable` });
    }
  };
  for (const p of corpus.places) {
    const o = `places/${p.id}`;
    ref(o, 'sources', p.sourceIds);
    ref(o, 'sources', p.location.sourceIds);
    ref(o, 'sources', p.present.sourceIds);
    ref(o, 'claims', p.claimIds);
    ref(o, 'media', p.mediaIds);
    ref(o, 'documents', p.documentIds);
    ref(o, 'stories', p.storyIds);
    ref(o, 'events', p.eventIds);
    ref(o, 'people', p.personIds);
    ref(o, 'reconstructions', p.reconstructionIds);
    ref(o, 'places', p.relatedPlaceIds);
    ref(o, 'periods', p.periodIds);
    for (const c of p.comparisons) {
      for (const side of [c.before, c.after]) {
        if (side.layerId) ref(o, 'mapLayers', [side.layerId]);
        if (side.mediaId) ref(o, 'media', [side.mediaId]);
      }
      if (c.mode === 'aligned' && !(c.before.layerId && c.after.layerId) && !c.justification) {
        issues.push({ level: 'error', entity: o, message: `comparaison ${c.id} alignée sans justification` });
      }
    }
    if (p.status === 'publie' && p.sourceIds.length === 0 && p.claimIds.length === 0) {
      issues.push({ level: 'warning', entity: o, message: 'lieu publié sans source ni affirmation' });
    }
    if (p.geometry && p.location.precision === 'inconnue') {
      issues.push({ level: 'warning', entity: o, message: 'géométrie présente mais précision « inconnue »' });
    }
    if (p.sensitivity === 'generalise' && p.status === 'publie' && !p.publicGeometry) {
      issues.push({ level: 'warning', entity: o, message: 'localisation généralisée sans géométrie publique : masquée' });
    }
  }
  for (const c of corpus.claims) {
    ref(`claims/${c.id}`, 'sources', c.sourceIds);
    ref(`claims/${c.id}`, 'places', c.placeIds);
  }
  for (const e of corpus.events) {
    ref(`events/${e.id}`, 'claims', e.claimIds);
    ref(`events/${e.id}`, 'sources', e.sourceIds);
    ref(`events/${e.id}`, 'places', e.placeIds);
  }
  for (const s of corpus.stories) {
    ref(`stories/${s.id}`, 'sources', s.sourceIds);
    ref(`stories/${s.id}`, 'places', s.placeIds);
  }
  for (const m of corpus.media) {
    ref(`media/${m.id}`, 'places', m.placeIds);
    if (m.kind === 'reconstitution_ia' && !m.aiGenerated) {
      issues.push({ level: 'error', entity: `media/${m.id}`, message: 'reconstitution IA non marquée aiGenerated' });
    }
    if (m.kind === 'photo_contemporaine' && m.aiGenerated) {
      issues.push({ level: 'error', entity: `media/${m.id}`, message: 'une image IA ne peut pas être une photo contemporaine' });
    }
  }
  for (const r of corpus.reconstructions) ref(`reconstructions/${r.id}`, 'media', r.mediaIds);
  for (const rel of corpus.relationships) {
    const map: Record<string, EntityType> = {
      place: 'places', event: 'events', person: 'people', period: 'periods', story: 'stories', source: 'sources',
      claim: 'claims', document: 'documents', media: 'media', reconstruction: 'reconstructions', mapLayer: 'mapLayers',
    };
    ref(`relationships/${rel.id}`, map[rel.from.type], [rel.from.id]);
    ref(`relationships/${rel.id}`, map[rel.to.type], [rel.to.id]);
  }
  return issues;
}

/** Export GeoJSON des lieux (propriétés aplaties, compatibles QGIS). */
export function placesToGeoJSON(corpus: Corpus) {
  return {
    type: 'FeatureCollection' as const,
    name: 'chronosentinel-lieux',
    crs: { type: 'name', properties: { name: 'urn:ogc:def:crs:OGC:1.3:CRS84' } },
    features: corpus.places
      .filter((p) => p.geometry)
      .map((p) => ({
        type: 'Feature' as const,
        id: p.id,
        geometry: p.geometry as Geometry,
        properties: {
          id: p.id,
          name: p.name,
          category: p.category,
          certainty: p.certainty,
          location_precision: p.location.precision,
          location_certainty: p.location.certainty,
          status: p.status,
          dates: p.dates.map((d) => d.label).join(' ; '),
          start: Math.min(...p.dates.map((d) => d.start ?? Infinity)),
          end: Math.max(...p.dates.map((d) => d.end ?? -Infinity)),
          sources: p.sourceIds.join(','),
          summary: p.summary,
        },
      })),
  };
}

/** Centre approximatif d'une géométrie (pour libellés et recentrage). */
export function geometryCenter(g: Geometry): [number, number] {
  const pts: number[][] = [];
  const walk = (c: unknown): void => {
    if (Array.isArray(c) && typeof c[0] === 'number') pts.push(c as number[]);
    else if (Array.isArray(c)) c.forEach(walk);
  };
  walk(g.coordinates);
  const lon = pts.reduce((a, p) => a + p[0], 0) / pts.length;
  const lat = pts.reduce((a, p) => a + p[1], 0) / pts.length;
  return [lon, lat];
}

export function geometryBounds(g: Geometry): [number, number, number, number] {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  const walk = (c: unknown): void => {
    if (Array.isArray(c) && typeof c[0] === 'number') {
      const [x, y] = c as number[];
      minX = Math.min(minX, x); minY = Math.min(minY, y); maxX = Math.max(maxX, x); maxY = Math.max(maxY, y);
    } else if (Array.isArray(c)) c.forEach(walk);
  };
  walk(g.coordinates);
  return [minX, minY, maxX, maxY];
}
