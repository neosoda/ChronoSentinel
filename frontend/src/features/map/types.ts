// Interface du moteur cartographique — point d'intégration unique.
//
// L'application ne connaît PAS de bibliothèque de rendu cartographique :
// elle échange avec un « moteur » des coordonnées WGS84 [lon, lat], un état de
// caméra compatible MapLibre (center/zoom/bearing/pitch) et des couches GeoJSON.
// Le moteur MapLibre développé en parallèle (branche dédiée) s'enregistre dans
// engines/registry.ts et devient automatiquement le moteur actif, sans aucun
// changement ici ni dans les pages.

import type { JSX } from 'react';

export type Coord = [number, number]; // WGS84 [longitude, latitude]

/** État de caméra, sémantique MapLibre GL (center/zoom/bearing/pitch). */
export interface CameraState {
  center: Coord;
  zoom: number;
  bearing: number;
  pitch: number;
}

export type MarkerKind = 'modern' | 'approximate' | 'hypothesis';

export interface MapMarker {
  id: string;
  /** null = lieu sans géométrie publiée : le moteur affiche la zone ou rien. */
  position: Coord | null;
  kind: MarkerKind;
  label: string;
  status: string;
  selected?: boolean;
}

export type ZoneKind = 'work-zone' | 'measured';

export interface MapZone {
  id: string;
  polygon: Coord[];
  kind: ZoneKind;
  label: string;
}

export interface MapViewportProps {
  camera: CameraState;
  onCameraChange?: (camera: CameraState) => void;
  markers?: MapMarker[];
  zones?: MapZone[];
  /** Fond aérien daté (ex. WMS IGN) — géré par le moteur s'il le supporte. */
  showOrtho?: boolean;
  /** Relief/hillshade local (dalle MNT) — géré par le moteur s'il le supporte. */
  showRelief?: boolean;
  onMarkerSelect?: (markerId: string) => void;
  className?: string;
  ariaLabel?: string;
}

export type MapEngineComponent = (props: MapViewportProps) => JSX.Element;

export interface MapEngineRegistration {
  name: string;
  component: MapEngineComponent;
  /** true si le moteur peut charger un fond aérien externe (tuiles/WMS). */
  supportsOrtho?: boolean;
  /** true si le moteur peut afficher un hillshade/raster local. */
  supportsRelief?: boolean;
}
