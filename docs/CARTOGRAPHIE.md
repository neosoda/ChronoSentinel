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
