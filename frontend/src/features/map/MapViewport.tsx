import { useMemo } from 'react';
import { getMapEngine } from './engines/registry';
import type { MapViewportProps } from './types';

/**
 * Point d'entrée unique vers la cartographie.
 * Sélectionne le moteur enregistré (VITE_MAP_ENGINE, défaut 'static') et lui
 * transmet un contrat indépendant du rendu : caméra MapLibre-compatible,
 * marqueurs WGS84, zones GeoJSON, couches optionnelles.
 */
export default function MapViewport(props: MapViewportProps) {
  const engine = useMemo(() => getMapEngine(), []);
  const Engine = engine.component;
  return (
    <div className={props.className} data-map-engine={engine.name}>
      <Engine {...props} />
    </div>
  );
}

export { getMapEngine, listMapEngines } from './engines/registry';
export type { MapViewportProps, CameraState, MapMarker, MapZone, Coord } from './types';
