import type { Corpus, Media, Period } from '../../../shared/schema';
import { CATEGORY_LABELS } from '../../../shared/logic';
import {
  depictedLabel, eventTitle, eventsOfPeriod, periodRange, placesAppearing, placesOfPeriod,
  restitutionsOfPeriod, sortedPeriods, srcSet, urlOf,
} from '../../app/content';
import { paths } from '../../app/router';

/** Une ligne cliquable du livre : un lieu (avec sa nature) ou un événement (avec sa date). */
export interface Entree { titre: string; detail: string; href: string }

/** Une double page : une époque, son image, son texte et ses repères. */
export interface Planche {
  id: string;
  nom: string;
  dates: string;
  texte: string;
  href: string;
  image: { src: string; legende: string; mention: string; ia: boolean } | null;
  lieux: Entree[];
  evenements: Entree[];
}

/** Images choisies pour ouvrir les époques ; à défaut, la première restitution publiée de la période. */
const IMAGES: Record<string, string> = {
  prehistoire: 'ia-lot-complementaire-14',
  protohistoire: 'ia-fourasse',
  antiquite: 'ia-lot-huit-02',
  'haut-moyen-age': 'ia-lot-huit-03',
  'moyen-age-central': 'ia-lot-complementaire-11',
  'bas-moyen-age': 'ia-bellefontaine-1350',
  renaissance: 'ia-lot-huit-06',
  'epoque-moderne': 'ia-lot-complementaire-07',
  xixe: 'ia-lot-complementaire-05',
  xxe: 'ia-lot-complementaire-06',
  contemporain: 'ign-vue2022',
};

/** Variante de 1 280 px : la page du livre n'en montre jamais davantage. */
function adresse(m: Media): string {
  return srcSet(m)?.split(', ').find((s) => s.endsWith(' 1280w'))?.replace(/ 1280w$/, '') ?? urlOf(m);
}

function imageDe(c: Corpus, p: Period): Planche['image'] {
  const m = c.media.find((x) => x.id === IMAGES[p.id]) ?? restitutionsOfPeriod(c, p)[0];
  // Le livre dessine l'image dans un canevas : seules les images servies par le site conviennent.
  if (!m || !m.url.startsWith('/')) return null;
  const date = depictedLabel(c, m);
  return {
    src: adresse(m),
    ia: m.aiGenerated,
    legende: m.title.replace(/ — vue \d+$/, ''),
    mention: m.aiGenerated ? 'Restitution IA, générée par intelligence artificielle' : [(m.credit || m.author).split(',')[0], date].filter(Boolean).join(', '),
  };
}

/**
 * Événements situés dans un lieu publié. Un titre qui répète seulement le nom du lieu n'apprend rien :
 * il ne sert que si l'époque n'a rien d'autre.
 */
function evenementsDe(c: Corpus, p: Period): Entree[] {
  const precis = new Map<string, Entree>(), vagues = new Map<string, Entree>();
  for (const e of eventsOfPeriod(c, p)) {
    const lieu = e.placeIds.map((id) => c.places.find((x) => x.id === id)).find((x) => x && x.category !== 'commune');
    if (!lieu) continue;
    const titre = eventTitle(e), liste = lieu.name.includes(titre) ? vagues : precis;
    if (!liste.has(titre)) liste.set(titre, { titre, detail: e.date.label, href: paths.place(lieu.id) });
  }
  return [...(precis.size ? precis : vagues).values()].slice(0, 5);
}

export function planches(c: Corpus): Planche[] {
  return sortedPeriods(c.periods).map((p) => {
    const nouveaux = placesAppearing(c, p);
    const lieux = [...nouveaux, ...placesOfPeriod(c, p).filter((x) => !nouveaux.includes(x))]
      .filter((x) => x.category !== 'commune' && x.category !== 'itineraire');
    return {
      id: p.id,
      nom: p.name,
      dates: periodRange(p),
      texte: p.description,
      href: paths.period(p.id),
      image: imageDe(c, p),
      lieux: lieux.slice(0, 5).map((x) => ({ titre: x.name, detail: CATEGORY_LABELS[x.category], href: paths.place(x.id) })),
      evenements: evenementsDe(c, p),
    };
  });
}
