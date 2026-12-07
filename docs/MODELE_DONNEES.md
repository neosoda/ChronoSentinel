# Modèle de données

Source de vérité : [`shared/schema.ts`](../shared/schema.ts) (Zod). Un corpus JSON unique (`format: "chronosentinel-corpus"`) contient toutes les entités. Géométries en GeoJSON WGS84 (lon, lat) ; Lambert-93 (EPSG:2154) pour les calculs métriques.

## Champs communs

`id` stable (minuscules, chiffres, tirets), `status` éditorial, `createdAt`, `updatedAt`, `privateNotes` (jamais diffusées).

| Statut | Sens | Public |
|---|---|---|
| `brouillon` | saisie en cours | non |
| `recherche` | recherche en cours | non |
| `a_verifier` | à vérifier (revue humaine) | non |
| `valide` | validé, prêt à publier | non |
| `publie` | publié | **oui** |

Règle serveur : `publie` n'est accessible que depuis `valide` (ou `publie`).

## Deux axes d'incertitude distincts

- **Historicité** (`certainty`) : `atteste`, `plausible`, `hypothetique`, `inconnu`, `rejete`. Correspondance avec l'échelle A–X du registre : A→attesté, B→plausible, C/D→hypothétique, E→inconnu, X→rejeté.
- **Localisation** (`location.precision`) : `exacte`, `batiment`, `approximative`, `zone`, `commune`, `inconnue`, avec `location.certainty`, `location.method` et ses sources.
- **Diffusion** (`sensitivity`) : `public`, `generalise` (le public voit `publicGeometry`, par exemple l'emprise d'un lieu-dit cadastral), `masque` (aucune géométrie publique).

## Entités

| Collection | Contenu principal |
|---|---|
| `places` | Lieux : nom, variantes datées et sourcées, catégorie, résumé, histoire, dates (intervalles), historicité, géométrie (point, ligne, polygone, multi), localisation, diffusion, **ancrage actuel** (`present` : description, repères, date d'observation, sources), comparaisons passé/présent, liens vers toutes les autres entités. |
| `events` | Événements datés (`date` = intervalle + libellé + certitude), type (`evenement`, `jalon`, `protection`, `document`, `jalon_rejete`). |
| `people` | Personnages, rôles, dates, lieux. |
| `periods` | Les 11 périodes de la frise (bornes de navigation conventionnelles). |
| `stories` | Récits, anecdotes, témoignages, hypothèses, notes de recherche publiables. |
| `sources` | Registre des sources (`legacyId` = identifiant historique R01, S11, A02…, `superseded` pour une source contredite). |
| `claims` | Affirmations du registre de preuves (niveau A–X, limites, sources, lieux). |
| `documents` | Archives et PDF : détenteur, cote, disponibilité (`en_ligne`, `a_obtenir`, `consulte`, `inaccessible`), droits. |
| `media` | Photos contemporaines et anciennes, cartes postales, illustrations : date réelle ou vide (jamais inventée), auteur, licence, point de vue, `aiGenerated`. |
| `reconstructions` | Restitutions : hypothèses, médias, préparation 3D (modèle GLB/glTF, placement, altitude, orientation, dimensions, échelle, emprise). |
| `mapLayers` | Catalogue cartographique : groupe, type (`raster`, `raster-dem`, `vector-ohm`, `geojson`), tuiles, zooms, fournisseur, crédit, licence, date, intervalle d'années, précision, couverture, vérification. |
| `researchNotes` | Notes et dossiers de recherche **privés** (jamais exportés au public). |
| `relationships` | Relations typées entre deux entités (`lie_a`, `situe_dans`, `remplace`, `contemporain_de`, `mentionne`, `participe_a`, `illustre`). |

## Comparaisons passé/présent

`mode` : `aligned` (rideau autorisé, entre deux couches géoréférencées), `side-by-side`, `documentary` (pas de superposition, par exemple une illustration IA face à la vue actuelle). Chaque comparaison porte une justification et ses limites.

## Contrôles d'intégrité (`checkIntegrity`)

Identifiants uniques ; toute référence doit exister ; comparaisons alignées justifiées ; un média `reconstitution_ia` doit être `aiGenerated` ; une image IA ne peut pas être une photo contemporaine ; avertissements pour lieu publié sans source, géométrie à précision « inconnue », lieu généralisé sans géométrie publique. Le serveur refuse toute écriture qui produirait une erreur.

## Import / export

- Export complet (admin) : JSON du corpus, GeoJSON des lieux (propriétés aplaties, CRS84, compatible QGIS).
- Export public : `/api/atlas` et `/api/atlas/places.geojson`.
- Import : corpus JSON (fusion par identifiant ou remplacement) ou FeatureCollection GeoJSON (mise à jour de géométrie si l'identifiant existe, sinon création en brouillon). Toujours simulé puis validé avant écriture.

## Construction du corpus initial

`npm run seed` fusionne `data/seed/curation.json`, le registre historique (`docs/histoire/donnees/*.json`, `docs/histoire/SOURCES.md`), les géométries vérifiées (`data/geo`) et le catalogue `scripts/layers.ts`, puis valide le résultat. Références géométriques : `commune`, `vallon`, `osm:<id>`, `ld:<NOM cadastral>`, `vc:<zone BD TOPO>`, `point:lon,lat` (coordonnée citée), `legacy:<repère>` et `multi:a|b`.
