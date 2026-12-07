# Architecture — illustration d'abord

## V1–V2
React + Vite + TypeScript strict ; MapLibre GL JS pour la carte contemporaine ; JSON/GeoJSON versionnés. Site statique sans backend, base de données, compte ou IA au runtime. Vérifier versions compatibles et licences à l'implémentation (documentation officielle Vite/React/MapLibre). Docker multi-stage et serveur statique non-root, Coolify après autorisation. Une seule application Web responsive.

Organisation proposée : src/{app,features,components,styles}, data/{places,periods,scenes,evidence}, public/media, scripts/{gis,media,validation}, tests. Contenus séparés du rendu. Les sources maîtres lourdes restent dans le corpus ou stockage autorisé ; dérivés Web responsives WebP/AVIF avec dimensions, alt, source et checksum. Chargement différé et préchargement limité aux scènes voisines.

## Contrat de données (à implémenter)
- Place : id, titre, période, description, emprise ou repère et statut de localisation, sources.
- Scene : id, placeId, image, alt, dimensions, légende, période, version de bible, statut de restitution, pose/direction si connue, sources, hypothèses, crédits/licence.
- ContemporaryView : id, placeId, image réelle, date de prise de vue ou inconnue, provenance, licence, alt, coordonnées/pose/orientation si vérifiées, repères, précision et statut.
- Comparison : id, sceneId, contemporaryViewId facultatif, mode (aligned, side-by-side, documentary), dates, points d'appui, justification et limites ; mode aligned uniquement après validation d'appariement. Ces données sont optionnelles si le matériel manque, avec état explicite côté UI.
- Link : destination sceneId, position normalisée x/y facultative, libellé et direction narrative ; navigation alternative accessible.
- POI : id, titre, contenu, statut, evidenceIds ; position normalisée dans une image ou zone géographique uniquement si justifiée.
- Evidence : id, référence, URL/cote, date, nature, extrait autorisé, statut, limites, droits.

Valider schémas, unicité, références et liens de retour, coordonnées WGS84 lon/lat pour GeoJSON, distinction entre ancrage image et localisation réelle. Ne pas exiger de pose métrique lorsque inconnue. Les contenus n'ont pas besoin de connaître la bibliothèque de rendu.

## Comparateur V1
Composant React 2D responsive, images appariées en proportions communes, curseur clavier/tactile et boutons Aujourd'hui/époque ; légendes persistantes. Si appariement non démontré, côte à côte ou état documentaire sans fausse superposition. Pas de service IA au runtime ni de moteur 3D requis.

## Extensions
V3 : Pannellum ou équivalent à évaluer sur un panorama équirectangulaire 2:1 continu, testé aux raccords et aux pôles. Audio opt-in, transcription. V4 : enrichissement multi-époques du comparateur V1. V5 : Three.js/R3F, Blender/glTF et terrain métrique seulement après décision et prototype réaliste ; pas de dépendance à ces outils dans V1–V4. Le contrat de contenu peut être étendu sans migration du parcours existant.

## Sécurité/maintenance
Dépendances verrouillées, audit, CSP et origines cartographiques autorisées, données traitées sans HTML arbitraire, aucun secret frontend, aucune collecte. Tests locaux de données, navigation, erreurs, accessibilité et rendu. Pas de service payant indispensable. Cache versionné, rollback par SHA. Aucun code applicatif livré à cette phase.
