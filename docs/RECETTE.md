# Critères de recette — cibles, non résultats

## Visuel et historique
Trio aérien/chemin/cœur cohérent, revue de la bible, proportions, relief et orientation, mêmes éléments entre vues, lumière et saison compatibles, aucune anomalie IA flagrante, anachronisme non signalé ou localisation trompeuse. Validation humaine bloquante pour publication. Légendes, alt, sources, statut et droits pour chaque illustration ; assertions factuelles reliées aux preuves. MNT adéquat et métadonnées si restitution géoréférencée revendiquée ; conversion numérique aller-retour <1 m et points indépendants, non assimilés à une précision historique.

## Fonctionnel V1–V2
Le titre principal, la carte, la chronologie et les archives concernent Champigneulles dans son ensemble. Vérifier la distinction entre dossier de recherche et visite disponible, l'accès au premier chapitre et le retour au portail général. Les sept périodes doivent être présentes sans inventer des visites, des dates ou des points géographiques.
npm ci, lint, typecheck, unit, build et Docker reproductibles. Validation des schémas, ID, assets, sources, liens et coordonnées. E2E Playwright desktop/mobile : accueil → carte/frise → lieu → dossier ; V2 : visite → scène suivante/retour → POI → carte → retour, lien direct et navigation navigateur. Au moins 5 POI documentés en V2. Pas de lien mort, d'erreur console critique, ni de faux curseur géographique. Captures réelles desktop/mobile comparées aux maquettes choisies ; pas de confusion entre image conceptuelle et capture du site.

## Comparaison passé/présent (V1)
Chaque lieu publié indique son repère moderne ou sa zone d'incertitude, ses sources cartographiques et le statut de la photographie actuelle. Pour chaque paire, vérifier date, provenance, droits, orientation, cadrage, points d'appui et limites ; aucune image IA présentée comme photo actuelle. Curseur uniquement si appariement visuel démontré ; sinon côte à côte ou état documentaire. Tester la bascule Aujourd'hui/époque, clavier, tactile, légendes persistantes, lien carte et état sans photo ; aucune coordonnée de village inventée. Le pilote Bellefontaine doit être reconnaissable par des repères réels et ne doit pas confondre la maison forestière avec la chapelle.

## Performance
Cibles initiales à mesurer : LCP ≤2,5 s sur profil mobile simulé documenté ; CLS ≤0,1 ; page initiale ≤3 Mo transférés hors tuiles externes, images responsives et lazy loading ; scène suivante préchargée de manière bornée. Mesurer navigateur, résolution, profil réseau, cache et poids. Ajuster sur preuves sans sacrifier la qualité ; pas de seuil FPS d'un moteur 3D au MVP.

## Accessibilité et sécurité
390/768/1440 px, clavier/focus, contrastes AA, mouvement réduit, alt, accès aux contenus sans hotspots ni carte, erreurs réseau, audio opt-in si présent. Aucun secret, traceur, service payant critique ou contenu externe non autorisé. Tester CSP, dépendances, healthcheck, rollback, non-root.

V3 : panorama continu testé aux raccords/pôles, alternative 2D, audio muet initialement, transcription et droits. V4 : extension multi-époques, dates et limites visibles, pas de fausse correspondance. V5 : recette spécifique uniquement après décision explicite. Rapport avec commandes, versions, résultats observés et captures. Aucun test applicatif exécuté à cette phase documentaire.

## Recette du socle cartographique V1 — 2026-12-07 (résultats observés)

Environnement : conteneur Linux, Node 26 LTS, Chromium Playwright 1.63 (rendu WebGL logiciel SwiftShader). Les services de tuiles externes sont **bloqués** dans cet environnement : les tests vérifient donc le repli hors ligne ; l'affichage des tuiles IGN réelles reste à contrôler visuellement (CS-022).

| Contrôle | Commande | Résultat |
|---|---|---|
| Types | `npm run typecheck` | OK |
| Lint | `npm run lint` | OK |
| Données | `npm run seed` puis `npm run validate:data` | 22 lieux (20 publics), 24 événements, 55 sources, 29 affirmations, 18 médias, 22 couches, 0 erreur, 0 avertissement |
| Unitaires et sécurité | `npm test` | 31/31 : schéma, filtrage public, masquage, intégrité, scrypt, cookie HttpOnly/SameSite, 401 sans session, anti-CSRF, limitation des connexions, publication bloquée sans validation, références orphelines refusées, téléversement filtré, import simulé |
| Bout en bout | `npm run build && npm run test:e2e` | 17/17 (1 test admin ignoré sur mobile par choix) : carte, frise, recherche, fiche, 1156 rejeté, suggestions de cartes, liste accessible, comparaison, catalogue, API publique, parcours admin complet |
| Dépendances | `npm audit` | 0 vulnérabilité |
| Docker | `docker build` puis `docker run` | image construite, serveur non root, `/api/health` 200, `/admin` 200, API admin 401 sans session |

Captures desktop (1440×900) et mobile (Pixel 7) : [`docs/captures/v1/`](captures/v1/). Elles montrent le mode hors ligne (fond papier) faute d'accès aux tuiles depuis l'environnement de test.

### Contrôle en production — 2026-12-08
Après fusion (PR 4 et 5), sur https://chrono.techsentinel.fr : `/api/health` répond `{"ok":true}`, en-tête CSP présent, administration désactivée (aucune empreinte définie). Dans un navigateur connecté, les tuiles Plan IGN et état-major se chargent (HTTP 200), aucune bascule de secours, masque communal et 22 objets de lieux rendus. Défaut constaté puis corrigé (PR 5) : entre 861 et 1280 px, la fiche réduisait la carte à environ 140 px ; elle se superpose désormais à la carte (largeur de carte mesurée : 604 px à 904 px de fenêtre).



## Recette espace modulable — 2026-12-10 (cibles, non résultats)
Voir [WORKSPACE.md](WORKSPACE.md) et les suites unitaires/E2E dédiées. Matrice de six dimensions, interactions clavier/pointeur/tactile, persistance, comparaison, scroll et caméra. Captures avant/après et revue visuelle obligatoires. Aucun résultat de lint/build/E2E n'est revendiqué à ce checkpoint.

## Refonte v3 — 12/12/2026

Rapport complet dans [REFONTE_V3.md § 6](REFONTE_V3.md#6-rapport-de-validation) : typecheck, lint, `validate:data`, 55 tests unitaires, 56 tests Playwright (desktop + Pixel 7) dont 18 contrôles axe-core WCAG A/AA sans violation grave, 0 débordement horizontal sur 57 pages × 3 largeurs, mesures LCP/CLS/INP avant/après avec protocole. Les suites `tests/e2e/atlas.spec.ts` et `workspace.spec.ts` sont remplacées par `site.spec.ts` et `a11y.spec.ts`.

## Consolidation générale — 23/12/2026

Conteneur Linux, Node 22 (la CI utilise Node 26), Chromium préinstallé, services cartographiques et Wikimedia bloqués.

| Contrôle | Résultat |
|---|---|
| `npm run typecheck`, `npm run lint`, `npm run build` | OK |
| `npm run validate:data` | 40 lieux (38 publics), 0 remarque |
| `npm run audit:iconographie` | 404 images, 0 orpheline |
| `npm test` | 97/97 |
| `npm run test:e2e` | 76 tests : 74 réussis, 2 ignorés sur mobile par choix ; axe-core WCAG A/AA inclus |
| `npm audit` (racine et `frontend/`) | 0 vulnérabilité |
| JavaScript initial compressé | 125 ko avant, 86 ko après |

À contrôler dans un navigateur connecté : tuiles IGN et photographies Wikimedia.

## Navigation des galeries par époque

Chaque restitution, couverture comprise, ouvre la visionneuse sur son propre identifiant et conserve l’époque courante. Les dossiers de lieux restent accessibles par un lien distinct ; une scène générique de la commune ne redirige plus vers la fiche générale. Contrôler les 30 images de Préhistoire (dont 29 du lot Paléolithique supérieur), les premières et dernières restitutions des autres époques, les commandes précédente/suivante et Échap avec `npx playwright test tests/e2e/galeries.spec.ts`. Exécuté le 23/12/2026 : tous les parcours réussis en desktop et en mobile, sans violation axe grave.
