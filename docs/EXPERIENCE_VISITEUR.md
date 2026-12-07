# Expérience visiteur et conception du produit

## Concept
Un musée numérique contemplatif, pas un jeu. L'immersion vient de la qualité des images, du récit et de la continuité des lieux. Le site et l'application sont une même application Web responsive ; pas d'application native au MVP.

## Du présent vers le passé
Le visiteur reconnaît d'abord le territoire actuel : carte satellite/aérienne, chemins, routes, relief, bâtiments ou autres repères modernes documentés. Depuis une fiche, il ouvre une photographie contemporaine datée puis bascule vers une restitution historique du même cadrage. Curseur accessible si les vues sont suffisamment appariées ; boutons Aujourd'hui / époque et côte à côte sinon. La localisation, l'orientation et le statut des hypothèses restent visibles. Ce parcours est prioritaire dès V1 ; voir [PRESENT_PASSE.md](PRESENT_PASSE.md).

## Hiérarchie du musée
Le visiteur entre dans Champigneulles, puis choisit une époque ou un lieu. Saint-Barthélemy est le premier chapitre disponible ; le nom de la commune domine la page d'accueil. Prévoir Préhistoire, âge du Fer, Antiquité, Moyen Âge, époque moderne, industrielle et contemporaine. Les dossiers de recherche peuvent être consultés avant que les visites existent. Aucune localisation fictive sur la carte générale.

## Structure proposée
- Accueil : titre Champigneulles à travers les siècles, identité ChronoSentinel, visuel représentatif de plusieurs époques et action Explorer Champigneulles ; encart séparé pour le premier voyage.
- Explorer : carte contemporaine du territoire communal et frise chronologique générale ; seules les destinations disponibles ouvrent une visite. Les autres peuvent être signalées comme projets sans bouton trompeur.
- Lieu : contexte historique, carte actuelle, repères modernes, photo datée ou indisponibilité explicite, comparaison passé/présent, période, niveau de certitude, choix Visite ou Dossier.
- Visite : image dominante, nom de la scène, flèches accessibles, mini-carte ou schéma narratif, bouton retour, progression, hotspots discrets.
- Dossier : archives communales et dossiers propres à chaque lieu, chronologie locale, archives, bibliographie, preuves et hypothèses, provenance des illustrations.
- À propos : méthode, crédits, limites, contact éventuel.

## Parcours pilote
Accueil → Explorer → vallon de Bellefontaine aujourd'hui → comparaison avec Saint-Barthélemy vers 1350 (secteur incertain) → vue générale → chemin d'arrivée → cœur du hameau → habitation → lieu de culte conjectural → eau/forêt et mémoire → dossier historique. Ce séquencement est une proposition narrative et non une carte de fouilles. Permettre aussi une exploration libre des scènes liées et un retour direct au sommaire.

## Interaction
Une scène est une image accompagnée de données, pas un espace 3D. Chaque flèche est liée à une autre scène ; le retour est possible. Les hotspots ouvrent une notice courte avec approfondissement et source. La mini-carte représente une position réelle uniquement si vérifiée ; sinon elle affiche le secteur ou un schéma hypothétique identifié. Les vues de détail peuvent être des scènes sans coordonnées.

Préserver les liens partageables vers le lieu/la scène, navigation navigateur, boutons texte/clavier, focus après transition, alternatives aux hotspots, lisibilité mobile et mouvement réduit. Ne pas masquer des éléments importants avec les commandes. Pas de compte ni d'onboarding.

## Démarche design
Avant le code, produire et comparer des maquettes d'accueil, carte et visite desktop/mobile avec les vraies images candidates ; choisir une direction visuelle avec le porteur du projet. Puis intégrer une tranche verticale et la contrôler par captures navigateur. Pas de design générique, carrousel gadget ou fausse 3D. La V1 et la V2 doivent rester utilisables sans panoramas, audio ou moteur d'exploration 3D.
