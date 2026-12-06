# Design system / ChronoSentinel

## Fondations

| Jeton | Valeur | Usage |
|---|---|---|
| `--ink` | `#131B17` | fond charbon forestier |
| `--panel` | `#1B2821` | panneaux et navigation |
| `--paper` | `#F5EEE0` | texte ivoire |
| `--muted` | `#C0C6B6` | légende et texte secondaire |
| `--gold` | `#E4BB79` | action, focus, époque sélectionnée |
| Méthode | `#E8E1D2` | section claire calcaire |

Typographie : Georgia / Times New Roman pour les titres (éditoriale, poids normal, interligne 1,08) ; system-ui / Segoe UI pour l’interface (16 px, interligne 1,55). Police système, aucun chargement distant. Espacements principaux : 8, 12, 16, 24, 32, 48, 80 px. Rayons 3–5 px. Icône de compas inspirée du SVG de marque existant, sans nouveau logo complet.

## Composants et états

- `brand`, navigation, lien d’évitement : actif et focus visible.
- `primary`, `secondary` : action bronze, alternative sombre, survol/focus/désactivé.
- `photo` : cadre responsive, image candidate, alt, légende de certitude indépendante.
- `timeline` : cinq périodes, état actif textuel et visuel, catalogue indisponible explicite.
- `map-art`, `pin`, `legend` : repère moderne (losange), approximatif/hypothétique (cercle ou tirets), provenance et attribution. Pas de distinction par couleur seule. `atlas-side` : fiche, action, couches, comparaison.
- `scene-top`, `hotspot`, `stepper`, `mini-dots` : exploration illustrative, accès alternatif aux POI, séquence numérotée non cartographique.
- `dialog`, dossier : fermeture Échap, retour du focus, contenu sourcé, états d’incertitude lisibles.

## Mouvement et responsive

Fondu de scène 380 ms ; zoom cartographique 350 ms ; aucun mouvement décoratif ou automatique. `prefers-reduced-motion` désactive les animations et transitions. Desktop : photo et carte dominantes, fiche latérale ; tablette : panneau compact ; mobile : navigation haute, frise avant l’atlas, fiche sous la carte, commandes tactiles. Les recadrages sont propres à la taille d’écran et ne représentent pas de changement de pose. Les futures scènes React doivent garder les contenus/POI séparés du rendu, conserver des routes partageables et rendre l’option 3D indépendante.

## Parcours de référence

Accueil → frise/atlas → sélection du Moyen Âge → fiche Saint-Barthélemy → visite au sol → aérienne / détail → notice → carnet → sources → retour. La comparaison et le son sont des états de conception limités aux médias effectivement disponibles.
