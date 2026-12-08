# Refonte UX/UI — musée unifié

## Checkpoint préparatoire — 2026-12-08

Direction validée par Neo : C (Voyage immersif) pour accueil et visites, B (Atlas vivant) pour Explorer, A (Musée éditorial) pour fiches et Archives. Une application publique, sur le socle racine, sans troisième application ni nouveau backend. Signature : « Explorez les lieux. Traversez les siècles. »

## Constats vérifiés dans main

- `src/App.tsx` distribue seulement l'atlas (route par défaut), `/cartes` et l'administration différée `/admin`.
- `src/atlas/AtlasPage.tsx` utilise le corpus public, MapLibre, sélection, frise, couches, comparaison et état URL. Son effet replaceState écrit actuellement `/` : il doit évoluer avec les routes avant de déplacer l'atlas. Le panneau des couches est ouvert par défaut sur desktop.
- `src/atlas/Header.tsx` fournit recherche de lieux, événements et personnes, avec deux entrées publiques actuellement. `MapCatalogue.tsx` utilise les anciens liens `/?...`.
- `frontend/src/App.tsx` distribue le musée modulaire (accueil, atlas, chronologie, lieu, visite, galerie, histoires, archives, recherche et à propos). Son routeur et son fournisseur de contenu ne sont pas ceux de la racine.
- `src/atlas/useAtlasData.ts` consomme `api.atlas()` et la limite communale locale. L'architecture canonique conserve Fastify, Zod, le corpus filtré par `toPublicCorpus`, les écritures atomiques et le volume /data.
- Aucune PR ouverte au moment du contrôle GitHub. Les droits GitHub permettent push et création de branche.
- Les recettes précédentes dans docs/RECETTE.md sont des résultats antérieurs, pas une recette de cette refonte.

## Décisions d'intégration proposées (à vérifier dans le clone)

1. Route canonique `/` pour l'accueil ; `/explorer` pour MapLibre ; `/lieu/:id`, `/visites`, `/visite/:id/:sceneId?`, `/archives`, `/recherche`. Conserver les liens historiques `/?lieu=...`, `/?fond=...`, `/?periode=...`, `/?annee=...`, `/?de=...&a=...`, `/?couches=...` par redirection/remplacement contrôlé vers Explorer ; maintenir `/atlas`, `/cartes`, `/chronologie`, `/galerie`, `/histoires` et autres routes existantes par compatibilité. Ne pas modifier le contrat /api ni /admin.
2. Partager un seul fournisseur de données publiques à travers les pages. Adapter les vues du musée au corpus racine et non l'inverse. Ne jamais embarquer de corpus complet, notes privées ou médias non publiés dans le bundle public. Inventorier les données exclusives au musée ; les intégrer au modèle éditorial avec états et validation, sans créer de publication implicite.
3. En-tête commun : Accueil, Explorer, Visites, Archives, recherche. Navigation mobile accessible. Charbon #131B17, forêt #1B2821, ivoire #F5EEE0, bronze #E4BB79, calcaire #E8E1D2. Typographie éditoriale pour titres, sans-serif pour commandes. Accueil/visites immersifs, Explorer clair avec carte dominante, dossiers et archives sur fond papier. Le contenu doit rester lisible sans illustration.
4. MapLibre existant : panneau avancé fermé par défaut, ouverture volontaire des lieux/couches/chronologie. Conserver la liste accessible et tous les contrôles de comparaison, relief, fonds, opacité, période, année, intervalle. Sauvegarder la caméra (centre, zoom, bearing, pitch), sélection et couches dans une représentation URL validée ; ne pas écraser le chemin en modifiant la carte. Tester retour navigateur et retour depuis fiches/visites, y compris les anciens liens partagés. Préserver le repli hors ligne et le masque communal.
5. Les fiches, archives et recherche exploitent les lieux, médias, documents, histoires, événements et sources publiés. Le présent est le point d'ancrage : ne pas inventer une photo actuelle, une coordonnée ou un appariement. Les modes documentaire/côte à côte/aligné respectent les métadonnées existantes.
6. Visite illustrée : réutiliser le graphe de scènes et les composants de frontend/ seulement après inventaire et adaptation au filtre public. Aucune visite non approuvée ne doit être présentée comme publiée. Pour Saint-Barthélemy, les illustrations candidates et la localisation non validée restent explicitement en préparation tant que la revue humaine requise par AGENTS.md n'a pas eu lieu. L'approbation UX ne vaut pas validation historique.
7. Supprimer l'application redondante seulement après preuve de parité fonctionnelle, sécurité, liens et données. Ne pas toucher au volume /data ; sauvegarde et restauration testées avant migration éventuelle. Dépendances nouvelles uniquement si justifiées.

## Ordre de réalisation

- P0 : cloner, vérifier Git local, lire les fichiers imposés par AGENTS.md et le skill historique ; capturer la production réelle à 390×844, 768×1024, 1440×900, 1920×1080 ; inventorier les routes, les fonctionnalités, les données et le statut des médias. Importer les références HTML et WebP transmises par Neo comme références de design, pas comme contenu publié.
- P1 : shell commun, design tokens, accueil et routage compatible ; tester navigation, anciens liens, données publiques et absence de fuite.
- P2 : Explorer, panneaux, frise, état de caméra et retour contextuel ; tester les fonds, comparateurs, repli et accessibilité.
- P3 : fiches, archives, recherche et parcours passé/présent ; vérifier toutes les références et la parité avec l'atlas.
- P4 : visites et états de préparation, scènes et POI lorsque publiables ; vérifier clavier, mobile, progression et retour au lieu actuel.
- P5 : tests intégrés, captures et comparaison avec maquettes, WCAG 2.2 AA, build Docker, sécurité, documentation, sauvegarde/rollback. Nettoyage uniquement après preuve de parité. PR puis merge et contrôle Coolify uniquement si toutes les portes qualité sont franchies.

## Recette bloquante

Exécuter sur environnement autorisé : npm ci, npm run seed (en environnement de test uniquement), npm run validate:data, npm run typecheck, npm run lint, npm test, npm run build, npm run test:e2e. Adapter/étendre les tests aux routes et interactions nouvelles. Tester tous les écrans aux quatre tailles, navigation clavier, contrastes, erreurs console, liens, débordements, restauration de caméra, sécurité API/admin, publication et filtrage public, persistance, comparateurs et fonds réels. Capturer le rendu et comparer aux trois directions. En production : healthcheck, smoke tests, vérification des tuiles et rollback si régression critique. Aucun merge si une porte essentielle échoue.

## État réel de ce checkpoint

Branche dédiée créée à partir de main. Lecture à distance de AGENTS.md, README, manifests npm, App.tsx des deux applications, AtlasPage, Header, MapCatalogue, useAtlasData, styles (partiels), schéma, documentation d'architecture, expérience, design, cahier des charges, roadmap, recette et bible du lieu. Références fournies dans le chat consultées. Clonage Git impossible (DNS github.com indisponible dans le conteneur), accès web à la production en erreur, navigateur connecté inaccessible. Le ZIP joint est un corpus patrimonial, pas un clone de l'application. L'inventaire intégral, le contrôle visuel de production et les tests applicatifs restent donc non effectués. Aucune modification du code applicatif, aucune publication de contenu, aucun merge ni déploiement. Reprendre P0 depuis un environnement disposant du clone et du navigateur (par exemple Codex sur NEOSERVER). Ce document est un point de reprise, pas une recette ni une déclaration de livraison.

## Checkpoint 1 — 2026-12-08 (Claude, branche claude/project-thread-fcpo88)

Réalisé sur le socle racine, sans nouvelle dépendance ni changement d'API ou d'administration :

- Accueil `/` (signature, silhouette réelle de la commune, entrée par époque avec le nombre de lieux, lieux à découvrir) ; explorateur `/explorer` ; redirection des anciens liens `/?…` ; alias `/atlas`.
- En-tête commun (Accueil, Explorer la carte, Cartes anciennes), recherche au clavier (flèches, Entrée, Échap), menu repliable sur mobile.
- Explorateur : carte plein écran, barre flottante Lieux / Cartes / Chronologie / Comparer, panneau flottant fermé par défaut (Échap pour fermer, tiroir bas sur mobile), outils carte en icônes sous le zoom, message hors ligne masquable.
- Couches : fonds en trois tuiles, cartes de l'époque choisie en tête, groupes secondaires repliés.
- Frise : périodes toujours visibles, raccourcis Toutes / Aujourd'hui, « Date précise » (année ou intervalle) repliée, frise réductible.
- Comparaison : choix avant/après dans la barre de comparaison (retiré du panneau des couches).

Non fait à ce stade : Visites, Archives et Recherche dédiées (P3–P4), fusion ou suppression de `frontend/`, contrôle visuel en production avec les tuiles réelles (bloquées dans le conteneur).
