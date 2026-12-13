# Refonte v3 — « Atlas documentaire » (12/12/2026)

Refonte intégrale de l'expérience publique de ChronoSentinel : architecture de l'information, parcours, accueil, carte, voyage dans le temps, dossiers de lieux, archives, design system, responsive, accessibilité et performance. L'administration, le modèle de données, l'API, le moteur cartographique (`src/map/`) et le déploiement Docker/Coolify sont conservés.

Captures avant/après : `docs/captures/v1/` (générées par les tests) et `docs/design/v3/` (planche des directions). Design system : [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md).

## 1. Constat de départ

Observé sur `main` (600869f) en desktop 1440×900 et Pixel 7 :

- **Accueil** sans image forte : une photographie de la brasserie dans un cadre, des chiffres, une grille de 11 périodes. Rien ne fait sentir le passage du temps.
- **Carte** (`/explorer`) présentée comme un espace de travail modulable : sélecteur « Disposition », six panneaux à ancrer ou redimensionner (carte, récit, navigation, frise, images, archives). Puissant pour un chercheur, intimidant pour un visiteur ; le récit d'un lieu est enfermé dans un panneau étroit.
- **Fiches** lisibles mais sans hiérarchie muséale : pas de couverture, sources et récits empilés en cartes à bord doré.
- **Cartes anciennes** : catalogue en grille de cartes, sans lien avec les époques.
- **Mesures** : décalage de mise en page (CLS) de 0,49 sur l'accueil desktop ; MapLibre (230 ko compressés) préchargé sur toutes les pages.
- **Restitutions IA** : images transmises par Neo ; pendant la refonte, main a publié les lots complémentaire (16) et « huit » (8) en WebP pleine taille ; les concepts Bellefontaine 1350 et Fourasse restaient « À vérifier ».

## 2. Directions artistiques explorées

Planche : [`docs/design/v3/directions.html`](design/v3/directions.html) (rendu `directions.png`).

| Direction | Idée | Retenu | Écarté |
|---|---|---|---|
| A. Musée contemporain | Ivoire et pierre, grande serif éditoriale, beaucoup d'air, cartels | Lisibilité des dossiers, cartels, hiérarchie de lecture | Trop froid pour l'accueil et la carte |
| B. Cartothèque | Papier calque, filets, carroyage, typographie technique | Registre des cartes, rigueur des légendes | Risque de « faux ancien », densité |
| C. Immersion documentaire | Plein cadre photographique, fond charbon, texte sur image | Accueil, carte, visionneuse, couvertures | Fatigue en lecture longue |

**Synthèse retenue : « Atlas documentaire ».** Le sombre (C) pour les seuils et la carte, le clair (A) pour lire, un seul accent cuivre, le vert forêt et la patine réservés aux niveaux de preuve. Newsreader (taille optique) remplace Fraunces, jugée trop décorative ; Instrument Sans reste pour l'interface.

## 3. Architecture de l'information

| Route | Rôle | Remplace |
|---|---|---|
| `/` | Accueil illustré : restitutions en plein cadre qui défilent d'une époque à l'autre, puis quatre rubriques (lieux remarquables, hier et aujourd'hui, les âges, ce qui a disparu) et la méthode | accueil éditorial |
| `/explorer` | Carte plein écran ; dock Lieux / Cartes anciennes / Comparer ; frise flottante ; fiche courte du lieu | espace à panneaux |
| `/epoques`, `/epoques/:id` | 11 chapitres : ce qui existait, événements, ce qui change, restitutions, cartes de l'époque, lacunes documentaires | frise seule |
| `/lieux`, `/lieux/:id` | Index filtrable (thème, disparus, tri, recherche, URL partageable) et dossier muséal complet | fiche dans un panneau |
| `/archives/(cartes, documents, sources, methode)` | Registre des cartes, documents, sources, niveaux de preuve et politique IA | `/cartes` |
| `/admin` | Inchangé | — |

Les anciens liens restent valides : `/?lieu=…` et `/atlas` mènent à `/explorer`, `/cartes` à `/archives/cartes`. L'époque choisie suit le visiteur d'une perspective à l'autre (session). La recherche globale (`/` ou `Ctrl+K`, bouton loupe sur mobile) couvre lieux, époques, événements et personnages. Sur mobile, une barre de navigation inférieure donne accès aux cinq rubriques.

## 4. Parcours

Personas de travail (hypothèses de conception, pas d'étude utilisateur menée) :

1. **Habitante curieuse, sur téléphone** : « ce lieu près de chez moi, il était comment ? » Accueil → « Lieux remarquables » → dossier (2 actions), ou loupe → nom du lieu → dossier.
2. **Promeneur sur place** : carte → « Lieux » (liste accessible) → fiche courte → « Ouvrir le dossier » → « Voir sur la carte » pour revenir.
3. **Enseignant** : « Voyager dans le temps » → chapitre « XIXe siècle » → événements, lieux, cartes de l'époque → « La carte à cette époque » (carte filtrée et couche d'état-major proposée).
4. **Passionné d'histoire locale** : dossier → « Ce que disent les sources » (niveaux A–X) → « Archives et sources » → registre des sources et méthode.

Chaque parcours est couvert par un test de bout en bout (`tests/e2e/site.spec.ts`), dont « premier dossier atteint en deux actions au plus ».

## 5. Décisions de conception

- **Suppression de l'espace à panneaux.** Une carte plein écran avec un tiroir unique et une fiche courte ; le récit complet vit dans le dossier, page à part entière, liée dans les deux sens. Une seule instance MapLibre, jamais recréée.
- **Dossier muséal.** Couverture (restitution si elle existe, sinon archive, sinon photographie actuelle), puis : Aujourd'hui (repères pour retrouver le lieu, photographies datées) → Autrefois (archives, restitutions signalées, hypothèses dépliables) → Passé et présent (comparaison alignée vers la carte, ou documentaire sans curseur) → Récit → Le saviez-vous → Chronologie (dates rejetées barrées) → Ce que disent les sources → Personnages → Dates et localisation → Archives et sources → Lieux associés. Plan de situation hors ligne et sommaire collant sur grand écran ; sur téléphone, le texte passe avant le plan.
- **Restitutions IA publiées** sur décision de Neo (carte de décision du 12/12 : « Publier la sélection via la PR »). Les deux concepts Bellefontaine 1350 et Fourasse rejoignent les 24 images publiées sur main ; les 26 images sont déclinées en WebP 640/1280/plein (`scripts/restitutions-web.py`, 13 Mo au total, plein format recompressé), servies depuis `/media/` avec un cache d'une semaine, et toujours accompagnées de la mention « Restitution IA · hypothèse, pas une preuve », y compris en vignette et en visionneuse. Crédits et droits : ceux validés sur main (« Diffusion autorisée par le porteur du projet »). Une liste fermée dans les tests empêche toute autre image IA d'être publiée sans revue. Les cinq images du lot `resources/reconstitutions/revue-2026-12-12/` ne sont pas intégrées.
- **Pas de moteur 3D.** Conformément à AGENTS.md (V5 facultative, décision explicite requise), la seule 3D est l'inclinaison du relief MapLibre, présentée comme telle.
- **Fonctions indisponibles affichées honnêtement** : fonds cartographiques injoignables → « rendu hors ligne » ; image injoignable → cadre neutre « Image momentanément indisponible » ; époque peu documentée → « dossier de recherche ouvert », sans contenu inventé.
- **Défilement de l'accueil** : 7 s par image, pause au survol et au focus, bouton Pause (WCAG 2.2.2), désactivé si `prefers-reduced-motion`.

## 6. Rapport de validation

Environnement : conteneur de développement, Chromium Playwright, build de production (`node dist/server/index.mjs`). Les tuiles IGN/OSM et Wikimedia sont bloquées par le réseau du conteneur : la carte s'affiche en rendu hors ligne et les photographies Wikimedia en cadre neutre sur les captures. En production ces ressources se chargent normalement (non vérifié depuis ce conteneur pour cette version).

| Contrôle | Résultat |
|---|---|
| `npm run typecheck`, `npm run lint` | OK |
| `npm run validate:data` | 40 lieux (38 publics), 0 remarque |
| `npm test` (Vitest) | 55/55 (après intégration de main) |
| `npm run test:e2e` (Playwright, desktop 1440×900 + Pixel 7) | 56 réussis, 2 ignorés (spécifiques à un profil). Dans le conteneur, navigateur préinstallé passé par `PW_CHROMIUM_PATH` (version différente de `@playwright/test`) |
| Accessibilité automatique (axe-core 4.14 via `@axe-core/playwright`, règles WCAG 2.0/2.1/2.2 A et AA, 9 pages × 2 profils) | 0 violation grave ou critique |
| Débordement horizontal | 0 sur 57 pages (toutes les époques et tous les lieux) × 360, 768, 1024 px ; 0 sur les pages principales à 1000, 1440, 2560 et 3840 px |
| Image Docker (Dockerfile racine) | Construite et démarrée : `/api/health` 200, restitutions servies, 26 médias IA dans l'API publique |
| Erreurs JavaScript | 0 `pageerror` sur l'ensemble des parcours capturés |
| Contenu historique | Corpus de main inchangé hormis la publication des deux concepts Bellefontaine 1350 et Fourasse (et de leurs notices de restitution) ; mêmes sources, dates rejetées toujours affichées comme telles, API publique toujours filtrée (test dédié) |

Défauts trouvés et corrigés pendant les deux passes de critique visuelle : dossier qui élargissait la page sur mobile (libellés de comparaison et sources sans retour à la ligne), titres illisibles sur image chargée, onglets « Hier et aujourd'hui » repliés sur deux lignes, navigation sur deux lignes à 1000 px, frise masquée sous le tiroir, couches mal alignées, règle d'époques ne montrant pas l'époque courante sur mobile, date répétée dans le titre des événements, vignettes IA sans mention dans « Lieux associés » et les listes d'époque, bouton de recherche sans nom accessible sur mobile, contrastes insuffisants (patine, compteurs, dates de la frise), cibles trop petites (références), `aria-controls` vers un tiroir absent.

### Performance et Core Web Vitals

**Protocole** (`perf.cjs`, hors dépôt, reproductible) : build de production servi en local ; profil mobile 412×915 DPR 2,625 avec réseau « 4G lente » (1,6 Mb/s, 150 ms de latence) et processeur ralenti ×4 ; profil bureau 1440×900 sans bridage ; cache vide ; médiane de 3 passages. LCP et CLS par `PerformanceObserver` ; INP approché par la plus longue durée d'événement après un clic sur le premier bouton visible. Rendu GPU logiciel (SwiftShader) : les durées d'interaction sont pessimistes. Ce n'est pas une mesure terrain (aucune donnée d'utilisateurs réels).

| Page (mobile, 4G lente) | LCP avant | LCP après | CLS avant | CLS après | Transfert après |
|---|---|---|---|---|---|
| Accueil `/` | 2,34 s | 2,40 s | 0,15 | 0 | 496 ko |
| Carte `/explorer` | 4,22 s | 3,64 s | 0,02 | 0,003 | 1 056 ko |
| Lieu (avant : fiche dans la carte ; après : dossier `/lieux/chateau-de-bas`) | 3,31 s | 2,29 s | 0,03 | 0 | 449 ko |
| Chapitre `/epoques/xixe` | — | 3,41 s | — | 0,002 | 866 ko |
| Index `/lieux` | — | 1,52 s | — | 0,001 | 501 ko |

Bureau : LCP 0,13–0,62 s, CLS ≤ 0,02 partout (avant : CLS 0,49 sur l'accueil). INP approché : 64–88 ms sur bureau ; 384–392 ms en mobile bridé (avant : 448–456 ms dans les mêmes conditions).

Optimisations : MapLibre et sa feuille de style chargés seulement sur la carte ; corpus et limite communale préchargés en parallèle du code (`index.html`) ; pied de page masqué pendant le chargement (CLS) ; image d'accueil suivante demandée après l'affichage de la première ; variante 640 px pour les images plein cadre sur téléphone (sous un voile sombre) ; italique Newsreader allégée (64 ko au lieu de 147 ko) ; images servies en WebP avec `srcset`.

Objectifs : LCP ≤ 2,5 s atteint pour l'accueil, le dossier et l'index ; **non atteint** pour la carte (3,6 s, canvas WebGL en rendu logiciel bridé) et le chapitre d'époque (3,4 s, image de couverture en concurrence avec les vignettes). CLS ≤ 0,1 atteint partout. INP ≤ 200 ms : atteint sur bureau ; à confirmer sur appareil réel, le profil bridé logiciel dépassant la cible avant comme après.

## 7. Grille d'évaluation (10 critères)

Notes argumentées par l'équipe de conception, sans test utilisateur : ce sont des auto-évaluations, à confronter à des visiteurs réels.

| # | Critère | Note | Justification |
|---|---|---|---|
| 1 | Clarté de l'architecture et des parcours | 9 | Cinq rubriques stables, un dossier par lieu, premier dossier en 2 actions (testé), anciens liens redirigés. |
| 2 | Qualité visuelle et identité | 9 | Direction unique et cohérente, plein cadre maîtrisé, aucune convention « IA » (dégradés violets, cartes empilées). Les photos Wikimedia n'ont pu être vues dans le conteneur. |
| 3 | Immersion et sensation du temps | 9 | Porte du temps, chapitres d'époque, diptyques hier/aujourd'hui, comparaison alignée sur la carte. Pas de 3D immersive, par choix documenté. |
| 4 | Rigueur et transparence historiques | 10 | Niveaux de preuve codés par forme, dates rejetées visibles, lacunes documentaires, IA toujours signalée, sources à un clic. |
| 5 | Carte et outils | 9 | Carte plein écran, liste accessible, frise, couches suggérées par époque, comparaison. La carte reste au-dessus de la cible LCP mobile. |
| 6 | Accessibilité | 9 | axe-core sans violation grave, clavier complet, lien d'évitement, pause du défilement, mouvement réduit, cibles ≥ 24 px. Lecteur d'écran non testé manuellement. |
| 7 | Responsive (téléphone → 4K) | 9 | 0 débordement sur 57 pages × 3 largeurs, barre d'onglets, mise à l'échelle 4K. Tablette paysage vue seulement à 1000–1024 px. |
| 8 | Performance | 8 | CLS résolu, chargement de MapLibre à la demande, LCP ≤ 2,5 s sur 3 pages types sur 5 en 4G lente ; carte et chapitre au-dessus. |
| 9 | Maintenabilité (design system, code) | 9 | Jetons centralisés, composants partagés, pages découpées, 16 fichiers obsolètes supprimés, tests réécrits. |
| 10 | Honnêteté fonctionnelle | 10 | Aucune fonction simulée : rendu hors ligne, image indisponible, dossiers de recherche ouverts, 3D décrite comme relief. |

## 8. Limites et suites

- **Production** : si l'administration de production a déjà enregistré des modifications (`history.jsonl` non vide, D-22), le corpus du volume `/data` est conservé ; main y ajoute automatiquement les lots complémentaire et « huit » (`server/store.ts`), mais pas les deux concepts Bellefontaine 1350 et Fourasse, qui resteraient alors « À vérifier » et seraient à publier depuis l'administration. À vérifier après déploiement.
- Photographies Wikimedia et fonds IGN/OSM non visibles depuis le conteneur : la recette visuelle de ces contenus reste à faire en production.
- Lot `revue-2026-12-12` (5 images, dont « Au Sarrazin ») non intégré ; concept Fourasse en basse définition (784 px).
- Application `frontend/` (branche historique) non modifiée ; elle n'est pas servie par le Dockerfile racine.
- Pas de test utilisateur ni de mesure terrain des Core Web Vitals ; lecteur d'écran non testé manuellement.
- Performance de la carte sur mobile modeste et du chapitre d'époque : pistes, précharger l'image de couverture côté serveur et limiter les vignettes chargées d'emblée.
