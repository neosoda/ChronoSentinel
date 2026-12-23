# Cadastre ancien et plans de Champigneulles — acquisition du 23/12/2026

## Inventaire vérifié

Source : [AD54, inventaire des plans cadastraux, page 9](https://archives.meurthe-et-moselle.fr/sites/default/files/Contenu/Fichier/Archives_En_Ligne/Plans_Cadastres_Complet_Site.pdf#page=9), texte et image de la page consultés. Commune Champigneulles (54), distincte des homonymes.

| Section | Feuilles | Dates extrêmes |
|---|---:|---|
| TA | 1 | Sans date |
| A | 1 | 1832 |
| B | 1 | 1832 |
| C | 3 | 1832 |
| D | 1 | 1832 |
| E | 2 | 1832 ; sans date |
| F | 1 | 1832 |
| Total | 10 | |

La cote FRAD054 2 Num 162/01 à 10 figure dans le corpus à titre de référence rapportée, pas comme cote vérifiée par le présent inventaire. France Cadastre annonce 7 plans ; ne pas assimiler cette présentation à une collection exhaustive. Les scans des 10 feuilles restent à obtenir ; le PDF consulté est un inventaire et non le cadastre lui-même.

## Deux autres plans : collection Ms. 820 (113)

Les planches PL_1 (bourg en 1888) et PL_2 (territoire représenté en 1832) sont distinctes des feuilles du cadastre napoléonien. La première représente notamment des infrastructures industrielles et ferroviaires ; la deuxième porte une date représentée, pas nécessairement une date de production. Voir [dépouillement A05](MONOGRAPHIE_CHAMPIGNEULLES_1888.md). [Entrée CCFr](https://ccfr.bnf.fr/portailccfr/ark:/16871/004D42140463) vérifiée dans la collection.

La [notice individuelle Limédia](https://galeries.limedia.fr/ark:/31124/d7phzq38cg30znd8/) n'a pas pu être ouverte. [FAQ Limédia](https://galeries.limedia.fr/foire-aux-questions/) : vérifier la rubrique « droit » ; pour les reproductions sous Licence Ouverte, créditer Limédia Galeries et la rubrique « Source ». Aucune autorisation particulière déduite de l'ancienneté seule. Le ZIP envrac.zip et les planches n'ont pas été retrouvés dans les fichiers accessibles lors de cette passe.

## Ordre de travail

1. Obtenir les dix feuilles et leurs cotes exactes auprès des AD54 ; récupérer PL_1/PL_2 auprès des Bibliothèques de Nancy. Conserver fichiers intacts, empreintes, mentions de droits et URL de notice.
2. Examiner les scans (lisibilité, échelle, déchirures, orientation, limites). Le tableau d'assemblage sert d'index ; commencer par une feuille couvrant le bourg, à identifier après lecture, plutôt que présumer sa section.
3. Choisir les points d'appui réellement reconnaissables sur les documents et la carte actuelle. Pistes, non points validés : église Saint-Epvre, châteaux, intersections anciennes. Le canal et la voie ferrée ne doivent pas servir de repères sur 1832 sans preuve de leur présence à cette date.
4. Géoréférencer en EPSG:2154 dans QGIS. Conserver points d'appui et points indépendants, transformation, résidus et déformations ; ne pas forcer l'alignement d'une carte schématique.
5. Contrôler les droits de réutilisation et de diffusion des dérivés. Si le plan est compatible, exporter les tuiles raster via Allmaps ou PMTiles, et intégrer selon [la procédure](../CARTOGRAPHIE_EXTENSIONS.md). Les documents insuffisamment alignés restent consultables comme archives, sans curseur de superposition.

## Journal

- Recherche par cote et identifiant B543956101M00820_113 : pas de nouvelle reproduction récupérée.
- CCFr : entrée 113 vérifiée ; Limédia : notice inaccessible, FAQ consultée.
- AD54 : inventaire officiel et page 9 vérifiés ; portail des archives en ligne demande JavaScript et cookies, scans non récupérés.
- France Cadastre : page de la commune accessible, lien spécifique cadastre ancien non accessible via les outils disponibles ; nombre annoncé 7.
- ZIP projet, recherche Drive et Library : scans non retrouvés.
- Aucune géométrie de site archéologique, coordonnées, ou restitution nouvelle. Aucune publication de scan.

## Demandes prêtes à transmettre (non envoyées)

**AD54 :** Pour un musée numérique historique consacré à Champigneulles, je recherche les reproductions numériques des dix feuilles du cadastre napoléonien recensées page 9 de votre inventaire (tableau d'assemblage et sections A à F, 1832 et feuilles non datées). Pourriez-vous m'indiquer leurs cotes exactes, liens de consultation/téléchargement, résolution disponible et conditions de réutilisation pour une publication web avec géoréférencement et crédit de la source ?

**Bibliothèques de Nancy :** Je recherche les deux planches de la Notice sur la commune de Champigneulles, Ms. 820 (113), PL_1 (bourg 1888) et PL_2 (territoire en 1832), identifiants B543956101M00820_113_PL_1 et _PL_2. Pourriez-vous me confirmer les URL de notice et, si disponibles, les manifestes IIIF, les fichiers haute résolution, la rubrique « droit » et le crédit exact à mentionner pour une diffusion et une superposition cartographique sur un musée numérique gratuit ?


## Contacts vérifiés le 23/12/2026

- AD54 : archives54@departement54.fr, [fiche CCFr mise à jour le 12/03/2026](https://ccfr.bnf.fr/portailccfr/ark:/16871/0029271), [formulaire officiel](https://archives.meurthe-et-moselle.fr/contactez-nous).
- Bibliothèque Stanislas : bibliotheque@nancy.fr, [page officielle de la Ville](https://www.nancy.fr/culture/bibliotheques-mediatheques-de-nancy/bibliotheque-stanislas), [service SARA de recherche et reproduction](https://demarches.nancy.fr/culture-et-loisirs/bibliotheques-sara/), [formulaire Limédia HD](https://galeries.limedia.fr/contact/).
- Allmaps : [recherche de cartes couvrant le centre de Champigneulles](https://annotations.allmaps.org/maps?intersects=48.733,6.15&limit=10) selon la [documentation](https://docs.allmaps.org/guides/discover-maps). La requête n'a pas pu être ouverte ici ; aucune carte nouvelle n'est attestée par ce résultat.

Aucune demande envoyée, aucun frais engagé. Le code de comparaison est corrigé pour ne pas substituer silencieusement un fond moderne à une carte ancienne indisponible ; recette navigateur restante.
