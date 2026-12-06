# Corpus historique initial
Archive source disponible dans le projet ChatGPT : Sentinel-Heritage-Champigneulles.zip (~68 Mio, 33 entrées dont manifeste). Ancien nom conservé uniquement pour provenance. Les fichiers binaires ne sont pas transférés dans ce commit : conserver le ZIP original et son manifeste, puis importer avec Git LFS ou stockage d'objets autorisé après vérification des droits. Ne jamais prétendre qu'ils sont dans Git.

## Inventaire
- 00-LIRE-MOI.md, PROMPT_PROJET.md, MANIFESTE.sha256.
- recherche/ : CHAMPIGNEULLES.md, SAINT-BARTHELEMY.md, FOURASSE.md, SOURCES.md/csv, DEMANDE_ARCHIVES.md. Synthèses consolidées sous docs/histoire.
- cartographie/ : carte.html, coordonnees.csv, reperes.geojson, fourasse_relief_local.png, fourasse_rempart_hypothese.png, lidar_capture_originale.webp, README. Tracés non validés.
- donnees/lidar/ : LHD_FXX_0932_6852_MNT_O_0M50_LAMB93_IGN69.tif, export_original_IGN.zip, metadonnees.json. Fourasse exclusivement. Caractéristiques reprises dans CARTOGRAPHIE.md.
- illustrations/fourasse/ : 01-premiere-vue.png, 02-premiere-vue-oblique.png, 03-correction-orientation.png, 04-version-finale-a.png, 05-version-finale-b.png, 06-variante-archive.png.
- illustrations/saint-barthelemy/ : 01-hameau.png, 02-vers-1350.png, 03-vue-annotee.png, 04-vue-immersive.png.
- annexes-hors-perimetre/ : deux illustrations d'Essey, exclues du produit.

Les dix illustrations de Champigneulles sont des concepts IA. Ne pas utiliser en preuve ni comme environnement 3D. Les archives et données brutes doivent porter leurs licences et crédits ; aucune licence globale n'est supposée. Les modèles et textures futurs doivent disposer de métadonnées de provenance et d'une licence compatible. Sources candidates : IGN, archives, Poly Haven (vérifier licence de chaque asset), Blender et productions originales. Éviter les gros binaires dans Git classique.
