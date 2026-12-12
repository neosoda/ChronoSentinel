import type { Corpus, MapLayer, Period, Place, Reconstruction } from '../../shared/schema';
import { formatYear, overlaps, placeInWindow } from '../../shared/logic';

/** Année courante (bornée au maximum accepté par le schéma). */
export const CURRENT_YEAR = Math.min(new Date().getFullYear(), 2100);

export type TimeState =
  | { mode: 'tout' }
  | { mode: 'periode'; periodId: string }
  | { mode: 'annee'; year: number }
  | { mode: 'plage'; from: number; to: number };

export function timeWindow(t: TimeState, periods: Period[]): [number, number] | null {
  switch (t.mode) {
    case 'tout':
      return null;
    case 'periode': {
      const p = periods.find((x) => x.id === t.periodId);
      return p ? [p.start, p.end] : null;
    }
    case 'annee':
      return [t.year, t.year];
    case 'plage':
      return [Math.min(t.from, t.to), Math.max(t.from, t.to)];
  }
}

export function timeLabel(t: TimeState, periods: Period[]): string {
  switch (t.mode) {
    case 'tout':
      return 'Toutes les époques';
    case 'periode':
      return periods.find((p) => p.id === t.periodId)?.name ?? 'Période';
    case 'annee':
      return `Année ${formatYear(t.year)}`;
    case 'plage':
      return `De ${formatYear(Math.min(t.from, t.to))} à ${formatYear(Math.max(t.from, t.to))}`;
  }
}

/** Année représentative pour le filtrage des données datées (OpenHistoricalMap). */
export function representativeYear(t: TimeState, periods: Period[]): number | null {
  const w = timeWindow(t, periods);
  if (!w) return null;
  return Math.min(w[1], CURRENT_YEAR);
}

export function visiblePlaces(places: Place[], t: TimeState, periods: Period[], showPresent: boolean, reconstructions: Reconstruction[] = []): Place[] {
  const w = timeWindow(t, periods);
  if (!w) return places;
  return places.filter(
    (p) =>
      placeInWindow(p, w[0], w[1], showPresent) ||
      reconstructions.some((r) => r.placeIds.includes(p.id) && r.dates && overlaps(r.dates, w[0], w[1])) ||
      (showPresent && (p.category === 'repere_contemporain' || p.category === 'itineraire')),
  );
}

/** Cartes historiques dont l'intervalle de validité chevauche la fenêtre. */
export function layersForWindow(layers: MapLayer[], t: TimeState, periods: Period[]): MapLayer[] {
  const w = timeWindow(t, periods);
  if (!w) return [];
  return layers.filter(
    (l) => l.group === 'historique' && l.yearStart !== null && overlaps({ start: l.yearStart, end: l.yearEnd ?? CURRENT_YEAR }, w[0], w[1]),
  );
}

export function eventsInWindow(c: Corpus, t: TimeState) {
  const w = timeWindow(t, c.periods);
  const list = [...c.events].sort((a, b) => (a.date.start ?? 0) - (b.date.start ?? 0));
  return w ? list.filter((e) => overlaps(e.date, w[0], w[1])) : list;
}
