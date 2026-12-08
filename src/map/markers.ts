type FC = GeoJSON.FeatureCollection;

/** Diagonale approximative (m) de l'emprise d'une géométrie. */
function extentMeters(g: GeoJSON.Geometry): number {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  const walk = (c: unknown): void => {
    if (Array.isArray(c) && typeof c[0] === 'number') {
      const [x, y] = c as number[];
      minX = Math.min(minX, x); minY = Math.min(minY, y); maxX = Math.max(maxX, x); maxY = Math.max(maxY, y);
    } else if (Array.isArray(c)) c.forEach(walk);
  };
  walk((g as { coordinates: unknown }).coordinates);
  const dx = (maxX - minX) * 111_320 * Math.cos(((minY + maxY) / 2) * (Math.PI / 180));
  const dy = (maxY - minY) * 110_540;
  return Math.hypot(dx, dy);
}

/** Centre des sommets (suffisant pour poser un repère sur un petit bâtiment). */
function vertexCenter(g: GeoJSON.Geometry): [number, number] {
  let sx = 0, sy = 0, n = 0;
  const walk = (c: unknown): void => {
    if (Array.isArray(c) && typeof c[0] === 'number') {
      sx += (c as number[])[0]; sy += (c as number[])[1]; n++;
    } else if (Array.isArray(c)) c.forEach(walk);
  };
  walk((g as { coordinates: unknown }).coordinates);
  return [sx / n, sy / n];
}

/** Plus grande emprise (m) d'un polygone qui reçoit aussi un repère ponctuel. */
export const MARKER_MAX_EXTENT = 700;

/**
 * Repères ponctuels : les points, plus un repère au centre des petits polygones
 * (bâtiments, monuments, étangs, parcs) pour qu'ils restent visibles et cliquables
 * à l'échelle de la commune. Les grandes zones et les lignes gardent leur tracé seul.
 */
export function markerPoints(fc: FC): FC {
  const features: GeoJSON.Feature[] = [];
  for (const f of fc.features) {
    const t = f.geometry.type;
    if (t === 'Point') features.push(f);
    else if ((t === 'Polygon' || t === 'MultiPolygon') && extentMeters(f.geometry) <= MARKER_MAX_EXTENT) {
      features.push({ ...f, geometry: { type: 'Point', coordinates: vertexCenter(f.geometry) } });
    }
  }
  return { type: 'FeatureCollection', features };
}
