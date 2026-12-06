# Architecture et production
## Choix initial
React + Vite + TypeScript strict ; Three.js, React Three Fiber et Drei ; MapLibre GL JS ; données JSON/GeoJSON versionnées, glTF/GLB. Application statique, sans base ni backend au MVP. Vérifier les versions compatibles dans les documentations officielles avant installation : https://threejs.org/docs/ ; https://r3f.docs.pmnd.rs/ ; https://maplibre.org/maplibre-gl-js/docs/ ; https://docs.blender.org/manual/ ; https://www.khronos.org/gltf/. Ne pas inventer de versions.

## Organisation cible
src/{app,features,scene,terrain,controls,map,history,ui}, public/scenes, data/{evidence,periods}, assets-source (hors Git si lourd), scripts/{gis,blender}, tests. Moteur séparé des contenus ; une scène peut être remplacée sans toucher à la navigation. JSON Schema versionné : sceneId, période et limites, bbox, origine Lambert93/altitude, north, mesh, assets, spawn, POI, sources, hypothèses, qualité, licences. Les POI incertains utilisent une zone, pas un point arbitraire. Modes 3D/2D partagent les mêmes preuves.

## Pipeline
Acquérir MNT → valider et mosaïquer → produire mesh métrique et LOD → implanter assets sur un plan hypothétique documenté → modéliser sous Blender en unités mètres → UV/PBR → exporter glTF → optimiser meshopt/Draco et KTX2 après mesure → importer R3F → contrôles et captures fixes → revue historique/artistique → recette.
Conserver modèles sources et scripts/export presets ; nommage stable, pivots, UV et normals contrôlés. Colliders simplifiés distincts des meshes visibles ; végétation instanciée, LOD et frustum culling ; occlusion et lightmaps si gain vérifié. Adaptation automatique de qualité (DPR, ombres, distance, végétation). Assets chargés par zone et cache versionné ; budgets GPU et réseau mesurés. Pas de shaders coûteux sans benchmark.
WebGL2 comme base compatible ; WebGPU seulement optionnel si bénéfice vérifié. Pas de moteur serveur. Pas de promesse de photoréalisme sans revue des captures.

## Sécurité/maintenance
Dépendances verrouillées, audit des vulnérabilités, pas de secrets dans bundle. CSP restrictive et testée avec sources cartographiques autorisées ; contenu historique traité comme données et non HTML arbitraire. Pas d'API IA au runtime, pas de collecte. Tests de coordonnées, données, navigation, rendu et erreurs. Docker multi-stage, runtime non-root, healthcheck, version épinglée, rollback.
