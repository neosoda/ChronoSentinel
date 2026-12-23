import type { Corpus, Media, Period, Place, Reconstruction } from '../../shared/schema';
import { formatYear, overlaps } from '../../shared/logic';

/** Regroupement des catégories en thèmes lisibles pour le visiteur. */
export const THEMES: { id: string; label: string; categories: string[] }[] = [
  { id: 'monuments', label: 'Châteaux et monuments', categories: ['batiment_ancien', 'monument', 'quartier'] },
  { id: 'religieux', label: 'Églises et mémoire', categories: ['patrimoine_religieux', 'village_disparu'] },
  { id: 'industrie', label: 'Industrie et transports', categories: ['patrimoine_industriel', 'ancien_commerce'] },
  { id: 'nature', label: 'Nature et eau', categories: ['patrimoine_naturel'] },
  { id: 'archeologie', label: 'Archéologie', categories: ['site_archeologique', 'decouverte_archeologique', 'reconstitution'] },
  { id: 'balades', label: 'Balades et repères', categories: ['itineraire', 'ancien_chemin', 'repere_contemporain', 'lieu_dit', 'commune'] },
];

export function themeOf(p: Place): string {
  return THEMES.find((t) => t.categories.includes(p.category))?.id ?? 'balades';
}

const byId = <T extends { id: string }>(list: T[], ids: string[]) =>
  ids.map((id) => list.find((x) => x.id === id)).filter((x): x is T => x !== undefined);

/** Reconstitution qui porte un média (pour sa date et ses hypothèses). */
export function reconstructionOf(c: Corpus, m: Media): Reconstruction | undefined {
  return c.reconstructions.find((r) => r.mediaIds.includes(m.id));
}

/** Année représentée par une image : date de la scène restituée, sinon date du document. */
export function depictedYear(c: Corpus, m: Media): number | null {
  if (m.aiGenerated) return reconstructionOf(c, m)?.dates?.start ?? null;
  return m.year;
}

export function depictedLabel(c: Corpus, m: Media): string {
  if (m.aiGenerated) return reconstructionOf(c, m)?.periodLabel ?? '';
  return m.dateLabel;
}

export function placeMedia(c: Corpus, p: Place) {
  const all = byId(c.media, p.mediaIds);
  // Les restitutions rattachées par une reconstitution sont aussi prises en compte.
  for (const r of byId(c.reconstructions, p.reconstructionIds))
    for (const m of byId(c.media, r.mediaIds)) if (!all.includes(m)) all.push(m);
  return {
    all,
    present: all.filter((m) => m.kind === 'photo_contemporaine'),
    archive: all.filter((m) => m.kind !== 'photo_contemporaine' && !m.aiGenerated),
    restitutions: all.filter((m) => m.aiGenerated),
  };
}

/**
 * Image de couverture : restitution, sinon photographie ou carte ancienne, sinon
 * photographie du lieu, sinon document. Un manuscrit ou une notice en couverture
 * laisserait croire qu'il représente le lieu même quand l'identification reste à
 * confirmer (dessin Morius pour l'obélisque Lorentz).
 */
export function coverOf(c: Corpus, p: Place): Media | null {
  const m = placeMedia(c, p);
  return m.restitutions[0] ?? m.archive.find((x) => x.kind !== 'document') ?? m.present[0] ?? m.archive[0] ?? null;
}

/** Toutes les restitutions publiées, dans l'ordre chronologique de la scène. */
export function restitutions(c: Corpus): Media[] {
  return c.media
    .filter((m) => m.aiGenerated)
    .sort((a, b) => (depictedYear(c, a) ?? 9999) - (depictedYear(c, b) ?? 9999));
}

export function periodOfYear(periods: Period[], year: number | null): Period | null {
  if (year === null) return null;
  return periods.find((p) => year >= p.start && year <= p.end) ?? null;
}

export function sortedPeriods(periods: Period[]) {
  return [...periods].sort((a, b) => a.order - b.order);
}

/** Lieux présents pendant une période (dates ou rattachement explicite). */
export function placesOfPeriod(c: Corpus, period: Period): Place[] {
  return c.places.filter(
    (p) =>
      p.category !== 'lieu_dit' &&
      (p.periodIds.includes(period.id) ||
        // Une date sans début connu ne prouve pas l'existence aux époques anciennes.
        p.dates.some((d) => d.start !== null && d.certainty !== 'rejete' && overlaps(d, period.start, period.end))),
  );
}

/** Lieux dont la première date connue tombe dans la période. */
export function placesAppearing(c: Corpus, period: Period): Place[] {
  return placesOfPeriod(c, period).filter((p) => {
    const first = Math.min(...p.dates.map((d) => d.start ?? Infinity));
    return first >= period.start && first <= period.end;
  });
}

/** Lieux disparus (village disparu ou état actuel déclaré disparu). */
export function isVanished(p: Place) {
  return p.category === 'village_disparu' || /\bdisparu(e|s|es)?\b/i.test(p.present.description.slice(0, 40));
}

export function vanishedDuring(c: Corpus, period: Period): Place[] {
  return c.places.filter((p) => {
    if (!isVanished(p)) return false;
    const last = Math.max(...p.dates.map((d) => d.end ?? -Infinity));
    return last >= period.start && last <= period.end;
  });
}

/**
 * Époque où classer un événement : celle qui recouvre la plus grande part de ses
 * dates (« Ve–VIIe siècles » relève du haut Moyen Âge, pas de l'Antiquité).
 */
export function periodOfEvent(periods: Period[], date: { start: number | null; end: number | null }): Period | null {
  const start = date.start ?? date.end;
  if (start === null) return null;
  const end = date.end ?? start;
  let best: Period | null = null;
  let bestSpan = 0;
  for (const p of sortedPeriods(periods)) {
    const span = Math.min(end, p.end) - Math.max(start, p.start) + 1;
    if (span > bestSpan) { best = p; bestSpan = span; }
  }
  return best;
}

export function eventsOfPeriod(c: Corpus, period: Period) {
  return c.events
    .filter((e) => periodOfEvent(c.periods, e.date)?.id === period.id)
    .sort((a, b) => (a.date.start ?? 0) - (b.date.start ?? 0));
}

export function restitutionsOfPeriod(c: Corpus, period: Period): Media[] {
  return restitutions(c).filter((m) => {
    const y = depictedYear(c, m);
    return y !== null && y >= period.start && y <= period.end;
  });
}

/** Repère chronologique d'un lieu : « 1130 – aujourd’hui ». */
export function placeSpan(p: Place): string {
  const dated = p.dates.filter((d) => d.certainty !== 'rejete');
  if (!dated.length) return '';
  const first = Math.min(...dated.map((d) => d.start ?? Infinity));
  const last = Math.max(...dated.map((d) => d.end ?? -Infinity));
  if (!Number.isFinite(first)) {
    if (!Number.isFinite(last) || last >= 2020) return '';
    return `jusqu’en ${formatYear(last)}`;
  }
  const a = formatYear(first);
  // Village disparu : les dates tardives (fouilles, plans) ne bornent pas son existence.
  if (p.category === 'village_disparu') return `mentionné dès ${a}`;
  const b = !Number.isFinite(last) ? '?' : last >= 2020 ? 'aujourd’hui' : formatYear(last);
  return a === b ? a : `${a} – ${b}`;
}

export function periodRange(p: Period): string {
  const end = p.end >= 2020 ? 'aujourd’hui' : formatYear(p.end);
  return `${formatYear(p.start)} – ${end}`;
}

/**
 * Version des restitutions filigranées. Le contenu change sans que le nom du fichier change :
 * ce paramètre évite que le CDN ou le navigateur ressorte une ancienne version sans filigrane
 * (cache d'une semaine). Pendant un déploiement, l'ancien conteneur peut encore répondre : la version 1
 * a ainsi été mise en cache sans filigrane, d'où la version 2. À incrémenter si `scripts/restitutions-web.py` modifie le rendu.
 */
const RESTITUTION_VERSION = '?v=filigrane-2';
const RESTITUTION_URL = /^\/media\/(reconstitutions|illustrations)\/.+\.webp$/;

/** Adresse de l'image en pleine définition. */
export function urlOf(m: Media): string {
  return RESTITUTION_URL.test(m.url) ? m.url + RESTITUTION_VERSION : m.url;
}

/** Restitutions servies localement : déclinaisons 640 / 1280 px générées hors runtime. */
export function srcSet(m: Media): string | undefined {
  const photo = m.url.match(/^\/media\/phototheque\/(.+)-w(\d+)\.webp$/);
  if (photo) {
    const width = Number(photo[2]);
    const widths = [...new Set([Math.min(640, width), Math.min(1280, width), width])];
    return widths.map((w) => `/media/phototheque/${photo[1]}-w${w}.webp ${w}w`).join(', ');
  }
  if (!RESTITUTION_URL.test(m.url)) return undefined;
  const stem = m.url.replace(/\.webp$/, '');
  const v = RESTITUTION_VERSION;
  return `${stem}-640.webp${v} 640w, ${stem}-1280.webp${v} 1280w, ${urlOf(m)} 1672w`;
}

export function thumbOf(m: Media): string {
  if (m.thumbUrl) return m.thumbUrl;
  const photo = m.url.match(/^\/media\/phototheque\/(.+)-w(\d+)\.webp$/);
  if (photo) return `/media/phototheque/${photo[1]}-w${Math.min(640, Number(photo[2]))}.webp`;
  if (RESTITUTION_URL.test(m.url)) return m.url.replace(/\.webp$/, '-640.webp') + RESTITUTION_VERSION;
  return m.url;
}

/** Titre d'événement sans la date répétée en tête (« 1320 — Champigneulles » → « Champigneulles »). */
export function eventTitle(e: { title: string; date: { label: string } }): string {
  const label = e.date.label.trim();
  if (!label || !e.title.startsWith(label)) return e.title;
  const rest = e.title.slice(label.length).replace(/^\s*[—–:-]\s*/, '');
  return rest || e.title;
}

/**
 * `sizes` des images plein cadre (accueil, couverture de dossier ou de chapitre).
 * Sur téléphone, l'image est assombrie par un dégradé et sert de fond : la variante 640 px suffit
 * et divise par trois le poids de l'élément LCP en réseau mobile (≈ 60 ko au lieu de 200 ko).
 */
export const HERO_SIZES = '(max-width: 700px) 240px, 100vw';
