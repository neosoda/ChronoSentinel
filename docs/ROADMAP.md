# Feuille de route — illustration d'abord

| ID | Version | Travail | Critère de sortie | État |
|---|---|---|---|---|
| CS-001 | Préparation | Vision, règles, dossier et pivot illustré | documentation cohérente | documenté |
| CS-002 | V1 | MNT Bellefontaine, coordonnées/datum | inventaire, mosaïque et contrôles | ouvert |
| CS-003 | V1 | H203/H204, Lepage, Geindre, S05/S07 | originaux ou blocages, registre actualisé | ouvert |
| CS-004 | V1 | Bible, analogues, plan de travail | hypothèses sourcées, revue humaine | ouvert |
| CS-005 | V1 | Trio maître illustré puis collection | cohérence des vues, droits, revue | ouvert |
| CS-006 | V1 | UX portail communal/carte générale/chronologie/dossiers | Champigneulles au premier plan ; lieux et périodes extensibles, maquettes puis build local | ouvert |
| CS-007 | V2 | Visite plein écran et POI | graphe de scènes, ≥5 POI, mini-carte ou schéma, recette | ouvert |
| CS-008 | V1/V2 | Accessibilité, performance, sécurité, Docker | rapports de recette à chaque version | ouvert |
| CS-009 | V1/V2 | Déploiement autorisé | healthcheck, rollback, domaine vérifiés | ouvert |
| CS-010 | Après MVP | Autres lieux de Champigneulles | bible, dossier et recette par lieu | en attente |
| CS-011 | V3 | Panorama 360° et audio | prototype continu, mobile, transcription, budget acceptable | différé |
| CS-012 | V4 | Passé/présent et évolution | vues appariables, dates/limites visibles | différé |
| CS-013 | V5 | Exploration 3D facultative | prototype photoréaliste, coût et faisabilité validés, décision explicite | non engagé |

CS-002 à 004 peuvent avancer en parallèle avec maquettes UX. Les prototypes conjecturaux ne sont pas des restitutions géoréférencées. V1 et V2 constituent un produit complet sans V3–V5. Pas de 3D ni production massive avant validation de la première collection. À chaque checkpoint : commit, preuves, captures, décisions et prochain ticket. Trois tentatives par blocage, isoler puis avancer ; arrêt lorsque critères démontrés ou blocage externe documenté. Aucun résultat applicatif n'est revendiqué à cette phase.

## Checkpoint design 2026-12-06
Direction des trois maquettes approuvée. Un prototype autonome est livré séparément sous forme de ZIP ; import des médias et du code encore nécessaire. Voir [références, recette et limites](design/README.md). CS-004 à CS-008 restent ouverts : bible, angles distincts, carte réelle, implémentation React et recette complète non validés.

## Recentrage éditorial — 2026-12-06
Champigneulles devient le titre principal de l'accueil ; Saint-Barthélemy est un chapitre du musée. Prototype HTML révisé livré en ZIP séparé : sept périodes, catalogue général, carte contemporaine externe, archives communales et première visite. Les tests de navigation desktop/mobile sont passés ; l'atlas MapLibre et le produit React restent à réaliser. Import des médias et du code dans Git encore nécessaire.

## Checkpoint recherche historique — 2026-12-07
[Rapport consolidé](histoire/RECHERCHE_2026-12-07.md), dossiers et données structurées intégrés. CS-003 avance mais reste ouvert : obtenir H204, H203, Lepage 1879, B7615/B7622/B7646/B7651, B11980/B11800 et rapports de fouille. CS-002 reste ouvert (MNT Bellefontaine non acquis). CS-004/005 : intégrer les corrections hydrologiques et chronologiques, documenter analogues et incertitudes ; revue humaine obligatoire. Deux passes sans découverte majeure non atteintes. Pas de validation de visite ni de changement de pile technique.
