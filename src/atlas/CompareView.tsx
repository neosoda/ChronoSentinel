import { useEffect, useRef, useState } from 'react';
import type { MapLayer } from '../../shared/schema';
import { AtlasMap, type BasemapState } from '../map/atlasMap';

export interface CompareState {
  before: string;
  after: string;
  mode: 'swipe' | 'fade';
  label: string;
}

/**
 * Comparaison synchronisée : une seconde carte (« avant ») est superposée à la
 * carte principale (« après ») et découpée par un rideau ou un fondu.
 * Réservée aux couches géoréférencées (comparaison « alignée »).
 */
export function CompareView({ atlas, layers, state, afterState, onChange, onClose, commune }: {
  atlas: AtlasMap;
  layers: MapLayer[];
  state: CompareState;
  afterState: { state: BasemapState; active: string | null };
  onChange: (s: CompareState) => void;
  onClose: () => void;
  commune?: GeoJSON.FeatureCollection | null;
}) {
  const el = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState(0.5);
  const [cmp, setCmp] = useState<AtlasMap | null>(null);
  const [beforeState, setBeforeState] = useState<{ state: BasemapState; active: string | null }>({ state: 'loading', active: null });
  const title = (id: string) => layers.find((l) => l.id === id)?.title ?? id;
  const rasters = layers.filter((l) => l.kind === 'raster');
  const pick = (key: 'before' | 'after', label: string) => (
    <label className="cmp-pick">
      <span>{label}</span>
      <select value={state[key]} onChange={(e) => onChange({ ...state, [key]: e.target.value })}>
        {rasters.map((l) => (
          <option key={l.id} value={l.id}>{l.title}{l.dateLabel ? ` (${l.dateLabel.slice(0, 24)})` : ''}</option>
        ))}
      </select>
    </label>
  );

  useEffect(() => {
    if (!el.current) return;
    const main = atlas.map;
    const m = new AtlasMap({ container: el.current, catalogue: layers, commune: commune ?? null, interactive: false,
      onBasemapState: (state, active) => setBeforeState({ state, active }) });
    const sync = () => m.map.jumpTo({ center: main.getCenter(), zoom: main.getZoom(), bearing: main.getBearing(), pitch: main.getPitch() });
    sync();
    main.on('move', sync);
    const container = el.current;
    let frame = 0;
    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => { if (container.clientWidth && container.clientHeight) { m.map.resize(); sync(); } });
    });
    observer.observe(container);
    setCmp(m);
    return () => {
      observer.disconnect(); cancelAnimationFrame(frame);
      main.off('move', sync);
      m.destroy();
    };
  }, [atlas, layers, commune]);

  useEffect(() => {
    cmp?.setBasemap(state.before, false);
  }, [cmp, state.before]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const unavailable = (s: { state: BasemapState; active: string | null }, id: string) => s.state === 'offline' || s.state === 'fallback' || (s.state === 'ok' && s.active !== id);
  const beforeMissing = unavailable(beforeState, state.before);
  const afterMissing = unavailable(afterState, state.after);
  const loading = beforeState.state === 'loading' || afterState.state === 'loading';
  const style =
    state.mode === 'swipe'
      ? { clipPath: `inset(0 ${(1 - pos) * 100}% 0 0)` }
      : { opacity: 1 - pos };

  return (
    <div className="compare" data-testid="compare">
      <div ref={el} className="compare-map" style={style} aria-hidden="true" />
      {state.mode === 'swipe' && <div className="compare-handle" style={{ left: `${pos * 100}%` }} aria-hidden="true" />}
      <div className="compare-labels" aria-hidden="true">
        <span className="tag">{title(state.before)}</span>
        <span className="tag">{title(state.after)}</span>
      </div>
      <div className="compare-bar">
        {(beforeMissing || afterMissing || loading) && <p className="compare-status small" role="status">{beforeMissing || afterMissing ? `Carte indisponible : ${[beforeMissing ? title(state.before) : '', afterMissing ? title(state.after) : ''].filter(Boolean).join(' et ')}. Aucun fond de remplacement n’est affiché.` : 'Chargement des cartes…'}</p>}
        <p className="compare-status small">Avant : {layers.find(l => l.id === state.before)?.attribution || title(state.before)} · Après : {layers.find(l => l.id === state.after)?.attribution || title(state.after)}</p>
        {pick('before', 'Avant')}
        {pick('after', 'Après')}
        <label className="cmp-range">
          <span className="sr-only">Position du rideau</span>
          <input type="range" min={0} max={1} step={0.01} value={pos} onChange={(e) => setPos(Number(e.target.value))} aria-label="Position de la comparaison" />
        </label>
        <div className="seg" role="group" aria-label="Mode de comparaison">
          <button aria-pressed={state.mode === 'swipe'} onClick={() => onChange({ ...state, mode: 'swipe' })}>Rideau</button>
          <button aria-pressed={state.mode === 'fade'} onClick={() => onChange({ ...state, mode: 'fade' })}>Fondu</button>
          <button onClick={() => onChange({ ...state, before: state.after, after: state.before })}>Inverser</button>
        </div>
        <button onClick={onClose} className="primary">Fermer</button>
      </div>
    </div>
  );
}
