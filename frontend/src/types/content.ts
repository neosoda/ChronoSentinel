// Contrat de données applicatif (docs/ARCHITECTURE.md).
// Les contenus (JSON/GeoJSON) ne connaissent pas la bibliothèque de rendu.

export type Confidence = 'A' | 'B' | 'C' | 'D' | 'E' | 'X';

export interface Period {
  id: string;
  label: string;
  sousTitre: string;
  resume: string;
  statut: 'visite' | 'dossier' | 'ancrage';
  placeIds: string[];
  timelineIds: string[];
}

export type RepereKind = 'modern' | 'approximate' | 'hypothesis';

export interface Repere {
  id: string;
  label: string;
  coords: [number, number];
  kind: RepereKind;
  statut: string;
}

export interface Zone {
  id: string;
  label: string;
  kind: 'work-zone' | 'measured';
  polygon: [number, number][];
}

export interface Place {
  id: string;
  titre: string;
  sousTitre: string;
  periodeId: string;
  description: string;
  locationStatus: string;
  reperes: Repere[];
  zones?: Zone[];
  claimIds: string[];
  sourceIds: string[];
  visitIds: string[];
  galerieIds: string[];
  statut: 'portail' | 'visite' | 'dossier';
  cadrageCarte?: { center: [number, number]; zoom: number };
}

export interface Hotspot {
  poiId: string;
  x: number; // % dans l'image
  y: number; // % dans l'image
}

export interface Scene {
  id: string;
  visitId: string;
  ordre: number;
  titre: string;
  image: string;
  crop?: { x: number; y: number; w: number; h: number };
  alt: string;
  legende: string;
  statut: string;
  periode: string;
  hotspots: Hotspot[];
  sourceIds: string[];
}

export interface Poi {
  id: string;
  titre: string;
  statut: string;
  texte: string;
  claimIds: string[];
  sourceIds: string[];
}

export interface Visit {
  id: string;
  titre: string;
  sousTitre: string;
  placeId: string;
  periodeId: string;
  statut: 'disponible' | 'en-préparation';
  intro: string;
  avertissement: string;
  sceneIds: string[];
  sourceIds: string[];
}

export type ComparisonMode = 'aligned' | 'side-by-side' | 'documentary';

export interface Comparison {
  id: string;
  placeId: string;
  sceneId: string;
  mode: ComparisonMode;
  titre: string;
  explication: string;
  contemporaryViewId: string | null;
  etatContemporain: string;
  pointsAppui: string[];
  limites: string;
  sourceIds: string[];
  claimIds: string[];
}

export type GalleryStatut = 'concept' | 'hypothese' | 'hypothese-non-validee' | 'mesure';

export interface GalleryItem {
  id: string;
  placeId: string;
  titre: string;
  file: string;
  crop?: { x: number; y: number; w: number; h: number };
  alt: string;
  legende: string;
  statut: GalleryStatut;
  sourceDoc: string;
  credit: string;
}

export type StoryType = 'evenement' | 'tradition' | 'document' | 'faux' | 'recit';

export interface Story {
  id: string;
  dateLabel: string;
  titre: string;
  type: StoryType;
  confidence: Confidence;
  placeId: string;
  texte: string;
  claimIds: string[];
  sourceIds: string[];
}

// Données documentaires copiées telles quelles depuis docs/
export interface TimelineEvent {
  id: string;
  period: string;
  site: string;
  claimIds: string[];
  confidence: Confidence;
  eventType?: string;
  showAsHistoricalEvent?: boolean;
}

export interface Claim {
  id: string;
  confidence: Confidence;
  site: string;
  statement: string;
  sourceIds: string[];
  limits: string;
}

export interface Source {
  id: string;
  title: string;
  url: string | null;
  access: string;
  status?: string;
}

export interface Content {
  periods: Period[];
  places: Place[];
  scenes: Scene[];
  pois: Poi[];
  visits: Visit[];
  comparisons: Comparison[];
  gallery: GalleryItem[];
  stories: Story[];
  timeline: TimelineEvent[];
  claims: Claim[];
  sources: Source[];
  reperesGeojson: unknown;
}
