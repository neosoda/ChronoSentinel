# Espace d’exploration modulable

## Choix d’architecture

Le frontend actif est `src/` (Dockerfile racine). Le frontend historique `frontend/` n'est pas modifié. L'espace `/explorer` utilise un arbre binaire de divisions horizontales et verticales et une géométrie normalisée. Les six panneaux sont des frères React à clés stables, afin que le changement de rectangle, d'ancrage ou de visibilité ne recrée pas l'instance MapLibre. Aucun paquet supplémentaire, aucun changement de données, de publication ou d'API.

React Resizable Panels convient aux séparateurs mais ne fournit pas seul le docking ; Dockview fournit un docking plus complet mais implique une dépendance et une intégration de composants supplémentaires ; dnd-kit couvre le déplacement mais pas le dimensionnement. Ce choix privilégie les composants et la pile déjà en place, avec un périmètre borné à six panneaux. La maintenance et les versions récentes des bibliothèques externes n'ont pas pu être vérifiées dans cet environnement.

## Utilisation

- Disposition : libre, lecture (récit majoritaire), cartographie, immersion (images), recherche documentaire (archives), personnalisée.
- Sur grand écran (>1280 px), glisser le titre d'un panneau vers un bord d'un autre, ou utiliser le menu Ancrer. Les séparateurs acceptent le pointeur et les touches fléchées ; Home/End vont aux bornes, double-clic centre la séparation.
- Réduire, masquer, agrandir temporairement ; la barre Panneaux restaure les éléments. Réinitialiser revient au défaut et efface la disposition personnalisée.
- En dessous de 1281 px, carte et frise avec tiroir documentaire latéral ; en dessous de 861 px, tiroir inférieur. Les panneaux peuvent occuper tout l'espace. L'ancrage libre est volontairement réservé aux grands écrans.
- Sélectionner un lieu rend ses images et archives disponibles. Les sources et avertissements d'incertitude restent issus des fiches publiques existantes. Aucune restitution ni localisation n'est ajoutée.
- La comparaison s'affiche temporairement sur la carte entière ; les dispositions ne modifient pas les paramètres de l'URL.

Les préférences (arbre, mode, masquages, réductions et dernier panneau compact) sont locales au navigateur, versionnées et validées à la lecture. Le mode personnalisé est conservé séparément. Le stockage n'est pas requis pour faire fonctionner le site. Les tailles des panneaux sont relatives ; les rapports stockés sont bornés à 18–82 %, complétés par des minima adaptatifs (cibles 190×100 px, réduites si la fenêtre l'exige). Les contenus défilent indépendamment. Les panneaux visuels restent 2D ; ce contrat de conteneur est réutilisable pour une future scène 3D, mais aucune scène 3D n'a été validée ici.

## Validation et limites

Contrôle isolé avant ajustement des tailles minimales : TypeScript strict sur le blob exact 1018d65ea496a7adc817f7416c29461f94e99f86, puis 11 904 configurations de géométrie vérifiées (modes, sous-ensembles visibles, ancrages, redimensionnements et sérialisation). Ce contrôle n'est pas le build applicatif ni la suite Vitest.

État : implémentation en revue, **pas de recette applicative complète**. Le clone et le registre npm sont injoignables depuis l'environnement de travail ; l'application publique n'a pas pu être ouverte, le navigateur connecté n'est pas accessible. Les captures avant/après réelles ne sont pas produites. Ne pas fusionner avant exécution sur un environnement autorisé.

```sh
npm ci
npm run validate:data
npm run typecheck
npm run lint
npm test
npm run build
npm run test:e2e
```

La suite `tests/unit/workspaceLayout.test.ts` couvre les invariants de l'arbre ; `tests/e2e/workspace.spec.ts` contient la matrice 390×844, 768×1024, 1366×768, 1920×1080, 2560×1440, 3840×2160, les modes, l'ancrage clavier et glisser-déposer, les séparateurs, les préférences et le tactile. Les tests existants sont conservés, sauf l'assertion de présence DOM du panneau de navigation (masqué au lieu d'être démonté).

Capturer avant sur le commit de référence 8540a1ec193c8e22cedbf9935d4598ca3eb0b6b2, puis après sur la branche de revue. Vérifier visuellement les six résolutions, les contrôles clavier et tactiles, les contenus longs, l'absence de débordements involontaires, les légendes, l'état hors ligne, l'alignement du comparateur, la caméra et les performances avant validation. Les tests automatisés ne remplacent pas cette revue. Ne pas considérer les cibles WCAG ou performances comme démontrées en l'absence de mesures.
