import type { Comparison, ComparisonMode } from '../../types/content';

/**
 * Règle métier du comparateur (docs/PRESENT_PASSE.md, docs/ARCHITECTURE.md) :
 * - 'aligned' (curseur) UNIQUEMENT si l'appariement est validé (vue contemporaine
 *   documentée + points d'appui) ;
 * - 'side-by-side' si une vue contemporaine existe sans appariement démontré ;
 * - 'documentary' sinon (état explicite, aucune fausse superposition).
 */
export function resolveComparisonMode(c: Pick<Comparison, 'mode' | 'contemporaryViewId' | 'pointsAppui'>): ComparisonMode {
  if (c.mode === 'aligned') {
    return c.contemporaryViewId && c.pointsAppui.length > 0 ? 'aligned' : 'documentary';
  }
  if (c.mode === 'side-by-side') {
    return c.contemporaryViewId ? 'side-by-side' : 'documentary';
  }
  return 'documentary';
}
