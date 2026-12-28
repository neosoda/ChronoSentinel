# Bellefontaine vue du ciel, du vallon à la Fourasse

Enquête du 28 décembre 2026 · [Manifeste, adresses de téléchargement et SHA-256](atlas.json) · [Dossier de la maison](../bellefontaine-fonds-2026-12-13/ChronoSentinel-maison-forestiere-bellefontaine.md)

## AT28-1 · Du toit de la maison au fond de la vallée

Le Plan IGN situe Bellefontaine entre le Pont des Vaches et Fontaine Saint-Joseph. Sur la photographie aérienne de 2022, un toit clair se détache dans les arbres en bordure de clairière. Il coïncide avec le repère moderne de la maison forestière (S08, identification probable). Le modèle de terrain permet de mesurer le surplomb. Au droit de ce repère le sol est à environ **245 m**. En allant droit vers le sud sur 222,5 m, on descend à **219 m**, soit 26 m de dénivelé. Le terrain remonte ensuite à 240 m, 150 m plus au sud.

Ces hauteurs décrivent le relief actuel (A pour les mesures). Pour une illustration, garder la différence de niveau entre la lisière et le fond du vallon. Le couvert, les retenues, les terrassements et le lit du cours d'eau au Moyen Âge restent inconnus. Le repère ne situe ni Saint-Barthélemy ni son église.

### Contrôle reproductible du relief

Coordonnées de [S08](../../cartographie/coordonnees.csv) transformées en Lambert-93 par les formules coniques conformes sur GRS80, parallèles 44° et 49°, méridien 3°, latitude d'origine 46,5°, décalages 700 000 et 6 600 000 m. L'approximation WGS84 ≈ RGF93 convient au repérage métrique. Maison vers E 930 495 et N 6 851 423 m. Sur la dalle 0930-6852, médianes de carrés de 21 × 21 pixels centrés sur la colonne 990 et les lignes 1155, 1600 et 1900, indexées depuis zéro au nord-ouest. Mesure du sol modélisé, précision verticale locale non évaluée.

Quatre GeoTIFF contrôlés sur en-têtes, pas, dimensions, emprises et extrema. Chacun représente 1 km² en EPSG:2154, 2 000 × 2 000 pixels de 50 cm, aucune valeur −9999. Niveau altimétrique IGN69 confirmé par le tableau d'assemblage IGN pour ces références. Les campagnes se situent entre le 3 décembre 2023 et le 8 mars 2024, édition du 29 janvier 2025. Les coordonnées des bords tiennent compte du quart de mètre de décalage entre le nœud et le bord du pixel.

| Dalle | Secteur et limite | Acquisition |
|---|---|---|
| 0930-6852 | Maison et fond de vallée | nouvelle |
| 0930-6851 | Prolongement sud vers le Pont des Vaches | nouvelle |
| 0931-6852 | Vers Fontaine Saint-Joseph | nouvelle |
| 0932-6852 | Repère général de la Fourasse dans l'emprise, maison hors emprise | déjà dans le dépôt, URL actuelle de la référence, identité binaire distante non contrôlée |

CS-002 reste partiel. Les trois dalles contiguës acquises forment un L. Les branches amont et le reste du bassin demandent une délimitation et des compléments avant mosaïque.

## AT28-2 · Ce qui change sur les cartes

- **État-major au 1:40 000** (série 1820–1866, levé local à dater). Au débouché du vallon on lit « Moulin », « Papeterie » et « Tuilerie » (A pour les inscriptions). La [monographie de 1888](../MONOGRAPHIE_CHAMPIGNEULLES_1888.md) conserve ces noms ou activités. La lecture proposée de la tuilerie sur les [Naudin](../NAUDIN_FRAGMENTS.md) reste incertaine. Une coupure de feuille traverse le bas de l'extrait.
- **Type 1950 au 1:50 000** (année exacte inconnue). Le nom Belle Fontaine figure en plusieurs endroits. Il faut distinguer la mention abrégée de la ferme en aval du secteur forestier en amont. « Stand » et « Mine de Fer » figurent du côté de la Fourasse. Une inscription ne date ni la mise en service ni la fermeture.

## AT28-3 · Les paysages photographiés

| Clichés IGN, série et numéro | Légendes de travail |
|---|---|
| 3315-0091, 541 et 542, 14 septembre 1950 | Les deux vues se recouvrent. On y reconnaît un ouvrage de plan quadrangulaire dans les bois, probablement le fort de Frouard. Sur le 541, le couloir ferroviaire et les grandes excavations claires encadrent le paysage. Identification et limites communales à contrôler. |
| 3415-0231, 640, 23 avril 1957 | Le long d'une retenue, une voie claire suit la rive et tourne à angle vif à la digue. En bas à gauche, un bâtiment et un espace ouvert correspondent probablement à la maison forestière et au parc. |
| Orthophotos 1950–1965, 1965–1980, 2000–2005 et 2022 | Les deux premières montrent de larges surfaces ouvertes au sud et à l'est de la maison. Les boisements s'étendent sur une partie de ces espaces sur les vues en couleur. Au nord, le quadrillage très visible dans les années 2000 s'estompe en 2022. L'origine de ces transformations reste à établir. |

Les scans de 1950 mesurent 5 190 × 3 780 pixels. Pour le 640 (14 788 × 14 728), lecture visuelle de la pyramide intégrée au TIFF au huitième, sans réécriture du fichier. Les orientations sont celles du catalogue, sans correction de caméra. Pas de calage des trois prises de vue. Les orthophotos et cartes proviennent du service IGN déjà géoréférencé, nord de grille en haut. Leurs pas de sortie sont respectivement de 1 m, 3,125 m pour les cartes historiques et 4 m pour le Plan IGN. Leurs erreurs locales ne sont pas mesurées. Comparaison documentaire seulement.

## AT28-4 · Journal et droits

Le 28 décembre, consultation des capacités WFS et WMS de la Géoplateforme puis requêtes ciblées, sans constitution de cache de tuiles. Le manifeste décrit 6 réponses WFS, 3 nouveaux modèles, 3 scans, 4 orthophotos et 3 cartes dont le plan actuel. Les PNG sont des extraits de service. Les fichiers locaux sont sous `resources/raw/28/atlas/`, hors Git. Les dates de mise en ligne ne sont pas établies.

- Le filtre spatial WFS renvoie des candidats hors zone. Test de parité des intersections d'un rayon horizontal avec les anneaux extérieurs et intérieurs autour du repère moderne. Sur 103 résultats de la couche `pva:image`, 90 emprises contiennent le repère, réparties entre 34 missions. Trois fichiers consultés, 87 cotes à examiner. La couverture théorique n'assure pas la visibilité de la maison.
- Même contrôle sur quatre graphes de mosaïquage. Au repère, les champs `pva` et `date_vol` divergent pour les premières séries (1955 et 1958, 1967 et 1972). La première porte en outre le département 57. Garder les intervalles. Les autres indiquent 2004 et 2022. Aucune date ponctuelle n'est étendue à toute la mosaïque.
- Premier Plan IGN en grande taille expiré, extrait réduit obtenu. État-major au 1:10 000 et orthophoto 1980–1995 uniformément blancs sur les requêtes testées, exclus. Pour le 541, JP2 introuvable, TIFF disponible. Ni les réponses invalides ni les aperçus ne sont comptés.
- Crédits © IGN, Géoplateforme et Remonter le temps, références et dates dans le manifeste. Licence ouverte Etalab 2.0 pour les [cartes et photos historiques](https://remonterletemps.ign.fr/faq) et le [MNT LiDAR HD](https://www.data.gouv.fr/datasets/mnt-lidar-hd). Pour le plan et la BD ORTHO, voir aussi le [catalogue](../../../scripts/layers.ts). Respecter les crédits et dates à chaque réutilisation. Trois clichés, quatre orthophotos et deux cartes sont proposés en WebP dans la branche de recherche. Aucun MNT diffusé.
