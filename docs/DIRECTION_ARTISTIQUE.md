# Direction artistique — réalisme patrimonial
## Intention
Faire ressentir un lieu réel, à hauteur humaine : pierre irrégulière, bois marqué par les outils, enduits usés, sols humides, nuances des feuillages, vallée et lumière cohérentes. Références de qualité : environnements naturalistes de jeux d'exploration modernes et musées 3D, sans copier leurs assets ni leurs interfaces. Ambiance lorraine, non médiévale-fantasy.

## Fabrication
- Architecture : références d'archéologie du bâti local/régional et comparaisons contemporaines, profils de toiture, charpentes, ouvertures, assemblages, maçonnerie, portes, seuils et débords réellement modélisés. Variations d'usure raisonnables, pas de répétition évidente ni de façades en simple texture plane.
- Matériaux : textures PBR avec albedo, normal, roughness et AO selon besoin ; pierre, bois, torchis, terre et chaume sont des pistes à justifier par analogies. Échelle des texels cohérente, joints et reliefs lisibles en gros plan. Pas d'ombres peintes dans les albedos.
- Terrain : microrelief naturel sur MNT réel, transitions terre/herbe, chemins suivant les pentes et l'écoulement, limites de végétation organiques ; correction du terrain moderne uniquement documentée.
- Nature : espèces compatibles avec le milieu et la période étudiée, variations d'âge et silhouette, sous-bois crédible, instancing, LOD ; ne pas recopier une forêt moderne en certitude médiévale.
- Lumière : ciel physique ou HDRI licenciée, exposition filmique, ombres de contact, lumière indirecte précalculée si utile, fog discret et eau crédible ; éviter bloom fort, couleurs artificielles et brouillard masquant la pauvreté des assets.
- Son : ruisseau, vent, oiseaux et activité humaine seulement si cohérente, sources licenciées, réglage indépendant. Pas de musique forcée.

## Portes qualité
1. Moodboard avec provenance et licences + références architecturales régionales et planche de matériaux.
2. Un asset héros (habitation ou chapelle conjecturale) avec vue rapprochée, silhouette et détail technique ; revue de proportions et d'anachronismes.
3. Tranche verticale photoréaliste : même environnement rendu à hauteur humaine, en vue aérienne et depuis un chemin ; captures réellement issues du moteur navigateur, pas des images IA.
4. Revue comparée des trois angles : bâtiments identiques, même plan, relief et orientation ; pas de clipping, flottement, texture étirée, répétition manifeste, grille ou primitive visible. Revue de jour à exposition fixe.
5. Validation visuelle humaine avant extension. Si refus : corriger asset/lumière/terrain, refaire les mêmes captures. Une belle image hors ligne ne valide pas le rendu temps réel.

Les dix illustrations du corpus sont des concepts artistiques, non des plans de fouilles ou des textures à projeter sur des cubes. Elles ne fixent ni le nombre de bâtiments ni leur position.
