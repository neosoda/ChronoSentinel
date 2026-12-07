# ChronoSentinel — règles des agents

Projet patrimonial exclusivement consacré à Champigneulles, de la Préhistoire à nos jours. Premier parcours : Saint-Barthélemy vers 1350, vallon de Bellefontaine. Signature : Explorez les lieux. Traversez les siècles.

## Identité et hiérarchie éditoriale
Champigneulles est le sujet principal, de la Préhistoire à nos jours. L'accueil, la navigation, la carte générale, les époques et les archives restent communaux ; Saint-Barthélemy est seulement la première visite disponible. Ne pas réduire le portail au premier hameau, ni généraliser son iconographie à toutes les périodes. Chaque lieu a son dossier, ses preuves et sa visite. Les périodes non couvertes sont présentées comme dossiers de recherche ou futures visites, sans simuler leur disponibilité.

## Priorité absolue
Musée illustré et visite interactive 2D (V1–V2), réalisables en vibe coding. Le rendu doit être photoréaliste, moderne et soigné. Ne pas commencer par une scène 3D, des cubes, des assets Blender, un moteur WebGL d'exploration ou une infrastructure complexe. V3 (360°/audio) et V4 (avant/après) sont des extensions ; V5 3D reste facultative, soumise à un prototype convaincant et à une décision explicite. MapLibre peut utiliser WebGL pour la carte, avec alternative accessible.

## Avant toute contribution
Lire docs/CAHIER_DES_CHARGES.md, docs/EXPERIENCE_VISITEUR.md, docs/DIRECTION_ARTISTIQUE.md, docs/ARCHITECTURE.md, docs/RECETTE.md, docs/ROADMAP.md et la bible du lieu.
- Réutiliser les données, sources et composants existants ; aucune duplication inutile.
- Distinguer attesté, plausible et inconnu ; associer sources, dates, crédits, droits et incertitudes. Ne jamais présenter les images IA comme preuves.
- Respecter relief, orientation, distances et proportions ; la dalle IGN disponible couvre uniquement la Fourasse. Ne pas inventer d'emplacement précis ni publier de localisation archéologique sensible.
- Générer les illustrations hors runtime avec des outils IA adaptés ; conserver références, prompts, versions, décisions et validation humaine. Maintenir une continuité spatiale entre vues, sans prétendre qu'un plan de travail est archéologiquement attesté.
- Utiliser les skills et agents disponibles pour recherche, design, code, tests et contrôle visuel. Boucle : analyser → rechercher → planifier → exécuter → tester → corriger → valider → documenter. Trois tentatives par blocage, puis isoler et avancer. Ne pas prétendre avoir testé ce qui ne l'a pas été.
- Réaliser une tranche verticale illustrée avant d'élargir le catalogue. Revue humaine bloquante pour publication d'une restitution.
- Tests locaux ou runner autorisé uniquement ; pas de quotas Actions par défaut. Pas de déploiement public sans autorisation. Pas de dépendance payante obligatoire ni d'API IA au runtime.
- Mettre à jour documentation, preuves, hypothèses et roadmap à chaque checkpoint.

## Référentiel historique actif
Lire [le bilan de recherche](docs/histoire/RECHERCHE_2026-12-07.md) et les dossiers de `docs/histoire/` avant toute modification de contenu. `docs/recherche/` conserve le corpus initial non actualisé. Utiliser les identifiants de sources et les niveaux A/B/C/D/E/X, en respectant la portée de chaque preuve. H204 non visualisé, MNT Bellefontaine absent, rempart Fourasse non précisément daté ; ne pas publier de localisation historique fine non validée. Ne pas transformer les cinq étangs en fait de 1350. La recherche reste ouverte.
