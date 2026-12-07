# ChronoSentinel — Maquettes haute fidélité, lot 02

**Statut : proposition pour validation humaine.** Aucun déploiement, développement définitif, ni validation scientifique. Ce lot ne remplace pas les références artistiques déjà approuvées (README.md). Il utilise les ressources du dépôt qui sont effectivement disponibles.

## Évolution demandée le 2026-12-07
Le comparateur passé/présent devient prioritaire dès V1. Pour la prochaine itération, intégrer carte aérienne et repères modernes, photo contemporaine réelle datée, bascule Aujourd'hui/époque et curseur uniquement si appariement vérifié. Sinon côte à côte ou état documentaire. Ces exigences ne signifient pas que les maquettes ou le prototype existants ont été modifiés. Voir [PRESENT_PASSE.md](../PRESENT_PASSE.md).

## Ouvrir le prototype

- Version modifiable : `prototype-v2/index.html`, `style.css`, `app.js`, à ouvrir dans un navigateur depuis le clone. Les chemins relatifs réutilisent les illustrations et le relief existants. Si le navigateur interdit les ressources locales, servir la racine du dépôt (`python -m http.server 8000`) puis ouvrir `http://localhost:8000/docs/design/prototype-v2/index.html`.
- Version autonome HTML et captures PNG : fournies dans le lot de livraison téléchargeable. Aucun build, package npm, backend, service IA, moteur 3D ou compte.
- Navigation : accueil → atlas (frise, repères, fiche) → visite → trois vues → six notices → dossier → atlas. Les autres époques ouvrent un état de recherche, pas une visite fictive.

## Direction artistique

Le musée est un récit visuel, pas un jeu ou un tableau de bord. Illustrations dominantes, marque compacte dérivée du compas du logo existant, serif éditoriale, navigation discrète, bronze réservé à l’action et au temps actif. Les légendes de restitution restent visibles. Références de conception : [Google Earth Voyager](https://maps.google.com/intl/fr_in/earth/education/explore-earth/) pour le parcours cartographique guidé, [Museum of the World](https://artsandculture.google.com/experiment/the-museum-of-the-world/zgGAGPpSNAynjg) pour la chronologie, [Histovery](https://ifdigital.institutfrancais.com/en/professional/histovery) pour l’immersion patrimoniale et [OldMapsOnline](https://www.oldmapsonline.org/fr/maps/about-oldmapsonline) pour la comparaison. Recherche documentaire, pas d’audit visuel intégral de ces produits.

## Décisions et limites historiques

- Source des images : `docs/illustrations/saint-barthelemy/{01-hameau,02-vers-1350,04-vue-immersive}.png`. Images IA candidates, non validées. Le cadrage exclut les encarts cartographiques et légendes d’origine pour ne pas afficher de localisation conjecturale trompeuse ; nouvelle légende persistante. L’habitation est un recadrage de la vue immersive, pas un déplacement. La continuité architecturale entre les deux concepts n’est pas démontrée. Les hotspots sont narratifs, pas des coordonnées ni des identifications exactes de bâtiments.
- Les repères du GeoJSON sont réutilisés ; la maison forestière (6.1341, 48.72176) est moderne, la Fourasse (6.16379, 48.72474) approximative. Aucune localisation archéologique précise de Saint-Barthélemy. Secteur de travail d’environ 2 km, non assimilable à l’emprise du village.
- Grille WGS84 avec contours 10 m dérivés du MNT IGN 0,50 m de la Fourasse : reprojection EPSG:2154 vers 4326, interpolation bilinéaire, résolution d’affichage 1000×560, simplification graphique de 1,7 px. Pas d’extrapolation vers Bellefontaine. Emprise approximée graphiquement depuis le polygone du GeoJSON. Le bouton de fond aérien déclenche une requête WMS IGN volontaire (réseau externe, attribution). Réception réelle non testée ; état hors ligne vérifié. Aucun fond fictif. La vue actuelle appariable n’est pas disponible, donc la comparaison est documentaire et non un curseur d’images alignées. Pas de panoramas ni de son validé ; le contrôle son explique cette limite.
- Sources historiques : `docs/histoire/SAINT_BARTHELEMY.md`, `SOURCES.md`, `docs/CARTOGRAPHIE.md`, `docs/illustrations/BIBLE_SAINT_BARTHELEMY.md`. Les droits, les archives originales et le MNT du vallon restent à obtenir/valider. Aucun nouveau fait historique affirmé.

## Recette et itérations

Chromium 144.0.7559.96, Playwright, 1920×1080, 1024×768 et 390×844, DPI 1. Le navigateur de travail bloque les navigations file:// et HTTP ; les tests chargent en mémoire le HTML/CSS/JS avec les mêmes images encodées en WebP et simulent l’erreur WMS. Ce ne sont pas des tests de déploiement.

1. Passe initiale : accueil trop étroit sur desktop, grille seule, navigation et fiche testées.
2. Critique/amélioration 1 : titres en deux lignes sur grand écran, fond hors ligne enrichi avec contours IGN, secteur de travail distingué, frise mobile remontée, focus conservé après modification des couches.
3. Critique/amélioration 2 : alignement du fond et des repères, densité du panneau cartographique, légendes, tailles de cibles, recadrage explicite, contraste des commandes et placement des hotspots. Captures relues sur les trois formats.

Résultats : trois tailles passées, pas de débordement horizontal ni d’erreur JavaScript observés dans les parcours testés ; ouverture/fermeture clavier de la fiche, parcours des vues, comparaison, filtres d’époque, couches, indisponibilité du WMS et accès dossier vérifiés. Les captures des écrans et états principaux ont été produites en PNG. WCAG 2.2 AA : base sémantique, navigation clavier, focus visible, contrastes de palette, alternative textuelle, cible de 44px sur commandes principales et respect de la préférence de mouvement réduit ; **audit complet et lecteur d’écran non effectués**. Tests à compléter : réception WMS, vrais appareils tactiles, lecteurs d’écran, performance réelle et droits. Le plein écran et la lecture audio ne sont pas validés en conditions réelles.

## Porte de validation

CS-006/007 restent ouverts. Valider visuellement les trois interfaces puis compléter les scènes cohérentes, la carte moderne et le dossier historique avant l’implémentation React/TypeScript. Aucun merge ni déploiement automatique. Les captures sont des rendus de prototype, pas des reconstitutions scientifiques.
