<p align="center">
  <img src="assets/branding/chronosentinel.webp" alt="ChronoSentinel — Explorez les lieux. Traversez les siècles." width="100%">
</p>

<p align="center"><strong>Le musée numérique immersif de Champigneulles.</strong><br>
De la Préhistoire à nos jours, redécouvrir les paysages, les lieux disparus et la vie quotidienne à travers des reconstitutions 3D documentées.</p>

<p align="center">
  <a href="docs/recherche/SAINT-BARTHELEMY.md">Premier voyage : Saint-Barthélemy</a> ·
  <a href="docs/recherche/SOURCES.md">Sources historiques</a> ·
  <a href="docs/cartographie/README.md">Cartographie</a>
</p>

## Une ville, plusieurs siècles

ChronoSentinel est un projet patrimonial exclusivement consacré à Champigneulles (Meurthe-et-Moselle). Son ambition est de rendre l'histoire locale accessible depuis un navigateur, en combinant recherche historique, terrain réel et exploration immersive.

### Premier voyage : Saint-Barthélemy, vers 1350

Le vallon de Bellefontaine accueille le premier scénario de recherche : redonner une présence au hameau disparu de Saint-Barthélemy. La date de 1350 constitue un cadre de restitution, non une photographie certaine du passé. L'emplacement précis des bâtiments et leur architecture restent à établir.

| Période | Lieux et thèmes envisagés |
| --- | --- |
| Préhistoire et âge du Fer | Occupations anciennes et enceinte de la Fourasse |
| Antiquité | Villa gallo-romaine Au Sarrazin |
| Moyen Âge | Saint-Barthélemy, Saint-Epvre, habitat rural |
| Époque moderne | Châteaux, transformations du vallon |
| XIXe–XXIe siècles | Brasserie, canal, chemin de fer, évolution urbaine |

## L'expérience envisagée

- Exploration à la première personne et vues aériennes.
- Navigation chronologique et carte contemporaine.
- Terrain géoréférencé à partir des données IGN LiDAR HD.
- Notices historiques, sources consultables et ambiances sonores.
- Reconstitutions optimisées pour le Web et utilisables au clavier.

## Rigueur historique

Chaque élément doit être distingué selon trois statuts : **attesté**, **hypothèse plausible**, **inconnu**. Une illustration générée par IA ne constitue jamais une preuve historique. Les localisations approximatives ne sont pas des relevés archéologiques. Les droits et crédits des documents doivent être vérifiés avant publication.

## Architecture cible

React · TypeScript · Three.js / React Three Fiber · Blender / glTF · MapLibre · IGN · Docker / Coolify.

Il s'agit de la pile envisagée, pas d'une application déjà opérationnelle.

## Explorer le dépôt

| Dossier | Contenu |
| --- | --- |
| [assets/branding](assets/branding/) | Identité graphique |
| [docs/recherche](docs/recherche/) | Dossiers historiques, bibliographie et pistes d'archives |
| [docs/cartographie](docs/cartographie/) | Repères et conventions géographiques |
| [docs/donnees/lidar](docs/donnees/lidar/) | Métadonnées de la dalle IGN disponible |
| [docs/illustrations](docs/illustrations/) | Statut des reconstitutions et règles d'utilisation |

Les fichiers binaires originaux (MNT et illustrations) sont conservés hors Git ; voir le [guide d'import et le manifeste](docs/IMPORT-SOURCES.md). Le [catalogue CSV des sources](docs/recherche/SOURCES.csv) est disponible dans le dépôt. Leur contrôle de diffusion reste à réaliser.

## Feuille de route

- [x] Définir le périmètre et le premier scénario.
- [x] Constituer un premier corpus documentaire et cartographique.
- [ ] Importer les ressources binaires retenues et vérifier les droits.
- [ ] Obtenir les archives originales et le MNT du vallon de Bellefontaine.
- [ ] Géoréférencer les hypothèses, puis créer une première scène 3D.
- [ ] Développer l'exploration Web, tester les performances et l'accessibilité.
- [ ] Déployer et documenter la première visite.

**État : préparation et recherche.** Site cible : https://chrono.techsentinel.fr (déploiement non vérifié).

---

<p align="center"><em>Explorez les lieux. Traversez les siècles.</em></p>

## Spécifications de production (2026-12-06)

**Le produit final doit être photoréaliste : aucune maquette de cubes ou décor low-poly ne constitue un livrable acceptable.**

- [Cahier des charges](docs/CAHIER_DES_CHARGES.md)
- [Direction artistique et portes qualité](docs/DIRECTION_ARTISTIQUE.md)
- [Architecture et pipeline 3D](docs/ARCHITECTURE.md)
- [SIG et géoréférencement](docs/CARTOGRAPHIE.md)
- [Dossiers historiques consolidés et registre des preuves](docs/histoire/SOURCES.md) (les dossiers initiaux restent dans docs/recherche)
- [Saint-Barthélemy : brief de restitution](docs/histoire/SAINT_BARTHELEMY.md)
- [Plan de réalisation](docs/ROADMAP.md) · [Recette](docs/RECETTE.md) · [Exploitation](docs/OPERATIONS.md)
- [Inventaire du corpus et ressources](resources/README.md)

Phase documentaire uniquement : aucune scène finale ni recette applicative exécutée.
