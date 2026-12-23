import type { MapLayer } from '../../shared/schema';

/** Les anciens liens OSM restent utilisables, sans requête vers le serveur bloqué. */
export const normalizeBasemap = (id: string) => id === 'osm' ? 'plan-ign' : id;

/** Chaîne bornée, sans boucle : le choix du visiteur, puis les fonds IGN disponibles. */
export function nextBasemap(requested: string | null, active: string | null, layers: MapLayer[]): string | null {
  const order = [...new Set([requested && normalizeBasemap(requested), 'plan-ign', 'ortho-ign'].filter((id): id is string => Boolean(id)))];
  const index = active === null ? -1 : order.indexOf(active);
  return order.slice(index + 1).find(id => layers.some(l => l.id === id && l.kind === 'raster' && l.basemap)) ?? null;
}
