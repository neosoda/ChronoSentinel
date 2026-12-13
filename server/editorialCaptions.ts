import type { Corpus } from '../shared/schema';

// Valeurs du corpus précédant la relecture du 13 décembre 2026.
// Une légende modifiée dans l’administration est conservée.
export const previousCaptions: Readonly<Record<string, string>> = {
  "photo-boite-livres-bellefontaine": "Date de prise de vue non renseignée. Version web : orientation et conversion colorimétrique si nécessaires, redimensionnement et compression ; original conservé.",
  "photo-gare-2022": "Photographie du 24 février 2022. Version web : orientation et conversion colorimétrique si nécessaires, redimensionnement et compression ; original conservé.",
  "photo-gare-2009": "Photographie du 8 mai 2009. Version web : orientation et conversion colorimétrique si nécessaires, redimensionnement et compression ; original conservé.",
  "photo-gambrinus-2007": "Décembre 2007. Selon l'auteur, les Grands Bureaux ont été détruits en 2009. Version web : orientation et conversion colorimétrique si nécessaires, redimensionnement et compression ; original conservé.",
  "photo-cpa-champigneulles-1904": "Carte postale éditée entre 1904 et 1914 (A. Haas). Emplacement de la prise de vue non établi. Version web : orientation et conversion colorimétrique si nécessaires, redimensionnement et compression ; original conservé.",
  "photo-cpa-rue-charlemagne": "Carte postale éditée entre 1913 et 1930. Version web : orientation et conversion colorimétrique si nécessaires, redimensionnement et compression ; original conservé.",
  "photo-cpa-rue-bellefontaine": "Carte postale éditée entre 1918 et 1930 (Daniel Delboy). La rue de Bellefontaine mène au vallon ; point de vue exact non établi. Version web : orientation et conversion colorimétrique si nécessaires, redimensionnement et compression ; original conservé.",
  "ia-bellefontaine-1350": "Image générée par IA, concept artistique hypothétique : ni le plan, ni l'emplacement, ni l'architecture du village ne sont connus.",
  "ia-fourasse": "Image générée par IA ; le rempart n'est pas daté et ses structures ne sont pas connues.",
  "photo-mairie-arriere-2010": "Photographie du 15 novembre 2010. Version web : orientation et conversion colorimétrique si nécessaires, redimensionnement et compression ; original conservé.",
  "photo-brasserie-2022": "Photographie du 24 février 2022. Version web : orientation et conversion colorimétrique si nécessaires, redimensionnement et compression ; original conservé.",
  "ia-lot-complementaire-01": "Image de reconstitution générée par IA, hypothétique. La construction de la maison forestière vers 1863 est rapportée ; l’aspect en 1870 et le cadrage sont à vérifier.",
  "ia-lot-complementaire-02": "Image de reconstitution générée par IA, hypothétique. Lien avec la brasserie à examiner ; architecture et point de vue non vérifiés.",
  "ia-lot-complementaire-03": "Image de reconstitution générée par IA, hypothétique. Selon l’office de tourisme, un moulin est construit vers 1350 et reconstruit en 1862 ; les détails de cette vue vers 1500 sont conjecturaux.",
  "ia-lot-complementaire-04": "Image de reconstitution générée par IA, hypothétique. Moulin situé dans le secteur du futur domaine du château de Bas ; aspect et continuité entre les vues non démontrés.",
  "ia-lot-complementaire-05": "Image de reconstitution générée par IA, hypothétique. Disposition des industries, canal, gare et paysage non vérifiée.",
  "ia-lot-complementaire-06": "Image de reconstitution générée par IA, hypothétique. Aspect de la gare, matériel ferroviaire et cadrage non vérifiés.",
  "ia-lot-complementaire-07": "Image de reconstitution générée par IA, hypothétique. Architecture, jardins, roue et cadrage de cette scène non vérifiés.",
  "ia-lot-complementaire-08": "Image de reconstitution générée par IA, hypothétique. Emplacement non localisé ; atelier, matériel et gestes représentés non attestés.",
  "ia-lot-complementaire-09": "Image de reconstitution générée par IA, hypothétique. Date de disparition, état des ruines, architecture et étang en 1650 non établis.",
  "ia-lot-complementaire-10": "Image de reconstitution générée par IA, hypothétique. Une église est mentionnée dans l’édition de 1130 ; plan du village, église et paysage représentés non établis.",
  "ia-lot-complementaire-11": "Image de reconstitution générée par IA, hypothétique. Une église est mentionnée dans l’édition de 1130 ; maisons, cimetière, église et point de vue non établis.",
  "ia-lot-complementaire-12": "Image de reconstitution générée par IA, hypothétique. Selon le récit municipal, un premier détachement américain entre dans la ville le 15 septembre 1944 ; rue, accueil, personnages et véhicules représentés sont hypothétiques.",
  "ia-lot-complementaire-13": "Image de reconstitution générée par IA, hypothétique. H204 est décrit dans un inventaire mais non visualisé ; paysage, vestiges et chronologie de disparition non établis.",
  "ia-lot-complementaire-14": "Image de reconstitution générée par IA, hypothétique. Évocation générale, sans site précis ni preuve d’un village représenté à cet emplacement.",
  "ia-lot-complementaire-15": "Image de reconstitution générée par IA, hypothétique. Évocation de la maison forte médiévale à l’emplacement du futur Château de Haut ; la date vers 1300 et l’architecture représentée restent à étayer.",
  "ia-lot-complementaire-16": "Image de reconstitution générée par IA, hypothétique. Le dossier décrit un chœur de 1618 et une nef de 1774 ; l’apparence de cette scène reste à confronter aux sources.",
  "ia-lot-huit-01": "Image générée par IA, hypothétique. La mention de l’église en 1130 ne documente pas l’intérieur des habitations en 1350 ; foyer, objets, famille et architecture sont hypothétiques.",
  "ia-lot-huit-02": "Image générée par IA, hypothétique. Évocation générale : aucun lieu précis ni plan local ne sont établis ; ce n’est pas une restitution du site Au Sarrazin.",
  "ia-lot-huit-03": "Image générée par IA, hypothétique. La donation vers 940 est connue par une tradition tardive à vérifier ; bâtiments, église, population et implantation ne sont pas attestés.",
  "ia-lot-huit-04": "Image générée par IA, hypothétique. Foyer, outils, vêtements, activités et organisation du logement sont des choix illustratifs sans preuve locale ; continuité avec l’autre vue non démontrée.",
  "ia-lot-huit-05": "Image générée par IA, hypothétique. La chapelle est documentée ; son emplacement précis, ses abords et le cadrage de cette scène restent à vérifier.",
  "ia-lot-huit-06": "Image générée par IA, hypothétique. Le plan de gestion signale des étangs aménagés au XVIe siècle ; l’identification, la forme et l’emplacement de celui-ci vers 1600 sont inconnus.",
  "ia-lot-huit-07": "Image générée par IA, hypothétique. Le fort est daté de 1879–1883 selon le dossier ; topographie, plan, vue et éléments visibles ne sont pas authentifiés.",
  "ia-lot-huit-08": "Image générée par IA, hypothétique. Le fort est daté de 1879–1883 selon le dossier ; bâtiments, abords et angle de vue restent hypothétiques.",
  "media-charte-gauzelin-938": "Reproduction photographique de l’original conservé à Vienne, Cod. Ser. nov. 12672. WebP fourni, 773 × 2020 pixels, sans restitution IA."
};

const alternatePreviousCaptions: Readonly<Record<string, string>> = {
  "ia-lot-complementaire-01": "Restitution hypothétique générée par IA. La construction de la maison forestière vers 1863 est rapportée, mais son aspect en 1870 et le point de vue restent à vérifier.",
  "ia-lot-complementaire-05": "Restitution hypothétique générée par IA. La disposition des usines, du canal et de la gare, ainsi que l’aspect du paysage, n’ont pas été vérifiés.",
  "ia-lot-complementaire-10": "Restitution hypothétique générée par IA. L’édition de l’acte de 1130 mentionne une église, mais le plan du village, l’aspect de l’église et le paysage représentés ne sont pas établis.",
  "ia-lot-huit-01": "Restitution hypothétique générée par IA. La mention de l’église en 1130 ne renseigne pas sur l’intérieur des habitations de 1350. Le foyer, les objets, la famille et l’architecture relèvent de l’hypothèse.",
  "ia-lot-huit-05": "Restitution hypothétique générée par IA. La chapelle est documentée, mais son emplacement précis, ses abords et le point de vue de cette image restent à vérifier."
};

export function refreshEditorialCaptions(corpus: Corpus, seed: Corpus): boolean {
  const published = new Map(seed.media.map(m => [m.id, m]));
  let changed = false;
  for (const media of corpus.media) {
    const target = published.get(media.id);
    if (!target || !Object.hasOwn(previousCaptions, media.id) || (media.caption !== previousCaptions[media.id] && media.caption !== alternatePreviousCaptions[media.id]) || media.caption === target.caption) continue;
    media.caption = target.caption;
    changed = true;
  }
  return changed;
}
