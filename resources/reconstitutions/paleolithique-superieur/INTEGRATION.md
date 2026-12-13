# Intégration du Paléolithique supérieur — publiée

**Décision de publication : Neo, auteur des 29 images, a validé le lot et autorisé sa diffusion le 13/12/2026** (revue humaine requise par la décision D-24). Les 29 médias `ia-pal-sup-01…29` et 29 restitutions `rec-pal-sup-*` sont au statut `publie`, avec mention IA obligatoire à l'affichage. Ils sont rattachés à la commune (pas au site précis des Pestiférés) et à l'intervalle de navigation 45 000–12 000 av. J.-C. Cet intervalle ne date pas les scènes. Les sources R06, R36 et R38 distinguent la preuve locale du contexte régional et national. L'interface existante (Préhistoire, dossier communal, visionneuse) est réutilisée. Aucun nouvel emplacement, comparaison appariée, événement ou période n'est créé. Les variantes WebP 640/1280/plein ont été générées hors runtime dans `public/media/reconstitutions/paleolithique-superieur/` ; les originaux restent non servis dans ce dossier.

## Prévisualisation hors diffusion

Depuis la racine, avec Python et Pillow :

```sh
python scripts/prepare-paleolithique-web.py
```

Le script vérifie les empreintes des originaux et génère trois WebP par scène dans `assets-source/paleolithique-superieur/`, hors serveur public.

## Publication — effectuée sur décision de Neo (13/12/2026)

1. ~~Confirmer les droits de diffusion et la sélection exacte~~ **Fait : Neo, auteur des 29 images, a confirmé les droits et la sélection intégrale le 13/12/2026.**
2. Pour les seuls IDs approuvés, mettre à jour les statuts des médias et restitutions, la licence et le registre de décision D-24 ; ajouter les IDs à la liste fermée dans `tests/unit/logic.test.ts`. Adapter les tests de préparation pour distinguer approuvés et non approuvés. Ne pas élargir automatiquement la liste.
3. Étendre la migration additive de `server/store.ts` pour les seuls IDs approuvés (médias et restitutions), sans écrasement des textes administrés ni recréation d'éléments supprimés. Tester la migration sur un volume existant, la réexécution idempotente et les suppressions.
4. `npm run seed`, puis `python scripts/restitutions-web.py` : les fichiers publics ne sont générés que pour les médias publiés. Committer les variantes WebP correspondantes.
5. Exécuter typecheck, lint, validate:data, tests unitaires, build et recette Playwright desktop/mobile sur le runner autorisé. Vérifier la galerie Préhistoire et le dossier communal, l'ouverture de la visionneuse, le marquage IA, les liens et l'absence de fichiers publics non approuvés.
6. Fusionner et déployer seulement après autorisation. Ne pas remplacer le volume de production.

La présente publication n'est pas une validation historique des scènes : chaque image reste une évocation hypothétique, affichée avec la mention IA. Les étapes 2 à 5 ci-dessus ont été exécutées (statuts, liste D-24, migration `server/store.ts`, génération WebP, validations). Aucun changement de production hors fusion de la branche.
