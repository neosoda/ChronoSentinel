import { MapLayer } from '../shared/schema';

/** Clé publique de navigateur, limitée au domaine dans le tableau de bord CARTO.
 * N'est jamais stockée dans le corpus. Le fond n'apparaît qu'après recette visuelle.
 */
export function cartoBasemap(key?: string, verifiedDate?: string) {
  if (!key || !/^[A-Za-z0-9._~-]{12,256}$/.test(key) || !verifiedDate || !/^\d{4}-\d{2}-\d{2}$/.test(verifiedDate)) return null;
  const date = new Date(verifiedDate + 'T00:00:00Z');
  if (Number.isNaN(date.valueOf()) || date.toISOString().slice(0, 10) !== verifiedDate || date.valueOf() > Date.now()) return null;
  return MapLayer.parse({
    id: 'carto-positron', status: 'publie', title: 'Plan épuré (CARTO)', group: 'fond', kind: 'raster',
    basemap: true, tiles: [`https://basemaps.cartocdn.com/rastertiles/light_all/{z}/{x}/{y}.png?key=${encodeURIComponent(key)}`],
    maxzoom: 19, provider: 'CARTO / OpenStreetMap', attribution: '© contributeurs OpenStreetMap, © CARTO',
    licence: 'Conditions CARTO Basemaps ; données OpenStreetMap ODbL 1.0',
    licenceUrl: 'https://carto.com/legal/basemap-terms/', dateLabel: 'Actuel',
    precision: 'Fond cartographique contemporain ; précision variable des données OSM.',
    coverage: 'Champigneulles ; couverture mondiale du service.',
    verification: `Contrôle visuel sur Champigneulles déclaré par l’opérateur le ${verifiedDate}.`,
    format: 'png',
  });
}
