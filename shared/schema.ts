/**
 * Modèle de données ChronoSentinel (V1).
 *
 * Un seul fichier de corpus JSON regroupe toutes les entités. Les schémas Zod
 * servent à la fois au serveur (validation des écritures et des imports) et au
 * client (typage). Les géométries sont en GeoJSON WGS84 (lon, lat).
 */
import { z } from 'zod';

// ---------------------------------------------------------------------------
// Énumérations
// ---------------------------------------------------------------------------

/** Statut de certitude historique, distinct de la précision géographique. */
export const CERTAINTIES = ['atteste', 'plausible', 'hypothetique', 'inconnu', 'rejete'] as const;
export const Certainty = z.enum(CERTAINTIES);
export type Certainty = z.infer<typeof Certainty>;

/** Niveaux de preuve du référentiel existant (docs/histoire/donnees/affirmations.json). */
export const CONFIDENCE_LETTERS = ['A', 'B', 'C', 'D', 'E', 'X'] as const;
export const ConfidenceLetter = z.enum(CONFIDENCE_LETTERS);

export const letterToCertainty: Record<z.infer<typeof ConfidenceLetter>, Certainty> = {
  A: 'atteste',
  B: 'plausible',
  C: 'hypothetique',
  D: 'hypothetique',
  E: 'inconnu',
  X: 'rejete',
};

/** Statuts éditoriaux. Seul « publie » est visible du public. */
export const EDITORIAL_STATUSES = ['brouillon', 'recherche', 'a_verifier', 'valide', 'publie'] as const;
export const EditorialStatus = z.enum(EDITORIAL_STATUSES);
export type EditorialStatus = z.infer<typeof EditorialStatus>;

/** Précision géographique. */
export const GEO_PRECISIONS = ['exacte', 'batiment', 'approximative', 'zone', 'commune', 'inconnue'] as const;
export const GeoPrecision = z.enum(GEO_PRECISIONS);
export type GeoPrecision = z.infer<typeof GeoPrecision>;

/** Diffusion de la localisation (sites archéologiques sensibles). */
export const SENSITIVITIES = ['public', 'generalise', 'masque'] as const;
export const Sensitivity = z.enum(SENSITIVITIES);

export const PLACE_CATEGORIES = [
  'commune',
  'site_archeologique',
  'batiment_ancien',
  'village_disparu',
  'monument',
  'patrimoine_religieux',
  'patrimoine_industriel',
  'patrimoine_naturel',
  'ancien_chemin',
  'ancien_commerce',
  'itineraire',
  'quartier',
  'lieu_dit',
  'repere_contemporain',
  'decouverte_archeologique',
  'reconstitution',
] as const;
export const PlaceCategory = z.enum(PLACE_CATEGORIES);
export type PlaceCategory = z.infer<typeof PlaceCategory>;

export const STORY_KINDS = ['anecdote', 'temoignage', 'hypothese', 'recit', 'note_recherche'] as const;
export const MEDIA_KINDS = [
  'photo_contemporaine',
  'photo_ancienne',
  'carte_postale',
  'illustration',
  'reconstitution_ia',
  'carte',
  'document',
] as const;

// ---------------------------------------------------------------------------
// Briques communes
// ---------------------------------------------------------------------------

export const Id = z
  .string()
  .min(2)
  .max(80)
  .regex(/^[a-z0-9][a-z0-9-]*$/, 'identifiant stable en minuscules, chiffres et tirets');

const Text = (max = 20000) => z.string().max(max);
const Url = z
  .string()
  .max(2000)
  .refine((u) => /^https:\/\//.test(u) || u.startsWith('/media/'), 'URL https ou /media/ attendue');

/** Intervalle temporel en années (négatives avant notre ère). */
export const DateRange = z
  .object({
    start: z.number().int().min(-1_000_000).max(2100).nullable(),
    end: z.number().int().min(-1_000_000).max(2100).nullable(),
    label: Text(200),
    certainty: Certainty.default('inconnu'),
  })
  .refine((d) => d.start === null || d.end === null || d.start <= d.end, 'début postérieur à la fin');
export type DateRange = z.infer<typeof DateRange>;

const Position = z.tuple([z.number().min(-180).max(180), z.number().min(-90).max(90)]);
const Ring = z.array(Position).min(4);
export const Geometry = z.discriminatedUnion('type', [
  z.object({ type: z.literal('Point'), coordinates: Position }),
  z.object({ type: z.literal('MultiPoint'), coordinates: z.array(Position).min(1) }),
  z.object({ type: z.literal('LineString'), coordinates: z.array(Position).min(2) }),
  z.object({ type: z.literal('MultiLineString'), coordinates: z.array(z.array(Position).min(2)).min(1) }),
  z.object({ type: z.literal('Polygon'), coordinates: z.array(Ring).min(1) }),
  z.object({ type: z.literal('MultiPolygon'), coordinates: z.array(z.array(Ring).min(1)).min(1) }),
]);
export type Geometry = z.infer<typeof Geometry>;

const Base = {
  id: Id,
  status: EditorialStatus.default('brouillon'),
  updatedAt: z.string().max(40).optional(),
  createdAt: z.string().max(40).optional(),
  /** Notes privées : jamais diffusées au public. */
  privateNotes: Text().optional(),
};

const Refs = z.array(Id).default([]);

// ---------------------------------------------------------------------------
// Entités
// ---------------------------------------------------------------------------

export const Period = z.object({
  id: Id,
  name: Text(120),
  start: z.number().int(),
  end: z.number().int(),
  order: z.number().int(),
  description: Text(2000).default(''),
  /** Convention éditoriale : les bornes sont des repères de navigation, pas des dates absolues. */
  convention: Text(500).default(''),
});
export type Period = z.infer<typeof Period>;

export const Source = z.object({
  ...Base,
  title: Text(600),
  url: Url.nullable().default(null),
  kind: z
    .enum(['archive', 'edition', 'article', 'rapport', 'notice', 'base_de_donnees', 'site_web', 'carte', 'autre'])
    .default('autre'),
  access: Text(2000).default(''),
  /** Référence du registre historique existant (R01, A02, S11…). */
  legacyId: z.string().max(20).optional(),
  superseded: z.boolean().default(false),
  rights: Text(500).default(''),
});
export type Source = z.infer<typeof Source>;

export const Claim = z.object({
  ...Base,
  legacyId: z.string().max(20).optional(),
  statement: Text(2000),
  confidence: ConfidenceLetter,
  certainty: Certainty,
  placeIds: Refs,
  sourceIds: Refs,
  limits: Text(2000).default(''),
});
export type Claim = z.infer<typeof Claim>;

export const Comparison = z.object({
  id: Id,
  title: Text(200),
  /** aligned = curseur avant/après autorisé ; sinon côte à côte ou documentaire. */
  mode: z.enum(['aligned', 'side-by-side', 'documentary']),
  before: z.object({ layerId: Id.optional(), mediaId: Id.optional(), label: Text(200) }),
  after: z.object({ layerId: Id.optional(), mediaId: Id.optional(), label: Text(200) }),
  justification: Text(2000),
  limits: Text(2000).default(''),
});
export type Comparison = z.infer<typeof Comparison>;

export const Place = z.object({
  ...Base,
  name: Text(200),
  altNames: z
    .array(z.object({ name: Text(200), date: Text(120).default(''), sourceIds: Refs }))
    .default([]),
  category: PlaceCategory,
  summary: Text(1000).default(''),
  history: Text(40000).default(''),
  dates: z.array(DateRange).default([]),
  periodIds: Refs,
  certainty: Certainty.default('inconnu'),
  geometry: Geometry.nullable().default(null),
  /** Géométrie diffusée au public lorsque la sensibilité est « generalise ». */
  publicGeometry: Geometry.nullable().default(null),
  location: z
    .object({
      precision: GeoPrecision.default('inconnue'),
      certainty: Certainty.default('inconnu'),
      method: Text(2000).default(''),
      sourceIds: Refs,
    })
    .default({ precision: 'inconnue', certainty: 'inconnu', method: '', sourceIds: [] }),
  sensitivity: Sensitivity.default('public'),
  present: z
    .object({
      description: Text(4000).default(''),
      landmarks: z.array(Text(300)).default([]),
      observedAt: Text(40).default(''),
      sourceIds: Refs,
    })
    .default({ description: '', landmarks: [], observedAt: '', sourceIds: [] }),
  comparisons: z.array(Comparison).default([]),
  claimIds: Refs,
  sourceIds: Refs,
  mediaIds: Refs,
  documentIds: Refs,
  storyIds: Refs,
  eventIds: Refs,
  personIds: Refs,
  reconstructionIds: Refs,
  relatedPlaceIds: Refs,
});
export type Place = z.infer<typeof Place>;

export const Event = z.object({
  ...Base,
  title: Text(300),
  date: DateRange,
  summary: Text(4000).default(''),
  kind: z.enum(['evenement', 'jalon', 'protection', 'document', 'jalon_rejete']).default('evenement'),
  certainty: Certainty,
  placeIds: Refs,
  personIds: Refs,
  claimIds: Refs,
  sourceIds: Refs,
});
export type Event = z.infer<typeof Event>;

export const Person = z.object({
  ...Base,
  name: Text(200),
  roles: z.array(Text(200)).default([]),
  dates: DateRange.nullable().default(null),
  summary: Text(4000).default(''),
  certainty: Certainty.default('inconnu'),
  placeIds: Refs,
  sourceIds: Refs,
});
export type Person = z.infer<typeof Person>;

export const Story = z.object({
  ...Base,
  title: Text(300),
  kind: z.enum(STORY_KINDS),
  body: Text(40000),
  dates: DateRange.nullable().default(null),
  certainty: Certainty,
  placeIds: Refs,
  periodIds: Refs,
  sourceIds: Refs,
});
export type Story = z.infer<typeof Story>;

const ArchiveReading = z.object({
  transcription: Text(40000),
  transcriptionNote: Text(2000),
  translation: Text(40000),
  notes: z.array(Text(2000)),
  dateNote: Text(2000),
  imageCredit: Text(500),
  imageFilename: Text(200),
  imageWidth: z.number().int().positive(),
  imageHeight: z.number().int().positive(),
  imageMediaId: Id.optional(),
  region: z.object({ x: z.number().min(0).max(1), y: z.number().min(0).max(1), width: z.number().positive().max(1), height: z.number().positive().max(1) })
    .refine(r => r.x + r.width <= 1 && r.y + r.height <= 1, 'Repère hors de la photographie'),
});
export const DocumentItem = z.object({
  reading: ArchiveReading.optional(),
  ...Base,
  title: Text(400),
  kind: z.enum(['archive', 'plan', 'pdf', 'rapport', 'acte', 'autre']).default('autre'),
  date: DateRange.nullable().default(null),
  url: Url.nullable().default(null),
  holder: Text(300).default(''),
  reference: Text(200).default(''),
  availability: z.enum(['en_ligne', 'a_obtenir', 'consulte', 'inaccessible']).default('a_obtenir'),
  rights: Text(500).default(''),
  placeIds: Refs,
  sourceIds: Refs,
});
export type DocumentItem = z.infer<typeof DocumentItem>;

export const Media = z.object({
  ...Base,
  kind: z.enum(MEDIA_KINDS),
  title: Text(300),
  url: Url,
  thumbUrl: Url.optional(),
  /** Pyramide IIIF locale, dérivée d'une image dont la réutilisation est autorisée. */
  iiifInfoUrl: z.string().regex(/^\/media\/iiif\/[a-z0-9][a-z0-9-]*\/info\.json$/).optional(),
  pageUrl: Url.optional(),
  alt: Text(500),
  caption: Text(2000).default(''),
  /** Date de prise de vue ou de création ; vide si inconnue (jamais inventée). */
  dateLabel: Text(200).default(''),
  year: z.number().int().nullable().default(null),
  author: Text(300).default(''),
  licence: Text(200),
  licenceUrl: Url.optional(),
  credit: Text(500).default(''),
  aiGenerated: z.boolean().default(false),
  viewpoint: z
    .object({ lon: z.number(), lat: z.number(), bearing: z.number().nullable().default(null), source: Text(300) })
    .nullable()
    .default(null),
  placeIds: Refs,
  sourceIds: Refs,
});
export type Media = z.infer<typeof Media>;

/** Fondations des futures reconstitutions (illustrations, 3D, panoramas). */
export const Reconstruction = z.object({
  ...Base,
  title: Text(300),
  kind: z.enum(['illustration', 'modele_3d', 'panorama_360', 'scene', 'visite']),
  periodLabel: Text(200),
  dates: DateRange.nullable().default(null),
  placeIds: Refs,
  mediaIds: Refs,
  model: z.object({ url: Url, format: z.enum(['glb', 'gltf']) }).nullable().default(null),
  placement: z
    .object({
      lon: z.number(),
      lat: z.number(),
      altitude: z.number().nullable().default(null),
      altitudeReference: Text(80).default('IGN69 (NGF)'),
      bearing: z.number().nullable().default(null),
      dimensions: z.object({ x: z.number(), y: z.number(), z: z.number() }).nullable().default(null),
      scale: z.number().default(1),
      crsLocal: Text(80).default('EPSG:2154 (Lambert-93) pour les calculs métriques'),
    })
    .nullable()
    .default(null),
  footprint: Geometry.nullable().default(null),
  hypotheses: z.array(Text(2000)).default([]),
  aiGenerated: z.boolean().default(false),
  certainty: Certainty.default('hypothetique'),
  sourceIds: Refs,
  experienceUrl: Url.nullable().default(null),
});
export type Reconstruction = z.infer<typeof Reconstruction>;

export const MapLayer = z.object({
  ...Base,
  title: Text(200),
  group: z.enum(['fond', 'historique', 'relief', 'cadastre', 'restitution', 'donnees']),
  kind: z.enum(['raster', 'raster-dem', 'vector-ohm', 'geojson']),
  tiles: z.array(Url).default([]),
  /** Archive raster PMTiles locale, facultative ; aucune URL externe arbitraire. */
  pmtilesUrl: z.string().regex(/^\/media\/maps\/[a-z0-9][a-z0-9-]*\.pmtiles$/).optional(),
  tileSize: z.number().int().default(256),
  /** Encodage altimétrique des tuiles raster-dem. */
  encoding: z.enum(['terrarium', 'mapbox']).optional(),
  /** Mode de rendu des tuiles raster (jpeg/png) ; informatif. */
  format: z.string().max(40).optional(),
  minzoom: z.number().min(0).max(24).default(0),
  maxzoom: z.number().min(0).max(24).default(19),
  provider: Text(200),
  attribution: Text(500),
  licence: Text(200),
  licenceUrl: Url.optional(),
  dateLabel: Text(200).default(''),
  yearStart: z.number().int().nullable().default(null),
  yearEnd: z.number().int().nullable().default(null),
  precision: Text(500).default(''),
  coverage: Text(1000).default(''),
  verification: Text(1000).default(''),
  isRestitution: z.boolean().default(false),
  defaultOpacity: z.number().min(0).max(1).default(1),
  /** Couche utilisable comme fond principal (sinon : superposition). */
  basemap: z.boolean().default(false),
});
export type MapLayer = z.infer<typeof MapLayer>;

export const ResearchNote = z.object({
  ...Base,
  title: Text(300),
  folder: Text(200).default('Général'),
  body: Text(40000),
  placeIds: Refs,
  sourceIds: Refs,
});
export type ResearchNote = z.infer<typeof ResearchNote>;

export const ENTITY_TYPES = [
  'places',
  'events',
  'people',
  'periods',
  'stories',
  'sources',
  'claims',
  'documents',
  'media',
  'reconstructions',
  'mapLayers',
  'researchNotes',
  'relationships',
] as const;
export const EntityType = z.enum(ENTITY_TYPES);
export type EntityType = z.infer<typeof EntityType>;

const EntityTypeSingular = z.enum([
  'place',
  'event',
  'person',
  'period',
  'story',
  'source',
  'claim',
  'document',
  'media',
  'reconstruction',
  'mapLayer',
]);

export const Relationship = z.object({
  ...Base,
  from: z.object({ type: EntityTypeSingular, id: Id }),
  to: z.object({ type: EntityTypeSingular, id: Id }),
  kind: z.enum(['lie_a', 'situe_dans', 'remplace', 'contemporain_de', 'mentionne', 'participe_a', 'illustre']),
  note: Text(2000).default(''),
  certainty: Certainty.default('inconnu'),
  sourceIds: Refs,
});
export type Relationship = z.infer<typeof Relationship>;

export const entitySchemas = {
  places: Place,
  events: Event,
  people: Person,
  periods: Period,
  stories: Story,
  sources: Source,
  claims: Claim,
  documents: DocumentItem,
  media: Media,
  reconstructions: Reconstruction,
  mapLayers: MapLayer,
  researchNotes: ResearchNote,
  relationships: Relationship,
} as const;

export const Corpus = z.object({
  format: z.literal('chronosentinel-corpus'),
  version: z.number().int(),
  generatedAt: z.string().optional(),
  meta: z
    .object({
      title: Text(200),
      commune: z.object({ name: Text(100), insee: z.string(), boundaryFile: Text(300) }),
      notes: Text(4000).default(''),
    })
    .passthrough(),
  places: z.array(Place),
  events: z.array(Event),
  people: z.array(Person),
  periods: z.array(Period),
  stories: z.array(Story),
  sources: z.array(Source),
  claims: z.array(Claim),
  documents: z.array(DocumentItem),
  media: z.array(Media),
  reconstructions: z.array(Reconstruction),
  mapLayers: z.array(MapLayer),
  researchNotes: z.array(ResearchNote),
  relationships: z.array(Relationship),
});
export type Corpus = z.infer<typeof Corpus>;
export type CorpusInput = z.input<typeof Corpus>;

export type AnyEntity =
  | Place
  | Event
  | Person
  | Period
  | Story
  | Source
  | Claim
  | DocumentItem
  | Media
  | Reconstruction
  | MapLayer
  | ResearchNote
  | Relationship;
