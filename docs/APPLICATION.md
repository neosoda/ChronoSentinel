# Application ChronoSentinel (modulaire, `frontend/`) — architecture et recette

Application statique **React 19 + TypeScript + Vite** dans `frontend/`. Aucun backend,
aucune base, aucun service IA au runtime. L'application racine (Fastify + atlas MapLibre +
administration, à la racine du dépôt) reste l'image de production servie par Coolify ;
cette application statique en est l'alternative modulaire, avec son image dédiée
(`frontend/Dockerfile`).

> Historique : développée en parallèle sur la branche `feat/app-react-v1`, fusionnée dans
> `main` après le socle cartographique (PR #4). Voir la section « Intégration du moteur
> MapLibre » ci-dessous pour le branchement effectif de `src/map/atlasMap.ts`.

## Arborescence

```
data/                         Contenus versionnés (source de vérité éditoriale)
  periods.json                7 périodes du portail
  places.json                 Lieux (contrat Place : id, titre, période, description,
                              locationStatus, claimIds, sourceIds, visitIds, galerieIds…)
  scenes.json / pois.json     Scènes de visite et notices (ancrage image, pas coordonnées)
  visits.json                 Parcours (Saint-Barthélemy vers 1350)
  comparisons.json            Comparaisons passé/présent (mode documentaire)
  gallery.json                Registre des illustrations (statut, crédit, source)
  stories.json                Histoires/événements gradués A–X
frontend/
  scripts/sync-data.mjs       Copie data/ + docs/histoire/donnees/* + reperes.geojson
                              vers frontend/public/data (aucun contenu modifié)
  scripts/validate-data.mjs   Validation du contrat (unicité, références, WGS84, médias)
  public/media/               Dérivés WebP des illustrations du dépôt (originaux conservés)
  src/
    types/content.ts          Contrat de données (indépendant du rendu)
    data/store.tsx            Chargement + contexte des contenus
    features/map/             Carte : MapViewport + contrat moteur + moteurs
    features/{home,atlas,timeline,place,visit,compare,gallery,stories,archives,search,about}
    features/scene3d/         Emplacement réservé V5 (Three.js), aucun moteur embarqué
    components/               Header, Footer, Photo, Dialog, TimelineBand…
  tests/                      vitest : contrat de données, mode comparateur, recherche
frontend/Dockerfile  frontend/nginx.conf   Image statique alternative node:22-alpine → nginx:1.27-alpine
                                          (l'image de production reste le Dockerfile racine, voir DEPLOIEMENT.md)
```

## Cartographie : intégration du moteur MapLibre (socle de `main`)

Aucun moteur cartographique n'est développé dans `frontend/`. Toutes les pages passent
par **`frontend/src/features/map/MapViewport.tsx`**, qui transmet un contrat indépendant
du rendu (`frontend/src/features/map/types.ts`) :

- coordonnées **WGS84 `[lon, lat]`** pour repères et zones (GeoJSON) ;
- caméra **sémantique MapLibre** : `center`, `zoom`, `bearing`, `pitch` ;
- couches optionnelles `showOrtho` (fond aérien) et `showRelief` (hillshade MNT) ;
- callbacks `onCameraChange`, `onMarkerSelect`.

Le moteur actif est choisi dans `frontend/src/features/map/engines/registry.ts`
(`VITE_MAP_ENGINE`, défaut `static`). Le moteur **`static`** est l'intérim hors ligne :
grille WGS84 du secteur de travail, repères documentés, relief MNT IGN de la Fourasse
(dalle mesurée), fond aérien WMS IGN optionnel et volontaire.

**Le moteur MapLibre existe désormais à la racine** (`src/map/atlasMap.ts`, classe
`AtlasMap`, PR #4). Pour le brancher ici sans toucher aux pages :

1. déposer `frontend/src/features/map/engines/MapLibreEngine.tsx` : un composant qui
   reçoit `MapViewportProps` et instancie `new AtlasMap({ container, … })` (les options
   `center/zoom/bearing/pitch` correspondent à `map.jumpTo`), publie markers/zones en
   sources GeoJSON via `placeToFeatures`, et renvoie `onCameraChange` sur l'événement
   `move` ; ajouter `maplibre-gl` aux dépendances de `frontend/package.json` ;
2. dans `engines/registry.ts` :
   `registerMapEngine('maplibre', MapLibreEngine, { supportsOrtho: true })` ;
3. build avec `VITE_MAP_ENGINE=maplibre`.

Voir `frontend/src/features/map/README.md`.

## V5 / 3D

`src/features/scene3d/` contient le registre et le placeholder explicite. Aucun moteur
3D n'est embarqué (CS-013 non engagé) ; un rendu Three.js futur s'enregistre via
`registerScene3DRenderer('three', …)`.

## Commandes (dans `frontend/`)

```bash
npm ci            # dépendances verrouillées (package-lock.json)
npm run validate  # sync data/ + validation du contrat de données
npm test          # validate + vitest (13 tests)
npm run typecheck # tsc --noEmit strict
npm run dev       # serveur local
npm run build     # build de production dans dist/
```

Docker : image de production à la racine du dépôt (Coolify, port 80, domaine
`https://chrono.techsentinel.fr`) ; image statique alternative via
`docker build -f frontend/Dockerfile .` (voir `docs/DEPLOIEMENT.md`).

## Recette effectuée sur cette branche (2026-12-07)

- `npm run validate`, `npm test`, `npm run typecheck`, `npm run build` : tous au vert.
- Navigation navigateur (Chromium 158 via agent-browser) à 1440×900 et 390×844 :
  accueil, atlas (+ filtre période, clic repère, zoom), chronologie, fiche lieu,
  visite (hotspot → dialogue, Échap, scène suivante, liens directs), galerie, histoires,
  archives, recherche (« 1130 » → 8 résultats), à propos.
- Aucun débordement horizontal à 390 px (galerie corrigée), aucune erreur console.
- Captures : `docs/app-captures/`.

## Limites connues

- Le moteur `static` est un intérim : pan/zoom bornés, pas de tuiles vectorielles. Le
  remplacement par le moteur MapLibre ne change aucune page.
- Le fond aérien WMS IGN est volontaire et externe ; l'état hors ligne est géré.
- Les illustrations IA restent des concepts non validés (revue humaine bloquante avant
  publication définitive) ; les droits sont à valider.
