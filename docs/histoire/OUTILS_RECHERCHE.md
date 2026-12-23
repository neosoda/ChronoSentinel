# Outils de recherche historique

Catalogue de travail — 7 décembre 2026. Périmètre : Champigneulles, de la Préhistoire à nos jours ; priorité Saint-Barthélemy et Bellefontaine. Aucun service supplémentaire à héberger, aucun développement d'intégration obligatoire.

## Mode d'accès

- **Web** : consulter les pages publiques avec les outils de recherche et navigation disponibles ; les visionneuses dynamiques ou protégées peuvent nécessiter une consultation humaine.
- **API** : utiliser ponctuellement les endpoints documentés si l'environnement permet les requêtes HTTP. Une API référencée n'est pas un connecteur installé.
- **Manuel** : interface externe, compte, crédits, document à téléverser ou logiciel local ; demander l'intervention de Neo uniquement si nécessaire.
- Les accès et quotas varient. Les documentations de Gallica SRU/IIIF, HAL, Europeana, HIMANIS et les fiches publiques de History Genie et Historians AI ont été repérées ; aucune campagne de tests API ou IA n'a été effectuée. Les autres liens sont des points de départ à vérifier lors de l'utilisation.

## 1. IA et humanités numériques

| Outil | Accès | Usage et limites |
|---|---|---|
| [History Genie – Stanford](https://history.genie.stanford.edu/) | Manuel | Interroger, transcrire et comparer les documents de ses collections ; vérifier le périmètre des corpus, aucun accès universel aux archives locales présumé. |
| [Historians AI](https://historians.app/) | Manuel | Assistant historique expérimental à comparer aux sources primaires ; API publique non vérifiée. |
| [HIMANIS – IRHT/CNRS](https://www.irht.cnrs.fr/fr/recherche/les-programmes-de-recherche/himanis) | Web / interface | Recherche dans les manuscrits de la chancellerie royale française ; couverture limitée à son corpus. |
| [Transkribus](https://www.transkribus.org/) | Manuel / API à vérifier | Reconnaissance d'écritures anciennes ; compte et crédits éventuels ; contrôler chaque transcription. |
| [eScriptorium](https://gitlab.com/scripta/escriptorium) / [Kraken](https://kraken.re/) | Logiciel facultatif | Transcription de manuscrits, sans installer de serveur pour l'instant. |
| [ChatGPT](https://chatgpt.com/) – recherche approfondie | Selon outils disponibles | Recherche, recoupement et synthèse des sources. |
| [Gemini](https://gemini.google.com/) – Deep Research | Manuel | Second avis documentaire ; vérifier les références. |
| [Perplexity](https://www.perplexity.ai/) | Manuel | Découverte rapide de sources à contrôler. |
| [NotebookLM](https://notebooklm.google.com/) | Manuel | Interroger un corpus fourni, avec renvois aux documents. |

Aucun accès direct aux conversations ou aux comptes de ces IA tierces n'est garanti. Ne jamais prétendre avoir soumis un prompt sans résultat réellement obtenu.

## 2. Archives et patrimoine

| Ressource | Accès | Intérêt |
|---|---|---|
| [Archives départementales de Meurthe-et-Moselle](https://archives.meurthe-et-moselle.fr/) | Web / salle de lecture | Priorité : cadastre, fonds anciens, archives religieuses et seigneuriales, plans. |
| [FranceArchives](https://francearchives.gouv.fr/) | Web / données ouvertes | Inventaires et cotes, liens vers institutions détentrices. |
| [Gallica](https://gallica.bnf.fr/) | Web / API | Monographies, cartes, bulletins savants, manuscrits et presse. |
| [Limédia Galeries](https://galeries.limedia.fr/) | Web | Cartes postales, photos et manuscrits lorrains. |
| [Limédia Kiosque](https://kiosque.limedia.fr/) | Web | Presse historique lorraine. |
| [Archives nationales](https://www.archives-nationales.culture.gouv.fr/) | Web | Fonds et inventaires nationaux. |
| [Biblissima](https://portail.biblissima.fr/) | Web | Manuscrits et bibliothèques médiévales. |
| [Chartae Galliae](https://telma.irht.cnrs.fr/outils/chartae-galliae/index/) | Web | Corpus de chartes médiévales. |
| [Europeana](https://www.europeana.eu/) | Web / API avec clé | Patrimoine européen et métadonnées. |
| [CCFr](https://ccfr.bnf.fr/) | Web | Localiser les ouvrages et manuscrits dans les bibliothèques. |
| [IMAGE'EST](https://www.image-est.fr/) | Web | Photographies et films régionaux ; vérifier les droits. |
| [Mairie de Champigneulles](https://www.champigneulles.fr/) | Web / contact | Archives municipales, patrimoine, bibliographie locale et contacts. |

Piste bibliographique à vérifier : Lucien Geindre, *Champigneulles et le Val Saint-Barthélémy* ; retrouver la notice, l'édition et les pages pertinentes.

## 3. Recherche scientifique et archéologique

| Ressource | Accès | Intérêt |
|---|---|---|
| [Dolia – Inrap](https://dolia.inrap.fr/) | Web | Rapports d'opérations archéologiques. |
| [ADLFI](https://journals.openedition.org/adlfi/) | Web | Notices de fouilles. |
| [Frantiq](https://www.frantiq.fr/) | Web | Bibliographie archéologique. |
| [Persée](https://www.persee.fr/) | Web | Revues historiques et sociétés savantes. |
| [HAL](https://hal.science/) | Web / API | Travaux scientifiques. |
| [OpenEdition](https://www.openedition.org/) | Web | Revues et ouvrages. |
| [ISIDORE](https://isidore.science/) | Web / API à vérifier | Recherche en sciences humaines. |
| [POP](https://pop.culture.gouv.fr/) | Web / données ouvertes | Inventaires patrimoniaux. |
| [DicoTopo](https://dicotopo.cths.fr/) | Web | Toponymes et formes anciennes attestées. |
| [Telma – IRHT](https://telma.irht.cnrs.fr/) | Web | Corpus diplomatiques médiévaux. |
| [Comité d'Histoire Régionale](https://chr.grandest.fr/) | Web | Sociétés savantes et ressources régionales. |

## 4. API et accès documentés

| Ressource | Interface / documentation | Conditions |
|---|---|---|
| Gallica | [SRU](https://www.data.gouv.fr/dataservices/api-gallica-recherche), [IIIF](https://www.data.gouv.fr/dataservices/api-gallica-iiif), [wrappers](https://api.bnf.fr/fr/wrapper-python-pour-les-api-gallica) | Recherche et images ; accès public, usage raisonnable et droits par document. |
| BnF | [API et données](https://api.bnf.fr/), [data.bnf.fr](https://data.bnf.fr/) | SRU, OAI-PMH, SPARQL selon service. |
| FranceArchives | [Catalogue open data](https://www.data.gouv.fr/) : chercher « FranceArchives » | Inventaires exportables ; endpoint précis à vérifier. |
| Europeana | [API](https://pro.europeana.eu/page/apis), [clé](https://pro.europeana.eu/page/get-api) | Compte et clé gratuite requis ; respecter quotas. |
| HAL | [API Search](https://api.archives-ouvertes.fr/docs/search) | Recherche publique. |
| ISIDORE | [API](https://api.isidore.science/) | Documentation, authentification et disponibilité à vérifier. |
| Ministère de la Culture | [Catalogue et API](https://data.culture.gouv.fr/) | Jeux de données, conditions propres à chaque jeu. |
| IGN | [Géoplateforme](https://cartes.gouv.fr/), [géoservices](https://geoservices.ign.fr/) | WMS/WMTS/WFS et téléchargements selon couche. |
| Inrap | [data.gouv.fr](https://www.data.gouv.fr/) : chercher « Inrap sites de fouille » | Exports et couverture à vérifier ; ne pas publier de localisation sensible. |
| Archives nationales | [SPARQL Garance](https://sparql.archives-nationales.culture.gouv.fr/garance) | Périmètre et accès à vérifier. |
| Transkribus | [Site officiel](https://www.transkribus.org/) | API, compte et éventuels coûts à vérifier avant tout appel. |

Exemples de requêtes ponctuelles (non exécutées, adapter au service et à ses règles) :
```bash
curl -G 'https://gallica.bnf.fr/SRU' --data-urlencode 'operation=searchRetrieve' --data-urlencode 'version=1.2' --data-urlencode 'query=gallica all "Champigneulles"' --data-urlencode 'maximumRecords=10'
curl -G 'https://api.archives-ouvertes.fr/search/' --data-urlencode 'q=Champigneulles' --data-urlencode 'rows=10' --data-urlencode 'wt=json'
```

## 5. Cartographie et comparaison passé/présent

| Outil | Accès | Usage |
|---|---|---|
| [IGN Remonter le temps](https://remonterletemps.ign.fr/) | Web | Photographies aériennes et cartes anciennes. |
| [IGN LiDAR HD](https://geoservices.ign.fr/lidarhd) | Données | Relief et vestiges potentiels ; vérifier la couverture. |
| [QGIS](https://qgis.org/) | Logiciel | Géoréférencement et superposition. |
| [CloudCompare](https://www.cloudcompare.org/) | Logiciel | Analyse de nuages de points, uniquement au besoin. |
| [OpenHistoricalMap](https://www.openhistoricalmap.org/) | Web | Cartographie collaborative, à corroborer. |
| [Mapillary](https://www.mapillary.com/) | Web | Vues contemporaines datées et géolocalisées. |
| [David Rumsey](https://www.davidrumsey.com/) | Web | Cartes anciennes. |
| [Old Maps Online](https://www.oldmapsonline.org/) | Web | Découverte de cartes historiques. |

### Compléments cartographiques et muséographiques — 23 décembre 2026

Documentation officielle consultée le 23/12/2026 ; aucun nouveau flux de tuiles ni document IIIF local testé lors de cette passe. Utiliser selon les besoins, sans installer systématiquement les bibliothèques ni créer de service.

| Outil | Accès | Décision |
|---|---|---|
| [OpenStreetMap — licence](https://www.openstreetmap.org/copyright) / [politique des tuiles](https://operations.osmfoundation.org/policies/tiles/) | Web / données | Déjà intégré : fond de secours et repères modernes. Attribution cliquable, ODbL pour les données concernées, aucun préchargement massif des tuiles publiques. |
| [MapLibre GL JS](https://maplibre.org/maplibre-gl-js/docs/) | Bibliothèque existante | Moteur unique : conserver le catalogue et les fonctions existantes. |
| [Leaflet](https://leafletjs.com/) | Bibliothèque | Ne pas ajouter : recouvre les besoins déjà satisfaits par MapLibre. |
| [CARTO Basemaps](https://carto.com/basemaps/) / [conditions](https://carto.com/legal/basemap-terms/) / [crédits](https://carto.com/attribution/) | Service externe | Fond épuré facultatif ; conditions du 29/09/2026, clé nécessaire, quotas et attribution OSM + CARTO. Ne pas activer sans clé autorisée et justification par rapport à IGN. Aucun téléchargement massif. |
| [Allmaps](https://docs.allmaps.org/) / [intégration MapLibre](https://docs.allmaps.org/guides/plugins) | Web / bibliothèque facultative | Priorité : géoréférencer les plans anciens compatibles IIIF ; conserver annotations et points d'appui, mesurer les résidus, distinguer droits des images et données de géoréférencement. L'éditeur public publie les annotations en CC0 : ne pas y envoyer de documents ou positions sensibles. |
| [IIIF](https://iiif.io/get-started/how-iiif-works/) / [OpenSeadragon](https://openseadragon.github.io/) | Standard / bibliothèque facultative | Visionneuse haute définition à chargement de régions, à tester sur une archive réellement disponible et autorisée. Réutiliser la visionneuse existante avant d'ajouter une dépendance ; conserver légende, crédit, lien original et alternative accessible. |
| [Protomaps / PMTiles](https://docs.protomaps.com/pmtiles/maplibre) | Format / bibliothèque facultative | Option de résilience si les fonds externes deviennent insuffisants : archive locale à accès HTTP Range, sans serveur de tuiles distinct. Ne produire que depuis des données dont la licence autorise cette diffusion, jamais en aspirant les tuiles OSM ou CARTO. |

Le code d’intégration (zoom documentaire, IIIF statique, import Allmaps, PMTiles et CARTO facultatif) est préparé dans la PR #61 ; voir [documentation technique et limites](../CARTOGRAPHIE_EXTENSIONS.md). Les pilotes historiques restent à réaliser et la recette applicative locale est obligatoire.

Pilotes proposés (non réalisés) : 
- Plans 1832 et 1888 de la monographie A05 (voir [registre](SOURCES.md)) : vérifier les droits et la disponibilité IIIF ; sinon traiter localement avec QGIS/GDAL à partir des scans autorisés. Contrôler points d'appui indépendants, résidus et déformations ; aucune superposition publiée si le contrôle échoue.
- Une archive haute résolution réellement disponible : évaluer le zoom sur mobile et la bande passante ; charger à la demande, ne pas dupliquer les images sans justification.
- PMTiles : seulement si un besoin de disponibilité ou de performance est mesuré ; garder IGN et le repli existant d'ici là.

Toute nouvelle couche exige une tuile valide sur Champigneulles, provenance, date, licence, précision, emprise et CSP limitée aux origines nécessaires. Respecter AGENTS.md, les statuts de publication et le filtrage des localisations sensibles. Pour toute intégration applicative, exécuter la recette locale (typecheck, lint, tests, build, Playwright desktop/mobile) ; ne pas déclencher un déploiement public non autorisé.

## 6. Routine de recherche des agents

1. Lire le dossier local du lieu et le registre [SOURCES.md](SOURCES.md) avant de chercher.
2. Privilégier AD54, Gallica, FranceArchives, Limédia, Dolia et ADLFI selon la question ; consulter les publications et corpus médiévaux ensuite. Rechercher Champigneulles, Saint-Barthélemy, Saint-Barthélémy, Bellefontaine et variantes attestées ; désambiguïser les homonymes avec Lorraine/Nancy.
3. Interroger directement les sites ou API accessibles avec les outils disponibles ; sinon documenter le blocage et proposer un lien ou une requête manuelle. Ne pas imposer de clé payante, d'automatisation permanente, de RAG ou de nouveau service.
4. Recouper chaque résultat avec la source originale : titre, auteur, date, cote, page, URL, extrait, licence, précision géographique. Une notice n'est pas le document lui-même.
5. Pour une localisation, comparer la carte contemporaine, les vues réelles, les cartes anciennes et le relief ; respecter [PRESENT_PASSE.md](../PRESENT_PASSE.md).
6. Dédupliquer, corriger les contradictions, inscrire les découvertes dans SOURCES.md et le dossier du lieu. Arrêter lorsque les pistes pertinentes accessibles sont épuisées ou que les limites de budget/accès sont atteintes. Les résultats d'IA restent des pistes tant que la source n'est pas vérifiée.

## 7. Prompts de test comparatif

Soumettre la même question aux IA disponibles, sans transmettre de documents privés à un service externe sans accord. Noter la couverture locale, la validité des liens et cotes, les faits nouveaux corroborés, les hallucinations et le coût ; choisir les outils utiles plutôt que multiplier les abonnements.

### Saint-Barthélemy

> Recherche le village disparu de Saint-Barthélemy dans le vallon de Bellefontaine à Champigneulles (54). Identifie ses premières et dernières mentions, localisation, population, bâtiments, église, seigneurie, disparition et vestiges. Explore les variantes attestées et le latin. Remonte aux sources originales, recoupe les résultats, corrige les incohérences, cite date, cote, page et URL ; distingue attesté, plausible et inconnu. Termine quand les nouvelles pistes accessibles sont épuisées, avec les recherches restantes. N'invente aucune référence.

### Localisations passé/présent

> Identifie les lieux historiques de Champigneulles de la Préhistoire à 1500. Pour chacun, établis une localisation vérifiable, ce qui existe aujourd'hui, les repères modernes, cartes, photos, LiDAR et vestiges. Compare et corrige les correspondances ; indique l'incertitude et les sources. Ne publie pas de coordonnées sensibles ni de précision fictive.

### Archives oubliées

> Explore les chartes, cartulaires, pouillés, terriers, actes seigneuriaux, rapports archéologiques, monographies et bulletins savants relatifs à Champigneulles avant 1500. Recherche les variantes toponymiques attestées et les mentions indirectes dans les fonds voisins. Suis les bibliographies jusqu'aux sources originales, dédoublonne et fournis titre, auteur, date, cote, page, URL, accessibilité et pertinence. Arrête lorsque les pistes nouvelles accessibles sont épuisées. Ne fabrique aucune référence.

### Restitution vers 1350

> Décris l'apparence historiquement plausible de Champigneulles et Saint-Barthélemy vers 1350 : relief, eau, paysage, chemins, habitat, matériaux, religion, économie et vie quotidienne. Priorité aux preuves locales, puis analogies lorraines datées explicitement signalées. Confronte les hypothèses, corrige les anachronismes, donne les sources et classe chaque élément : attesté, plausible, hypothétique ou inconnu. Fournis une description exploitable pour une illustration, sans inventer de plan attesté.

## Références de vérification initiale

- [History Genie](https://history.genie.stanford.edu/) ; [Historians AI](https://historians.app/) : notices publiques repérées, utilisation non testée.
- [HIMANIS – IRHT](https://www.irht.cnrs.fr/fr/recherche/les-programmes-de-recherche/himanis).
- [Ressources manuscrits UQAM–IRHT](https://mss-irht.uqam.ca/ressources-numeriques-autour-de-letude-des-manuscrits-anciens-imprimes/).
- [Limédia – contenus](https://limedia.fr/nos-contenus).
- [BnF – wrappers Gallica](https://api.bnf.fr/fr/wrapper-python-pour-les-api-gallica).
- [HAL – documentation](https://api.archives-ouvertes.fr/docs).
- [Europeana – modalités de clé](https://pro.europeana.eu/page/get-api).
