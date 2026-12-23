# Charte éditoriale de ChronoSentinel

ChronoSentinel est un musée numérique consacré à Champigneulles, de la Préhistoire à nos jours. Sa signature est « Explorez les lieux. Traversez les siècles. ».

## Écrire pour les visiteurs

Le lecteur peut être un habitant, un élève ou une personne qui ne connaît pas la commune. Partir d'un lieu, d'un document ou d'un événement concret. Expliquer les termes rares au premier usage. Laisser le récit suivre la chronologie ou le sujet, sans imposer un gabarit identique à chaque fiche. Alterner phrases brèves et développements lorsque le sujet le demande. Ne pas inventer de souvenirs, témoignages ou réactions.

Un titre nomme son sujet. Un paragraphe apporte une information. Les adjectifs ne remplacent ni un détail ni une source. Éviter les slogans secondaires, les oppositions forcées, les questions rhétoriques en série et les énumérations mécaniques. Juger les expressions dans leur contexte : « au cœur » peut désigner une position réelle. Ne pas chercher à tromper un détecteur d'IA.

## Histoire et preuve

Présenter explicitement ChronoSentinel comme un projet indépendant et amateur à vocation pédagogique, ouvert aux corrections, non comme une publication scientifique validée. Indiquer que les recherches peuvent comporter des erreurs, omissions et approximations. Toute restitution IA publiée porte une mention accessible et un filigrane incrusté dans les variantes web (« Restitution historique · Générée par IA ») ; aucune archive ni photographie authentique ne doit être filigranée par ce pipeline. Les originaux sont conservés.

Appliquer le [skill historique](../.agents/skills/recherche-historique/SKILL.md). Conserver les dates, les lieux, les personnes, les références et les niveaux de preuve A–X ainsi que les contradictions. Distinguer une source consultée d'un inventaire, une mention d'une preuve matérielle, un fait d'une interprétation. Attribuer explicitement les traditions et récits rapportés. Une date de restitution n'est pas une date d'observation.

Ne modifier ni archive originale, ni transcription, ni citation. Toute rectification factuelle exige une source adaptée, une mise à jour des références concernées et une trace dans le dossier historique. En cas de contradiction non résolue, ne pas choisir arbitrairement une date. Les restitutions conservent leur mention IA, leurs limites et leurs crédits ; aucune image ne prouve l'état ancien d'un lieu. Ne pas dévoiler les localisations sensibles.

Les contenus éditoriaux vivent dans `data/seed/curation.json` (ou dans les données sources historiques selon leur provenance). Régénérer `data/seed/corpus.json` avec `npm run seed`. Les notes de recherche, statuts, IDs et contrats ne sont pas des champs rédactionnels à simplifier.

## Interface

Préférer « Carte », « Époques », « Lieux », « Archives », « Sources », « Restitution », « Comparer ». Un bouton dit ce qu'il fait. Un état vide indique ce qui manque ; une erreur propose une action utile. Ne pas afficher un nom de composant, une version future, un message d'exception brut ou une fonctionnalité indisponible comme une rubrique du musée. L'administration conserve les précisions techniques nécessaires à son usage.

Éliminer les surtitres qui répètent le titre. Laisser la photographie, la carte ou le texte dominer. Un nombre, une icône ou un badge doit aider à lire, choisir ou comprendre une preuve. Ne pas supprimer les marques de certitude, les crédits, les légendes, le focus clavier ou les alternatives textuelles. Suivre le [système graphique](DESIGN_SYSTEM.md) ; tester les écrans sur mobile et ordinateur, y compris au clavier.

## Vocabulaire et formulations

- **À privilégier** : mots simples et concrets (« Carte », « Époques », « Lieux », « Archives », « Sources », « Restitution », « Comparer », « repère actuel », « photographie datée »).
- **À éviter hors contexte précis** : tics promotionnels ou mécaniques (« au cœur de », « immersion unique », « expérience immersive », « voyage fascinant », « véritable témoignage », « patrimoine vivant », « point d’ancrage », « socle », « brique »), oppositions artificielles (« ce n’est pas seulement X, c’est Y »), énumérations systématiques par trois.
- **Jamais dans l’interface publique** : notes internes de traitement d’image (« Version web : redimensionnement et compression… »), chemins du dépôt Git (`docs/...`), identifiants techniques ou consignes d’édition (« à vérifier », « source primaire à obtenir », « dans le corpus ») présentés tels quels dans une phrase éditoriale.

## Exemples avant / après

| Avant | Après |
|---|---|
| 40 lieux, chacun avec son dossier | Les lieux de Champigneulles |
| Le saviez-vous ? | Récits et anecdotes |
| Remonter le temps | L’époque |
| Cadre de la restitution de Saint-Barthélemy vers 1350. | Forges du vallon de Bellefontaine, bois de Haye, bataille de 1407 et village de Saint-Barthélemy. |
| Photographie du 24 février 2022. Version web : orientation et conversion colorimétrique si nécessaires, redimensionnement et compression ; original conservé. | *(La date figure déjà dans le surtitre de la figure ; aucune mention de pipeline n’est affichée au visiteur.)* |
| Existence : Inconnu *(sur le Centre ancien)* | Inconnu *(ou niveau de documentation sans préfixe « Existence : »)* |
| Comparaison documentaire : superposition exacte impossible. | Les images ne permettent pas une superposition exacte. |
| La hauteur de chaque trait représente le nombre de lieux et d’événements documentés. | Afficher les époques et leurs dates, sans graphique décoratif. |
| Exploration 3D indisponible | Ne pas afficher cette rubrique tant qu'aucune visite 3D n'est disponible. |

## Grille de validation anti-slop

- [ ] Le texte est utile, naturel, précis et compréhensible hors contexte technique.
- [ ] Les faits, citations, références, incertitudes, droits et identifiants sont conservés.
- [ ] Aucune note interne (pipeline image, chemin de dépôt, TODO de vérification, jargon de développement) n’est exposée au public.
- [ ] Les mentions de restitution IA sont claires sans être répétées trois fois de suite sur la même vignette.
- [ ] Les sources et le corpus généré concordent ; les changements factuels éventuels sont documentés.
- [ ] Chaque titre, action et état vide a une fonction distincte ; pas de promesse non tenue.
- [ ] Les interfaces restent lisibles sur mobile et ordinateur, au clavier et avec les technologies d'assistance.
- [ ] Les contrôles du dépôt et la relecture du diff ont été exécutés ; les limites sont signalées.

Faire une seconde lecture après intégration. Corriger les défauts constatés et recommencer jusqu'à deux passes sans problème significatif. Un contrôle non exécuté n'est jamais un résultat positif.
