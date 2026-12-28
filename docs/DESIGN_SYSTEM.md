# Design system « Atlas documentaire » (refonte v3)

Source unique : [`src/styles/tokens.css`](../src/styles/tokens.css). Les composants (`src/ui/`, `src/styles/components.css`) et les pages (`src/styles/pages.css`, `src/styles/map.css`) n'emploient que des variables ; aucune couleur ni taille n'est écrite en dur hors des jetons, sauf les voiles photographiques (dégradés `rgb(10 12 9 / …)`) et les surfaces flottantes de la carte.

L'administration (`/admin`) garde son apparence : `src/admin.css` porte ses propres variables, limitées à `.admin` et `.login`.

## 1. Principes

1. **Le document d'abord.** Les images (photographies datées, cartes, restitutions) occupent le plein cadre ; l'interface se retire.
2. **Deux ambiances, un seul système.** Sombre (charbon) pour les pages dominées par les images : accueil, carte, visionneuse, couvertures. Clair (ivoire et pierre) pour la lecture : dossiers, chapitres, index, archives. Les deux se basculent par `.theme-dark` / `.theme-light`, qui redéfinissent les mêmes variables sémantiques.
3. **Une seule couleur d'action.** Le cuivre (patine du métal ancien) marque l'action et l'actif. Le vert forêt et la patine sont réservés aux niveaux de preuve.
4. **La preuve est un code visuel stable.** Chaque niveau a une forme (pas seulement une couleur), identique sur la carte, les listes, les dossiers et le plan de situation.
5. **Pas d'artifice.** Ni dégradé violet, ni verre partout, ni parchemin simulé, ni police médiévale, ni émoji. Seule exception : le livre de l'accueil (D-29), dont les pages ont l'aspect du papier. Le verre dépoli est limité aux éléments flottants sur la carte ou l'image.

## 2. Jetons

### Couleurs de base

| Famille | Jetons | Usage |
|---|---|---|
| Charbon | `--c-charcoal-0…4` | Fonds sombres (accueil, carte, visionneuse, pied de page) |
| Ivoire et pierre | `--c-ivory`, `--c-stone-1…3` | Fonds de lecture, surfaces |
| Encre | `--c-ink-1…3` | Texte sur fond clair (contraste ≥ 7:1, 4,5:1 pour `ink-3`) |
| Papier | `--c-paper-1…3` | Texte sur fond sombre |
| Cuivre | `--c-copper`, `--c-copper-ink`, `--c-copper-light` | Action, actif, liens d'accent, focus |
| Forêt | `--c-forest`, `--c-forest-light` | « Attesté » |
| Patine | `--c-patina` (#4a6960), `--c-patina-light` | « Plausible » (assombrie pendant la refonte pour atteindre 4,5:1 sur ivoire) |
| Rouille | `--c-rust`, `--c-rust-light` | « Rejeté », erreurs |

### Variables sémantiques (à utiliser dans les composants)

`--bg`, `--surface`, `--surface-2`, `--text`, `--text-2`, `--text-3`, `--line`, `--line-strong`, `--accent`, `--accent-text`, `--on-accent`, `--focus`, `--scrim`, `--primary-bg`, `--primary-fg`, `--primary-hover`, `--cert-atteste`, `--cert-plausible`, `--cert-hypothetique`, `--cert-inconnu`, `--cert-rejete`. Elles changent de valeur avec `.theme-light` / `.theme-dark`, y compris pour une section claire imbriquée dans une page sombre (et l'inverse).

### Typographie

| Rôle | Police | Jetons |
|---|---|---|
| Titres, récit, citations | Newsreader (variable, axe de taille optique) | `--font-serif` |
| Interface, légendes, données | Instrument Sans (variable) | `--font-sans` |

Échelle : `--fs-2xs` (12 px) → `--fs-display` (`clamp(3.5rem, 1rem + 10vw, 10rem)`). Interlignages `--lh-tight`, `--lh-title`, `--lh-ui`, `--lh-read`. Mesure de lecture `--measure: 66ch`. Polices auto-hébergées (`@fontsource-variable`, aucune requête externe). L'italique utilise le fichier « wght » (64 ko) plutôt que « opsz » (147 ko) : il ne sert qu'aux signatures et citations.

Au-delà de 2200 px et 3200 px de large, `html` passe à 118,75 % puis 150 % : toute l'interface, exprimée en `rem`, grandit sur les grands écrans et la 4K.

### Espacement, formes, profondeur, mouvement

- Espacements `--s-1` (4 px) à `--s-10` (128 px), gouttière fluide `--gutter`, conteneurs `--wrap` (82 rem) et `--wrap-wide` (104 rem).
- Rayons `--r-1` (2 px, documents), `--r-2` (6 px, surfaces flottantes), `--r-pill` (boutons, puces).
- Cible tactile `--target: 44px` (au-dessus du minimum WCAG 2.2 de 24 px).
- Ombres `--sh-float` (sur la carte et les images), `--sh-raise` (sur fond clair).
- Durées `--dur-1…3`, `--dur-slow` ; courbes `--ease-out`, `--ease-inout`. Sous `prefers-reduced-motion: reduce`, toutes les durées tombent à 0 et le livre de l'accueil change d'état sans animation.
- Plans `--z-map-ui`, `--z-sheet`, `--z-header`, `--z-dialog`.

## 3. Composants

| Composant | Fichier | États couverts |
|---|---|---|
| Boutons `.btn`, `.btn-primary`, `.btn-ghost`, `.btn-quiet`, `.btn-icon` | components.css | repos, survol, actif, focus visible, désactivé, libellé long (retour à la ligne dans les dossiers) |
| Puces `.chip` (filtres, raccourcis) et segments `.seg` | components.css | `aria-pressed` / `aria-selected`, compteur, défilement horizontal sans retour à la ligne |
| Marque de preuve `CertaintyMark`, `CertaintyLabel` | `src/ui/Certainty.tsx` | attesté (disque plein), plausible (disque cerclé), hypothèse (cercle pointillé), inconnu (point d'interrogation), rejeté (barré) ; mêmes formes que les repères MapLibre |
| Mention IA `AiNotice` | `src/ui/Figure.tsx` | complète (« Restitution IA · hypothèse, pas une preuve ») ou compacte ; obligatoire sur toute image générée, y compris vignettes et visionneuse |
| Image `Picture` | `src/ui/Figure.tsx` | `srcset` 640/1280/plein, chargement différé, priorité haute pour l'image principale, repli neutre « Image momentanément indisponible » si l'hébergeur est injoignable |
| Figure documentaire `Figure` | `src/ui/Figure.tsx` | nature du document et date, légende, crédit et licence, agrandissement |
| Visionneuse `Viewer` | `src/ui/Viewer.tsx` | zoom molette / double clic / `+` `-` `0`, déplacement, `←` `→`, `i` (notice), `Échap` ; notice ouverte d'emblée sur grand écran, image d'abord sur téléphone avec la mention IA conservée |
| Plan de situation `Locator` | `src/ui/Locator.tsx` | SVG hors ligne : limite communale et géométrie du lieu (zone pointillée si l'emplacement est incertain) |
| Recherche globale `SearchDialog` | `src/ui/SearchDialog.tsx` | `/` ou `Ctrl+K`, combobox + listbox, flèches, Entrée, suggestions à vide, groupes Lieux / Époques / Événements / Personnages, aucun résultat |
| Livre de l'accueil `Livre` | `src/ui/livre/` | image fixe, scène prête, ouverture, livre ouvert (table, époque), tour de page, une page à la fois sur écran étroit, sans WebGL 2, mouvement réduit, économie de données ; pages doublées en HTML pour le clavier et les lecteurs d'écran |
| Coquille `Shell` | `src/ui/Shell.tsx` | lien d'évitement, en-tête collant (transparent sur l'accueil), barre d'onglets au pouce sur mobile, pied de page masqué pendant le chargement (pas de décalage de mise en page) |
| États `Loading`, `Failure`, `.empty-note` | Shell.tsx, components.css | chargement, erreur réseau avec nouvel essai, silence documentaire explicite (« aucune date n'a été inventée ») |
| Frise `.timeline` | components.css | événement, date rejetée barrée, niveau de preuve, sources |
| Registre `.ledger` | components.css | cartes et sources : date, titre, disponibilité, actions |

## 4. Règles d'usage

- Une restitution IA n'apparaît jamais sans `AiNotice` ni sous l'étiquette d'une photographie ou d'une archive. Son crédit indique « Image générée par IA ».
- Une comparaison « alignée » (curseur ou fondu) n'est proposée que si les deux couches sont géoréférencées ; sinon la comparaison est documentaire, sans curseur.
- Toute fonction indisponible est absente ou décrite comme telle (ex. : fonds cartographiques injoignables → « rendu hors ligne »). Le relief 3D est l'inclinaison du terrain MapLibre, pas un modèle 3D.
- Ajouter une couleur ou une taille : créer d'abord le jeton, puis l'utiliser. Vérifier le contraste (4,5:1 pour le texte, 3:1 pour les éléments graphiques) et lancer `npm run test:e2e` (contrôle axe-core inclus).
