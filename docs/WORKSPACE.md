# Espace d’exploration modulable

> **Remplacé le 12/12/2026** par la carte plein écran de la refonte v3 (décision D-25, [REFONTE_V3.md](REFONTE_V3.md)). Document conservé pour mémoire ; le code correspondant a été retiré.

## Choix d’architecture

Le frontend actif est `src/` (Dockerfile racine). Le frontend historique `frontend/` n'est pas modifié. L'espace `/explorer` utilise un arbre binaire de divisions horizontales et verticales et une géométrie normalisée. Les six panneaux sont des frères React à clés stables, afin que le changement de rectangle, d'ancrage ou de visibilité ne recrée pas l'instance MapLibre. Aucun paquet supplémentaire, aucun changement de données, de publication ou d'API.

Les documentations officielles consultées le 10/12/2026 montrent que [React Resizable Panels](https://github.com/bvaughn/react-resizable-panels) propose séparateurs clavier, grilles et espaces à onglets déplaçables ; sa documentation avertit que le déplacement DOM peut réinitialiser certains états du navigateur. [Dockview](https://dockview.dev/docs/) offre un docking complet, [navigation clavier](https://dockview.dev/docs/advanced/keyboard/) et [annonces accessibles](https://dockview.dev/docs/advanced/accessibility/). [dnd-kit](https://dndkit.com/react/guides/sensors/) couvre les capteurs pointeur/clavier, mais ne constitue pas seul un gestionnaire de redimensionnement. Choix : six conteneurs DOM stables, rectangles CSS, aucune nouvelle dépendance ni complexité de fenêtres flottantes ; Dockview reste une alternative si les besoins dépassent ce périmètre. Compatibilité d'intégration et performances comparées non mesurées.

## Utilisation

- Disposition : libre, lecture (récit majoritaire), cartographie, immersion (images), recherche documentaire (archives), personnalisée.
- Sur grand écran (>1280 px), glisser le titre d'un panneau vers un bord d'un autre, ou utiliser le menu Ancrer. Les séparateurs acceptent le pointeur et les touches fléchées ; Home/End vont aux bornes, double-clic centre la séparation.
- Réduire, masquer, agrandir temporairement ; la barre Panneaux restaure les éléments. Réinitialiser revient au défaut et efface la disposition personnalisée.
- En dessous de 1281 px, carte et frise avec tiroir documentaire latéral ; en dessous de 861 px, tiroir inférieur. Les panneaux peuvent occuper tout l'espace. L'ancrage libre est volontairement réservé aux grands écrans.
- Sélectionner un lieu rend ses images et archives disponibles. Les sources et avertissements d'incertitude restent issus des fiches publiques existantes. Aucune restitution ni localisation n'est ajoutée.
- La comparaison s'affiche temporairement sur la carte entière ; les dispositions ne modifient pas les paramètres de l'URL.

Les préférences (arbre, mode, masquages, réductions et dernier panneau compact) sont locales au navigateur, versionnées et validées à la lecture. Le mode personnalisé est conservé séparément. En disposition Libre au format compact, recharger la page conserve le panneau choisi. Un nouveau lien vers un lieu ouvre sa fiche. Le stockage n'est pas requis pour faire fonctionner le site. Les tailles des panneaux sont relatives ; les rapports stockés sont bornés à 18–82 %, complétés par des minima adaptatifs (cibles 190×100 px, réduites si la fenêtre l'exige). Les contenus défilent indépendamment. Les panneaux visuels restent 2D ; ce contrat de conteneur est réutilisable pour une future scène 3D, mais aucune scène 3D n'a été validée ici.

## Validation et limites

Contrôle isolé final sur le blob exact 8a6f10c6cd29ebaabf3ababe27d1913e43783a5c : compilation TypeScript stricte réussie, puis 59 520 configurations géométriques vérifiées (modes, sous-ensembles visibles, ancrages, redimensionnements, sérialisation et tailles minimales pour quatre tailles desktop). Le script de contrôle, qui importait le module retiré par D-25, a été supprimé le 23/12/2026 (historique Git). Ce contrôle n'est pas le build applicatif ni la suite Vitest.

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
