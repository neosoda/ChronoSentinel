import { useEffect, useRef, useState } from 'react';
import type { MapLayer } from '../../shared/schema';
import { AtlasMap } from '../map/atlasMap';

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
export function CompareView({ atlas, layers, state, onChange, onClose, commune }: {
  atlas: AtlasMap;
  layers: MapLayer[];
  state: CompareState;
  onChange: (s: CompareState) => void;
  onClose: () => void;
  commune?: GeoJSON.FeatureCollection | null;
}) {
  const el = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState(0.5);
  const [cmp, setCmp] = useState<AtlasMap | null>(null);
  const title = (id: string) => layers.find((l) => l.id === id)?.title ?? id;

  useEffect(() => {
    if (!el.current) return;
    const main = atlas.map;
    const m = new AtlasMap({ container: el.current, catalogue: layers, commune: commune ?? null, interactive: false });
    const sync = () => m.map.jumpTo({ center: main.getCenter(), zoom: main.getZoom(), bearing: main.getBearing(), pitch: main.getPitch() });
    sync();
    main.on('move', sync);
    setCmp(m);
    return () => {
      main.off('move', sync);
      m.destroy();
    };
  }, [atlas, layers, commune]);

  useEffect(() => {
    cmp?.setBasemap(state.before);
  }, [cmp, state.before]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const style =
    state.mode === 'swipe'
      ? { clipPath: `inset(0 ${(1 - pos) * 100}% 0 0)` }
      : { opacity: 1 - pos };

  return (
    <div className="compare" data-testid="compare">
      <div ref={el} className="compare-map" style={style} aria-hidden="true" />
      {state.mode === 'swipe' && <div className="compare-handle" style={{ left: `${pos * 100}%` }} aria-hidden="true" />}
      <div className="compare-labels">
        <span className="tag">Avant : {title(state.before)}</span>
        <span className="tag">Après : {title(state.after)}</span>
      </div>
      <div className="compare-bar">
        <label>
          <span className="sr-only">Position du rideau</span>
          <input type="range" min={0} max={1} step={0.01} value={pos} onChange={(e) => setPos(Number(e.target.value))} aria-label="Position de la comparaison" />
        </label>
        <div className="seg" role="group" aria-label="Mode de comparaison">
          <button aria-pressed={state.mode === 'swipe'} onClick={() => onChange({ ...state, mode: 'swipe' })}>Rideau</button>
          <button aria-pressed={state.mode === 'fade'} onClick={() => onChange({ ...state, mode: 'fade' })}>Fondu</button>
          <button onClick={() => onChange({ ...state, before: state.after, after: state.before })}>Inverser</button>
        </div>
        <button onClick={onClose}>Fermer</button>
      </div>
    </div>
  );
}
