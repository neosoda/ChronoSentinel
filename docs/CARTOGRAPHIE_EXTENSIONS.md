# Extensions cartographiques et documentaires — 23 décembre 2026

## État du lot

- OpenSeadragon 6.1.1 est chargé seulement lorsque le visiteur active le zoom détaillé d'un document authentique local (notamment les cartes postales existantes). Avec une image simple il ne crée pas de nouveaux détails ni n'économise le téléchargement initial.
- Le champ facultatif `iiifInfoUrl` permet d'utiliser des tuiles d'image locales. Le zoom classique reste disponible, et une erreur de chargement des métadonnées IIIF revient à l'image normale.
- Le comparateur existant est accessible directement depuis les cartes historiques. Les dates, crédits et décalages de géoréférencement restent dans les notices.
- PMTiles 4.4.1 : protocole chargé seulement à la demande ; superpositions raster locales `/media/maps/<id>.pmtiles` avec HTTP Range, sans nouveau serveur. Pas d'archive PMTiles ajoutée à ce stade. Le repli sans WebGL conserve les couches XYZ.
- Allmaps : import d'une annotation validée sous forme de tuiles XYZ dans le catalogue. Le domaine `allmaps.xyz` est autorisé par la CSP ; aucun appel par défaut.
- CARTO Positron : fond contemporain facultatif, non activé sans clé publique et date de contrôle. IGN demeure le fond principal ; OSM le secours. Pas de Leaflet redondant.
- Aucun nouveau document ancien ni aucune localisation historique ne sont publiés automatiquement.

## 1. Pyramide IIIF locale

Le [standard Image API 2.1](https://iiif.io/api/image/2.1/) permet de préproduire des tuiles niveau 0. Le script requiert Python et Pillow sur le poste de préparation seulement, pas en production.

Exemple : après avoir revérifié la licence et la photographie dans sa source originale, lancer :

```bash
python3 scripts/build-iiif.py photo-cpa-champigneulles-1904 --origin https://chrono.techsentinel.fr --confirm-rights
```

Le script lit le média publié de curation.json, vérifie licence ouverte et présence locale, génère `info.json`, `manifest.json` (Presentation 3), les tuiles JPEG et les vues entières. Il ne modifie pas l'image source ni la curation. Il refuse les licences inconnues et les images IA, ainsi que l'écrasement d'une pyramide existante. Contrôler les crédits, l'image, les requêtes des tuiles de bord et le zoom sur mobile avant d'ajouter `"iiifInfoUrl": "/media/iiif/photo-cpa-champigneulles-1904/info.json"` au média correspondant dans curation.json et de régénérer le corpus. Pour un corpus persistant, mettre à jour le média via l'administration selon la procédure existante. La charte de 938 n'est pas exportée : sa reproduction ne bénéficie pas d'une licence ouverte revendiquée.

## 2. Allmaps : plans 1832 et 1888

Documents A05, Ms. 820 (113), PL_1 (1888) et PL_2 (1832). Scans consultés en décembre, droits de réutilisation et accès IIIF à confirmer ; [notice Limédia](https://galeries.limedia.fr/ark:/31124/d7phzq38cg30znd8/) inaccessible pendant cette passe. Ne pas publier de coordonnées inventées ni considérer le géoréférencement acquis.

1. Obtenir l'image autorisée ou son manifeste IIIF ; ouvrir dans [Allmaps Editor](https://editor.allmaps.org/) uniquement si sa diffusion et celle des annotations sont autorisées. Sinon utiliser QGIS en local.
2. Choisir au moins 4 points d'appui répartis et 2 points indépendants, mesurer les résidus, documenter la transformation et les limites. Un plan schématique n'est pas nécessairement superposable.
3. Exporter une annotation de carte unique, son ID Allmaps et son URL. Créer une notice JSON avec les champs du schéma Candidate de `scripts/prepare-allmaps-layer.ts` (titre, institution, cote, source, droits, dates, emprise, précision, contrôles et point de test public dans Champigneulles).
4. `npm run prepare:allmaps -- notice.json` vérifie l'annotation et une réponse PNG de Champigneulles ; le résultat est une couche `a_verifier`. Un PNG peut être vide ou diagnostique : le contrôle visuel dans [Allmaps Viewer](https://viewer.allmaps.org/) reste obligatoire.
5. Conserver la notice et l'annotation (version), ajouter la couche dans `data/seed/historical-maps.json` ou l'administration, puis revue humaine et publication selon AGENTS.md. Réexécuter la recette du site, y compris attribution et transparence.
6. Si un raster local est préférable, exporter un GeoTIFF QGIS/GDAL, convertir ses tuiles autorisées en archive PMTiles raster avec HTTP Range. Renseigner `pmtilesUrl`, sans `tiles` XYZ, pour une superposition uniquement. Ne jamais collecter massivement des tuiles d'un service public.

Références : [Allmaps XYZ](https://docs.allmaps.org/guides/xyz-map-tiles), [géoréférencement](https://docs.allmaps.org/guides/georeferencing-maps), [PMTiles MapLibre](https://docs.protomaps.com/pmtiles/maplibre), [OpenSeadragon IIIF](https://openseadragon.github.io/examples/tilesource-iiif/). Le service Allmaps hébergé est soumis à un usage raisonnable ; aucun téléchargement massif.

## 3. CARTO (facultatif)

Demander une clé de navigateur dédiée à ChronoSentinel sur [CARTO](https://carto.com/basemaps/apikey/), accepter les conditions et limiter la clé au domaine du musée. Ne pas utiliser une clé secrète ou partagée avec d'autres applications. Tester visuellement une tuile Positron sur Champigneulles dans le navigateur (absence de filigrane, crédit et couverture), puis configurer `CARTO_BASEMAP_KEY` et `CARTO_BASEMAP_VERIFIED_DATE` (AAAA-MM-JJ) dans Coolify. La clé de navigateur est nécessairement visible dans les URL publiques, jamais committée. Aucun appel ni affichage sans les deux réglages valides. La CSP n'autorise le domaine CARTO que si le fond est configuré. Respecter les quotas et les [conditions](https://carto.com/legal/basemap-terms/) ; ne pas passer à une offre payante automatiquement.

## 4. Recette et limites

Contrôles prévus : `npm ci`, `npm run typecheck`, `npm run lint`, `npm test`, `npm run validate:data`, `npm run build`, `npm run test:e2e` ; navigation desktop/mobile, zoom détaillé, touches, repli réseau et sans WebGL, comparaison, attributions, HTTP Range PMTiles. Utiliser uniquement des fixtures locales pour les tests automatiques externes. Génération IIIF vérifiée localement sur image synthétique 1025 × 769 (3 niveaux, bords, manifeste, original intact, refus sans droits/confirmation et sans écrasement). Aucune validation complète de l'application, de scans réels, de flux Allmaps, d'une archive PMTiles ou de la clé CARTO revendiquée. Le dépôt Git et les packages npm ne peuvent être téléchargés depuis le conteneur de cette session ; la PR reste en brouillon jusqu'à recette locale.

### Conservation d'une version validée

Les annotations Allmaps sont modifiables par la communauté. Pour l'import, renseigner l'identifiant de la carte et `annotationVersion` (les deux identifiants de 16 caractères hexadécimaux issus de l'URL de version). Le script exige une annotation individuelle dont `body._allmaps.version` correspond à l'URL demandée, et conserve cette version dans l'URL des tuiles. Cette mesure évite qu'un changement ultérieur de géoréférencement soit intégré sans contrôle. Voir la [documentation Allmaps — versions](https://docs.allmaps.org/guides/georeferencing-maps#versions-and-shared-edits). La validation sur une vraie annotation et ses tuiles reste obligatoire avant publication.
