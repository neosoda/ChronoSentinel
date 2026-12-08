import maplibregl, { type GeoJSONSource } from 'maplibre-gl';
import { useEffect, useRef, useState } from 'react';
import type { Geometry, MapLayer } from '../../shared/schema';
import { geometryBounds } from '../../shared/logic';
import { AtlasMap } from '../map/atlasMap';

type Tool = 'none' | 'Point' | 'LineString' | 'Polygon' | 'move';
const r6 = (n: number) => Math.round(n * 1e6) / 1e6;

/** Sommets éditables d'une géométrie simple (Point, LineString, Polygon). */
function vertices(g: Geometry | null): [number, number][] {
  if (!g) return [];
  if (g.type === 'Point') return [g.coordinates as [number, number]];
  if (g.type === 'LineString') return g.coordinates as [number, number][];
  if (g.type === 'Polygon') return (g.coordinates[0] as [number, number][]).slice(0, -1);
  return [];
}

function build(type: 'Point' | 'LineString' | 'Polygon', pts: [number, number][]): Geometry | null {
  if (type === 'Point') return pts[0] ? { type: 'Point', coordinates: pts[0] } : null;
  if (type === 'LineString') return pts.length >= 2 ? { type: 'LineString', coordinates: pts } : null;
  return pts.length >= 3 ? { type: 'Polygon', coordinates: [[...pts, pts[0]]] } : null;
}

/**
 * Éditeur de géométrie : dessin de points, lignes et polygones, déplacement
 * des sommets par glisser-déposer. Les géométries multiples s'éditent en GeoJSON.
 */
export function GeometryEditor({ value, onChange, layers, commune }: {
  value: Geometry | null;
  onChange: (g: Geometry | null) => void;
  layers: MapLayer[];
  commune: GeoJSON.FeatureCollection | null;
}) {
  const el = useRef<HTMLDivElement>(null);
  const [atlas, setAtlas] = useState<AtlasMap | null>(null);
  const [tool, setTool] = useState<Tool>('none');
  const [pts, setPts] = useState<[number, number][]>([]);
  const [basemap, setBasemap] = useState('plan-ign');
  const markers = useRef<maplibregl.Marker[]>([]);
  const editable = !value || ['Point', 'LineString', 'Polygon'].includes(value.type);

  useEffect(() => {
    if (!el.current) return;
    const a = new AtlasMap({ container: el.current, catalogue: layers, commune });
    a.whenReady().then(() => {
      a.map.addSource('edit', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
      a.map.addLayer({ id: 'edit-fill', type: 'fill', source: 'edit', filter: ['==', ['geometry-type'], 'Polygon'], paint: { 'fill-color': '#E4BB79', 'fill-opacity': 0.25 } });
      a.map.addLayer({ id: 'edit-line', type: 'line', source: 'edit', paint: { 'line-color': '#E4BB79', 'line-width': 3 } });
      a.map.addLayer({ id: 'edit-pt', type: 'circle', source: 'edit', filter: ['==', ['geometry-type'], 'Point'], paint: { 'circle-radius': 7, 'circle-color': '#E4BB79', 'circle-stroke-color': '#131B17', 'circle-stroke-width': 2 } });
      a.map.resize();
      a.fitCommune();
      setAtlas(a);
    });
    return () => a.destroy();
  }, [layers, commune]);

  useEffect(() => {
    atlas?.setBasemap(basemap);
  }, [atlas, basemap]);

  // Affichage de la géométrie courante (ou du tracé en cours).
  useEffect(() => {
    if (!atlas) return;
    const drawing = tool === 'Point' || tool === 'LineString' || tool === 'Polygon';
    const shown: Geometry | null = drawing
      ? pts.length === 1 ? { type: 'Point', coordinates: pts[0] } : pts.length > 1 ? { type: 'LineString', coordinates: tool === 'Polygon' ? [...pts, pts[0]] : pts } : null
      : value;
    (atlas.map.getSource('edit') as GeoJSONSource).setData({
      type: 'FeatureCollection',
      features: shown ? [{ type: 'Feature', properties: {}, geometry: shown as GeoJSON.Geometry }] : [],
    });
  }, [atlas, value, pts, tool]);

  // Recentrage initial.
  const fitted = useRef(false);
  useEffect(() => {
    if (!atlas || fitted.current || !value) return;
    fitted.current = true;
    const b = geometryBounds(value);
    if (value.type === 'Point') atlas.map.jumpTo({ center: [b[0], b[1]], zoom: 16 });
    else atlas.map.fitBounds([[b[0], b[1]], [b[2], b[3]]], { padding: 40, duration: 0, maxZoom: 17 });
  }, [atlas, value]);

  // Clics de dessin.
  useEffect(() => {
    if (!atlas) return;
    const onClick = (e: maplibregl.MapMouseEvent) => {
      const p: [number, number] = [r6(e.lngLat.lng), r6(e.lngLat.lat)];
      if (tool === 'Point') {
        onChange({ type: 'Point', coordinates: p });
        setTool('none');
      } else if (tool === 'LineString' || tool === 'Polygon') setPts((x) => [...x, p]);
    };
    atlas.map.on('click', onClick);
    atlas.map.getCanvas().style.cursor = tool === 'none' || tool === 'move' ? '' : 'crosshair';
    return () => {
      atlas.map.off('click', onClick);
    };
  }, [atlas, tool, onChange]);

  // Mode déplacement : un marqueur déplaçable par sommet.
  useEffect(() => {
    markers.current.forEach((m) => m.remove());
    markers.current = [];
    if (!atlas || tool !== 'move' || !value || !editable) return;
    const type = value.type as 'Point' | 'LineString' | 'Polygon';
    const vs = vertices(value);
    vs.forEach((v, i) => {
      const div = document.createElement('div');
      div.className = 'vertex';
      div.setAttribute('aria-label', `Sommet ${i + 1}`);
      const mk = new maplibregl.Marker({ element: div, draggable: true }).setLngLat(v).addTo(atlas.map);
      mk.on('dragend', () => {
        const ll = mk.getLngLat();
        const next = [...vs];
        next[i] = [r6(ll.lng), r6(ll.lat)];
        onChange(build(type, next));
      });
      markers.current.push(mk);
    });
  }, [atlas, tool, value, editable, onChange]);

  const finish = () => {
    if (tool === 'LineString' || tool === 'Polygon') onChange(build(tool, pts));
    setPts([]);
    setTool('none');
  };

  return (
    <div className="geo-editor">
      <div className="geo-tools" role="toolbar" aria-label="Outils de géométrie">
        <button aria-pressed={tool === 'Point'} onClick={() => { setPts([]); setTool('Point'); }}>Point</button>
        <button aria-pressed={tool === 'LineString'} onClick={() => { setPts([]); setTool('LineString'); }}>Ligne</button>
        <button aria-pressed={tool === 'Polygon'} onClick={() => { setPts([]); setTool('Polygon'); }}>Polygone / zone</button>
        <button aria-pressed={tool === 'move'} disabled={!value || !editable} onClick={() => setTool(tool === 'move' ? 'none' : 'move')}>Déplacer les sommets</button>
        {(tool === 'LineString' || tool === 'Polygon') && (
          <>
            <button className="primary" onClick={finish} disabled={pts.length < (tool === 'Polygon' ? 3 : 2)}>Terminer ({pts.length} sommet{pts.length > 1 ? 's' : ''})</button>
            <button onClick={() => setPts((x) => x.slice(0, -1))} disabled={!pts.length}>Annuler le dernier</button>
          </>
        )}
        <button onClick={() => { if (confirmClear()) onChange(null); }} disabled={!value}>Effacer</button>
        <select value={basemap} onChange={(e) => setBasemap(e.target.value)} aria-label="Fond de l’éditeur">
          {layers.filter((l) => l.kind === 'raster').map((l) => <option key={l.id} value={l.id}>{l.title}</option>)}
        </select>
      </div>
      {!editable && <p className="muted small">Géométrie {value?.type} : modifiable via le champ GeoJSON ci-dessous ; redessiner la remplace.</p>}
      <div ref={el} className="geo-map" data-testid="geo-map" />
      <p className="muted small">
        {tool === 'Point' && 'Cliquez sur la carte pour placer le point.'}
        {(tool === 'LineString' || tool === 'Polygon') && 'Cliquez pour ajouter des sommets, puis « Terminer ».'}
        {tool === 'move' && 'Glissez les sommets pour les déplacer.'}
        {tool === 'none' && 'Coordonnées WGS84 arrondies au millionième de degré (≈ 10 cm).'}
      </p>
    </div>
  );
}

function confirmClear() {
  return window.confirm('Supprimer la géométrie de cet élément ?');
}
