// Registre des moteurs cartographiques.
//
// INTÉGRATION DU MOTEUR DE LA BRANCHE CARTOGRAPHIQUE (MapLibre) :
//   1. déposer le composant dans src/features/map/engines/MapLibreEngine.tsx
//      (il reçoit MapViewportProps et rend la carte ; center/zoom/bearing/pitch
//      correspondent directement à map.jumpTo / map.getCenter / map.getZoom…) ;
//   2. ajouter ici :  registerMapEngine('maplibre', MapLibreEngine, { supportsOrtho: true });
//   3. construire avec VITE_MAP_ENGINE=maplibre (ou changer le défaut ci-dessous).
// Aucun autre fichier de l'application n'est à modifier.
import type { MapEngineComponent, MapEngineRegistration } from '../types';
import StaticMapEngine from './StaticMapEngine';

const engines = new Map<string, MapEngineRegistration>();

export function registerMapEngine(
  name: string,
  component: MapEngineComponent,
  caps: { supportsOrtho?: boolean; supportsRelief?: boolean } = {},
): void {
  engines.set(name, { name, component, ...caps });
}

export function getMapEngine(preferred?: string): MapEngineRegistration {
  const wanted = preferred ?? import.meta.env.VITE_MAP_ENGINE ?? 'static';
  const found = engines.get(wanted);
  if (found) return found;
  const fallback = engines.get('static');
  if (!fallback) throw new Error('Aucun moteur cartographique enregistré');
  return fallback;
}

export function listMapEngines(): MapEngineRegistration[] {
  return [...engines.values()];
}

// Moteur par défaut : rendu statique hors ligne (grille WGS84 + repères + relief
// MNT local + fond aérien WMS IGN optionnel). Remplacé par le moteur MapLibre
// dès son enregistrement ci-dessus.
registerMapEngine('static', StaticMapEngine, { supportsOrtho: true, supportsRelief: true });
