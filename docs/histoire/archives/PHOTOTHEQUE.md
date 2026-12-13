# Photothèque documentaire — lot d'acquisition du 13 décembre 2026

## Traitement

La photothèque est un nouvel onglet de la page Archives (`/archives/photos`), limité aux photographies et cartes postales publiées. Recherche par lieu, date, auteur et texte, filtres par nature, crédits, zoom et liens vers les dossiers existants. Aucun média IA dans ce catalogue.

Le script `scripts/phototheque-web.py` traite les 9 notices déjà publiées qui correspondent aux acquisitions vérifiées (dont trois cartes déjà présentes) : contrôle SHA-256 et taille, orientation EXIF, conversion sRGB si profil présent, WebP jusqu'à 640/1280/2560 px selon la largeur réelle, sans agrandissement ni recadrage. Les originaux ne sont ni modifiés ni déplacés ; les dérivés n'ont pas de métadonnées EXIF/GPS. Les crédits et liens de licence sont conservés. Un manifeste contient les empreintes des originaux et dérivés.

Les deux cartes BnF montrant des entrepôts à Épinal restent dans le fonds documentaire comme contexte industriel ; ne pas créer de localisation locale fictive. La carte de la rue de Bellefontaine est rattachée à la commune, pas au village médiéval disparu. Les dates d'édition des cartes sont des intervalles, pas des dates exactes de prise de vue.

Trois nouvelles notices sont créées au statut `a_verifier` : deux vues de 2022 (dont une à identifier précisément), une vue aérienne ancienne non datée (droits d'origine à vérifier). Les images bloquées et doublons perceptuels ne sont pas publiés. Aucun filtre de restauration, colorisation ni génération IA appliqué.

## Génération et recette

Depuis la branche de contribution, sur une machine disposant des originaux Git et de Pillow, avec les dépendances Node installées :

```sh
python scripts/test-phototheque-web.py
python scripts/phototheque-web.py
npm run seed
npm run validate:data
npm run typecheck
npm run lint
npm test
npm run build
npm run test:e2e
```

Vérifier les images réellement produites, notamment les cartes dans leur cadre entier, la conformité colorimétrique, le zoom, les filtres clavier/mobile, les licences et la séparation IA/photos. Puis versionner uniquement les fichiers générés de `public/media/phototheque/`, `data/seed/curation.json`, `data/seed/corpus.json`, `docs/histoire/archives/acquisition/phototheque-web.json`. Le script est réexécutable et ne publie pas les nouveaux brouillons.

Le volume administré reste la source de vérité : un volume déjà édité ne doit pas être écrasé par le seed. Prévoir un import simulé et une fusion éditoriale contrôlée si nécessaire (règle D-22). Ne pas supprimer le volume. Ne pas déployer ni fusionner avant réussite des contrôles et revue.

## Limites de cette contribution

Le connecteur permet les modifications textuelles du dépôt, mais le clone binaire depuis le conteneur de traitement est inaccessible (DNS). Les dérivés du lot doivent donc être générés sur une copie de travail autorisée ; aucun contrôle visuel des originaux, test Node ou test de navigateur n'est déclaré réussi ici.
