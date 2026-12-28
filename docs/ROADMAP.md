# Feuille de route — illustration d'abord

| ID | Version | Travail | Critère de sortie | État |
|---|---|---|---|---|
| CS-001 | Préparation | Vision, règles, dossier et pivot illustré | documentation cohérente | documenté |
| CS-002 | V1 | MNT Bellefontaine, coordonnées/datum | inventaire, mosaïque et contrôles | partiel |
| CS-003 | V1 | H203/H204, Lepage, Geindre, S05/S07 | originaux ou blocages, registre actualisé | ouvert |
| CS-004 | V1 | Bible, analogues, plan de travail | hypothèses sourcées, revue humaine | ouvert |
| CS-005 | V1 | Trio maître illustré puis collection | cohérence des vues, droits, revue | ouvert |
| CS-006 | V1 | UX portail communal/carte générale/chronologie/dossiers | Champigneulles au premier plan ; lieux et périodes extensibles, maquettes puis build local | ouvert |
| CS-007 | V2 | Visite plein écran et POI | graphe de scènes, ≥5 POI, mini-carte ou schéma, recette | ouvert |
| CS-008 | V1/V2 | Accessibilité, performance, sécurité, Docker | rapports de recette à chaque version | ouvert |
| CS-009 | V1/V2 | Déploiement autorisé | healthcheck, rollback, domaine vérifiés | ouvert |
| CS-010 | Après MVP | Autres lieux de Champigneulles | bible, dossier et recette par lieu | en attente |
| CS-011 | V3 | Panorama 360° et audio | prototype continu, mobile, transcription, budget acceptable | différé |
| CS-012 | V1 | Comparateur passé/présent | photo réelle et restitution appariées si possible ; dates, repères et limites visibles ; alternative côte à côte | ouvert, prioritaire |
| CS-014 | V1 | Corpus contemporain et points de vue | fonds aériens, repères modernes, photos datées, droits et poses documentés ou inconnus ; commencer par Bellefontaine | ouvert, prioritaire |
| CS-015 | V4 | Évolution multi-époques enrichie | états documentés comparables, sans chronologie inventée | différé |
| CS-013 | V5 | Exploration 3D facultative | prototype photoréaliste, coût et faisabilité validés, décision explicite | non engagé |

CS-002 à 004 peuvent avancer en parallèle avec maquettes UX. Les prototypes conjecturaux ne sont pas des restitutions géoréférencées. V1 et V2 constituent un produit complet sans V3–V5. Pas de 3D ni production massive avant validation de la première collection. À chaque étape validée : commit, preuves, captures, décisions et prochain ticket. Trois tentatives par blocage, isoler puis avancer ; arrêt lorsque critères démontrés ou blocage externe documenté. Aucun résultat applicatif n'est revendiqué à cette phase.

## Décision produit — 2026-12-07
Le présent devient le point d'entrée de chaque lieu. CS-014 précède la production des vues de CS-005 ; CS-012 rejoint le MVP V1 et conditionne sa recette. Adapter les maquettes existantes sans les présenter comme déjà modifiées. Premier pilote : Bellefontaine aujourd'hui, puis Saint-Barthélemy vers 1350 avec statut hypothétique explicite. Voir [PRESENT_PASSE.md](PRESENT_PASSE.md).

## Checkpoint design 2026-12-06
Direction des trois maquettes approuvée. Un prototype autonome est livré séparément sous forme de ZIP ; import des médias et du code encore nécessaire. Voir [références, recette et limites](design/README.md). CS-004 à CS-008 restent ouverts : bible, angles distincts, carte réelle, implémentation React et recette complète non validés.

## Recentrage éditorial — 2026-12-06
Champigneulles devient le titre principal de l'accueil ; Saint-Barthélemy est un chapitre du musée. Prototype HTML révisé livré en ZIP séparé : sept périodes, catalogue général, carte contemporaine externe, archives communales et première visite. Les tests de navigation desktop/mobile sont passés ; l'atlas MapLibre et le produit React restent à réaliser. Import des médias et du code dans Git encore nécessaire.

## Checkpoint recherche historique — 2026-12-07
[Première passe](histoire/RECHERCHE_2026-12-07.md) et [seconde passe](histoire/RECHERCHE_CIBLEE_2026-12-07.md) intégrées. CS-003 ouvert : priorité H203/H204, G1029, Bautier, Boura 1986 (21 p.), Dohr-Leroy 2015 (353 p.), Lepage, cartulaires et études environnementales. CS-002 ouvert (MNT Bellefontaine absent). CS-004/005 : intégrer le faux de 1156, l'hydrologie, les céramiques et les contraintes de réduction du fer ; revue humaine. CS-014/012 restent prioritaires dès V1. Recherche non close, aucune validation de visite.

## Socle cartographique V1 — 2026-12-07

| ID | Version | Travail | Critère de sortie | État |
|---|---|---|---|---|
| CS-016 | V1 | Atlas MapLibre de toute la commune : limite officielle, masque, 3 fonds vérifiés, repli | carte utilisable hors ligne, tests e2e | **livré** |
| CS-017 | V1 | ChronoMap : cartes anciennes (Cassini, état-major, 1950, orthophotos 1950–2022), relief LiDAR, cadastre, OHM, opacité, comparaison rideau/fondu, catalogue `/cartes` | couches testées sur Champigneulles, métadonnées visibles | **livré** |
| CS-018 | V1 | Frise 11 périodes, année, plage, « Aujourd'hui », suggestions de cartes par époque | e2e desktop/mobile | **livré** |
| CS-019 | V1 | Fiches historiques : variantes, dates, sources, certitude, précision, ancrage actuel, photos datées, liens externes | e2e | **livré** |
| CS-020 | V1 | Administration privée : édition, dessin, statuts, validation, historique, médias, import/export JSON/GeoJSON | tests sécurité + e2e | **livré** |
| CS-021 | V1 | Docker non root, healthcheck, guide Coolify | image construite et lancée localement | **livré**, en production depuis le 2026-12-08 |
| CS-022 | V1.1 | Contrôle visuel des tuiles réelles dans un navigateur connecté | captures avec tuiles IGN | fait le 2026-12-08 en production (Plan IGN + état-major) ; reste à parcourir chaque couche |
| CS-023 | V1.1 | Contrôler visuellement le filtre de dates OpenHistoricalMap (propriétés vérifiées) et la licence Cassini BnF | contrôle documenté | ouvert |
| CS-024 | V1.1 | Saisie guidée (formulaires) des dates, variantes et comparaisons sans passer par le JSON avancé | ergonomie admin | ouvert |
| CS-025 | V2 | Géoréférencer le cadastre napoléonien (10 numérisations AD54 2 Num 162 dans le dépôt) puis H 204, et les intégrer comme couches (tuiles générées localement) | résidus mesurés, points d'appui documentés, droits AD54 vérifiés | ouvert, prioritaire (scans disponibles) |
| CS-026 | V2 | MNT LiDAR HD Bellefontaine (cf. CS-002) et profils | dalles acquises | partiel |
| CS-027 | V2 | Photos contemporaines propres (points de vue des comparaisons), Mapillary/Panoramax | photos datées, droits | ouvert |
| CS-028 | V2 | Comptes multiples / rôles de relecture, sauvegarde automatique du volume | besoin confirmé | différé |
| CS-029 | V5 | Placement 3D des reconstitutions (GLB) à partir des métadonnées déjà prévues | décision explicite | non engagé |

## Checkpoint Archives oubliées — 08/12/2026
[Consolidation critique et rapport Gemini](histoire/RECHERCHE_ARCHIVES_OUBLIEES_2026-12-08.md) : opération Bellefontaine prioritaire, extension documentaire du musée communal sans élargir le périmètre ni modifier l'application. CS-003/004 : H203/H204, Lepage 1879, Geindre, fouilles 2013/rapport 2015, bail 1391, MGH/Calixte 1123, G1029, Bautier, Beaupré, Moreau. CS-002/025/026/027 : ancrage présent-passé, photos datées, Naudin/cadastre et MNT Bellefontaine. CS-010 : futurs dossiers Talinthe, Fourasse, Sarrazin, Mérovingiens, Champigneulles 1130, Bellefontaine 1391, bataille 1407 ; collection virtuelle d'objets documentés. Critères : source vérifiée, phase et emprise justifiées, droits, distinction hypothèses, revue humaine. Pas de 3D imposée ni de publication de données non validées. Le diplôme prétendu de 1116 est un faux selon MGH, 1156 reste X, 1320 reste documenté dans la portée de R13. Travaux de recherche ouverts.

## Lieux connus et histoires — 08/12/2026
[Enrichissement des lieux](histoire/RECHERCHE_LIEUX_2026-12-08.md) : 36 lieux (34 publics), dont 14 nouveaux (monuments, parc, moulin, canal, Bellefontaine, industries disparues). Liste des lieux avec recherche et thèmes, fiches avec « Le saviez-vous ? » et « À découvrir aussi », repères cliquables sur les petits bâtiments (D-21), rafraîchissement du corpus initial sur volume persistant (D-22). À faire : localiser papeterie, forges et faïencerie par géoréférencement du plan de 1888.


## Checkpoint 2026-12-10 — espace d’exploration modulable
CS-006/CS-008 : implémentation de six panneaux, modes, redimensionnement et ancrage desktop, tiroirs compacts et préférences locales. En revue ; recette complète, captures et validation avant fusion restent ouvertes. Voir [WORKSPACE.md](WORKSPACE.md).


## Checkpoint accueil éditorial — 2026-12-10
- CS-006 : composition de l'accueil communal revue, photographie issue du corpus public (hors IA), limite communale conservée, compteurs calculés et navigation chronologique directe. CSS dédiée à l'accueil, sans dépendance supplémentaire.
- Validation restante : typecheck, lint, build et captures à 390, 768, 1280 et 1920 px ; vérifier navigation clavier, chargement/absence de corpus et liens vers carte, période et lieu. Pas d'exécution locale revendiquée (accès Git au conteneur indisponible).
- Revue visuelle avant fusion et déploiement.

## Lot de restitutions complémentaire — 12/12/2026

Seize images et leurs variantes WebP sont inventoriées dans `resources/reconstitutions/lot-complementaire-2026-12-12/`. Les notices et rattachements sont préparés en statut à vérifier, sans nouvelle géométrie ni publication automatique. Revue humaine, droits, origine et compléments sur plusieurs scènes restent ouverts avant diffusion. Les URL des notices nécessitent un téléversement via l’administration avant activation.

La visionneuse des restitutions dans les fiches propose agrandissement, zoom, navigation et fermeture clavier ; seuls les médias publiés par le filtre du corpus peuvent y apparaître. Typecheck, lint, tests unitaires et build réussis le 12/12/2026. La recette Playwright n’a pas démarré sous Windows : le serveur de test utilise `rm`, indisponible dans cet environnement.

## Publication du lot complémentaire — 12/12/2026

Neo a validé les 16 restitutions et confirmé les droits de diffusion. Médias et notices sont publiés avec avertissement IA, hypothèses et sources ; vues liées aux lieux existants, sans nouvelle géométrie ni appariement photographique. Les WebP sont livrés avec le site ; le corpus initial ajoute le lot aux volumes édités sans remplacer leurs données existantes. Les dates de navigation du Néolithique sont une convention générale, non une datation locale.

## Huit illustrations supplémentaires — 12/12/2026

Neo a validé les huit images et confirmé les droits de diffusion. Elles sont associées aux lieux existants et à leurs périodes, avec limites explicites ; la villa romaine est une évocation communale sans attribution au Sarrazin, la vue vers 940 n’atteste aucun village, les étangs et intérieurs ne créent aucun emplacement historique. Originaux et empreintes dans `resources/reconstitutions/lot-huit-2026-12-12/` ; WebP servis par le site. Aucun appariement avec une photographie actuelle n’est établi.

## Refonte v3 « Atlas documentaire » — 12/12/2026

Accueil « porte du temps », carte plein écran, 11 chapitres d'époque, index et dossiers muséaux des lieux, archives (cartes, documents, sources, méthode), recherche globale, design system centralisé. Restitutions : les 24 images des lots complémentaire et « huit » (publiées sur main) et les deux concepts Bellefontaine 1350 et Fourasse (D-24) sont servies en WebP 640/1280/plein. Typecheck, lint, 55 tests unitaires, 56 tests Playwright dont contrôle axe-core WCAG AA réussis le 12/12/2026 dans le conteneur. Rapport, mesures et limites : [REFONTE_V3.md](REFONTE_V3.md). Suites : recette visuelle en production (photos Wikimedia, fonds IGN), lot `revue-2026-12-12`, performance de la carte sur mobile, test avec des visiteurs.



## Correctif carte 2D — 13/12/2026

CS-016/CS-008 : repli raster SVG sur les fonds et couches raster du catalogue existant, avec déplacement, zoom, limite communale et lieux publics. Aucun service ni dépendance ajoutés. Si les fonds ne répondent pas, secours OSM puis géométries locales ; relief 3D, données non raster et comparaison désactivés dans ce mode. Repli également après 12 s sans initialisation MapLibre ou perte du contexte WebGL. Tests de non-régression sans WebGL ajoutés ; validation navigateur réelle et déploiement restent requis.


## Correctif du conteneur MapLibre — 13/12/2026

CS-016/CS-008 : la capture de production montre les outils et 38 lieux, mais aucune carte ni commande native. Conflit de cascade CSS identifié : le module MapLibre chargé à la demande peut injecter `.maplibregl-map { position: relative }` après la règle de plein écran. Le conteneur, dont les enfants sont positionnés en absolu, a alors une hauteur nulle. Reproduction isolée dans Chromium : 1600 × 0 px avant, 1600 × 895 px après. Les sélecteurs des deux conteneurs (carte principale et comparaison) sont désormais plus spécifiques et imposent 100 % de largeur/hauteur. Test Playwright ajouté pour la navigation depuis l'accueil, la cascade tardive et la comparaison sur desktop/mobile. Aucun changement de données ou de fournisseur. Build complet et contrôle du site de production non exécutés dans cet environnement.

## Visionneuse de la charte de Gauzelin — 13/12/2026

Nouvelle fiche Archives → Documents → Charte de Gauzelin, accessible aussi depuis le dossier communal. Lecture, zoom, repère calibré sur le WebP fourni et onglets. Pas de service ajouté. Référentiel corrigé (938) avec R34/R35 et CH-14. Diffusion confirmée par Neo le 13/12/2026 : photographie WebP authentique 773 × 2020 dans `public/media/archives/charte-gauzelin-938.webp`, référencée dans le corpus ; SHA-256 `97557a77f5ff2df7a1b97eff767aff9cf37dbd6ce1cb058902d86ced763ebe89`. Crédit ÖNB/Vanderputten conservé, pas de licence ouverte revendiquée. Build, tests et déploiement restent à vérifier.

## Fonds de la maison forestière de Bellefontaine — 13/12/2026

Intégré dans `data/seed/curation.json` depuis le kit préparé : 11 médias (8 photographies de la galerie ASP, 2 vues de l’obélisque issues du fonds transmis, 1 dessin Morius de 1868 classé document), 32 variantes WebP dans `public/media/phototheque/`, 7 sources, 5 notices, 5 jalons, 4 fiches enrichies (maison, pisciculture, obélisque, vallon), une comparaison documentaire IA/photo réelle sans curseur, deux dossiers dans `docs/histoire/bellefontaine-fonds-2026-12-13/`. Divergence pisciculture 1902/1903 conservée ; dessin Morius non identifié avec certitude au monument de Bellefontaine. Correctifs : comparaison documentaire affichant les deux images, photo sans date libellée « date inconnue », couverture de l’obélisque sur une photographie plutôt que sur le dessin. Production : fusion additive D-27. Cause de l’EPERM du 13/12 : 26 WebP de la photothèque écrits par un compte de bac à sable avec une ACL protégée (SYSTEM, Administrateurs, droits du propriétaire) ; droits hérités rétablis par `takeown /A` et `icacls /reset`, contenu identique aux objets Git. À faire : relire les textes en production si l’administration les a modifiés, confirmer sur le terrain l’emplacement du monument.

## Lecture pédagogique du musée — 13/12/2026

Relecture des fiches de lieux, périodes, archives, carte, visionneuses et 36 légendes. Les champs absents ne produisent plus de messages administratifs ; le récit prime et les précisions secondaires sont repliées. Les crédits et les marques d'incertitude utiles restent visibles. Règle permanente dans AGENTS.md ; anciennes légendes conservées dans [RELECTURE_LEGENDES.md](RELECTURE_LEGENDES.md). Tests Playwright complétés ; validation réelle et déploiement à contrôler. Migration ciblée des 36 légendes : remplacement uniquement si la valeur actuelle correspond exactement à l'ancienne légende ; les corrections administratives sont préservées. Les autres textes édités dans un volume administré ne sont pas écrasés.

## Frise enrichie — 2026-12-13

47 jalons supplémentaires et 9 références structurées ; migration additive du corpus existant, test de non-régression et [registre de l'intégration](histoire/FRISE_INTEGRATION_2026-12-13.md). Recette npm et vérification de production à effectuer avant validation du lot.

## Consolidation générale — 23/12/2026

- Sécurité : empreintes d'administration mal formées refusées ; photographies retirées sorties de `public/` ; un fichier absent répond 404 au lieu de la page d'accueil.
- Données : graine régénérée depuis la curation, mentions internes retirées des notices publiques, événements de plusieurs siècles classés dans l'époque qui recouvre le mieux leurs dates (Ve–VIIe siècles à Bellefontaine, XIIIe–XIVe siècles à Noirval, disparition de Saint-Barthélemy). Aucune date ni aucun niveau de preuve modifié.
- Interface : Zod retiré du chargement public, titres de page et focus clavier à chaque navigation, page « introuvable », documents dans la recherche, image de remplacement dans la visionneuse.
- Restent ouverts : accord de diffusion des cartes des Naudin (CHR), calage du cadastre et du plan de 1820 (#62), usage du dossier `frontend/`, qui n'est pas déployé, passage à TypeScript 7 et `@eslint/js` 10.


## Campagne documentaire du 28 décembre 2026

[Registre et recette](histoire/campagne-28/README.md). Trois dalles du vallon et premier profil acquis. CS-002 et CS-026 restent ouverts pour la couverture amont et la mosaïque. Comparaison documentaire de la maison forestière, douze médias authentiques, deux lieux sans géométrie. Priorités suivantes, H204 et Roussel, statuts de la brasserie et dossiers du Génie. Campagne réunie avec celle de la PR 76 avant fusion dans `main`.

## Campagne archives ducales et Résistance — 28/12/2026

37 jalons, 10 personnes et 12 récits ajoutés, corrections sur le moulin de 1184, Voltaire, la Malpierre et la gare. Détail, contradictions et fonds à demander : [journal de la campagne](histoire/CAMPAGNE_2026-12-28.md). Restent ouverts : lecture des PDF de HAL et des cartes postales Limédia, demandes aux archives, géoréférencement.
