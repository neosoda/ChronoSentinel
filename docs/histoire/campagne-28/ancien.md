# Les gestes des potiers et les terres de Saint-Barthélemy

Journal du 28 décembre 2026. [Inventaire de conservation](ancien.json) avec adresses, repères, tailles et empreintes. Neuf fichiers contrôlés, quatre PDF et cinq tableurs, rattachés à trois références connues. Consultation locale, hors Git. Les figures et les plans ne sont pas repris sur le site.

## Les Pestiférés, une enquête à partir des fragments

**CS28-P1 (A pour les objets décrits).** Le lotissement de la Talinthe rattache la fouille de 1986 à l'entrée du vallon de Bellefontaine. Le [catalogue](https://aprab.org/supplements/CeramiqueLorraine/catalogue/07-CHAMPIGNEULLES%20-%2025/07-CHAMPIGNEULLES%20-%2025.pdf) reproduit une carte IGN et un plan au 1/1 000 d'après Boura et al. La figure 2 décrit une emprise de fouille. Elle ne permet de tracer ni une rue ancienne ni le contour d'une maison. Aucun cadrage contemporain établi.

R06, F. Thiériot, T. Klag et M.-P. Koenig, *La céramique du Bronze final en Lorraine*, supplément 14 au Bulletin de l'APRAB, 2025, ISBN 978-2-958503-54-3. [Notice éditoriale](https://www.aprab.org/supplements.html) et [annexes numériques](https://aprab.org/supplements/CeramiqueLorraine/) consultées. Le volume imprimé de 498 pages reste à consulter. Étude du mobilier par Ph. Mervelet et V. Blouet, fouille sous la responsabilité de F. Boura. Site 25, ensemble 1, phase lorraine 2, Bz D selon l'annexe 1 de M.-P. Koenig (Inrap), ligne 10. Les planches 15 à 20 sont référencées. Aucune licence ouverte constatée pour les annexes. Demander l'autorisation de l'APRAB avant reproduction.

Les numéros suivants sont ceux de la base publiée, sans équivalence établie avec un inventaire de musée. Repères dans les exports du 18 décembre 2011 de T. Klag (Inrap), annexe 2. Les lignes incluent l'en-tête.

| N° | Tesson, ligne | Décor, ligne témoin et RefInvent | Lecture de la fiche |
|---|---:|---|---|
| 1 | 1506 | 3713 et 3757, 6595 | Sur le haut d'un vase arrondi, trois sillons voisins côtoient de fines rainures verticales. |
| 2 | 1507 | 3761, 6596 | Des cercles concentriques accompagnent de petites bosses en relief et des rainures. |
| 23 | 1528 | 3793, 6617 | Une rangée de points imprimés accompagne deux sillons. La comparaison avec des grains de riz décrit la forme des marques. |
| 107 | 1610 | 3823–3824, 6702 | Deux gestes se lisent sur ce fragment de céramique grossière. Le potier a incisé des traits obliques sur le rebord et imprimé du doigt une rangée de creux sur l'épaule, la partie arrondie du vase. |

La notice 7/45 recense aussi deux vases miniatures du niveau inférieur (MV-003 et MV-004) et un fragment de peson PE-003, marqué « HS ». Ne leur attribuer ni usage précis ni assemblage commun. Pour toute illustration, confronter les profils aux planches, relever les échelles et les parties conservées. Contenu, couleurs et volumes complets restent à documenter.

**CS28-P2 (A pour le calcul, cause de l'écart inconnue).** Le texte annonce 214 individus décorés et la figure 3 en annonce 217. Le tableur original de la figure, lignes 13–23, donne 157 en pâte fine et 60 en pâte grossière. Le détail des exports permet de reproduire ce deuxième résultat.

1. Filtrer la ville et le site 25. Tesson donne 480 numéros distincts, 320 fins et 160 grossiers.
2. Décor contient 306 lignes et Décor position 231. Plusieurs motifs ou positions peuvent concerner le même récipient. Chaque fichier contient 222 valeurs distinctes de RefInvent avant filtrage.
3. Le champ « Ne pas décompter » écarte les numéros 309, 367, 442, 488 et 496. Le champ distinct « NePasDécompter » vaut toujours zéro ici. Les deux exports donnent ensuite les mêmes 217 références. Le rapprochement avec Tesson retrouve 157 et 60. Ces fichiers proviennent de la même étude.
4. Le total de 222 dans la grille des décors de la figure 3 compte des catégories de décor. Sa coïncidence numérique avec le nombre brut de références ne justifie pas de les confondre. Demander aux auteurs l'origine du 214 et la règle d'exclusion.

[Contrôle local](ancien.py) exécuté avec Python et xlrd 2.0.2. Les neuf empreintes et les décomptes concordent. Les documents originaux sont nécessaires au rejeu.

## Le vallon, la forêt et les terres cultivées

**CS28-H1.** Depuis la maison forestière actuelle, le vallon de Bellefontaine donne un repère général. [S06](https://als.univ-lorraine.fr/wp-content/uploads/fichiers-seances-passees/2022/2022-04-14/Le_massif_forestier_objet_pertinent_pour.pdf#page=11), M. Georges-Leroy, J. Bock, E. Dambrine et J.-L. Dupouey, *Revue Géographique de l'Est*, 49/2-3, 2009, mise en ligne le 1er avril 2013, Association des Géographes de l'Est, copie hébergée par l'Université de Lorraine. Usage personnel scientifique et pédagogique non commercial avec attribution selon la première page.

- Figure 7 contrôlée, PDF p. 11, dessin d'avril 2010. Les quelque 6 000 ha de traces agraires antiques concernent le massif étudié. La carte regroupe Moyen Âge et époque moderne. Impossible d'y isoler les champs du hameau en 1350.
- PDF p. 12, § 22 et 26. Les auteurs décrivent une donation de Mathieu II à l'église de Toul en 1225 et renvoient à Lepage 1843, p. 253–254 (B, pièce à retrouver). Ils envisagent un lien entre certains parcellaires et Saint-Barthélemy ou Clairlieu (C). Ils rapportent des cultures aux XVIe et XVIIe siècles et un abandon vers le milieu du XVIIe siècle d'après Lepage 1879 (B, même filiation documentaire).
- § 23–24. Demander aux AD54 B 11980, copie de 1705 d'une carte de 1613, et B 11800, plan de 1755. Vérifier leur couverture du vallon. La première carte est partielle. Reprendre le rapprochement des Naudin, folios 8 et 10, avec Cassini 111 et 142 et les minutes d'état-major 52 et 69. Aucun nouveau calage.

**CS28-H2.** [R04](https://productionfer.sciencesconf.org/data/pages/book_productionfer_fr.pdf#page=66), R. Jeannot, M. Leroy et O. Girardclos (programme, graphie « Girarclos » au résumé), *Les espaces de production de fer brut et leur environnement*, MSHE Besançon, 14–16 octobre 2025, Sciencesconf, droits de diffusion à vérifier. PDF p. 66 contrôlée. Les charbons de Noirval-Bonnefontaine proviennent de plus de vingt contextes de la fouille de 2013. Le hêtre domine cet échantillon de combustible médiéval. Conserver la diversité possible de la forêt dans les scènes. Résumé seulement.

## Journal des pistes ouvertes

- « Le Val Saint-Barthélemy » et « Lepage 1879 ». La [notice de la Librairie Alphabets](https://www.livre-rare-book.com/book/29196412/_202201177) signale une planche d'Émile Roussel à la p. 94 des *Mémoires* de 1879, 3e série, VII, sur les héritages du Val. **CS28-H3, piste indirecte**. Demander aux Bibliothèques de Nancy les p. 81–129, la table des planches et le hors-texte déplié, marges comprises. Comparer titre, auteur, échelle, légende et fondations avec H204. L'identité des deux cartes reste inconnue. Gallica, service Issues puis année 1879, écran intermédiaire puis 403. Internet Archive, deux requêtes sur le titre et l'année, volume non retrouvé.
- AD54, inventaire H, ancienne URL A02 renvoyant du HTML. Demander H203 avec les dates de la copie et H204 en entier. TELMA 118146, écran de contrôle. Maintenir les arbitrages du [dossier](../ACTES_MEDIEVAUX.md), notamment le rejet du faux de 1156.
- [Éditions de l'Université de Lorraine](https://editions.univ-lorraine.fr/edul/catalog/book/b9782384512263), sommaire S07 consulté, chapitre 3 sans accès direct repéré. Demander à l'Inrap et au SRA les rapports R11 de Dohr et Leroy (2015, 353 p.) et R10 de Boura et al. (1986, 21 p.), avec inventaires et lieu de dépôt. Aucune demande envoyée.
