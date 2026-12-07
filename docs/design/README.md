# Références visuelles approuvées — 2026-12-06

Le porteur du projet a approuvé la direction visuelle des trois maquettes desktop. Elles sont des références artistiques, pas des captures d'une application ni des reconstitutions validées. Charbon, bronze patiné, typographie éditoriale, photographies immersives et navigation discrète. Conserver cette direction pour le futur produit React/TypeScript.

## Livrables du lot
- `docs/design/01-accueil.webp` : maquette d'accueil.
- `docs/design/02-atlas.webp` : maquette d'atlas et frise (géographie inventée pour la composition ; ne pas reproduire le fond comme carte réelle).
- `docs/design/03-visite.webp` : maquette de visite (repères et bâtiments conjecturaux).
- `prototype/index.html` et `prototype/media/` : prototype autonome HTML/CSS/JS, sans dépendance, avec une image maîtresse IA de Bellefontaine et trois cadrages de détail. Les cadrages ne sont pas des déplacements réels. Six hotspots, quatre étapes, dossier et lien vers la carte contemporaine ; schéma narratif non géoréférencé.

## Limites et prochaine étape
L'image maîtresse est une candidate artistique, pas une restitution définitive. Les angles distincts, le plan historique et le MNT correct restent à produire/valider. Une génération supplémentaire a donné une planche UI et n'a pas été retenue comme illustration. La carte interactive MapLibre, la vraie chronologie et le produit React ne sont pas implémentés. Les maquettes priment sur les simplifications du prototype.

Recette partielle : Chromium 144.0.7559.96, version autonome chargée en mémoire (navigation locale bloquée par l'environnement), 1440 × 1000 et 390 × 844. Accueil, navigation, quatre étapes, sélection de POI, atlas, archives, retour navigateur et navigation par hash testés ; aucun débordement horizontal ou erreur JavaScript observés. Pas de recette WCAG complète, de test de géoréférencement ni de déploiement.

Le lot ZIP fournit les fichiers à importer à la racine du clone. Vérifier `docs/design/MANIFESTE.sha256` après extraction. Si les fichiers binaires ou le dossier prototype ne figurent pas encore dans Git, ne pas annoncer leur intégration : importer le lot puis committer. Aucun remplacement de source historique.

## Recentrage du portail
Champigneulles est le sujet principal, de la Préhistoire à nos jours. Saint-Barthélemy est la première visite, distincte de l’accueil général. Le prototype présente sept périodes, un atlas provisoire sous forme de catalogue avec lien vers OpenStreetMap, et des archives à l’échelle de la commune. Le montage d’accueil associe un détail du concept Fourasse 04 et Bellefontaine : hypothétique et non cartographique. Recette de navigation Chromium 144, 1440 × 1000 et 390 × 844 : accueil, sept périodes, atlas, quatre étapes, POI, archives et retour navigateur réussis ; aucun débordement horizontal ou erreur JavaScript observés. Pas de test des sites externes, de recette historique ni de MapLibre.

## Actualisation historique 2026-12-07
Les textes du prototype V2 ont été actualisés d'après la [recherche approfondie](../histoire/RECHERCHE_2026-12-07.md). Les captures et `MANIFESTE-V2.sha256` restent le témoin immuable du lot de maquettes livré dans le commit `b9155e06b88aabbfa060a5e46d5280e9a3ca4bfc` ; le checksum de l'ancien app.js s'applique à cette révision, pas à la version actualisée. Aucune nouvelle recette navigateur ni capture n'est revendiquée.
