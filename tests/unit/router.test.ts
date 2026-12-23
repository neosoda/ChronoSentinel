import { describe, expect, it } from 'vitest';
import { decodePathSegments } from '../../src/app/router';

describe('décodage des liens internes', () => {
  it('conserve les chemins valides et les identifiants encodés', () => {
    expect(decodePathSegments('/')).toEqual([]);
    expect(decodePathSegments('/lieux/saint-barth%C3%A9lemy/')).toEqual(['lieux', 'saint-barthélemy']);
    expect(decodePathSegments('/archives/cartes')).toEqual(['archives', 'cartes']);
  });

  it('refuse un encodage invalide sans lever une exception', () => {
    expect(decodePathSegments('/lieux/%')).toBeNull();
    expect(decodePathSegments('/epoques/%E0%A4%A')).toBeNull();
  });
});
