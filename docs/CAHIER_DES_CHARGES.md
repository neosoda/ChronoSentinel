# Cahier des charges v1.0 — 2026-12-06
## Vision
Un musée numérique vivant, gratuit, en français, accessible dans un navigateur sans compte ni traceurs. Qualité visuelle d'une expérience contemporaine d'exploration historique : environnement réellement tridimensionnel, immersif, réaliste, soigné. Pas de rendu low-poly visible, de village générique, de fantasy ou de plans IA présentés comme preuves. Le réalisme des matériaux ne signifie pas l'exactitude de l'histoire.

## Périmètre
Commune de Champigneulles exclusivement. Saint-Barthélemy vers 1350 constitue le premier parcours ; 1350 est une cible narrative, pas une date de relevé. Les autres secteurs (Fourasse, Sarrazin, centre ancien, châteaux, industrie) sont réservés aux incréments suivants. Pas de Frouard, Essey ou Nancy. Les comparaisons régionales ne deviennent pas des destinations.

## Fonctionnalités
Accueil éditorial immersif, sélection d'époque, lancement de la visite. Déplacement libre à hauteur humaine avec collisions et pentes, caméra aérienne/orbite, retour au départ, visite guidée optionnelle. Cinq à huit POI documentés ; fiche courte, approfondissement, source et incertitude. Carte contemporaine synchronisée avec caméra, emprise, POI, orientation et attributions. Frise permettant de sélectionner uniquement les scènes effectivement disponibles. Mode tactile, clavier accessible, parcours textuel/2D si WebGL absent. Sons optionnels et muets initialement. Pas de compte, achat, jeu de combat ni collecte personnelle.

## UX/UI
Identité éditoriale de musée contemporain. Grand viewport 3D, HUD minimal, typographie accessible, palette forêt/pierre/lin, navigation claire. Éviter les gradients gadgets, cartes empilées et ornements génériques. Contrastes WCAG AA, focus, commandes documentées, mouvement réduit, pause audio. Les états de chargement, erreur, données manquantes et hypothèse sont explicites. Une scène non géoréférencée ne doit pas afficher un faux curseur géographique.

## Exigences de production
Terrain IGN mesuré pour le secteur correct ; archives et analogues régionaux documentés ; architecture et végétation fabriquées avec un pipeline Blender reproductible. Échelle 1:1, matériaux PBR, variation maîtrisée, lumières et ombres crédibles. Les emplacements, formes, densités et matériaux incertains restent identifiés. Ne pas mettre en ligne un décor simplifié comme produit définitif.
Métriques et seuils : voir RECETTE.md. Hébergement statique Docker/Coolify, pas de GPU serveur ni API IA obligatoire. Domaine cible chrono.techsentinel.fr, non configuré.

## Livrables
Sources, registre des preuves, données et licences, scènes GLB, scripts SIG et assets, application, documentation, tests, captures comparatives et rapport de recette. Documentation autonome et versionnée. La phase actuelle ne livre que les fondations documentaires.
