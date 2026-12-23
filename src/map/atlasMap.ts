import maplibregl, {
  type GeoJSONSource,
  type LngLatBoundsLike,
  type MapGeoJSONFeature,
  type StyleSpecification,
} from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import type { Protocol } from 'pmtiles';
import type { MapLayer, Place } from '../../shared/schema';
import { shortLabel } from './labels';
import { markerPoints } from './markers';

export { MARKER_MAX_EXTENT, markerPoints } from './markers';

export const COMMUNE_BOUNDS: LngLatBoundsLike = [
  [6.07361, 48.692567],
  [6.1799, 48.747201],
];
/** Chaîne de secours des fonds : choix → OSM → rendu hors ligne (papier + données locales). */
export const FALLBACK_BASEMAP = 'osm';
// Un seul protocole par instance du module, sans requête avant activation d’une couche.
let pmtilesProtocol: Promise<Protocol> | undefined;
maplibregl.addProtocol('pmtiles', async (request, controller) => {
  pmtilesProtocol ??= import('pmtiles').then(({ Protocol }) => new Protocol());
  return (await pmtilesProtocol).tile(request, controller);
});
const rasterSource = (def: MapLayer) => def.pmtilesUrl
  ? { url: 'pmtiles://' + new URL(def.pmtilesUrl, window.location.origin).href }
  : { tiles: def.tiles, minzoom: def.minzoom, maxzoom: def.maxzoom };
const OSM_CREDIT = '<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">© contributeurs OpenStreetMap</a>';
const CARTO_CREDIT = OSM_CREDIT + ', <a href="https://carto.com/attribution/" target="_blank" rel="noopener noreferrer">© CARTO</a>';
const sourceAttribution = (id: string, value: string) => id === FALLBACK_BASEMAP ? OSM_CREDIT : id === 'carto-positron' ? CARTO_CREDIT : value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export type BasemapState = 'ok' | 'loading' | 'fallback' | 'offline';
export interface OverlayState {
  id: string;
  opacity: number;
}
type FC = GeoJSON.FeatureCollection;

const CATEGORY_COLORS: Record<string, string> = {
  site_archeologique: '#C98B5B',
  decouverte_archeologique: '#C98B5B',
  village_disparu: '#E4BB79',
  patrimoine_religieux: '#E4BB79',
  batiment_ancien: '#D9CDB4',
  monument: '#D9CDB4',
  patrimoine_industriel: '#9DB4C0',
  ancien_commerce: '#9DB4C0',
  patrimoine_naturel: '#8FB07A',
  itineraire: '#F5EEE0',
  ancien_chemin: '#F5EEE0',
  quartier: '#D9CDB4',
  lieu_dit: '#C0C6B6',
  commune: '#E4BB79',
  repere_contemporain: '#F5EEE0',
  reconstitution: '#B79AD1',
};

export function placeToFeatures(places: Place[]): FC {
  return {
    type: 'FeatureCollection',
    features: places
      .filter((p) => p.geometry && p.category !== 'commune')
      .map((p) => ({
        type: 'Feature',
        id: undefined,
        geometry: p.geometry as GeoJSON.Geometry,
        properties: {
          id: p.id,
          name: p.name,
          category: p.category,
          certainty: p.certainty,
          precision: p.location.precision,
          uncertain:
            p.location.precision === 'zone' ||
            p.location.precision === 'approximative' ||
            p.location.certainty === 'hypothetique' ||
            p.location.certainty === 'inconnu',
          icon:
            p.category === 'repere_contemporain'
              ? 'mk-diamond'
              : p.certainty === 'atteste'
                ? 'mk-solid'
                : p.certainty === 'plausible'
                  ? 'mk-ring'
                  : 'mk-dashed',
          color: CATEGORY_COLORS[p.category] ?? '#F5EEE0',
        },
      })),
  };
}

/**
 * Étiquette dessinée localement (pas de serveur de glyphes, D-08) : texte clair
 * sur pastille sombre, lisible sur le plan IGN comme sur l'orthophoto.
 */
function drawLabel(text: string): ImageData {
  const c = document.createElement('canvas');
  const g = c.getContext('2d')!;
  const font = '600 24px "Instrument Sans Variable", "Instrument Sans", system-ui, sans-serif';
  g.font = font;
  const w = Math.ceil(g.measureText(text).width) + 24;
  c.width = w; c.height = 40;
  g.font = font;
  g.fillStyle = 'rgba(19,27,23,0.86)';
  g.beginPath(); g.roundRect(1, 1, w - 2, 38, 19); g.fill();
  g.strokeStyle = 'rgba(228,187,121,0.75)'; g.lineWidth = 2; g.stroke();
  g.fillStyle = '#F5EEE0'; g.textBaseline = 'middle';
  g.fillText(text, 12, 21);
  return g.getImageData(0, 0, w, 40);
}

/** Icônes dessinées localement : la forme porte le sens, pas seulement la couleur. */
function drawIcon(kind: string, text?: string): ImageData {
  const s = 64;
  const c = document.createElement('canvas');
  c.width = c.height = s;
  const g = c.getContext('2d')!;
  g.lineWidth = 6;
  g.strokeStyle = '#131B17';
  g.fillStyle = '#F5EEE0';
  if (kind === 'mk-diamond') {
    g.beginPath();
    g.moveTo(32, 6); g.lineTo(58, 32); g.lineTo(32, 58); g.lineTo(6, 32); g.closePath();
    g.fill(); g.stroke();
    g.fillStyle = '#131B17';
    g.fillRect(27, 27, 10, 10);
  } else if (kind === 'cluster') {
    g.fillStyle = '#1B2821';
    g.strokeStyle = '#E4BB79';
    g.beginPath(); g.arc(32, 32, 26, 0, Math.PI * 2); g.fill(); g.stroke();
    g.fillStyle = '#F5EEE0';
    g.font = 'bold 26px Georgia, serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(text ?? '', 32, 34);
  } else {
    g.beginPath(); g.arc(32, 32, 28, 0, Math.PI * 2);
    g.fillStyle = 'rgba(19,27,23,0.35)'; g.fill();
    g.fillStyle = '#F5EEE0';
    g.beginPath(); g.arc(32, 32, 22, 0, Math.PI * 2);
    if (kind === 'mk-solid') {
      g.fillStyle = '#E4BB79'; g.fill(); g.stroke();
      g.fillStyle = '#131B17'; g.beginPath(); g.arc(32, 32, 7, 0, Math.PI * 2); g.fill();
    } else if (kind === 'mk-ring') {
      g.fillStyle = '#F5EEE0'; g.fill(); g.stroke();
      g.strokeStyle = '#E4BB79'; g.lineWidth = 5; g.beginPath(); g.arc(32, 32, 12, 0, Math.PI * 2); g.stroke();
    } else {
      g.fillStyle = 'rgba(245,238,224,0.85)'; g.fill();
      g.setLineDash([8, 6]); g.stroke(); g.setLineDash([]);
      g.fillStyle = '#131B17'; g.font = 'bold 26px Georgia, serif';
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', 32, 34);
    }
  }
  return g.getImageData(0, 0, s, s);
}

function maskFromCommune(commune: FC): FC {
  const holes: GeoJSON.Position[][] = [];
  for (const f of commune.features) {
    const g = f.geometry;
    if (g.type === 'Polygon') holes.push(g.coordinates[0]);
    if (g.type === 'MultiPolygon') g.coordinates.forEach((p) => holes.push(p[0]));
  }
  return {
    type: 'FeatureCollection',
    features: [
      {
        type: 'Feature',
        properties: {},
        geometry: {
          type: 'Polygon',
          coordinates: [[[-20, 30], [30, 30], [30, 65], [-20, 65], [-20, 30]], ...holes],
        },
      },
    ],
  };
}

export interface AtlasMapOptions {
  container: HTMLElement;
  catalogue: MapLayer[];
  commune: FC | null;
  withPlaces?: boolean;
  interactive?: boolean;
  onSelect?: (id: string | null) => void;
  onBasemapState?: (state: BasemapState, activeId: string | null) => void;
}

const PLACE_LAYERS = ['place-fill', 'place-outline', 'place-line', 'place-point', 'place-label'];

export class AtlasMap {
  readonly map: maplibregl.Map;
  private catalogue: Map<string, MapLayer>;
  private ready: Promise<void>;
  private wantedBasemap: string | null = null;
  private allowBasemapFallback = true;
  private activeBasemap: string | null = null;
  private tileOk = 0;
  private tileErr = 0;
  private tileDeadline: number | undefined;
  private overlays: OverlayState[] = [];
  private year: number | null = null;
  private hover: maplibregl.Popup;
  private labels = new Map<string, string>();
  private geojsonCache = new Map<string, Promise<FC | null>>();

  constructor(private opts: AtlasMapOptions) {
    this.catalogue = new Map(opts.catalogue.map((l) => [l.id, l]));
    const style: StyleSpecification = {
      version: 8,
      sources: {},
      layers: [{ id: 'paper', type: 'background', paint: { 'background-color': '#E8E1D2' } }],
    };
    this.map = new maplibregl.Map({
      container: opts.container,
      style,
      bounds: COMMUNE_BOUNDS,
      fitBoundsOptions: { padding: { top: 60, bottom: 150, left: 24, right: 24 } },
      maxBounds: [[5.6, 48.45], [6.65, 48.98]],
      minZoom: 9,
      maxZoom: 19,
      attributionControl: {}, // Adaptation automatique à la largeur de la carte.
      interactive: opts.interactive ?? true,
      dragRotate: true,
      cooperativeGestures: false,
      canvasContextAttributes: { preserveDrawingBuffer: false },
    });
    if (opts.interactive !== false) {
      this.map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'top-right');
      this.map.addControl(new maplibregl.ScaleControl({ unit: 'metric' }), 'bottom-right');
    }
    this.hover = new maplibregl.Popup({ closeButton: false, closeOnClick: false, className: 'cs-tooltip', offset: 14 });
    this.ready = new Promise((res) => this.map.once('load', () => {
      try {
        this.setup();
        res();
      } catch (error) {
        // La page publique détecte l'absence de disponibilité et passe en 2D.
        console.error('Initialisation de la carte impossible', error);
      }
    }));
    this.map.on('error', (e) => {
      const src = (e as unknown as { sourceId?: string }).sourceId;
      if (src === 'basemap') this.onTileError();
    });
    this.map.on('sourcedata', (e) => {
      if (e.sourceId === 'basemap' && e.tile && (e as unknown as { tile?: { state?: string } }).tile?.state === 'loaded') {
        this.tileOk++;
        if (this.tileOk === 1) {
          window.clearTimeout(this.tileDeadline);
          this.opts.onBasemapState?.(this.activeBasemap === this.wantedBasemap ? 'ok' : 'fallback', this.activeBasemap);
        }
      }
    });
    this.map.on('styleimagemissing', (e) => {
      const m = /^cluster-(\d+)$/.exec(e.id);
      if (m && !this.map.hasImage(e.id)) this.map.addImage(e.id, drawIcon('cluster', m[1]), { pixelRatio: 2 });
      const l = e.id.startsWith('lbl-') ? this.labels.get(e.id.slice(4)) : undefined;
      if (l && !this.map.hasImage(e.id)) this.map.addImage(e.id, drawLabel(l), { pixelRatio: 2 });
    });
  }

  whenReady() {
    return this.ready;
  }

  private setup() {
    const m = this.map;
    for (const k of ['mk-solid', 'mk-ring', 'mk-dashed', 'mk-diamond']) m.addImage(k, drawIcon(k), { pixelRatio: 2 });
    m.addLayer({ id: 'overlay-anchor', type: 'background', paint: { 'background-opacity': 0 } });
    if (this.opts.commune) {
      m.addSource('mask', { type: 'geojson', data: maskFromCommune(this.opts.commune) });
      m.addLayer({ id: 'commune-mask', type: 'fill', source: 'mask', paint: { 'fill-color': '#131B17', 'fill-opacity': 0.55 } });
      m.addSource('commune', { type: 'geojson', data: this.opts.commune, attribution: 'Limite communale : © IGN — ADMIN EXPRESS' });
      m.addLayer({
        id: 'commune-casing', type: 'line', source: 'commune',
        paint: { 'line-color': '#131B17', 'line-width': 5, 'line-opacity': 0.6 },
      });
      m.addLayer({
        id: 'commune-line', type: 'line', source: 'commune',
        paint: { 'line-color': '#E4BB79', 'line-width': 2.2 },
      });
    }
    if (this.opts.withPlaces) this.setupPlaces();
  }

  private setupPlaces() {
    const m = this.map;
    const empty: FC = { type: 'FeatureCollection', features: [] };
    m.addSource('places', { type: 'geojson', data: empty, attribution: `Certains repères : ${OSM_CREDIT} ; cadastre DGFiP — Etalab` });
    m.addSource('place-points', { type: 'geojson', data: empty, cluster: true, clusterRadius: 30, clusterMaxZoom: 13, attribution: `Certains repères : ${OSM_CREDIT} ; cadastre DGFiP — Etalab` });
    const isPoly = ['match', ['geometry-type'], ['Polygon', 'MultiPolygon'], true, false] as const;
    const isLine = ['match', ['geometry-type'], ['LineString', 'MultiLineString'], true, false] as const;
    m.addLayer({
      id: 'place-fill', type: 'fill', source: 'places', filter: isPoly as never,
      paint: { 'fill-color': ['get', 'color'], 'fill-opacity': ['case', ['get', 'uncertain'], 0.12, 0.26] },
    });
    m.addLayer({
      id: 'place-outline', type: 'line', source: 'places', filter: ['all', isPoly as never, ['==', ['get', 'uncertain'], false]],
      paint: { 'line-color': ['get', 'color'], 'line-width': 2 },
    });
    m.addLayer({
      id: 'place-outline-uncertain', type: 'line', source: 'places', filter: ['all', isPoly as never, ['==', ['get', 'uncertain'], true]],
      paint: { 'line-color': ['get', 'color'], 'line-width': 2, 'line-dasharray': [2, 2] },
    });
    m.addLayer({
      id: 'place-line-casing', type: 'line', source: 'places', filter: isLine as never,
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': '#131B17', 'line-width': 5, 'line-opacity': 0.55 },
    });
    m.addLayer({
      id: 'place-line', type: 'line', source: 'places', filter: isLine as never,
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': ['get', 'color'], 'line-width': 2.5 },
    });
    m.addLayer({
      id: 'place-halo', type: 'circle', source: 'place-points',
      filter: ['all', ['!', ['has', 'point_count']], ['==', ['get', 'uncertain'], true]],
      paint: {
        'circle-radius': ['interpolate', ['linear'], ['zoom'], 12, 14, 16, 60],
        'circle-color': '#E4BB79', 'circle-opacity': 0.16,
        'circle-stroke-color': '#E4BB79', 'circle-stroke-width': 1.2, 'circle-stroke-opacity': 0.7,
      },
    });
    m.addLayer({
      id: 'place-cluster', type: 'symbol', source: 'place-points', filter: ['has', 'point_count'],
      layout: { 'icon-image': ['concat', 'cluster-', ['to-string', ['get', 'point_count']]], 'icon-allow-overlap': true, 'icon-ignore-placement': true, 'icon-size': 1 },
    });
    m.addLayer({
      id: 'place-point', type: 'symbol', source: 'place-points', filter: ['!', ['has', 'point_count']],
      layout: {
        // Les repères ne réservent pas de place : seules les étiquettes entrent en collision.
        'icon-image': ['get', 'icon'], 'icon-allow-overlap': true, 'icon-ignore-placement': true,
        'icon-size': ['interpolate', ['linear'], ['zoom'], 11, 0.85, 14, 1, 17, 1.2],
      },
    });
    // Noms des lieux dès la vue communale ; les étiquettes qui se chevauchent sont masquées.
    m.addLayer({
      id: 'place-label', type: 'symbol', source: 'place-points', minzoom: 11,
      filter: ['!', ['has', 'point_count']],
      layout: {
        'icon-image': ['concat', 'lbl-', ['get', 'id']], 'icon-anchor': 'top', 'icon-offset': [0, 22],
        'icon-allow-overlap': false, 'icon-padding': 2,
      },
    }, 'place-cluster');
    m.addLayer({
      id: 'place-selected', type: 'line', source: 'places', filter: ['==', ['get', 'id'], ''],
      paint: { 'line-color': '#FFFFFF', 'line-width': 4, 'line-opacity': 0.9 },
    });
    m.addLayer({
      id: 'place-selected-point', type: 'circle', source: 'place-points', filter: ['==', ['get', 'id'], ''],
      paint: { 'circle-radius': 20, 'circle-color': 'rgba(0,0,0,0)', 'circle-stroke-color': '#FFFFFF', 'circle-stroke-width': 3 },
    });

    const clickable = ['place-point', 'place-label', 'place-line', 'place-fill', 'place-cluster'];
    m.on('click', (e) => {
      const feats = m.queryRenderedFeatures(e.point, { layers: clickable });
      const f = this.pickBest(feats);
      if (!f) return this.opts.onSelect?.(null);
      if (f.layer.id === 'place-cluster') {
        const src = m.getSource('place-points') as GeoJSONSource;
        src.getClusterExpansionZoom(f.properties.cluster_id as number).then((z) =>
          m.easeTo({ center: (f.geometry as GeoJSON.Point).coordinates as [number, number], zoom: z }),
        );
        return;
      }
      this.opts.onSelect?.(String(f.properties.id));
    });
    m.on('mousemove', (e) => {
      const f = this.pickBest(m.queryRenderedFeatures(e.point, { layers: clickable }));
      m.getCanvas().style.cursor = f ? 'pointer' : '';
      if (f && f.properties.name) {
        this.hover.setLngLat(e.lngLat).setText(String(f.properties.name)).addTo(m);
      } else this.hover.remove();
    });
    m.on('mouseout', () => this.hover.remove());
  }

  private pickBest(feats: MapGeoJSONFeature[]) {
    const order = ['place-cluster', 'place-point', 'place-label', 'place-line', 'place-fill'];
    return feats.sort((a, b) => order.indexOf(a.layer.id) - order.indexOf(b.layer.id))[0];
  }

  async setPlaces(places: Place[]) {
    await this.ready;
    const fc = placeToFeatures(places);
    for (const p of places) this.labels.set(p.id, shortLabel(p.name));
    (this.map.getSource('places') as GeoJSONSource | undefined)?.setData(fc);
    (this.map.getSource('place-points') as GeoJSONSource | undefined)?.setData(markerPoints(fc));
  }

  async setSelected(id: string | null) {
    await this.ready;
    if (!this.map.getLayer('place-selected')) return;
    this.map.setFilter('place-selected', ['==', ['get', 'id'], id ?? '']);
    this.map.setFilter('place-selected-point', ['==', ['get', 'id'], id ?? '']);
  }

  // ------------------------------------------------------------- fonds
  async setBasemap(id: string | null, allowFallback = true) {
    await this.ready;
    this.allowBasemapFallback = allowFallback;
    this.wantedBasemap = id;
    this.applyBasemap(id);
  }

  private applyBasemap(id: string | null) {
    const m = this.map;
    window.clearTimeout(this.tileDeadline);
    if (m.getLayer('basemap')) m.removeLayer('basemap');
    if (m.getSource('basemap')) m.removeSource('basemap');
    this.activeBasemap = id;
    this.tileOk = 0;
    this.tileErr = 0;
    const def = id ? this.catalogue.get(id) : null;
    if (!def) {
      this.opts.onBasemapState?.('offline', null);
      return;
    }
    m.addSource('basemap', {
      type: 'raster', ...rasterSource(def), tileSize: def.tileSize,
      attribution: sourceAttribution(def.id, def.attribution),
    });
    m.addLayer({ id: 'basemap', type: 'raster', source: 'basemap', paint: { 'raster-fade-duration': 150 } }, this.firstOverlayId());
    this.opts.onBasemapState?.('loading', id);
    this.tileDeadline = window.setTimeout(() => {
      if (this.tileOk === 0) {
        this.tileErr = 3;
        this.onTileError();
      }
    }, 10_000);
  }

  private onTileError() {
    this.tileErr++;
    if (this.tileOk > 0 || this.tileErr < 3) return;
    // Bascule automatique : fond choisi → OSM → hors ligne.
    if (this.allowBasemapFallback && this.activeBasemap && this.activeBasemap !== FALLBACK_BASEMAP && this.catalogue.has(FALLBACK_BASEMAP)) {
      this.applyBasemap(FALLBACK_BASEMAP);
      this.opts.onBasemapState?.('fallback', FALLBACK_BASEMAP);
    } else if (this.activeBasemap) {
      this.applyBasemap(null);
    }
  }

  private firstOverlayId(): string {
    const first = this.overlays.find((o) => this.map.getLayer(`ov-${o.id}`) || this.map.getLayer(`ov-${o.id}-0`));
    if (first) return this.map.getLayer(`ov-${first.id}`) ? `ov-${first.id}` : `ov-${first.id}-0`;
    return 'overlay-anchor';
  }

  // --------------------------------------------------------- superpositions
  async setOverlays(list: OverlayState[]) {
    await this.ready;
    const m = this.map;
    const wanted = new Set(list.map((o) => o.id));
    for (const o of this.overlays) if (!wanted.has(o.id)) this.removeOverlay(o.id);
    this.overlays = list;
    for (const o of list) {
      const def = this.catalogue.get(o.id);
      if (!def) continue;
      const ids = this.overlayLayerIds(o.id);
      if (!ids.length) await this.addOverlay(def);
      for (const lid of this.overlayLayerIds(o.id)) {
        const layer = m.getLayer(lid);
        if (!layer) continue;
        if (layer.type === 'raster') m.setPaintProperty(lid, 'raster-opacity', o.opacity);
        if (layer.type === 'line') m.setPaintProperty(lid, 'line-opacity', o.opacity);
        if (layer.type === 'fill') m.setPaintProperty(lid, 'fill-opacity', o.opacity * 0.35);
      }
    }
    // Ordre d'empilement : dans l'ordre de la liste, sous le masque communal.
    for (const o of list) for (const lid of this.overlayLayerIds(o.id)) m.moveLayer(lid, 'overlay-anchor');
    this.applyYear();
  }

  private overlayLayerIds(id: string): string[] {
    const style = this.map.getStyle();
    return (style.layers ?? []).map((l) => l.id).filter((l) => l === `ov-${id}` || l.startsWith(`ov-${id}-`));
  }

  private removeOverlay(id: string) {
    for (const lid of this.overlayLayerIds(id)) this.map.removeLayer(lid);
    if (this.map.getSource(`ov-${id}`)) this.map.removeSource(`ov-${id}`);
  }

  private async addOverlay(def: MapLayer) {
    const m = this.map;
    const sid = `ov-${def.id}`;
    if (def.kind === 'raster') {
      m.addSource(sid, {
        type: 'raster', ...rasterSource(def), tileSize: def.tileSize,
        attribution: sourceAttribution(def.id, def.attribution),
      });
      m.addLayer({ id: sid, type: 'raster', source: sid, paint: { 'raster-opacity': def.defaultOpacity } }, 'overlay-anchor');
    } else if (def.kind === 'vector-ohm') {
      m.addSource(sid, { type: 'vector', tiles: def.tiles, maxzoom: def.maxzoom, attribution: sourceAttribution(def.id, def.attribution) });
      m.addLayer({ id: `${sid}-0`, type: 'fill', source: sid, 'source-layer': 'landuse_areas', paint: { 'fill-color': '#8FB07A', 'fill-opacity': 0.25 } }, 'overlay-anchor');
      m.addLayer({ id: `${sid}-1`, type: 'fill', source: sid, 'source-layer': 'buildings', paint: { 'fill-color': '#5B4A3A', 'fill-opacity': 0.6 } }, 'overlay-anchor');
      m.addLayer({ id: `${sid}-4`, type: 'fill', source: sid, 'source-layer': 'water_areas', paint: { 'fill-color': '#4F86A8', 'fill-opacity': 0.45 } }, 'overlay-anchor');
      m.addLayer({ id: `${sid}-2`, type: 'line', source: sid, 'source-layer': 'water_lines', paint: { 'line-color': '#4F86A8', 'line-width': 2.5 } }, 'overlay-anchor');
      m.addLayer({
        id: `${sid}-3`, type: 'line', source: sid, 'source-layer': 'transport_lines',
        paint: { 'line-color': '#3B2A1E', 'line-width': ['interpolate', ['linear'], ['zoom'], 10, 1, 16, 4], 'line-dasharray': [3, 1] },
      }, 'overlay-anchor');
    } else if (def.kind === 'geojson') {
      const url = def.tiles[0];
      if (!this.geojsonCache.has(url)) {
        this.geojsonCache.set(url, fetch(url).then((r) => (r.ok ? (r.json() as Promise<FC>) : null)).catch(() => null));
      }
      const data = await this.geojsonCache.get(url);
      if (!data || m.getSource(sid)) return;
      m.addSource(sid, { type: 'geojson', data, attribution: sourceAttribution(def.id, def.attribution) });
      m.addLayer({ id: `${sid}-0`, type: 'fill', source: sid, paint: { 'fill-color': '#F5EEE0', 'fill-opacity': 0.08 } }, 'overlay-anchor');
      m.addLayer({ id: `${sid}-1`, type: 'line', source: sid, paint: { 'line-color': '#F5EEE0', 'line-width': 1.4, 'line-dasharray': [3, 2] } }, 'overlay-anchor');
    }
  }

  /** Filtre temporel OpenHistoricalMap (propriétés start_decdate / end_decdate). */
  setYear(year: number | null) {
    this.year = year;
    this.ready.then(() => this.applyYear());
  }

  private applyYear() {
    const y = this.year;
    for (const lid of this.overlayLayerIds('ohm')) {
      if (y === null) this.map.setFilter(lid, null);
      else
        this.map.setFilter(lid, [
          'all',
          ['any', ['!', ['has', 'start_decdate']], ['<=', ['to-number', ['get', 'start_decdate']], y + 0.999]],
          ['any', ['!', ['has', 'end_decdate']], ['>', ['to-number', ['get', 'end_decdate']], y]],
        ]);
    }
  }

  // ------------------------------------------------------------- relief 3D
  async setTerrain(on: boolean) {
    await this.ready;
    const m = this.map;
    const def = this.catalogue.get('terrain-3d');
    if (on && def) {
      if (!m.getSource('dem')) {
        m.addSource('dem', { type: 'raster-dem', tiles: def.tiles, tileSize: 256, maxzoom: def.maxzoom, encoding: def.encoding ?? 'terrarium', attribution: sourceAttribution(def.id, def.attribution) });
      }
      m.setTerrain({ source: 'dem', exaggeration: 1.6 });
      m.easeTo({ pitch: 60, duration: 800 });
    } else {
      m.setTerrain(null);
      m.easeTo({ pitch: 0, bearing: 0, duration: 600 });
    }
  }

  fitCommune() {
    this.map.fitBounds(COMMUNE_BOUNDS, { padding: { top: 60, bottom: 150, left: 24, right: 24 }, pitch: this.map.getPitch(), bearing: 0 });
  }

  focus(bounds: [number, number, number, number], isPoint: boolean) {
    if (isPoint) this.map.flyTo({ center: [bounds[0], bounds[1]], zoom: Math.max(this.map.getZoom(), 16) });
    else {
      const container = this.map.getContainer();
      const width = container.clientWidth || 400, height = container.clientHeight || 300;
      const side = Math.min(60, Math.floor(width * .12));
      const padding = { top: Math.min(80, Math.floor(height * .15)), bottom: Math.min(100, Math.floor(height * .18)), left: side, right: side };
      this.map.fitBounds([[bounds[0], bounds[1]], [bounds[2], bounds[3]]], { padding, maxZoom: 17 });
    }
  }

  isPlaceLayer(id: string) {
    return PLACE_LAYERS.includes(id);
  }

  destroy() {
    window.clearTimeout(this.tileDeadline);
    this.map.remove();
  }
}
