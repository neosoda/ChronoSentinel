<p align="center">
  <img src="assets/branding/chronosentinel.webp" alt="ChronoSentinel — Explorez les lieux. Traversez les siècles." width="100%">
</p>

<p align="center"><strong>Musée numérique consacré à l’histoire de Champigneulles.</strong><br>
De la Préhistoire à nos jours : cartes anciennes, documents d’archives, photographies et restitutions historiques.</p>

## Une ville, plusieurs siècles

ChronoSentinel est exclusivement consacré à Champigneulles (Meurthe-et-Moselle). Le site est accessible depuis un navigateur. Les visites reposent sur des images et des cartes ; elles ne nécessitent pas de modélisation 3D manuelle.

L’atlas, la chronologie et les archives couvrent l’ensemble de la commune.

Premier parcours historique : **Saint-Barthélemy, vers 1350**, dans le vallon de Bellefontaine. Cette date est un cadre de restitution ; l'emplacement précis et l'architecture des bâtiments restent à établir.

| Période | Lieux et thèmes envisagés |
|---|---|
| Préhistoire et âge du Fer | Les Pestiférés (Paléolithique, Néolithique, Bronze) et enceinte de la Fourasse |
| Antiquité | Villa gallo-romaine Au Sarrazin |
| Moyen Âge | Saint-Barthélemy, Saint-Epvre, atelier de Noirval-Bonnefontaine |
| Époque moderne | Châteaux, transformations du vallon |
| XIXe–XXIe siècles | Brasserie, canal, chemin de fer, évolution urbaine |

## Du présent vers le passé

Les dossiers situent les lieux historiques dans Champigneulles aujourd'hui, lorsque les sources le permettent : carte aérienne contemporaine, repères actuels, photographie réelle datée et restitution historique au même point de vue lorsque possible, avec comparateur avant/après et frise. Si le cadrage ou l'emplacement reste incertain, montrer les vues séparément et expliquer les limites. [Principe fondateur et méthode](docs/PRESENT_PASSE.md).

## Feuille de route

| Version | Expérience |
|---|---|
| V1 | Musée illustré, carte contemporaine, chronologie, notices et comparateur passé/présent |
| V2 | Visite de scène en scène, flèches, mini-carte et points d'intérêt |
| V3 | Panoramas 360° et audio facultatifs, après prototype |
| V4 | Évolution multi-époques et comparaisons enrichies |
| V5 | Exploration 3D facultative, uniquement si faisable sans travail manuel disproportionné |

V1 et V2 sont autonomes et constituent le premier produit complet. Aucune dépendance à Blender, Three.js ou à un service IA au runtime. Pile : React 19, TypeScript, Vite, MapLibre GL, Fastify (administration), Zod, données JSON/GeoJSON versionnées, Docker/Coolify.

## Rigueur historique

ChronoSentinel est une initiative patrimoniale indépendante et amateur, à vocation pédagogique, non un inventaire archéologique officiel. Des erreurs et approximations peuvent subsister malgré les recherches. Les visiteurs peuvent consulter la méthode et les sources et proposer des corrections via les issues GitHub ou les coordonnées de l’éditeur.

Les restitutions IA publiées portent un filigrane incrusté dans chacune de leurs variantes web (640, 1280 et pleine définition), généré automatiquement au build Docker par `scripts/restitutions-web.py`. Les originaux et les archives authentiques ne sont jamais modifiés. Pour régénérer les variantes en local : `python3 -I scripts/restitutions-web.py` (Pillow récent et police DejaVu Sans recommandés). Autocontrôle : `python3 -I scripts/restitutions-web.py --self-test`. Les nouvelles restitutions IA passent par le catalogue validé, pas par publication directe d’un téléversement administrateur. Les entrées IA hors catalogue sont exclues de l’API publique, sans effacement des données persistantes.

Distinguer **attesté**, **hypothèse plausible**, **inconnu**. Une image générée par IA ne constitue jamais une preuve. Les coordonnées approximatives ne sont pas des relevés archéologiques. Vérifier droits et crédits avant diffusion. La dalle LiDAR disponible couvre la Fourasse, pas Bellefontaine.

## Documentation

- [Vision et cahier des charges](docs/CAHIER_DES_CHARGES.md)
- [Parcours visiteur et conception UX](docs/EXPERIENCE_VISITEUR.md)
- [Références visuelles approuvées et prototype](docs/design/README.md)
- [Direction artistique](docs/DIRECTION_ARTISTIQUE.md) · [Bible de Saint-Barthélemy](docs/illustrations/BIBLE_SAINT_BARTHELEMY.md)
- [Architecture](docs/ARCHITECTURE.md) · [Modèle de données](docs/MODELE_DONNEES.md) · [Décisions techniques](docs/DECISIONS.md) · [Cartographie et catalogue des couches](docs/CARTOGRAPHIE.md)
- [Administration](docs/ADMINISTRATION.md) · [Déploiement Docker/Coolify](docs/DEPLOIEMENT.md)
- [Recherche ciblée : actes 1130/1156, Pestiférés, Noirval](docs/histoire/RECHERCHE_CIBLEE_2026-12-07.md) · [Première passe](docs/histoire/RECHERCHE_2026-12-07.md) · [Chronologie](docs/histoire/CHAMPIGNEULLES.md) · [Sources](docs/histoire/SOURCES.md)
- [Saint-Barthélemy](docs/histoire/SAINT_BARTHELEMY.md) · [Actes médiévaux](docs/histoire/ACTES_MEDIEVAUX.md) · [Fourasse](docs/histoire/FOURASSE.md) · [Pestiférés](docs/histoire/PESTIFERES.md) · [Au Sarrazin](docs/histoire/AU_SARRAZIN.md) · [Noirval](docs/histoire/NOIRVAL_BONNEFONTAINE.md)
- [Skill recherche historique](.agents/skills/recherche-historique/SKILL.md) · [Outils de recherche historique, IA et API](docs/histoire/OUTILS_RECHERCHE.md)
- [Corpus initial et sources](resources/README.md) · [Illustrations](docs/illustrations/README.md)
- [Roadmap](docs/ROADMAP.md) · [Recette](docs/RECETTE.md) · [Exploitation](docs/OPERATIONS.md)

## Atlas historique interactif (V1)

La carte interactive de la commune propose : limite officielle, fonds IGN actuels, cartes de Cassini et d'état-major, carte de 1950, photographies aériennes de 1950 à 2022, ombrage LiDAR HD, relief 3D, cadastre et lieux-dits, OpenHistoricalMap. Frise de 11 périodes (ou une année, ou une plage), fiches sourcées avec statut attesté / plausible / hypothétique / inconnu et précision de localisation, ancrage actuel (photos réelles datées, liens Géoportail, Remonter le temps, Street View), comparaison avant/après en rideau ou fondu. Depuis la refonte v3 « Atlas documentaire » : accueil illustré (`/`), carte plein écran (`/explorer`), dossiers par époque (`/epoques`), index et dossiers des lieux (`/lieux`), archives et méthode (`/archives`), recherche globale (`/` ou `Ctrl+K`) et administration privée (`/admin`). Voir [REFONTE_V3.md](docs/REFONTE_V3.md) et [DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md).

<p align="center"><img src="docs/captures/v1/desktop-00-accueil.png" alt="Capture de l'accueil : restitution du Néolithique en plein cadre, signalée comme hypothèse (mode hors ligne de l'environnement de test)" width="80%"></p>

### Démarrer

```bash
npm ci
npm run seed                # construit data/seed/corpus.json et le valide
export ADMIN_PASSWORD_HASH="$(npm run -s hash-password -- 'une longue phrase de passe')"
COOKIE_SECURE=false npm run dev    # client http://localhost:5173, API :8080
```

Production : `npm run build && npm start`, ou Docker (`docker compose up -d`). Voir [Déploiement](docs/DEPLOIEMENT.md) et [Administration](docs/ADMINISTRATION.md).

### Vérifier

`npm run typecheck && npm run lint && npm run validate:data && npm test && npm run build && npm run test:e2e` — résultats dans la [recette](docs/RECETTE.md).

## Application muséale modulaire (`frontend/`)

Une seconde application statique se trouve dans [`frontend/`](frontend/) : accueil illustré, atlas avec frise, chronologie, fiches de lieux, visite illustrée de Saint-Barthélemy vers 1350, comparateur passé/présent documentaire, galerie, histoires, archives et recherche (voir [docs/APPLICATION.md](docs/APPLICATION.md)). Sa carte passe par une interface d'intégration unique (`frontend/src/features/map/MapViewport.tsx`) : le moteur MapLibre de l'application racine (`src/map/atlasMap.ts`, classe `AtlasMap`) peut s'y enregistrer via `frontend/src/features/map/engines/registry.ts` sans modifier les pages. L'image de production reste celle du Dockerfile racine ; une image statique alternative est fournie (`frontend/Dockerfile`).

**État : socle cartographique V1 réalisé et testé localement** (derniers résultats dans la [recette](docs/RECETTE.md)). En ligne sur https://chrono.techsentinel.fr depuis le 2026-12-08 (déploiement Coolify automatique depuis `main`, autorisé par Neo). L'administration reste désactivée tant que `ADMIN_PASSWORD_HASH` n'est pas défini. Les restitutions IA publiées sont signalées ; les nouvelles illustrations restent soumises à validation (voir AGENTS.md, décision D-24). Recherche historique ouverte (H 204, MNT Bellefontaine, Lepage, Geindre).

<p align="center"><em>Explorez les lieux. Traversez les siècles.</em></p>
