# Essais Naudin : calage affine exploratoire (23/12/2026)

Sources : JPEG fournis par Neo et conservés dans le dépôt (`public/media/cartes/naudin/`), CHR / SHD (C06) et IGN (C42). Empreintes contrôlées. Coordonnées modernes secondaires : [liste des églises](https://fr.wikipedia.org/wiki/Liste_des_%C3%A9glises_de_Meurthe-et-Moselle), [liste des chapelles](https://fr.wikipedia.org/wiki/Liste_des_chapelles_de_Meurthe-et-Moselle), [MessesInfo, Custines](https://messes.info/horaires/48.82182%3A6.1173005). Les symboles de bourgs ou bâtiments figurés ont été pointés visuellement ; leur correspondance avec les églises actuelles n'est **pas certifiée**. Aucune localisation archéologique nouvelle.

| Feuille | Points de calage | Contrôles exclus du calage | RMSE calage | RMSE contrôle | Écart à Champigneulles |
|---|---:|---:|---:|---:|---:|
| C06 | 5 | 2 | 212 m | 239 m | 316 m |
| C42 | 6 | 2 | 737 m | 739 m | 1 037 m |

Le calcul a été exécuté avec NumPy / pyproj en Lambert-93. Deux GeoTIFF expérimentaux ont été générés hors dépôt et relus avec Rasterio (CRS, dimensions, transformation contrôlés). Les écarts mesurent la concordance des repères approximatifs, pas une précision absolue ni une déformation historique isolée.

**Décision :** C06 prioritaire pour affiner la lecture régionale du vallon ; C42 insuffisante pour la superposition locale ; C05 non testée. Aucun fond historique nouveau dans le corpus public, aucun PMTiles ni curseur aligné. Les trois images restent consultables en visionneuse.

## Reprendre dans QGIS

Ouvrir le JPEG correspondant dans le géoréférenceur, importer le fichier `.points`, régler le CRS cible sur EPSG:2154 et choisir le polynôme d'ordre 1. Les points de contrôle sont désactivés dans les fichiers ; ne pas les réintroduire dans le calcul pour évaluer la qualité. Les colonnes de résidus QGIS sont initialisées à zéro ; les écarts métriques sont dans `calage-experimental.json`. La compatibilité avec l'interface QGIS n'a pas été testée ici.

Vérifier sur le fond IGN les homologues stables, corriger la sélection et répéter avec des contrôles indépendants. Ne pas utiliser les moulins ou la chapelle disparue comme points d'appui. Toute future couche doit afficher la précision réellement mesurée et ne pas permettre une localisation précise des bâtiments disparus. Pas de mosaïque de feuilles avant validation individuelle.
