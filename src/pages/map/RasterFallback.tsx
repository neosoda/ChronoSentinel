import { useEffect, useMemo, useRef, useState, type PointerEvent } from 'react';
import type { MapLayer, Place } from '../../../shared/schema';
import { FALLBACK_BASEMAP, placeToFeatures, type BasemapState, type OverlayState } from '../../map/atlasMap';
import { markerPoints } from '../../map/markers';

type XY = [number, number];
type View = { width: number; height: number; center: XY; zoom: number };
type Status = { state: BasemapState; active: string | null };

const TILE = 256;
const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

/** EPSG:3857 normalisé ; les tuiles XYZ et IGN WMTS PM partagent cette grille. */
export function mercator(lon: number, lat: number): XY {
  const phi = clamp(lat, -85.05112878, 85.05112878) * Math.PI / 180;
  return [(lon + 180) / 360, (1 - Math.asinh(Math.tan(phi)) / Math.PI) / 2];
}

const SW = mercator(6.07361, 48.692567);
const NE = mercator(6.1799, 48.747201);
const CENTER: XY = [(SW[0] + NE[0]) / 2, (SW[1] + NE[1]) / 2];
const LIMIT_SW = mercator(5.6, 48.45);
const LIMIT_NE = mercator(6.65, 48.98);

function world(view: View) { return TILE * 2 ** view.zoom; }
function project(view: View, p: GeoJSON.Position): XY {
  const [x, y] = mercator(p[0], p[1]);
  return [(x - view.center[0]) * world(view) + view.width / 2, (y - view.center[1]) * world(view) + view.height / 2];
}

function pathFor(view: View, g: GeoJSON.Geometry): string {
  const line = (p: GeoJSON.Position[], close = false) => p.map((c, i) => {
    const [x, y] = project(view, c);
    return (i ? 'L' : 'M') + x.toFixed(2) + ' ' + y.toFixed(2);
  }).join(' ') + (close ? 'Z' : '');
  switch (g.type) {
    case 'LineString': return line(g.coordinates);
    case 'MultiLineString': return g.coordinates.map((p) => line(p)).join(' ');
    case 'Polygon': return g.coordinates.map((p) => line(p, true)).join(' ');
    case 'MultiPolygon': return g.coordinates.flatMap((p) => p.map((r) => line(r, true))).join(' ');
    default: return '';
  }
}

function Tiles({ layer, view, opacity = 1, onLoad }: {
  layer: MapLayer; view: View; opacity?: number; onLoad?: () => void;
}) {
  const template = layer.tiles[0];
  const z = Math.min(view.zoom, Math.floor(layer.maxzoom));
  if (!template || z < layer.minzoom || !template.includes('{z}')) return null;
  const n = 2 ** z;
  const size = world(view) / n;
  const left = view.center[0] * n - view.width / (2 * size);
  const top = view.center[1] * n - view.height / (2 * size);
  const images = [];
  for (let y = Math.max(0, Math.floor(top)); y < Math.min(n, Math.ceil(top + view.height / size)); y++) {
    for (let x = Math.max(0, Math.floor(left)); x < Math.min(n, Math.ceil(left + view.width / size)); x++) {
      const url = template.replaceAll('{z}', String(z)).replaceAll('{x}', String(x)).replaceAll('{y}', String(y));
      images.push(<image key={url} href={url} x={(x - left) * size} y={(y - top) * size}
        width={size + 0.3} height={size + 0.3} preserveAspectRatio="none" onLoad={onLoad} />);
    }
  }
  return <g opacity={opacity} pointerEvents="none">{images}</g>;
}

/** Repli réseau : IGN demandé → OSM → géométries publiques locales. */
function Background({ requested, layers, view, onState }: {
  requested: string; layers: MapLayer[]; view: View; onState: (s: Status) => void;
}) {
  const [active, setActive] = useState<string | null>(requested);
  const loaded = useRef(false);
  const layer = layers.find((l) => l.id === active && l.kind === 'raster' && l.basemap);
  const id = layer?.id ?? null;
  useEffect(() => {
    loaded.current = false;
    onState({ state: id ? 'loading' : 'offline', active: id });
    if (active === null) return;
    const timer = window.setTimeout(() => {
      if (loaded.current) return;
      if (active !== FALLBACK_BASEMAP && layers.some((l) => l.id === FALLBACK_BASEMAP && l.basemap)) {
        setActive(FALLBACK_BASEMAP);
      } else {
        setActive(null);
        onState({ state: 'offline', active: null });
      }
    }, 8_000);
    return () => window.clearTimeout(timer);
  }, [active, id, layers, onState]);
  return layer ? <Tiles key={id} layer={layer} view={view} onLoad={() => {
    if (loaded.current) return;
    loaded.current = true;
    onState({ state: id === requested ? 'ok' : 'fallback', active: id });
  }} /> : null;
}

/** Carte raster légère et utilisable sans contexte WebGL, sans modifier le corpus. */
export function RasterFallback({ commune, places, layers, basemap, overlays, selected, onSelect, onBasemapState }: {
  commune: GeoJSON.FeatureCollection | null; places: Place[]; layers: MapLayer[];
  basemap: string; overlays: OverlayState[]; selected: string | null;
  onSelect: (id: string | null) => void; onBasemapState: (s: Status) => void;
}) {
  const host = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 800, height: 500 });
  const [center, setCenter] = useState<XY>(CENTER);
  const [delta, setDelta] = useState(0);
  const [status, setStatus] = useState<Status>({ state: 'loading', active: null });
  const report = useMemo(() => (s: Status) => { setStatus(s); onBasemapState(s); }, [onBasemapState]);
  const drag = useRef<{ x: number; y: number; center: XY } | null>(null);
  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      if (el.clientWidth > 0 && el.clientHeight > 0) setSize({ width: el.clientWidth, height: el.clientHeight });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const fit = clamp(Math.floor(Math.log2(Math.min(size.width * .76 / (NE[0] - SW[0]), size.height * .64 / (SW[1] - NE[1])) / TILE)), 9, 19);
  const view: View = { ...size, center, zoom: clamp(fit + delta, 9, 19) };
  const features = useMemo(() => placeToFeatures(places), [places]);
  const markers = useMemo(() => markerPoints(features), [features]);
  const rasterLayers = overlays.flatMap((o) => {
    const layer = layers.find((l) => l.id === o.id && l.kind === 'raster' && !l.pmtilesUrl);
    return layer ? [{ layer, opacity: o.opacity }] : [];
  });
  const changeZoom = (by: number) => setDelta((d) => clamp(d + by, 9 - fit, 19 - fit));
  const move = (e: PointerEvent<SVGSVGElement>) => {
    if (!drag.current) return;
    const { x, y, center: c } = drag.current;
    setCenter([clamp(c[0] - (e.clientX - x) / world(view), LIMIT_SW[0], LIMIT_NE[0]), clamp(c[1] - (e.clientY - y) / world(view), LIMIT_NE[1], LIMIT_SW[1])]);
  };
  const active = layers.find((l) => l.id === status.active);
  const credits = [...new Set([active, ...rasterLayers.map((l) => l.layer)].filter((l): l is MapLayer => Boolean(l)))];
  const uniqueCredits = credits.filter((l, i) => credits.findIndex(x => x.attribution === l.attribution) === i);
  return (
    <div ref={host} className="raster-fallback" data-testid="raster-fallback">
      <svg viewBox={`0 0 ${size.width} ${size.height}`} className="raster-canvas" aria-label="Carte 2D de Champigneulles" role="group"
        onPointerDown={(e) => {
          if (e.button !== 0 || (e.target as Element).closest('[data-place]')) return;
          drag.current = { x: e.clientX, y: e.clientY, center };
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={move} onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }}>
        <rect width={size.width} height={size.height} className="raster-paper" />
        <Background key={basemap} requested={basemap} layers={layers} view={view} onState={report} />
        {rasterLayers.map(({ layer, opacity }) => <Tiles key={layer.id} layer={layer} view={view} opacity={opacity} />)}
        {commune?.features.map((f, i) => <path key={i} d={pathFor(view, f.geometry)} className="raster-commune" />)}
        {features.features.filter((f) => f.geometry.type !== 'Point').map((f) => {
          const id = String(f.properties?.id);
          const uncertain = Boolean(f.properties?.uncertain);
          return <path key={id} data-place={id} d={pathFor(view, f.geometry)}
            className={`raster-place ${uncertain ? 'is-uncertain' : ''} ${id === selected ? 'is-selected' : ''}`}
            fill={f.geometry.type.includes('Polygon') ? 'var(--accent)' : 'none'} fillOpacity={0.22}
            onClick={() => onSelect(id)}><title>{String(f.properties?.name)}</title></path>;
        })}
        {markers.features.map((f) => {
          if (f.geometry.type !== 'Point') return null;
          const id = String(f.properties?.id);
          const [x, y] = project(view, f.geometry.coordinates);
          return <g key={id} data-place={id} className={`raster-marker ${f.properties?.uncertain ? 'is-uncertain' : ''} ${id === selected ? 'is-selected' : ''}`}
            onClick={() => onSelect(id)}>
            <circle cx={x} cy={y} r={id === selected ? 11 : 7} />
            <title>{String(f.properties?.name)}</title>
          </g>;
        })}
      </svg>
      <div className="raster-tools" role="group" aria-label="Navigation de la carte 2D">
        <button className="btn-icon" aria-label="Zoom avant" onClick={() => changeZoom(1)}>+</button>
        <button className="btn-icon" aria-label="Zoom arrière" onClick={() => changeZoom(-1)}>−</button>
        <button className="btn-icon" aria-label="Recentrer la carte 2D" onClick={() => { setCenter(CENTER); setDelta(0); }}>◎</button>
      </div>
      <p className="raster-notice" role="status">
        La carte interactive demande WebGL pour le relief 3D. Mode 2D de secours actif.
        {status.state === 'loading' ? ' Chargement du fond…' : status.state === 'offline' ? ' Fonds injoignables : limite et lieux hors ligne.' : status.state === 'fallback' ? ' Fond OpenStreetMap de secours.' : ''}
      </p>
      <p className="raster-credits">{uniqueCredits.map(l => <span key={l.id}>{l.id === 'carto-positron' ? <><a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© contributeurs OpenStreetMap</a>, <a href="https://carto.com/attribution/" target="_blank" rel="noreferrer">© CARTO</a></> : l.licenceUrl ? <a href={l.licenceUrl} target="_blank" rel="noreferrer">{l.attribution}</a> : l.attribution} · </span>)}{commune && <>Limite communale : © IGN · </>}{places.length > 0 && <>Certains repères : <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© contributeurs OpenStreetMap</a> ; cadastre DGFiP — Etalab</>}</p>
    </div>
  );
}
