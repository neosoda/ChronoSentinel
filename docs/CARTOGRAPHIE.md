# SIG et géoréférencement
## Données disponibles
Corpus : LHD_FXX_0932_6852_MNT_O_0M50_LAMB93_IGN69.tif ; EPSG:2154 ; 0,50 m ; 2000×2000 ; NoData -9999 ; bornes [931999.75,6851000.25,932999.75,6852000.25]. Métadonnées reprises du corpus ; datum vertical à confirmer sur fiche IGN. Cette dalle couvre Fourasse, PAS Bellefontaine.
Repère moderne maison forestière (OSM way 116579139) : lat 48.72176, lon 6.1341. Ce n'est pas une coordonnée de chapelle. Secteur de travail initial : carré d'environ 2 km de côté autour du repère, ajustable après archives. Ne pas publier les points de rempart conjecturaux comme relevés.

## Ancrage contemporain systématique
Pour chaque lieu, documenter d'abord la situation actuelle : fond aérien daté, carte et repères publics vérifiés, photographie réelle géolocalisée si disponible, position et direction de prise de vue connues ou estimées avec statut explicite. Conserver source, date, licence, précision et points d'appui stables ; ne pas déduire une position historique d'un simple repère moderne. Pour Bellefontaine, utiliser le repère forestier uniquement pour orienter le visiteur, jamais comme localisation du village. Voir [PRESENT_PASSE.md](PRESENT_PASSE.md).

## Acquisition
https://cartes.gouv.fr/telechargement/IGNF_MNT-LIDAR-HD ; https://www.data.gouv.fr/datasets/mnt-lidar-hd ; vérifier disponibilité, dates d'acquisition, licence et attribution. Acquérir les dalles couvrantes, éventuellement MNS/MNH pour contexte actuel uniquement. Conserver URL, version, SHA-256, CRS, datum, taille, NoData et emprise. Ne jamais réutiliser Fourasse pour le vallon.

## Méthode
GDAL/rasterio/pyproj : contrôler l'emprise et résolution, mosaïquer, gérer NoData sans inventer des mesures, produire hillshades multi-azimuts, pente et profils. Origine locale en Lambert93, X est, Y haut, Z nord négatif (rotation du nord grille vers nord vrai documentée ; appliquer la même transformation à la caméra et aux objets). GeoJSON WGS84 lon,lat. Datum vertical vérifié, aucune exagération verticale par défaut. Tests aller-retour <1 m numériques et contrôles sur points indépendants.
Pour V1–V2, produire d'abord des cartes de relief, profils, repères et références de cadrage pour les illustrations. Dérivés reproductibles, sources immuables. Mesh et LOD uniquement pour une éventuelle V5. Hydrologie et corrections historiques séparées du MNT mesuré ; chaque correction justifiée. LiDAR ne date pas les formes.
H 204 : obtenir scan, géoréférencer avec plusieurs points d'appui indépendants, mesurer résidus et documenter modèle, ambiguïtés et incertitude historique. Ne pas transformer une zone d'abords protégés en rempart.
Carte MapLibre : fournisseur et usage légal validés, attribution visible, scène active synchronisée uniquement si sa localisation est justifiée, carte moderne distincte du paysage 1350 ; pas de scraping/cache abusif. Sans MNT adéquat, aucune restitution géoréférencée finale ; un prototype illustré explicitement hypothétique reste possible, sans curseur fictif.

## Checkpoint recherche 2026-12-07
MNT Fourasse : plage globale 212,43–360,92 m selon rapport, non remesurée ici. H204 (1741) décrit les vestiges de fondations de la chapelle selon inventaire, scan manquant. Obtenir H204 et MNT Bellefontaine avant toute géométrie historique. [GeoJSON historique](histoire/donnees/sites.geojson) à géométries nulles volontairement ; repères modernes distincts. Aucune localisation fine nouvelle pour Pestiférés ou Noirval, rempart Fourasse conjectural. Comparaisons présent/passé seulement avec correspondance prouvée.

## Socle cartographique V1 — 2026-12-07

Implémenté dans l'atlas (voir [ARCHITECTURE.md](ARCHITECTURE.md)). Toutes les couches ci-dessous ont été testées par une requête de tuile sur Champigneulles le 2026-12-07 ; le catalogue machine est [`scripts/layers.ts`](../scripts/layers.ts), visible publiquement sur `/cartes` (ChronoMap) avec crédits, licences, dates et précision.

### Limite communale
IGN ADMIN EXPRESS COG (Licence Ouverte 2.0), INSEE 54115, MultiPolygon simplifié à 740 sommets (arrondi 1e-5°, ≈1 m) : [`data/geo/commune-54115.geojson`](../data/geo/commune-54115.geojson). Emprise 6.07361, 48.692567 – 6.1799, 48.747201. Le territoire voisin est assombri.

### Catalogue vérifié

| Id | Couche | Service | Années | Zooms |
|---|---|---|---|---|
| plan-ign | Plan IGN v2 | Géoplateforme WMTS | actuel | 0–19 |
| ortho-ign | BD ORTHO | Géoplateforme WMTS | actuel | 0–19 |
| — | Tuiles raster OSM retirées (403) | Plan IGN puis orthophoto IGN ; repères locaux hors ligne | actuel | — |
| cassini-bnf / cassini-an | Carte de Cassini (BnF, Archives nationales) | Géoplateforme | 1756–1815 | 6–14 |
| etat-major-40 | Minutes de l'état-major 1:40 000 | Géoplateforme | 1820–1866 | 6–15 |
| scan50-1950 | Carte 1:50 000 type 1950 | Géoplateforme | 1950–1980 | 3–15 |
| ortho-1950-1965 | Orthophotos historiques | Géoplateforme | 1950–1965 | 0–18 |
| ortho-1965-1980 | Orthophotos historiques | Géoplateforme | 1965–1980 | 3–18 |
| ortho-2009 … ortho-2022 | Orthophotos millésimées (2009, 2012, 2015, 2018, 2022) | Géoplateforme | année | 0–19 |
| ohm | OpenHistoricalMap (CC0), filtré par année | vtiles.openhistoricalmap.org | variable | 0–14 |
| lidar-hd-ombrage | Ombrage MNT LiDAR HD | Géoplateforme | 2021– | 0–18 |
| estompage, courbes, pentes | Relief IGN | Géoplateforme | actuel | 6–18 |
| terrain-3d | Terrarium (relief 3D d'ambiance) | AWS Open Data | actuel | 0–15 |
| cadastre-parcellaire | Parcellaire Express | Géoplateforme | actuel | 0–19 |
| lieux-dits | Lieux-dits cadastraux (44) | cadastre.data.gouv.fr (GeoJSON) | actuel | — |

Couvertures absentes au test sur Champigneulles (non intégrées) : orthophotos 1980–1995, 2000, 2006, 2021, 2024 ; mission EDUGEO Metz-Nancy 1982 ; PLANIGN.LIDAR.TERRAIN.

### Géométries des lieux
Aucune géométrie n'est dessinée à la main ni inventée. Sources : objets OpenStreetMap (ODbL) pour les bâtiments et itinéraires actuels ; lieux-dits cadastraux (Etalab) pour les zones publiques des sites sensibles (Pestiférés/Talintes, Sarrazin, Fond du Noir Val) ; zones d'habitation BD TOPO ; coordonnée de la notice Mérimée PA00106007 pour la Fourasse (précision approximative) ; zone de travail du vallon (enveloppe d'un tampon de 150 m autour du ruisseau, explicitement non localisante pour Saint-Barthélemy). Le tracé conjectural du rempart de la Fourasse est conservé mais masqué et non publié. La dalle LiDAR de la Fourasse n'est utilisée pour aucun autre lieu.

### Points ouverts
MNT LiDAR HD de Bellefontaine non acquis ; plan H 204 non vu ; cadastre napoléonien non géoréférencé (10 numérisations AD54 FRAD054 2 Num 162/01–10 importées dans `docs/cartographie/cadastre-napoleonien/` ; correspondance avec les 7 feuilles annoncées par France Cadastre et dates à établir) ; dates exactes des missions aériennes et de la feuille Cassini de Nancy à relever ; conditions de réutilisation Cassini BnF à confirmer ; propriétés de date OpenHistoricalMap `start_decdate`/`end_decdate` présentes dans les tuiles (vérifié le 2026-12-07, couches transport_lines, water_lines, water_areas) ; rendu filtré à contrôler visuellement.


## Bellefontaine, 28 décembre 2026

[Emprises et profil](histoire/campagne-28/atlas.md). La dalle Fourasse reste distincte. Trois dalles MNT supplémentaires acquises hors Git couvrent la maison, une partie du fond du vallon et le prolongement vers Fontaine Saint-Joseph. Couverture partielle. Aucun tracé médiéval déduit du relief.
