import { useId, useRef, useState } from 'react';
import type { CameraState, MapViewportProps } from '../types';

// Moteur cartographique STATIC (hors ligne) — solution d'attente.
// Il respecte le contrat MapViewportProps : coordonnées WGS84, caméra
// center/zoom/bearing/pitch (bearing/pitch ignorés en 2D statique).
// Il sera remplacé sans changement d'interface par le moteur MapLibre
// enregistré dans registry.ts.

// Secteur cartographique de travail (cadrage, ~2 km autour de Bellefontaine) :
// PAS une emprise cadastrale ni un relevé archéologique.
const BOUNDS: [number, number, number, number] = [6.115, 48.71, 6.174, 48.732]; // minLon, minLat, maxLon, maxLat
const W = 1000;
const H = 560;
const BASE_ZOOM = 13.6;

function project(lon: number, lat: number): [number, number] {
  const [b0, b1, b2, b3] = BOUNDS;
  return [((lon - b0) / (b2 - b0)) * W, ((b3 - lat) / (b3 - b1)) * H];
}

const ORTHO_URL = `https://data.geopf.fr/wms-r?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=HR.ORTHOIMAGERY.ORTHOPHOTOS&STYLES=&CRS=CRS:84&BBOX=${BOUNDS.join(',')}&WIDTH=1000&HEIGHT=560&FORMAT=image/jpeg`;

export default function StaticMapEngine(props: MapViewportProps) {
  const { camera, onCameraChange, markers = [], zones = [], showOrtho, showRelief, onMarkerSelect, ariaLabel } = props;
  const clipId = useId();
  const [orthoError, setOrthoError] = useState(false);
  const drag = useRef<{ x: number; y: number } | null>(null);

  const scale = Math.pow(2, camera.zoom - BASE_ZOOM);
  const [cx, cy] = project(camera.center[0], camera.center[1]);
  const tx = 50 - (cx / W) * 100 * scale;
  const ty = 50 - (cy / H) * 100 * scale;

  const setCamera = (next: Partial<CameraState>) => onCameraChange?.({ ...camera, ...next });
  const zoomBy = (d: number) => setCamera({ zoom: Math.min(17, Math.max(13, camera.zoom + d)) });

  function onPointerDown(e: React.PointerEvent<HTMLDivElement>) {
    drag.current = { x: e.clientX, y: e.clientY };
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
  }
  function onPointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!drag.current || !onCameraChange) return;
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const dxPct = ((e.clientX - drag.current.x) / rect.width) * 100;
    const dyPct = ((e.clientY - drag.current.y) / rect.height) * 100;
    drag.current = { x: e.clientX, y: e.clientY };
    const [b0, b1, b2, b3] = BOUNDS;
    const baseX = (50 - tx) / scale - dxPct / scale; // % de base sous le centre viewport
    const baseY = (50 - ty) / scale - dyPct / scale;
    const lon = b0 + (baseX / 100) * (b2 - b0);
    const lat = b3 - (baseY / 100) * (b3 - b1);
    onCameraChange({ ...camera, center: [lon, lat] });
  }

  const zonePolygons = zones.map((z) => z.polygon.map((c) => project(c[0], c[1]).join(',')).join(' '));

  return (
    <div className="map-stage" role="region" aria-label={ariaLabel ?? 'Carte de Champigneulles'}>
      <div
        className="map-canvas"
        style={{ transform: `translate(${tx}%, ${ty}%) scale(${scale})` }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={() => (drag.current = null)}
        onPointerLeave={() => (drag.current = null)}
      >
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true" className="map-svg">
          <defs>
            <pattern id="grid" width="100" height="80" patternUnits="userSpaceOnUse">
              <path d="M100 0H0V80" fill="none" stroke="#839481" strokeOpacity=".36" />
            </pattern>
            <clipPath id={clipId}>
              {zones.filter((z) => z.kind === 'measured').map((z, i) => (
                <polygon key={z.id} points={zonePolygons[zones.indexOf(z)] ?? zonePolygons[i]} />
              ))}
            </clipPath>
          </defs>
          <rect width={W} height={H} fill="#293b30" />
          <rect width={W} height={H} fill="url(#grid)" />
          {showRelief && (
            <g clipPath={`url(#${clipId})`}>
              <image href="/media/fourasse-relief.webp" x="0" y="0" width={W} height={H} preserveAspectRatio="none" opacity="0.9" />
              <text x="640" y="130" fill="#e2d7bd" fontSize="13">Fourasse · MNT IGN 0,50 m</text>
              <text x="640" y="400" fill="#c0c6b6" fontSize="12">Relief mesuré · emprise de la dalle (Fourasse uniquement)</text>
            </g>
          )}
          {zones.map((z, i) => (
            <g key={z.id}>
              <polygon
                points={zonePolygons[i]}
                fill={z.kind === 'work-zone' ? 'rgba(213,184,123,0.06)' : 'rgba(157,177,141,0.10)'}
                stroke={z.kind === 'work-zone' ? '#e4bb79' : '#94a88d'}
                strokeWidth="2"
                strokeDasharray={z.kind === 'work-zone' ? '7 7' : '4 5'}
              />
            </g>
          ))}
          <g fill="#a8b7a3" fontSize="13" fontFamily="system-ui">
            <text x="14" y="78">48,729° N</text>
            <text x="14" y="238">48,723° N</text>
            <text x="14" y="398">48,716° N</text>
            <text x="100" y="545">6,121° E</text>
            <text x="400" y="545">6,139° E</text>
            <text x="700" y="545">6,156° E</text>
          </g>
        </svg>
        {showOrtho && (
          <img
            className="ortho"
            alt="Orthophotographie aérienne contemporaine IGN du secteur (fond externe)"
            src={ORTHO_URL}
            onLoad={(e) => { setOrthoError(false); (e.currentTarget as HTMLImageElement).classList.add('loaded'); }}
            onError={(e) => { setOrthoError(true); (e.currentTarget as HTMLImageElement).classList.remove('loaded'); }}
          />
        )}
        {zones
          .filter((z) => z.kind === 'work-zone')
          .map((z) => {
            const [zx, zy] = project(z.polygon[0][0], z.polygon[0][1]);
            return (
              <span key={z.id} className="map-zone-label" style={{ left: `${zx / 10}%`, top: `${zy / 5.6 + 32}%` }}>
                {z.label}
              </span>
            );
          })}
        {markers.map((m) => {
          if (!m.position) return null;
          const [x, y] = project(m.position[0], m.position[1]);
          return (
            <button
              key={m.id}
              type="button"
              className={`pin pin-${m.kind}`}
              style={{ left: `${x / 10}%`, top: `${y / 5.6}%` }}
              aria-pressed={m.selected ?? false}
              onClick={() => onMarkerSelect?.(m.id)}
              title={m.status}
            >
              <span aria-hidden="true" className="pin-glyph" />
              <span className="pin-label">{m.label}</span>
            </button>
          );
        })}
      </div>

      <div className="map-controls" role="group" aria-label="Commandes de la carte">
        <button type="button" aria-label="Zoom avant" onClick={() => zoomBy(0.5)}>+</button>
        <button type="button" aria-label="Zoom arrière" onClick={() => zoomBy(-0.5)}>−</button>
        <button
          type="button"
          aria-label="Recentrer sur le secteur de travail"
          onClick={() => setCamera({ center: [(BOUNDS[0] + BOUNDS[2]) / 2, (BOUNDS[1] + BOUNDS[3]) / 2], zoom: BASE_ZOOM })}
        >
          ⌖
        </button>
      </div>

      <p className="map-note" role="status">
        {showOrtho
          ? orthoError
            ? 'Fond aérien IGN indisponible (hors ligne) : grille, repères et relief local restent actifs.'
            : 'Orthophotographie IGN (fond externe, volontaire) · secteur de travail, non géoréférencement d’un site.'
          : 'Fond hors ligne : grille WGS84, repères documentés et relief MNT de la Fourasse. Activez ▧ pour le fond aérien IGN.'}
      </p>

      <div className="map-bottom">
        <span>
          ↑ N · WGS84 · secteur 6,115°–6,174° E / 48,710°–48,732° N · moteur « static » (MapLibre s’intègre ici)
        </span>
        <span>
          Repères : corpus projet / OSM ·{' '}
          <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap</a> ·{' '}
          <a href="https://cartes.gouv.fr" target="_blank" rel="noopener">© IGN</a>
        </span>
      </div>
    </div>
  );
}
