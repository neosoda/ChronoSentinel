# ChronoSentinel — règles des agents

Projet patrimonial exclusivement consacré à Champigneulles, de la Préhistoire à nos jours. Premier parcours : Saint-Barthélemy vers 1350, vallon de Bellefontaine. Signature : Explorez les lieux. Traversez les siècles.

## Identité et hiérarchie éditoriale
Champigneulles est le sujet principal, de la Préhistoire à nos jours. L'accueil, la navigation, la carte générale, les époques et les archives restent communaux ; Saint-Barthélemy est seulement la première visite disponible. Ne pas réduire le portail au premier hameau, ni généraliser son iconographie à toutes les périodes. Chaque lieu a son dossier, ses preuves et sa visite. Les périodes non couvertes sont présentées comme dossiers de recherche ou futures visites, sans simuler leur disponibilité.

## Priorité absolue
Musée illustré et visite interactive 2D (V1–V2), sans dépendance à une chaîne de modélisation 3D. Le rendu doit être photoréaliste, moderne et soigné. Ne pas commencer par une scène 3D, des cubes, des assets Blender, un moteur WebGL d'exploration ou une infrastructure complexe. Le comparateur passé/présent et l'ancrage contemporain sont obligatoires dès V1. V3 (360°/audio) et V4 (évolution multi-époques enrichie) sont des extensions ; V5 3D reste facultative, soumise à un prototype convaincant et à une décision explicite. MapLibre peut utiliser WebGL pour la carte, avec alternative accessible.

## Principe fondateur : du présent vers le passé
Pour toute recherche, fiche ou illustration, chercher systématiquement où se trouve le lieu aujourd'hui, quels repères modernes permettent de le reconnaître et quelle vue réelle peut servir de référence. Commencer par la carte actuelle et les photographies datées, puis restituer le passé depuis le même point de vue si justifié. Ne jamais inventer une photographie contemporaine, une pose caméra ou une correspondance historique. Si l'emplacement reste incertain, afficher une zone et une comparaison documentaire sans curseur trompeur. Appliquer [PRESENT_PASSE.md](docs/PRESENT_PASSE.md).

## Recherche historique : outils à mobiliser
Pour toute recherche historique, archéologique, archivistique, documentaire ou cartographique, charger et appliquer le skill [recherche-historique](.agents/skills/recherche-historique/SKILL.md) et ses références selon le besoin. Cette règle vaut aussi pour les agents qui ne découvrent pas automatiquement les skills.

Consulter [le catalogue des outils de recherche](docs/histoire/OUTILS_RECHERCHE.md) au début de toute recherche historique. Exploiter en priorité les archives locales, publications et API accessibles directement ; tester les IA historiques uniquement lorsque leur accès est effectivement disponible. Documenter les sources originales et les blocages. Ne créer ni infrastructure, ni connecteur, ni service supplémentaire pour ce besoin sans accord explicite de Neo.

## Avant toute contribution
Lire docs/CAHIER_DES_CHARGES.md, docs/EXPERIENCE_VISITEUR.md, docs/DIRECTION_ARTISTIQUE.md, docs/ARCHITECTURE.md, docs/RECETTE.md, docs/ROADMAP.md et la bible du lieu.
- Réutiliser les données, sources et composants existants ; aucune duplication inutile.
- Distinguer attesté, plausible et inconnu ; associer sources, dates, crédits, droits et incertitudes. Ne jamais présenter les images IA comme preuves.
- Respecter relief, orientation, distances et proportions ; la dalle IGN disponible couvre uniquement la Fourasse. Ne pas inventer d'emplacement précis ni publier de localisation archéologique sensible.
- Générer les illustrations hors runtime avec des outils IA adaptés ; conserver références, prompts, versions, décisions et validation humaine. Maintenir une continuité spatiale entre vues, sans prétendre qu'un plan de travail est archéologiquement attesté.
- Utiliser les skills et agents disponibles pour recherche, design, code, tests et contrôle visuel. Boucle : analyser → rechercher → planifier → exécuter → tester → corriger → valider → documenter. Trois tentatives par blocage, puis isoler et avancer. Ne pas prétendre avoir testé ce qui ne l'a pas été.
- Terminer et tester un parcours illustré de bout en bout avant d'élargir le catalogue. Revue humaine bloquante pour publication d'une restitution.
- Tests locaux ou runner autorisé uniquement ; pas de quotas Actions par défaut. Pas de déploiement public sans autorisation. Pas de dépendance payante obligatoire ni d'API IA au runtime.
- Mettre à jour documentation, preuves, hypothèses et roadmap à chaque étape validée.

## Rédaction et interface
- Appliquer obligatoirement la [charte éditoriale](docs/CHARTE_EDITORIALE.md) et le [skill de relecture](.agents/skills/relecture-editoriale/SKILL.md) à tout texte public, changement d'interface ou contenu éditorial. Les règles historiques et de publication restent prioritaires.
- Employer un français naturel et précis, adapté au public d'un musée local. Nommer les actions et les rubriques selon leur fonction ; éviter les métaphores d'interface, le jargon de conception et les promesses invérifiables.
- Éviter le remplissage, les slogans secondaires, les anglicismes gratuits, les répétitions et les oppositions artificielles. Conserver la signature officielle, les termes historiques et techniques exacts, les citations et les nuances de preuve.
- Réviser les textes de l'interface et les données éditoriales à la source. Vérifier les libellés accessibles, les tests qui les utilisent et le corpus généré. Ne jamais modifier une affirmation historique pour la rendre plus séduisante.

### Écriture pour les visiteurs : règle permanente
- Écrire comme un guide de musée qui s'adresse à une personne curieuse : expliquer d'abord ce que le visiteur voit, ce qui s'est passé et pourquoi c'est intéressant. Employer un français vivant, simple et précis ; définir brièvement les mots historiques peu courants au moment où ils apparaissent.
- Distinguer trois niveaux : récit et légendes (lecture principale), approfondissement sur demande (sources, débats, méthode), registre éditorial interne (droits, provenance, contrôles techniques, limitations de la recherche, notes de travail). Les textes d'audit, les références internes, les conditions techniques de publication et les états de traitement ne sont pas des légendes de musée.
- Ne pas afficher un paragraphe pour signaler chaque élément manquant (photo absente, source non numérisée, champ vide). Masquer les sections sans contenu utile ; si une information manque et change le sens historique, le dire naturellement, une seule fois.
- Garder visibles les mentions de reconstitution IA, les crédits et attributions légalement nécessaires, les dates incertaines et les hypothèses qui changent l'interprétation. Ne jamais transformer une hypothèse en fait, ni masquer une contradiction importante. Garder les références et données de preuve intactes. Les détails de méthode et les précisions secondaires peuvent être repliés ou consultables dans Archives et méthode.
- Relire toute nouvelle page du point de vue d'un visiteur sans formation historique. Éliminer les avertissements répétés, le jargon de recherche et les phrases défensives (« pas une preuve », « aucune licence supplémentaire revendiquée », « aucune photographie datée et libre de droits... »). Employer des formulations positives et pédagogiques sans promesse ni affirmation nouvelle. Vérifier les écrans publics, les données éditoriales et les tests à chaque contribution.

## Référentiel historique actif
Lire aussi [Archives oubliées, consolidation critique du 08/12](docs/histoire/RECHERCHE_ARCHIVES_OUBLIEES_2026-12-08.md). Le rapport Gemini est une source de pistes, pas un référentiel validé. MGH DH V †295 classe le diplôme prétendu de 1116 comme faux ; pont et pêcherie sont mentionnés, non démontrés à cette date. Conserver les arbitrages 1156 et 1320. Bail 1391 : ne pas projeter la technologie hydraulique en 1350. Opération Bellefontaine et collection virtuelle d'objets en dossiers de recherche, sans publication automatique.
Lire [seconde passe ciblée](docs/histoire/RECHERCHE_CIBLEE_2026-12-07.md), [première passe](docs/histoire/RECHERCHE_2026-12-07.md) et les dossiers actifs. Utiliser les identifiants et niveaux A–X, préserver contradictions ; 1130 attesté dans édition, 1156 faux de 1580 selon Bautier (ne pas utiliser comme preuve), H204 non visualisé, MNT Bellefontaine absent, rempart Fourasse non daté précisément, cinq étangs en 1350 non prouvés. Ne pas présenter de localisation archéologique fine non validée. Corpus initial `docs/recherche/` historique. Recherche ouverte.

## Application (socle cartographique V1)
Code : `shared/` (schéma Zod et logique), `server/` (Fastify), `src/` (React, MapLibre), `data/` (géométries vérifiées, corpus), `scripts/`, `tests/`. Lire [ARCHITECTURE.md](docs/ARCHITECTURE.md), [MODELE_DONNEES.md](docs/MODELE_DONNEES.md), [DECISIONS.md](docs/DECISIONS.md).
- Commandes : `npm ci`, `npm run seed`, `npm run validate:data`, `npm run typecheck`, `npm run lint`, `npm test`, `npm run build`, `npm run test:e2e`, `npm run dev`.
- Toute donnée éditoriale passe par `data/seed/curation.json` (puis `npm run seed`) ou par l'administration ; jamais de coordonnée, date, photo ni référence inventée. Géométries uniquement depuis une source citée (OSM, cadastre, BD TOPO, notice officielle) ou dessinées dans l'admin avec méthode et sources.
- Le public ne reçoit que `toPublicCorpus` : ne jamais exposer `privateNotes`, notes de recherche, brouillons ou géométries masquées. Toute nouvelle référence entre entités doit être filtrée et testée.
- Publication uniquement depuis « Validé » ; restitutions et médias IA restent « À vérifier » jusqu'à revue humaine. Exception validée par Neo le 12/12/2026 : les 26 restitutions de la liste fermée de `tests/unit/logic.test.ts` (D-24), toujours affichées avec la mention IA. Toute autre image IA passe par une nouvelle revue avant d'entrer dans cette liste.
- Nouvelle couche cartographique : tester une tuile sur Champigneulles, renseigner crédit, licence, dates, précision, couverture et vérification dans `scripts/layers.ts`, ajouter l'origine à la CSP (`server/app.ts`). Pas de téléchargement massif, pas de données Google.
- Interface publique (refonte v3) : pages dans `src/pages/`, composants dans `src/ui/`, jetons dans `src/styles/tokens.css` ; ne pas écrire de couleur ou de taille en dur, suivre [DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md). Toute image IA affichée porte `AiNotice`. Restitutions web : `python3 -I scripts/restitutions-web.py` (variantes 640/1280/plein dans `public/media/`, filigrane incrusté « Restitution historique · Générée par IA », automatiquement exécuté au build Docker). Aucun filigrane sur les archives authentiques. Tout nouvel original IA destiné à publication doit être référencé dans le pipeline et inclus dans le contexte Docker. La publication administrative et l’import de médias IA hors catalogue validé sont refusés ; les entrées historiques hors catalogue restent administrables mais sont exclues de l’API publique. La méthode publique rappelle le statut amateur du projet et ses limites.
- Livre de l'accueil (`src/ui/livre/`, D-29) : ses pages viennent du corpus (`planches.ts`), ne pas y écrire de texte historique. Textures et image fixe se régénèrent avec `scripts/livre/` ; voir [assets/README.md](src/ui/livre/assets/README.md).
- Captures Playwright dans `docs/captures/v1/` ; les tests externes sont hors ligne dans le conteneur de développement. `npm run test:e2e` inclut un contrôle axe-core (WCAG A/AA) : aucune violation grave ou critique tolérée.

<!-- local-first:start -->
## Mode Local First (sur demande uniquement)
Si l'opérateur demande explicitement « Local First » ou « Local First complet », lire [LOCAL-FIRST.md](LOCAL-FIRST.md) et appliquer ce mode de validation sans déroger aux règles de sécurité et aux gates du projet. Sinon, conserver le fonctionnement habituel.
<!-- local-first:end -->
