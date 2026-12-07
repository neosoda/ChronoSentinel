# Critères de recette — cibles, non résultats

## Visuel et historique
Trio aérien/chemin/cœur cohérent, revue de la bible, proportions, relief et orientation, mêmes éléments entre vues, lumière et saison compatibles, aucune anomalie IA flagrante, anachronisme non signalé ou localisation trompeuse. Validation humaine bloquante pour publication. Légendes, alt, sources, statut et droits pour chaque illustration ; assertions factuelles reliées aux preuves. MNT adéquat et métadonnées si restitution géoréférencée revendiquée ; conversion numérique aller-retour <1 m et points indépendants, non assimilés à une précision historique.

## Fonctionnel V1–V2
Le titre principal, la carte, la chronologie et les archives concernent Champigneulles dans son ensemble. Vérifier la distinction entre dossier de recherche et visite disponible, l'accès au premier chapitre et le retour au portail général. Les sept périodes doivent être présentes sans inventer des visites, des dates ou des points géographiques.
npm ci, lint, typecheck, unit, build et Docker reproductibles. Validation des schémas, ID, assets, sources, liens et coordonnées. E2E Playwright desktop/mobile : accueil → carte/frise → lieu → dossier ; V2 : visite → scène suivante/retour → POI → carte → retour, lien direct et navigation navigateur. Au moins 5 POI documentés en V2. Pas de lien mort, d'erreur console critique, ni de faux curseur géographique. Captures réelles desktop/mobile comparées aux maquettes choisies ; pas de confusion entre image conceptuelle et capture du site.

## Comparaison passé/présent (V1)
Chaque lieu publié indique son repère moderne ou sa zone d'incertitude, ses sources cartographiques et le statut de la photographie actuelle. Pour chaque paire, vérifier date, provenance, droits, orientation, cadrage, points d'appui et limites ; aucune image IA présentée comme photo actuelle. Curseur uniquement si appariement visuel démontré ; sinon côte à côte ou état documentaire. Tester la bascule Aujourd'hui/époque, clavier, tactile, légendes persistantes, lien carte et état sans photo ; aucune coordonnée de village inventée. Le pilote Bellefontaine doit être reconnaissable par des repères réels et ne doit pas confondre la maison forestière avec la chapelle.

## Performance
Cibles initiales à mesurer : LCP ≤2,5 s sur profil mobile simulé documenté ; CLS ≤0,1 ; page initiale ≤3 Mo transférés hors tuiles externes, images responsives et lazy loading ; scène suivante préchargée de manière bornée. Mesurer navigateur, résolution, profil réseau, cache et poids. Ajuster sur preuves sans sacrifier la qualité ; pas de seuil FPS d'un moteur 3D au MVP.

## Accessibilité et sécurité
390/768/1440 px, clavier/focus, contrastes AA, mouvement réduit, alt, accès aux contenus sans hotspots ni carte, erreurs réseau, audio opt-in si présent. Aucun secret, traceur, service payant critique ou contenu externe non autorisé. Tester CSP, dépendances, healthcheck, rollback, non-root.

V3 : panorama continu testé aux raccords/pôles, alternative 2D, audio muet initialement, transcription et droits. V4 : extension multi-époques, dates et limites visibles, pas de fausse correspondance. V5 : recette spécifique uniquement après décision explicite. Rapport avec commandes, versions, résultats observés et captures. Aucun test applicatif exécuté à cette phase documentaire.
