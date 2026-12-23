import { describe, expect, it, vi } from 'vitest';
import { prepareAllmaps, tileAt } from '../../scripts/prepare-allmaps-layer';

const sample = { id: 'plan-test', annotationId: '0123456789abcdef', annotationVersion: 'abcdef0123456789', title: 'Plan fictif pour test',
  institution: 'Archives de test', reference: 'TEST', sourceUrl: 'https://example.test/notice',
  credit: 'Crédit de test', licence: 'Domaine public', licenceUrl: 'https://example.test/droits',
  rightsConfirmed: true, dateLabel: '1888', yearStart: 1888, yearEnd: 1888,
  precision: 'Précision à contrôler', coverage: 'Commune', controlPoints: 4, independentPoints: 2,
  residualMetres: 10, sample: { lat: 48.733, lon: 6.15, zoom: 15 } };
const annotation = { type: 'Annotation', body: { _allmaps: { version: 'https://annotations.allmaps.org/maps/0123456789abcdef@abcdef0123456789' } } };
const png = Uint8Array.from([137,80,78,71,13,10,26,10,...Array(24).fill(0)]);
describe('préparation Allmaps', () => {
  it('retourne une couche à vérifier et non publique', async () => {
    const fetcher = vi.fn<typeof fetch>()
      .mockResolvedValueOnce(Response.json(annotation))
      .mockResolvedValueOnce(new Response(png, { headers: { 'content-type': 'image/png' } }));
    const layer = await prepareAllmaps(sample, fetcher);
    expect(layer.status).toBe('a_verifier');
    expect(fetcher.mock.calls[0][0]).toBe(annotation.body._allmaps.version);
    expect(layer.tiles[0]).toContain('/maps/0123456789abcdef@abcdef0123456789/{z}/{x}/{y}.png');
    const { x, y } = tileAt(6.15, 48.733, 15);
    expect(fetcher.mock.calls[1][0]).toContain(`/15/${x}/${y}.png`);
  });
  it('refuse sans droits ni emprise correcte avant tout appel', async () => {
    const fetcher = vi.fn<typeof fetch>();
    await expect(prepareAllmaps({ ...sample, rightsConfirmed: false }, fetcher)).rejects.toThrow();
    await expect(prepareAllmaps({ ...sample, sample: { lon: 0, lat: 0, zoom: 15 } }, fetcher)).rejects.toThrow();
    expect(fetcher).not.toHaveBeenCalled();
  });
  it('refuse une version différente avant de télécharger une tuile', async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValueOnce(Response.json({ type: 'Annotation', body: { _allmaps: { version: 'https://annotations.allmaps.org/maps/0123456789abcdef@0000000000000000' } } }));
    await expect(prepareAllmaps(sample, fetcher)).rejects.toThrow('version non confirmée');
    expect(fetcher).toHaveBeenCalledTimes(1);
  });
  it('refuse une réponse qui n’est pas une image', async () => {
    const fetcher = vi.fn<typeof fetch>()
      .mockResolvedValueOnce(Response.json(annotation))
      .mockResolvedValueOnce(new Response('erreur', { headers: { 'content-type': 'text/html' } }));
    await expect(prepareAllmaps(sample, fetcher)).rejects.toThrow('Tuile PNG indisponible');
  });
});
