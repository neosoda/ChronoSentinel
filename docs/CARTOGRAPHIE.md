# SIG et géoréférencement
## Données disponibles
Corpus : LHD_FXX_0932_6852_MNT_O_0M50_LAMB93_IGN69.tif ; EPSG:2154 ; 0,50 m ; 2000×2000 ; NoData -9999 ; bornes [931999.75,6851000.25,932999.75,6852000.25]. Métadonnées reprises du corpus ; datum vertical à confirmer sur fiche IGN. Cette dalle couvre Fourasse, PAS Bellefontaine.
Repère moderne maison forestière (OSM way 116579139) : lat 48.72176, lon 6.1341. Ce n'est pas une coordonnée de chapelle. Secteur de travail initial : carré d'environ 2 km de côté autour du repère, ajustable après archives. Ne pas publier les points de rempart conjecturaux comme relevés.

## Acquisition
https://cartes.gouv.fr/telechargement/IGNF_MNT-LIDAR-HD ; https://www.data.gouv.fr/datasets/mnt-lidar-hd ; vérifier disponibilité, dates d'acquisition, licence et attribution. Acquérir les dalles couvrantes, éventuellement MNS/MNH pour contexte actuel uniquement. Conserver URL, version, SHA-256, CRS, datum, taille, NoData et emprise. Ne jamais réutiliser Fourasse pour le vallon.

## Méthode
GDAL/rasterio/pyproj : contrôler l'emprise et résolution, mosaïquer, gérer NoData sans inventer des mesures, produire hillshades multi-azimuts, pente et profils. Origine locale en Lambert93, X est, Y haut, Z nord négatif (rotation du nord grille vers nord vrai documentée ; appliquer la même transformation à la caméra et aux objets). GeoJSON WGS84 lon,lat. Datum vertical vérifié, aucune exagération verticale par défaut. Tests aller-retour <1 m numériques et contrôles sur points indépendants.
Pour V1–V2, produire d'abord des cartes de relief, profils, repères et références de cadrage pour les illustrations. Dérivés reproductibles, sources immuables. Mesh et LOD uniquement pour une éventuelle V5. Hydrologie et corrections historiques séparées du MNT mesuré ; chaque correction justifiée. LiDAR ne date pas les formes.
H 204 : obtenir scan, géoréférencer avec plusieurs points d'appui indépendants, mesurer résidus et documenter modèle, ambiguïtés et incertitude historique. Ne pas transformer une zone d'abords protégés en rempart.
Carte MapLibre : fournisseur et usage légal validés, attribution visible, scène active synchronisée uniquement si sa localisation est justifiée, carte moderne distincte du paysage 1350 ; pas de scraping/cache abusif. Sans MNT adéquat, aucune restitution géoréférencée finale ; un prototype illustré explicitement hypothétique reste possible, sans curseur fictif.

## Checkpoint recherche 2026-12-07
Le rapport indique une plage altimétrique globale de 212,43–360,92 m pour la dalle Fourasse ; non remesurée ici. H204 est décrit dans l'inventaire AD54 comme un plan de 1741 indiquant les vestiges de fondations de la chapelle. Le scan n'a pas été obtenu. Acquisition H204 et MNT Bellefontaine avant toute géométrie historique ; contrôler les points d'appui, résidus et incertitudes. Le [GeoJSON historique](histoire/donnees/sites.geojson) utilise des géométries nulles volontairement ; il ne remplace pas les repères modernes. Les points de rempart existants restent conjecturaux, non utilisables comme tracé validé. Aucune nouvelle localisation fine de Noirval-Bonnefontaine.
