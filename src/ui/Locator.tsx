import { useMemo } from 'react';
import type { Geometry } from '../../shared/schema';

type Pos = [number, number];

function rings(g: Geometry | GeoJSON.Geometry): Pos[][] {
  switch (g.type) {
    case 'Point': return [];
    case 'MultiPoint': return [];
    case 'LineString': return [g.coordinates as Pos[]];
    case 'MultiLineString': return g.coordinates as Pos[][];
    case 'Polygon': return g.coordinates as Pos[][];
    case 'MultiPolygon': return (g.coordinates as Pos[][][]).flat();
    default: return [];
  }
}
function points(g: Geometry): Pos[] {
  if (g.type === 'Point') return [g.coordinates as Pos];
  if (g.type === 'MultiPoint') return g.coordinates as Pos[];
  return [];
}

export interface LocatorMark { id: string; geometry: Geometry; certainty?: string; label?: string }

/**
 * Plan de situation léger en SVG (aucune tuile, fonctionne hors ligne) :
 * limite communale officielle et emprise ou point des lieux.
 */
export function Locator({ commune, marks, focus, className, title }: {
  commune: GeoJSON.FeatureCollection | null;
  marks: LocatorMark[];
  focus?: string | null;
  className?: string;
  title: string;
}) {
  const view = useMemo(() => {
    const outline = commune?.features.flatMap((f) => (f.geometry ? rings(f.geometry) : [])) ?? [];
    const all = [...outline.flat(), ...marks.flatMap((m) => [...rings(m.geometry).flat(), ...points(m.geometry)])];
    if (!all.length) return null;
    const lat0 = all.reduce((s, p) => s + p[1], 0) / all.length;
    const k = Math.cos((lat0 * Math.PI) / 180);
    const xs = all.map((p) => p[0] * k);
    const ys = all.map((p) => -p[1]);
    const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    const w = 1000;
    const scale = w / (x1 - x0 || 1);
    const h = Math.max(200, (y1 - y0) * scale);
    const pad = 24;
    const pr = (p: Pos) => [pad + (p[0] * k - x0) * scale, pad + (-p[1] - y0) * scale] as const;
    const path = (rs: Pos[][], close: boolean) =>
      rs.map((r) => r.map((p, i) => `${i ? 'L' : 'M'}${pr(p)[0].toFixed(1)} ${pr(p)[1].toFixed(1)}`).join('') + (close ? 'Z' : '')).join('');
    return { w: w + pad * 2, h: h + pad * 2, outline: path(outline, true), path, pr };
  }, [commune, marks]);

  if (!view) return null;
  return (
    <svg className={`locator ${className ?? ''}`} viewBox={`0 0 ${view.w} ${view.h}`} role="img" aria-label={title}>
      <path className="locator-commune" d={view.outline} />
      {marks.map((m) => {
        const isFocus = focus ? m.id === focus : true;
        const closed = m.geometry.type === 'Polygon' || m.geometry.type === 'MultiPolygon';
        const rs = rings(m.geometry);
        return (
          <g key={m.id} className={`locator-mark cert-${m.certainty ?? 'atteste'} ${isFocus ? 'is-focus' : ''}`}>
            {rs.length > 0 && <path d={view.path(rs, closed)} className={closed ? 'area' : 'line'} />}
            {points(m.geometry).map((p, i) => {
              const [x, y] = view.pr(p);
              return <circle key={i} cx={x} cy={y} r={isFocus && focus ? 14 : 7} />;
            })}
          </g>
        );
      })}
    </svg>
  );
}
