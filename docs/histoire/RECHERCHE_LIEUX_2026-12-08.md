# Lieux connus et points d'intérêt : enrichissement du 08/12/2026

Demande de Neo : une carte plus complète, des lieux connus mieux racontés, une interface facile à utiliser. Méthode : skill `recherche-historique`, du présent vers le passé (OSM et photographies datées d'abord), aucune coordonnée ni date inventée.

## Ce qui a été ajouté au corpus (`data/seed/curation.json`)

| Lieu | Géométrie (source) | Sources principales | Certitude |
|---|---|---|---|
| Parc du Château de Bas | OSM way 152636444 | DREAL (site classé 1955), office de tourisme | Attesté |
| Moulin des Générations | OSM way 116580247 | Office de tourisme | Plausible (date « 1350 » rejetée comme hypothétique) |
| Monument aux morts | OSM way 223124379 | Wikipédia, Commons (photo 2012) | Attesté |
| Monument aux résistants | OSM node 7258283283 | Commons (photo 2012) | Attesté |
| Ancien cimetière (avec ossuaire) | OSM way 141695250, node 12957264776 | Wikipédia | Attesté |
| Pavés de mémoire de la famille Dago | OSM node 13027308923 | Wikipédia | Attesté, localisation approximative |
| Canal de la Marne au Rhin | OSM ways 704355557, 302772776, 302772775, 1105704963, découpés à la limite communale | Wikipédia | Attesté |
| Bel'Étang | OSM way 86113018 | AgroParisTech, circuit balisé | Attesté |
| Obélisque de Bernard Lorentz | OSM node 7308847133 | AgroParisTech | Attesté |
| Pépinière, arboretum et pisciculture de Bellefontaine | OSM node 8669511476 | AgroParisTech | Attesté, approximatif |
| Chapelle Notre-Dame-de-Pitié (disparue) | aucune | POP Palissy PM54001119–21, office de tourisme | Attesté, non localisé |
| Faïencerie (disparue) | aucune | Commons (pots à pharmacie de musée) | Plausible, non localisé |
| Papeterie (disparue) | aucune | Wikipédia, rue de la Papeterie | Plausible, non localisé |
| Hauts-fourneaux, fonderie et forges | aucune | Wikipédia, monographie 1888 | Plausible, non localisé |

Fiches existantes enrichies : église Saint-Epvre, châteaux de Bas et de Haut, brasserie, fort de Frouard, Malpierre, maison forestière ; liens entre lieux (« À découvrir aussi »). Six personnes, vingt-quatre événements, cinq récits (dont la légende de saint Arnoul, marquée « Récit, légende » et « inconnu ») et dix photographies Commons (Garitan, Ji-Elle ; CC BY-SA) ont été ajoutés.

## Contradictions conservées

- Démolition de la chapelle Notre-Dame-de-Pitié : 1936 ou 1937 selon les sources.
- Retour des statues de saint Pierre et saint Paul à l'église : 1989 ou 1992.
- Surface du parc du Château de Bas : 11,6 ha (DREAL) ou 13 ha (office de tourisme).
- Nombre de fusillés de la Malpierre : 62 ou 63 ; on affiche « au moins 62 ».
- Faïencerie : vers 1700 ou 1711.
- Voltaire et le Château de Bas (1758) : l'office de tourisme fait de Louis XV le beau-père de Stanislas ; c'est l'inverse (Louis XV est son gendre). Anecdote laissée « plausible » en attendant la correspondance de Voltaire.

## Points ouverts

- Localiser la papeterie, les forges et la faïencerie : géoréférencer le plan de la monographie de 1888 et le cadastre napoléonien (`docs/cartographie/cadastre-napoleonien`).
- Emplacement de la chapelle Notre-Dame-de-Pitié et du château Guignon : aucune source de position trouvée.
- Date de déplacement du monument aux morts (1938) et inauguration (1922 ou 1923) : à confirmer aux archives municipales.
- MemorialGenWeb (listes des morts) : page anti-robot, non contournée ; à consulter manuellement.

## Accès techniques

Les instances Overpass publiques étaient bannies ou en panne depuis le conteneur ; les objets OSM ont été lus par l'API 0.6 (`api.openstreetmap.org/api/0.6/way/ID/full.json`) via le navigateur de Neo. Commons : API `imageinfo` + `extmetadata` pour auteur, licence et date.
