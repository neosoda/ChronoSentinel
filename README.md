<p align="center">
  <img src="assets/branding/chronosentinel.webp" alt="ChronoSentinel — Explorez les lieux. Traversez les siècles." width="100%">
</p>

<p align="center"><strong>Champigneulles à travers les siècles. Le musée numérique immersif de toute la commune.</strong><br>
De la Préhistoire à nos jours, redécouvrir les paysages et lieux disparus grâce à des reconstitutions illustrées photoréalistes, des cartes et des visites interactives.</p>

## Une ville, plusieurs siècles

ChronoSentinel est exclusivement consacré à Champigneulles (Meurthe-et-Moselle). L'ambition : un documentaire historique interactif, accessible dans un navigateur, plutôt qu'un jeu vidéo. Le projet est conçu pour être réalisable en vibe coding, sans expertise manuelle en modélisation 3D.

Le portail, l'atlas, la chronologie et les archives présentent l'ensemble de Champigneulles. Chaque lieu est un chapitre du musée, et non son sujet exclusif.

Premier voyage : **Saint-Barthélemy, vers 1350**, dans le vallon de Bellefontaine. Cette date est un cadre de restitution ; l'emplacement précis et l'architecture des bâtiments restent à établir.

| Période | Lieux et thèmes envisagés |
|---|---|
| Préhistoire et âge du Fer | Les Pestiférés (Paléolithique, Néolithique, Bronze) et enceinte de la Fourasse |
| Antiquité | Villa gallo-romaine Au Sarrazin |
| Moyen Âge | Saint-Barthélemy, Saint-Epvre, atelier de Noirval-Bonnefontaine |
| Époque moderne | Châteaux, transformations du vallon |
| XIXe–XXIe siècles | Brasserie, canal, chemin de fer, évolution urbaine |

## Feuille de route

| Version | Expérience |
|---|---|
| V1 | Musée illustré, carte contemporaine, chronologie et notices |
| V2 | Visite de scène en scène, flèches, mini-carte et points d'intérêt |
| V3 | Panoramas 360° et audio facultatifs, après prototype |
| V4 | Comparaisons passé/présent et évolution des lieux |
| V5 | Exploration 3D facultative, uniquement si faisable sans travail manuel disproportionné |

V1 et V2 sont autonomes et constituent le premier produit complet. Aucune dépendance à Blender, Three.js ou à un service IA au runtime. React, TypeScript, Vite, MapLibre, données versionnées et Docker/Coolify forment la pile initiale proposée.

## Rigueur historique

Distinguer **attesté**, **hypothèse plausible**, **inconnu**. Une image générée par IA ne constitue jamais une preuve. Les coordonnées approximatives ne sont pas des relevés archéologiques. Vérifier droits et crédits avant diffusion. La dalle LiDAR disponible couvre la Fourasse, pas Bellefontaine.

## Documentation

- [Vision et cahier des charges](docs/CAHIER_DES_CHARGES.md)
- [Parcours visiteur et conception UX](docs/EXPERIENCE_VISITEUR.md)
- [Références visuelles approuvées et prototype](docs/design/README.md)
- [Direction artistique](docs/DIRECTION_ARTISTIQUE.md) · [Bible de Saint-Barthélemy](docs/illustrations/BIBLE_SAINT_BARTHELEMY.md)
- [Architecture](docs/ARCHITECTURE.md) · [Cartographie](docs/CARTOGRAPHIE.md)
- [Recherche approfondie : bilan et données](docs/histoire/RECHERCHE_2026-12-07.md) · [Chronologie](docs/histoire/CHAMPIGNEULLES.md) · [Registre des preuves](docs/histoire/SOURCES.md)
- [Saint-Barthélemy](docs/histoire/SAINT_BARTHELEMY.md) · [Fourasse](docs/histoire/FOURASSE.md) · [Pestiférés](docs/histoire/PESTIFERES.md) · [Au Sarrazin](docs/histoire/AU_SARRAZIN.md) · [Noirval-Bonnefontaine](docs/histoire/NOIRVAL_BONNEFONTAINE.md)
- [Corpus initial et sources](resources/README.md) · [Illustrations](docs/illustrations/README.md)
- [Roadmap](docs/ROADMAP.md) · [Recette](docs/RECETTE.md) · [Exploitation](docs/OPERATIONS.md)

**État : préparation et recherche.** Le corpus comprend déjà des illustrations conceptuelles et une dalle LiDAR de la Fourasse importées dans Git ; leur vérification de droits et la validation historique restent à faire. Aucune application opérationnelle ni visite validée. Site cible : https://chrono.techsentinel.fr (déploiement non vérifié).

<p align="center"><em>Explorez les lieux. Traversez les siècles.</em></p>
