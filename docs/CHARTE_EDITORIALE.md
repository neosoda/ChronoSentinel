# Charte éditoriale de ChronoSentinel

ChronoSentinel est un musée numérique consacré à Champigneulles, de la Préhistoire à nos jours. Sa signature est « Explorez les lieux. Traversez les siècles. ».

## Écrire pour les visiteurs

Le lecteur peut être un habitant, un élève ou une personne qui ne connaît pas la commune. Partir d'un lieu, d'un document ou d'un événement concret. Expliquer les termes rares au premier usage. Laisser le récit suivre la chronologie ou le sujet, sans imposer un gabarit identique à chaque fiche. Alterner phrases brèves et développements lorsque le sujet le demande. Ne pas inventer de souvenirs, témoignages ou réactions.

Un titre nomme son sujet. Un paragraphe apporte une information. Les adjectifs ne remplacent ni un détail ni une source. Éviter les slogans secondaires, les oppositions forcées, les questions rhétoriques en série et les énumérations mécaniques. Juger les expressions dans leur contexte : « au cœur » peut désigner une position réelle. Ne pas chercher à tromper un détecteur d'IA.

## Histoire et preuve

Appliquer le [skill historique](../.agents/skills/recherche-historique/SKILL.md). Conserver les dates, les lieux, les personnes, les références et les niveaux de preuve A–X ainsi que les contradictions. Distinguer une source consultée d'un inventaire, une mention d'une preuve matérielle, un fait d'une interprétation. Attribuer explicitement les traditions et récits rapportés. Une date de restitution n'est pas une date d'observation.

Ne modifier ni archive originale, ni transcription, ni citation. Toute rectification factuelle exige une source adaptée, une mise à jour des références concernées et une trace dans le dossier historique. En cas de contradiction non résolue, ne pas choisir arbitrairement une date. Les restitutions conservent leur mention IA, leurs limites et leurs crédits ; aucune image ne prouve l'état ancien d'un lieu. Ne pas dévoiler les localisations sensibles.

Les contenus éditoriaux vivent dans `data/seed/curation.json` (ou dans les données sources historiques selon leur provenance). Régénérer `data/seed/corpus.json` avec `npm run seed`. Les notes de recherche, statuts, IDs et contrats ne sont pas des champs rédactionnels à simplifier.

## Interface

Préférer « Carte », « Époques », « Lieux », « Archives », « Sources », « Restitution », « Comparer ». Un bouton dit ce qu'il fait. Un état vide indique ce qui manque ; une erreur propose une action utile. Ne pas afficher un nom de composant, une version future, un message d'exception brut ou une fonctionnalité indisponible comme une rubrique du musée. L'administration conserve les précisions techniques nécessaires à son usage.

Éliminer les surtitres qui répètent le titre. Laisser la photographie, la carte ou le texte dominer. Un nombre, une icône ou un badge doit aider à lire, choisir ou comprendre une preuve. Ne pas supprimer les marques de certitude, les crédits, les légendes, le focus clavier ou les alternatives textuelles. Suivre le [système graphique](DESIGN_SYSTEM.md) ; tester les écrans sur mobile et ordinateur, y compris au clavier.

## Exemples

| Avant | Après |
|---|---|
| 40 lieux, chacun avec son dossier | Les lieux de Champigneulles |
| Le saviez-vous ? | Récits et anecdotes |
| Remonter le temps | L’époque |
| Comparaison documentaire : superposition exacte impossible. | Les images ne permettent pas une superposition exacte. |
| La hauteur de chaque trait représente le nombre de lieux et d’événements documentés. | Afficher les époques et leurs dates, sans graphique décoratif. |
| Exploration 3D indisponible | Ne pas afficher cette rubrique tant qu'aucune visite 3D n'est disponible. |

## Contrôle avant livraison

- [ ] Le texte est utile, naturel, précis et compréhensible hors contexte technique.
- [ ] Les faits, citations, références, incertitudes, droits et identifiants sont conservés.
- [ ] Les sources et le corpus généré concordent ; les changements factuels éventuels sont documentés.
- [ ] Chaque titre, action et état vide a une fonction distincte ; pas de promesse non tenue.
- [ ] Les interfaces restent lisibles sur mobile et ordinateur, au clavier et avec les technologies d'assistance.
- [ ] Les contrôles du dépôt et la relecture du diff ont été exécutés ; les limites sont signalées.

Faire une seconde lecture après intégration. Corriger les défauts constatés et recommencer jusqu'à deux passes sans problème significatif. Un contrôle non exécuté n'est jamais un résultat positif.
