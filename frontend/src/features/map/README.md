# Cartographie — interface d'intégration du moteur

L'application n'implémente **aucun** moteur cartographique. Elle dialogue avec un
moteur via le contrat `types.ts` (`MapViewportProps`) :

- coordonnées **WGS84 `[lon, lat]`** (markers, zones GeoJSON) ;
- caméra **sémantique MapLibre** : `center`, `zoom`, `bearing`, `pitch` ;
- couches optionnelles : fond aérien (`showOrtho`), relief local (`showRelief`) ;
- callbacks : `onCameraChange`, `onMarkerSelect`.

`MapViewport` choisit le moteur actif dans `engines/registry.ts`
(`VITE_MAP_ENGINE`, défaut `static`). Le moteur `static` (hors ligne : grille
WGS84 + repères + relief MNT Fourasse + WMS IGN optionnel) est une solution
d'attente fonctionnelle.

## Intégrer le moteur MapLibre (branche cartographique)

1. Déposer `src/features/map/engines/MapLibreEngine.tsx` : un composant qui
   reçoit `MapViewportProps`, crée une `maplibregl.Map`, applique
   `center/zoom/bearing/pitch` via `map.jumpTo`, ajoute les markers/zones en
   sources GeoJSON, et renvoie `onCameraChange` depuis l'événement `move`.
2. Dans `engines/registry.ts`, ajouter :
   `registerMapEngine('maplibre', MapLibreEngine, { supportsOrtho: true })`.
3. Build avec `VITE_MAP_ENGINE=maplibre` (ou changer le défaut).

Aucun autre fichier n'est à modifier : atlas, fiches de lieux et visites
utilisent exclusivement `MapViewport`.
