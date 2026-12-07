import { describe, expect, it } from 'vitest';
import { resolveComparisonMode } from '../src/features/compare/mode';

describe('resolveComparisonMode (règle anti-curseur-trompeur)', () => {
  it('renvoie documentary sans vue contemporaine, même si mode=aligned', () => {
    expect(resolveComparisonMode({ mode: 'aligned', contemporaryViewId: null, pointsAppui: [] })).toBe('documentary');
  });
  it('renvoie documentary si aligned sans points d’appui', () => {
    expect(resolveComparisonMode({ mode: 'aligned', contemporaryViewId: 'v1', pointsAppui: [] })).toBe('documentary');
  });
  it('accepte aligned uniquement avec vue contemporaine et points d’appui', () => {
    expect(resolveComparisonMode({ mode: 'aligned', contemporaryViewId: 'v1', pointsAppui: ['église'] })).toBe('aligned');
  });
  it('rétrograde side-by-side sans vue contemporaine', () => {
    expect(resolveComparisonMode({ mode: 'side-by-side', contemporaryViewId: null, pointsAppui: [] })).toBe('documentary');
  });
  it('conserve documentary', () => {
    expect(resolveComparisonMode({ mode: 'documentary', contemporaryViewId: null, pointsAppui: [] })).toBe('documentary');
  });
});
