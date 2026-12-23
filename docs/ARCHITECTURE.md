# Architecture — socle cartographique V1

Mise à jour : 2026-12-07. Remplace l'hypothèse « site statique sans backend » : l'espace d'administration privé exigé par le cahier des charges (§ socle cartographique) impose un serveur minimal. Voir [DECISIONS.md](DECISIONS.md), D-01.

## Vue d'ensemble

```
Navigateur ── HTTPS ──> Conteneur unique Node 26 LTS (Fastify 5, non root)
  │                       ├─ /                 client React (dist/web, Vite)
  │                       ├─ /api/atlas        corpus PUBLIC filtré (toPublicCorpus)
  │                       ├─ /api/admin/*      administration (session + anti-CSRF)
  │                       └─ /media/uploads/*  fichiers téléversés (volume /data)
  └── tuiles directes ──> data.geopf.fr (IGN), tile.openstreetmap.org, vtiles.openhistoricalmap.org,
                          s3.amazonaws.com (relief), cadastre.data.gouv.fr (lieux-dits)
```

Aucune base de données, aucune API payante, aucune IA au runtime. Les tuiles ne transitent pas par le serveur : elles sont demandées par le navigateur du visiteur, sans copie ni cache massif.

## Arborescence

| Chemin | Rôle |
|---|---|
| `shared/schema.ts` | Modèle de données Zod (serveur et administration ; les pages publiques n'en importent que les types, `shared/entityTypes.ts` évitant d'embarquer Zod). Voir [MODELE_DONNEES.md](MODELE_DONNEES.md). |
| `shared/logic.ts` | Filtrage public, contrôles d'intégrité, export GeoJSON, logique temporelle. |
| `server/` | `app.ts` (routes, sécurité), `store.ts` (fichier JSON + journal), `auth.ts` (scrypt, sessions). |
| `src/map/atlasMap.ts` | Moteur cartographique MapLibre : fonds, superpositions, masque communal, lieux, relief 3D, repli. |
| `src/app/` | Routeur, chargement du corpus, époque active partagée, sélections éditoriales (`content.ts`). |
| `src/pages/` | Pages publiques : accueil, carte (`map/`), époques, lieux et dossiers, archives. |
| `src/ui/` | Composants partagés : coquille, recherche, figures et mention IA, visionneuse, plan de situation, niveaux de preuve. |
| `src/styles/` | Design system : `tokens.css` (jetons), `base.css`, `components.css`, `pages.css`, `map.css`. Voir [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md). |
| `src/atlas/` | Briques de la carte réutilisées : couches, liste des lieux, comparaison, logique temporelle. |
| `src/admin/` | Administration : listes, éditeur, dessin de géométries, statuts, import/export, historique. |
| `data/geo/` | Limite communale officielle et géométries sources vérifiées (OSM, cadastre, BD TOPO). |
| `data/seed/` | `curation.json` (éditorial) → `corpus.json` (généré par `npm run seed`). |
| `scripts/` | `build-seed.ts`, `layers.ts` (catalogue des couches), `validate-data.ts`, `hash-password.ts`. |
| `tests/unit`, `tests/e2e` | Vitest (logique, sécurité serveur) et Playwright (desktop + mobile). |

## Stockage

`DATA_DIR` (volume `/data` en production) contient :
- `corpus.json` : corpus complet, écrit de façon atomique (fichier temporaire puis renommage) après validation du schéma **et** de l'intégrité référentielle ;
- `history.jsonl` : journal en ajout seul (création, modification avec état avant/après, statut, suppression, import, téléversement, connexions) ;
- `uploads/AAAA-MM/<uuid>.<ext>` : images JPEG/PNG/WebP et PDF, type contrôlé par signature binaire.

Au premier démarrage, le corpus est initialisé depuis `data/seed/corpus.json`. Les écritures sont sérialisées dans le processus (un seul conteneur).

## Données publiques

`toPublicCorpus` ne conserve que les éléments au statut `publie`, supprime `privateNotes`, vide les notes de recherche, remplace la géométrie des lieux `generalise` par leur `publicGeometry`, retire celle des lieux `masque` et purge toute référence vers un élément non publié (médias IA non validés, lieux masqués…), y compris les sources des noms anciens et des relations. Le point de vue d'un média et l'implantation ou l'emprise d'une reconstitution liés à un lieu `generalise` ou `masque` sont retirés, pour ne pas révéler l'emplacement par un autre chemin. Testé par Vitest et Playwright.

## Carte

- MapLibre GL JS 5, style construit localement (aucun style distant ni police distante : pas de dépendance à un serveur de glyphes).
- Fond actuel au choix (Plan IGN, orthophoto IGN, OSM). Repli automatique : fond choisi → OSM → rendu hors ligne (papier + limite communale + lieux).
- Masque assombrissant l'extérieur de la commune, contour officiel ADMIN EXPRESS.
- Lieux : polygones (contour tireté si incertain), lignes, points regroupés (clusters) avec icônes dont la **forme** porte le statut (plein = attesté, anneau = plausible, tireté « ? » = hypothétique, losange = repère contemporain) et halo d'incertitude.
- Superpositions avec opacité : cartes anciennes, orthophotos historiques, OpenHistoricalMap filtré par année, relief, cadastre, lieux-dits.
- Relief 3D : `raster-dem` Terrarium (AWS Open Data) + inclinaison.
- Comparaison : seconde carte synchronisée, découpée (rideau) ou en fondu, réservée aux couches géoréférencées.
- Sans WebGL, après échec d’initialisation ou perte du contexte, la carte publique utilise un rendu SVG 2D avec les mêmes tuiles raster IGN/OSM et géométries publiques ; déplacement, zoom, sélection des lieux et couches raster restent disponibles. Les fonctions 3D, vectorielles et la comparaison sont désactivées dans ce mode. Si les tuiles sont injoignables, les géométries locales restent visibles.
- La carte n'est jamais recréée en changeant d'époque : la vue est conservée. L'état (lieu, fond, couches, période) est dans l'URL partageable.

## Sécurité

Voir [DEPLOIEMENT.md](DEPLOIEMENT.md) et [DECISIONS.md](DECISIONS.md). Résumé : mot de passe administrateur jamais stocké en clair (empreinte scrypt en variable d'environnement), cookie de session HttpOnly + SameSite=Strict + Secure, en-tête anti-CSRF obligatoire et contrôle d'origine, limitation à 5 tentatives de connexion par minute et par IP réelle (mandataires de confiance : réseaux privés), CSP stricte (origines cartographiques listées), Helmet, validation Zod de toute écriture, refus des références orphelines, publication impossible sans validation préalable, téléversements filtrés par signature binaire et servis en `nosniff` avec CSP `sandbox`, protection contre la pollution de prototype à l'analyse JSON, sessions expirées purgées.

## Fondations 3D (sans moteur)

L'entité `Reconstruction` porte déjà : modèle `glb/gltf`, placement (lon, lat, altitude et référence IGN69, orientation, dimensions, échelle, repère métrique Lambert-93), emprise au sol, hypothèses, statut IA. Aucun moteur 3D n'est embarqué en V1 (règle V5 du projet).
