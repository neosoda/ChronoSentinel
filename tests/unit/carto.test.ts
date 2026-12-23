import { describe, expect, it } from 'vitest';
import { cartoBasemap } from '../../server/carto';

describe('fond CARTO facultatif', () => {
  it('reste absent sans clé et sans vérification visuelle', () => {
    expect(cartoBasemap()).toBeNull();
    expect(cartoBasemap('test-public-key')).toBeNull();
    expect(cartoBasemap('test-public-key', '2020-02-31')).toBeNull();
    expect(cartoBasemap('test?invalid-key', '2020-01-01')).toBeNull();
  });
  it('produit un fond raster et les deux attributions', () => {
    const layer = cartoBasemap('test-public-key', '2020-01-01');
    expect(layer?.tiles[0]).toBe('https://basemaps.cartocdn.com/rastertiles/light_all/{z}/{x}/{y}.png?key=test-public-key');
    expect(layer?.attribution).toContain('OpenStreetMap');
    expect(layer?.attribution).toContain('CARTO');
    expect(layer?.basemap).toBe(true);
  });
});
