/**
 * Catalogue des couches cartographiques (ChronoMap).
 *
 * Chaque couche a été testée le 2026-12-07 par une requête de tuile sur
 * Champigneulles (voir docs/CARTOGRAPHIE.md, « Catalogue vérifié »).
 * Aucune tuile n'est téléchargée en masse ni stockée : le navigateur du
 * visiteur interroge directement les services publics.
 */
const WMTS = (layer: string, format: 'png' | 'jpeg', style = 'normal') =>
  `https://data.geopf.fr/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=${layer}&STYLE=${style}` +
  `&TILEMATRIXSET=PM&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}&FORMAT=image/${format}`;

const IGN = {
  provider: 'IGN — Géoplateforme (data.geopf.fr)',
  attribution: '© IGN — Géoplateforme',
  licence: 'Licence Ouverte Etalab 2.0',
  licenceUrl: 'https://www.etalab.gouv.fr/licence-ouverte-open-licence/',
};
const VERIF = 'Tuile testée sur Champigneulles le 2026-12-07 (réponse image valide).';

export const MAP_LAYERS = [
  // ----------------------------------------------------------------- fonds
  {
    id: 'plan-ign', status: 'publie', title: 'Plan IGN', group: 'fond', kind: 'raster', basemap: true,
    tiles: [WMTS('GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2', 'png')], maxzoom: 19, ...IGN,
    dateLabel: 'Actuel (mises à jour continues)', yearStart: 2020, yearEnd: null,
    precision: 'Cartographie de référence nationale (échelles 1:1 000 à 1:25 000 selon zoom).',
    coverage: 'France entière.', verification: VERIF, format: 'png',
  },
  {
    id: 'ortho-ign', status: 'publie', title: 'Photographies aériennes actuelles', group: 'fond', kind: 'raster', basemap: true,
    tiles: [WMTS('ORTHOIMAGERY.ORTHOPHOTOS', 'jpeg')], maxzoom: 19, ...IGN,
    dateLabel: 'BD ORTHO, millésime le plus récent disponible', yearStart: 2020, yearEnd: null,
    precision: 'Résolution 20 cm (BD ORTHO).', coverage: 'France entière.', verification: VERIF, format: 'jpeg',
  },
  {
    id: 'osm', status: 'publie', title: 'OpenStreetMap (secours)', group: 'fond', kind: 'raster', basemap: true,
    tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'], maxzoom: 19,
    provider: 'OpenStreetMap', attribution: '© contributeurs OpenStreetMap', licence: 'ODbL 1.0',
    licenceUrl: 'https://www.openstreetmap.org/copyright', dateLabel: 'Actuel', yearStart: 2020, yearEnd: null,
    precision: 'Données collaboratives, précision variable.', coverage: 'Monde.',
    verification: `${VERIF} Fond de secours uniquement (politique d'usage des tuiles OSM : pas de trafic massif).`,
    format: 'png',
  },
  // ------------------------------------------------------------ historiques
  {
    id: 'cassini-bnf', status: 'publie', title: 'Carte de Cassini (exemplaire BnF)', group: 'historique', kind: 'raster',
    tiles: [WMTS('BNF-IGNF_GEOGRAPHICALGRIDSYSTEMS.CASSINI', 'png')], minzoom: 6, maxzoom: 14,
    provider: 'BnF / IGN — Géoplateforme', attribution: 'Carte de Cassini — BnF / IGN',
    licence: 'Diffusion Géoplateforme ; conditions de réutilisation BnF à confirmer',
    dateLabel: 'XVIIIe siècle (levés 1756–1815 ; date de la feuille de Nancy à préciser)', yearStart: 1756, yearEnd: 1815,
    precision: 'Échelle 1:86 400 ; géoréférencement indicatif (décalages de plusieurs centaines de mètres possibles).',
    coverage: 'France entière, zooms 6 à 14.', verification: VERIF, format: 'png', defaultOpacity: 0.85,
  },
  {
    id: 'cassini-an', status: 'publie', title: 'Carte de Cassini (exemplaire Archives nationales)', group: 'historique',
    kind: 'raster', tiles: [WMTS('AN-IGNF_GEOGRAPHICALGRIDSYSTEMS.CASSINI', 'jpeg')], minzoom: 6, maxzoom: 14,
    provider: 'Archives nationales / IGN — Géoplateforme', attribution: 'Carte de Cassini — Archives nationales / IGN',
    licence: 'Diffusion Géoplateforme ; conditions de réutilisation à confirmer',
    dateLabel: 'XVIIIe siècle (exemplaire colorié)', yearStart: 1756, yearEnd: 1815,
    precision: 'Échelle 1:86 400 ; géoréférencement indicatif.', coverage: 'France entière.', verification: VERIF,
    format: 'jpeg', defaultOpacity: 0.85,
  },
  {
    id: 'etat-major-40', status: 'publie', title: "Carte de l'état-major (1:40 000)", group: 'historique', kind: 'raster',
    tiles: [WMTS('GEOGRAPHICALGRIDSYSTEMS.ETATMAJOR40', 'jpeg')], minzoom: 6, maxzoom: 15, ...IGN,
    dateLabel: '1820–1866 (minutes au 1:40 000)', yearStart: 1820, yearEnd: 1866,
    precision: 'Minutes au 1:40 000 ; précision de quelques dizaines de mètres.', coverage: 'France entière.',
    verification: VERIF, format: 'jpeg', defaultOpacity: 0.9,
  },
  {
    id: 'scan50-1950', status: 'publie', title: 'Carte topographique « type 1950 » (1:50 000)', group: 'historique',
    kind: 'raster', tiles: [WMTS('GEOGRAPHICALGRIDSYSTEMS.MAPS.SCAN50.1950', 'jpeg')], minzoom: 3, maxzoom: 15, ...IGN,
    dateLabel: 'Type 1950 ; édition de la feuille locale à vérifier', yearStart: 1950, yearEnd: 1980,
    precision: 'Échelle 1:50 000.', coverage: 'France entière.', verification: VERIF, format: 'jpeg', defaultOpacity: 0.9,
  },
  {
    id: 'ortho-1950-1965', status: 'publie', title: 'Photographies aériennes 1950–1965', group: 'historique', kind: 'raster',
    tiles: [WMTS('ORTHOIMAGERY.ORTHOPHOTOS.1950-1965', 'png')], maxzoom: 18, ...IGN,
    dateLabel: '1950–1965 (date exacte de la mission locale à vérifier)', yearStart: 1950, yearEnd: 1965,
    precision: 'Orthophotographie historique noir et blanc, environ 50 cm.', coverage: 'France entière.',
    verification: VERIF, format: 'png',
  },
  {
    id: 'ortho-1965-1980', status: 'publie', title: 'Photographies aériennes 1965–1980', group: 'historique', kind: 'raster',
    tiles: [WMTS('ORTHOIMAGERY.ORTHOPHOTOS.1965-1980', 'png', 'BDORTHOHISTORIQUE')], minzoom: 3, maxzoom: 18, ...IGN,
    dateLabel: '1965–1980 (date exacte à vérifier)', yearStart: 1965, yearEnd: 1980,
    precision: 'Orthophotographie historique.', coverage: 'Couverture partielle ; présente sur Champigneulles.',
    verification: VERIF, format: 'png',
  },
  ...[2009, 2012, 2015, 2018, 2022].map((y) => ({
    id: `ortho-${y}`, status: 'publie', title: `Photographies aériennes ${y}`, group: 'historique', kind: 'raster',
    tiles: [WMTS(`ORTHOIMAGERY.ORTHOPHOTOS${y}`, 'jpeg')], maxzoom: 19, ...IGN,
    dateLabel: `Millésime ${y} (département 54)`, yearStart: y, yearEnd: y,
    precision: 'BD ORTHO millésimée.', coverage: 'Champigneulles couverte (tuile testée).', verification: VERIF, format: 'jpeg',
  })),
  {
    id: 'ohm', status: 'publie', title: 'OpenHistoricalMap (données datées)', group: 'historique', kind: 'vector-ohm',
    tiles: ['https://vtiles.openhistoricalmap.org/maps/ohm/{z}/{x}/{y}.pbf'], maxzoom: 14,
    provider: 'OpenHistoricalMap', attribution: '© contributeurs OpenHistoricalMap', licence: 'CC0 1.0',
    licenceUrl: 'https://www.openhistoricalmap.org/copyright', dateLabel: 'Filtré par l’année choisie',
    yearStart: null, yearEnd: null,
    precision: 'Données collaboratives datées (start_date / end_date) ; couverture locale partielle.',
    coverage: 'Champigneulles : canal (1849), voies ferrées (1850, 1852, 1873–1990, 1881–1990), village.',
    verification: 'Tuile vectorielle testée le 2026-12-07 ; objets locaux relevés.', defaultOpacity: 1,
  },
  // ----------------------------------------------------------------- relief
  {
    id: 'lidar-hd-ombrage', status: 'publie', title: 'Ombrage LiDAR HD (MNT)', group: 'relief', kind: 'raster',
    tiles: [WMTS('IGNF_LIDAR-HD_MNT_ELEVATION.ELEVATIONGRIDCOVERAGE.SHADOW', 'png')], maxzoom: 18, ...IGN,
    dateLabel: 'Acquisitions LiDAR HD (programme 2021–2026)', yearStart: 2021, yearEnd: null,
    precision: 'MNT 50 cm ; ombrage visuel, aucune interprétation archéologique.',
    coverage: 'Champigneulles couverte (tuile testée).', verification: VERIF, format: 'png', defaultOpacity: 0.75,
  },
  {
    id: 'estompage', status: 'publie', title: 'Estompage du relief (RGE ALTI)', group: 'relief', kind: 'raster',
    tiles: [WMTS('IGNF_ELEVATION.ELEVATIONGRIDCOVERAGE.SHADOW', 'png')], minzoom: 6, maxzoom: 17, ...IGN,
    dateLabel: 'Actuel', yearStart: 2020, yearEnd: null, precision: 'Ombrage dérivé du RGE ALTI.',
    coverage: 'France entière.', verification: VERIF, format: 'png', defaultOpacity: 0.6,
  },
  {
    id: 'courbes', status: 'publie', title: 'Courbes de niveau', group: 'relief', kind: 'raster',
    tiles: [WMTS('ELEVATION.CONTOUR.LINE', 'png')], minzoom: 6, maxzoom: 18, ...IGN,
    dateLabel: 'Actuel', yearStart: 2020, yearEnd: null, precision: 'Courbes IGN, fond transparent.',
    coverage: 'France entière.', verification: VERIF, format: 'png', defaultOpacity: 0.9,
  },
  {
    id: 'pentes', status: 'publie', title: 'Carte des pentes', group: 'relief', kind: 'raster',
    tiles: [WMTS('ELEVATION.SLOPES', 'jpeg')], minzoom: 6, maxzoom: 14, ...IGN,
    dateLabel: 'Actuel', yearStart: 2020, yearEnd: null, precision: 'Classes de pente.', coverage: 'France entière.',
    verification: VERIF, format: 'jpeg', defaultOpacity: 0.55,
  },
  {
    id: 'terrain-3d', status: 'publie', title: 'Relief 3D (terrain)', group: 'relief', kind: 'raster-dem', encoding: 'terrarium',
    tiles: ['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'], maxzoom: 15,
    provider: 'Terrain Tiles (AWS Open Data, Mapzen)', attribution: 'Terrain Tiles — Mapzen / AWS Open Data (sources multiples)',
    licence: 'Licences des sources (voir attribution Terrain Tiles)', licenceUrl: 'https://github.com/tilezen/joerd/blob/master/docs/attribution.md',
    dateLabel: 'Actuel', yearStart: null, yearEnd: null,
    precision: 'Modèle global (environ 10–30 m ici) : relief d’ambiance, pas de mesure.',
    coverage: 'Monde.', verification: 'Tuile testée le 2026-12-07 (CORS autorisé).',
  },
  // --------------------------------------------------------------- cadastre
  {
    id: 'cadastre-parcellaire', status: 'publie', title: 'Parcelles cadastrales actuelles', group: 'cadastre', kind: 'raster',
    tiles: [WMTS('CADASTRALPARCELS.PARCELLAIRE_EXPRESS', 'png', 'PCI vecteur')], minzoom: 0, maxzoom: 19, ...IGN,
    attribution: '© IGN / DGFiP — Parcellaire Express', dateLabel: 'Actuel (PCI)', yearStart: 2020, yearEnd: null,
    precision: 'Plan cadastral informatisé.', coverage: 'France entière.', verification: VERIF, format: 'png', defaultOpacity: 0.8,
  },
  {
    id: 'lieux-dits', status: 'publie', title: 'Lieux-dits cadastraux', group: 'cadastre', kind: 'geojson',
    tiles: ['https://cadastre.data.gouv.fr/bundler/cadastre-etalab/communes/54115/geojson/lieux_dits'],
    provider: 'DGFiP / Etalab (cadastre.data.gouv.fr)', attribution: 'Cadastre DGFiP — Etalab',
    licence: 'Licence Ouverte Etalab 2.0', licenceUrl: 'https://www.etalab.gouv.fr/licence-ouverte-open-licence/',
    dateLabel: 'Actuel', yearStart: null, yearEnd: null,
    precision: 'Toponymie cadastrale : mémoire des noms, pas localisation archéologique.',
    coverage: 'Commune 54115 (44 lieux-dits).', verification: 'GeoJSON chargé le 2026-12-07 (CORS autorisé).',
  },
];
