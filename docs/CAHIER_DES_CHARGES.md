# Cahier des charges v2.2 — 2026-12-07

## Vision
Un musée numérique vivant, gratuit, en français, accessible dans un navigateur sans compte ni traceurs. Qualité éditoriale d'un documentaire historique interactif : des illustrations photoréalistes, une carte et une narration permettant de remonter le temps. Ambitieux sur le rendu, pragmatique sur la technique. Réalisable en vibe coding ; aucune compétence manuelle en modélisation 3D requise.

## Principe fondateur
Le visiteur doit pouvoir répondre à « où suis-je aujourd'hui, et que pouvait-on voir ici autrefois ? ». Le repérage moderne précède la restitution : carte aérienne, repères accessibles, photos réelles datées, vues historiques appariées si possible, comparaison interactive et frise. Ce principe concerne tous les lieux et toutes les périodes, dès V1. Voir [PRESENT_PASSE.md](PRESENT_PASSE.md).

## Périmètre
Champigneulles exclusivement : le sujet est l'histoire de la commune entière, jamais celle d'un seul hameau. Le portail global, la carte et les archives couvrent toutes les périodes, même lorsque les visites correspondantes sont encore en préparation. Saint-Barthélemy vers 1350 est le premier parcours ; 1350 est un cadre narratif, pas une date de relevé. Fourasse, Sarrazin, centre ancien, châteaux et industrie restent des extensions. Les comparaisons régionales sont des sources, pas des destinations.

## Versions et fonctionnalités
- V1 : accueil général « Champigneulles à travers les siècles », carte contemporaine de la commune, frise de toutes les périodes avec distinction des visites disponibles, fiches, illustrations et sources. Première collection cohérente à Saint-Barthélemy ; comparateur 2D avant/après accessible, avec vue côte à côte et limites explicites si l'appariement est incertain.
- V2 : visite de scène en scène façon Street View, images plein écran, flèches/points de navigation, mini-carte, itinéraire guidé et fiches de cinq à huit POI documentés. Les POI géographiques incertains sont des zones ou de simples repères narratifs.
- V3 : panoramas 360° équirectangulaires et son/narration opt-in, après preuve de faisabilité.
- V4 : enrichissement des comparaisons et navigation entre plusieurs états historiques documentés ; le comparateur de base reste en V1.
- V5 : 3D seulement si prototype autonome convaincant, coût maîtrisé et validation explicite. Non nécessaire au succès du produit.

## UX et production
Interface éditoriale de musée contemporain : palette anthracite, bronze patiné, forêt et lin, typographie lisible, images dominantes, commandes discrètes, transitions sobres. Pas de fantasy, village générique, low-poly, HUD de jeu ni interface générique. Navigation tactile et clavier, contrastes WCAG AA, focus, mouvement réduit, alternative textuelle et liste de lieux si carte indisponible. Aucun son automatique.

Constituer une bible historique, artistique et géographique par lieu : preuves, analogies, plan hypothétique, inventaire stable des éléments, directions de vues, relief et lumière cohérents. Les images IA existantes sont des concepts ; produire et valider les scènes avant publication. MNT de Bellefontaine requis pour revendiquer une restitution géoréférencée précise. Une visite explicitement conjecturale peut être prototypée en parallèle, sans faux repères.

## Livrables
Sources et licences, registre des preuves, bible, images originales et dérivés Web, données de scènes/POI et liens, application statique, tests, captures, recette. React/TypeScript/Vite, MapLibre et Docker/Coolify envisagés ; aucun GPU serveur, backend ou IA au runtime au MVP. Domaine cible chrono.techsentinel.fr, déploiement non vérifié. Voir EXPERIENCE_VISITEUR.md et RECETTE.md.

## Socle cartographique historique interactif — v2.3 (2026-12-07)
Demande de Neo : une carte réellement interactive de toute la commune, de la Préhistoire à nos jours, fondée sur des sources vérifiables. Exigences retenues pour la V1 et livrées :
- limite communale officielle, territoire voisin atténué ; trois fonds actuels vérifiés et un repli hors ligne ;
- couches historiques (Cassini, état-major, carte 1950, orthophotos 1950–2022), relief et LiDAR, relief 3D, cadastre et lieux-dits, OpenHistoricalMap ; opacité, comparaison avant/après ; métadonnées (crédit, date, licence, précision, vérification) pour chaque couche ;
- objets ponctuels, linéaires et surfaciques, zones d'incertitude ; frise de 11 périodes, année ou plage, carte contemporaine toujours disponible ;
- fiches : noms et variantes, dates, sources, statut attesté/plausible/hypothétique/inconnu, précision de localisation, ancrage actuel avec photos réelles datées et liens Géoportail, Remonter le temps, Street View, OpenStreetMap ;
- administration privée : création, déplacement et dessin, médias et PDF, sources, notes privées, dossiers de recherche, statuts éditoriaux avec validation avant publication, historique ; import/export JSON et GeoJSON validés ;
- fondations pour la 3D (métadonnées de placement GLB), sans moteur 3D ;
- interface éditoriale patrimoniale, recherche, plein écran, recentrage, responsive, accessibilité ; Docker/Coolify.
L'ajout d'un serveur minimal (administration) remplace l'hypothèse « aucun backend » : voir [DECISIONS.md](DECISIONS.md). Les éléments secondaires sont dans la [roadmap](ROADMAP.md) (CS-022 à CS-029).
