# Corpus historique initial
Archive source disponible dans le projet ChatGPT : Sentinel-Heritage-Champigneulles.zip (~68 Mio, 33 entrées dont manifeste). Ancien nom conservé uniquement pour provenance. Les illustrations de Champigneulles, les cartes et le GeoTIFF Fourasse ont depuis été importés dans Git. Conserver le ZIP original et son manifeste ; droits de diffusion à vérifier. Les éléments exclus restent hors dépôt ; prévoir Git LFS ou stockage d'objets autorisé pour les futurs gros fichiers.

## Inventaire
- 00-LIRE-MOI.md, PROMPT_PROJET.md, MANIFESTE.sha256.
- recherche/ : CHAMPIGNEULLES.md, SAINT-BARTHELEMY.md, FOURASSE.md, SOURCES.md/csv, DEMANDE_ARCHIVES.md. Synthèses consolidées sous docs/histoire.
- cartographie/ : carte.html, coordonnees.csv, reperes.geojson, fourasse_relief_local.png, fourasse_rempart_hypothese.png, lidar_capture_originale.webp, README. Tracés non validés.
- donnees/lidar/ : LHD_FXX_0932_6852_MNT_O_0M50_LAMB93_IGN69.tif, export_original_IGN.zip, metadonnees.json. Fourasse exclusivement. Caractéristiques reprises dans CARTOGRAPHIE.md.
- illustrations/fourasse/ : 01-premiere-vue.png, 02-premiere-vue-oblique.png, 03-correction-orientation.png, 04-version-finale-a.png, 05-version-finale-b.png, 06-variante-archive.png.
- illustrations/saint-barthelemy/ : 01-hameau.png, 02-vers-1350.png, 03-vue-annotee.png, 04-vue-immersive.png.
- annexes-hors-perimetre/ : deux illustrations d'Essey, exclues du produit.

Les dix illustrations de Champigneulles sont des concepts IA. Ne pas utiliser en preuve ni comme environnement 3D. Les archives et données brutes doivent porter leurs licences et crédits ; aucune licence globale n'est supposée. Les futures illustrations et leurs dérivés doivent disposer de métadonnées de provenance et de droits compatibles. Sources candidates : IGN, archives, analogues régionaux et productions originales. Modèles et textures 3D uniquement si V5 engagée. Éviter les gros binaires dans Git classique.

## Photothèque historique
- [Cartes postales anciennes — lot 01](phototheque/cartes-postales/README.md) : quatre fichiers JPG présents dans Git, cotes inventoriées ; manifeste historique réservé aux WebP, droits et intégration applicative à vérifier.

## Catalogue iconographique centralisé
- [catalogue-iconographique.json](catalogue-iconographique.json) : inventaire automatique de **tous** les fichiers image du dépôt, classés par statut (`publie`, `en_attente_validation`, `archive_documentaire`, `interne_projet`, `orphelin`). Régénérer avec `npm run audit:iconographie` (`scripts/audit-iconographie.py`) ; le test `tests/unit/iconographie-catalog.test.ts` garantit la couverture à 100 %, l'absence d'orphelin et l'absence de diffusion des lots en attente de validation humaine (Paléolithique supérieur, revue du 12/12/2026).
