import { describe, expect, it } from 'vitest';
import { validateData } from '../scripts/validate-data.mjs';

describe('contrat de données', () => {
  const { errors, counts } = validateData();

  it('ne produit aucune erreur de validation', () => {
    expect(errors).toEqual([]);
  });

  it('couvre les sept périodes et au moins une visite disponible', () => {
    expect(counts.periods).toBe(7);
    expect(counts.visits).toBeGreaterThanOrEqual(1);
    expect(counts.places).toBeGreaterThanOrEqual(5);
    expect(counts.scenes).toBeGreaterThanOrEqual(4);
    expect(counts.media).toBeGreaterThanOrEqual(10);
  });
});
