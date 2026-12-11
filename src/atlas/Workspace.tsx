import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { PANES, MODES, STORAGE_KEY, labels, modeLabels, preset, parseLayout, shown, reveal, conceal, dock, resize, geometry, type PaneId, type Mode, type Edge, type Rect } from './workspaceLayout';

const compactQuery = '(max-width: 1280px)';
const isCompact = () => window.matchMedia(compactQuery).matches;
const CUSTOM_KEY = STORAGE_KEY + '.custom';
const DRAWER_KEY = STORAGE_KEY + '.drawer';
const dragType = 'application/x-chronosentinel-pane';
const modeDrawer: Record<Mode, PaneId> = { libre: 'carte', lecture: 'fiche', cartographie: 'carte', immersion: 'images', recherche: 'archives', personnalise: 'carte' };
const edges: { id: Edge; label: string }[] = [{ id: 'left', label: 'À gauche de' }, { id: 'right', label: 'À droite de' }, { id: 'top', label: 'Au-dessus de' }, { id: 'bottom', label: 'Sous' }];

export function useWorkspace(hasPlace: boolean, comparing: boolean, initialPlace: boolean) {
  const [layout, setLayout] = useState(() => {
    try { return parseLayout(localStorage.getItem(STORAGE_KEY)); } catch { return preset('libre'); }
  });
  const [compact, setCompact] = useState(isCompact);
  const [drawer, setDrawer] = useState<PaneId>(() => {
    try {
      // Un lien vers un lieu ouvre sa fiche en mode Libre ; un rechargement
      // en format compact conserve le panneau que le lecteur vient de choisir.
      const navigation = window.performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
      const resumeLibre = layout.mode === 'libre' && compact && navigation?.type === 'reload';
      if (layout.mode === 'personnalise' || resumeLibre) {
        const id = localStorage.getItem(DRAWER_KEY) as PaneId;
        if (PANES.includes(id) && (initialPlace || id === 'outils' || id === 'carte' || id === 'frise')) return id;
      }
    } catch { /* Stockage facultatif. */ }
    return layout.mode === 'libre' || layout.mode === 'personnalise' ? (initialPlace ? 'fiche' : 'carte') : modeDrawer[layout.mode];
  });
  const customRef = useRef<ReturnType<typeof preset> | null>(null);
  const modeRef = useRef(layout.mode);
  useEffect(() => {
    modeRef.current = layout.mode;
    if (layout.mode === 'personnalise') customRef.current = layout;
  }, [layout]);
  useEffect(() => {
    try { localStorage.setItem(DRAWER_KEY, drawer); } catch { /* Stockage facultatif. */ }
  }, [drawer]);
  const [maximized, setMaximized] = useState<PaneId | null>(() => layout.mode === 'immersion' && initialPlace ? 'images' : null);
  useEffect(() => {
    const query = window.matchMedia(compactQuery);
    const change = () => setCompact(query.matches);
    query.addEventListener('change', change);
    return () => query.removeEventListener('change', change);
  }, []);
  useEffect(() => {
    // Ne pas écrire à chaque mouvement de pointeur ; la dernière disposition gagne.
    const flush = () => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(layout));
        if (customRef.current) localStorage.setItem(CUSTOM_KEY, JSON.stringify(customRef.current));
      } catch { /* Navigation privée ou quota. */ }
    };
    const timer = window.setTimeout(flush, 120);
    window.addEventListener('pagehide', flush);
    return () => { window.clearTimeout(timer); window.removeEventListener('pagehide', flush); };
  }, [layout]);
  const available: PaneId[] = hasPlace ? [...PANES] : ['carte', 'outils', 'frise'];
  const desired = shown(layout, available);
  const focused = comparing ? 'carte' : maximized && available.includes(maximized) ? maximized : null;
  const activeDrawer = desired.includes(drawer) && drawer !== 'carte' && drawer !== 'frise' ? drawer : null;
  const visible: PaneId[] = focused ? [focused] : compact
    ? ['carte', ...(desired.includes('frise') && !activeDrawer ? ['frise' as const] : []), ...(activeDrawer ? [activeDrawer] : [])]
    : desired;
  const open = useCallback((id: PaneId) => {
    setLayout(old => old.hidden.includes(id) || old.collapsed.includes(id) ? { ...reveal(old, id), mode: 'personnalise' } : old);
    setDrawer(id === 'frise' ? 'carte' : id);
    setMaximized(null);
  }, []);
  const openSelected = useCallback(() => {
    const mode = modeRef.current;
    open(mode === 'immersion' ? 'images' : mode === 'recherche' ? 'archives' : 'fiche');
    if (mode === 'immersion') setMaximized('images');
  }, [open]);
  const close = useCallback((id: PaneId, collapse = false) => {
    setLayout(old => conceal(old, id, collapse));
    setDrawer(old => old === id ? 'carte' : old);
    setMaximized(old => old === id ? null : old);
  }, []);
  const apply = (mode: Mode) => {
    if (mode === 'personnalise') {
      let custom = customRef.current;
      if (!custom) { try { const raw = localStorage.getItem(CUSTOM_KEY); if (raw) custom = parseLayout(raw); } catch { /* Stockage facultatif. */ } }
      setLayout(old => ({ ...(custom ?? old), mode }));
    } else setLayout(preset(mode));
    if (mode !== 'personnalise') setDrawer(mode === 'libre' && hasPlace ? 'fiche' : modeDrawer[mode]);
    setMaximized(mode === 'immersion' && hasPlace ? 'images' : null);
  };
  const reset = () => {
    customRef.current = null;
    try { localStorage.removeItem(CUSTOM_KEY); } catch { /* Stockage facultatif. */ }
    apply('libre');
  };
  const move = (id: PaneId, target: PaneId, edge: Edge) => setLayout(old => dock(old, id, target, edge));
  const size = (path: string, value: number) => setLayout(old => resize(old, path, value));
  const maximize = (id: PaneId) => setMaximized(old => old === id ? null : id);
  return { layout, compact, available, desired, visible, focused, comparing, open, openSelected, close, apply, reset, move, size, maximize };
}
type WorkspaceState = ReturnType<typeof useWorkspace>;
const rectStyle = (r?: Rect): CSSProperties => r ? {
  left: 'calc(' + r.x * 100 + '% + 3px)', top: 'calc(' + r.y * 100 + '% + 3px)',
  width: 'calc(' + r.w * 100 + '% - 6px)', height: 'calc(' + r.h * 100 + '% - 6px)',
} : {};

export function WorkspaceBar({ state: s }: { state: WorkspaceState }) {
  return (
    <div className="workspace-bar" aria-label="Personnaliser l’espace d’exploration">
      <label className="workspace-mode">
        <span>Disposition</span>
        <select aria-label="Disposition" disabled={s.comparing} value={s.layout.mode} onChange={e => s.apply(e.target.value as Mode)}>
          {MODES.map(mode => <option key={mode} value={mode}>{modeLabels[mode]}</option>)}
        </select>
      </label>
      <div className="workspace-switches" role="group" aria-label="Panneaux">
        {PANES.map(id => {
          const on = s.visible.includes(id);
          const reduced = s.layout.collapsed.includes(id);
          return <button key={id} disabled={!s.available.includes(id) || s.comparing} aria-pressed={on}
            title={!s.available.includes(id) ? 'Choisissez un lieu sur la carte' : reduced ? 'Restaurer le panneau réduit' : labels[id]}
            onClick={() => s.compact && id === 'carte' ? s.open(id) : on && s.visible.length > 1 ? s.close(id) : s.open(id)}>
            {labels[id]}{reduced ? ' · réduit' : ''}
          </button>;
        })}
      </div>
      <button className="workspace-reset" onClick={s.reset} disabled={s.comparing} title="Restaurer la disposition initiale">Réinitialiser</button>
    </div>
  );
}

export function Workspace({ state: s, slots }: { state: WorkspaceState; slots: Record<PaneId, ReactNode> }) {
  const workspaceRef = useRef<HTMLDivElement>(null);
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 });
  useEffect(() => {
    const element = workspaceRef.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setDimensions(old => old.width === width && old.height === height ? old : { width, height });
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  const { panes, dividers } = geometry(s.layout.tree, s.visible, dimensions);
  const [dropTarget, setDropTarget] = useState<PaneId | null>(null);
  return (
    <div ref={workspaceRef} className="workspace" data-compact={s.compact} data-focused={s.focused ?? ''} data-frise={s.visible.includes('frise')} data-testid="workspace">
      {PANES.map(id => {
        const on = s.visible.includes(id);
        const others = s.visible.filter(other => other !== id);
        return (
          <section key={id} className={'dock-pane dock-' + id + (dropTarget === id ? ' drop-target' : '')}
            aria-label={'Panneau : ' + labels[id]} data-pane={id} hidden={!on} style={s.compact ? undefined : rectStyle(panes[id])}
            onDragOver={e => {
              if (s.compact || !e.dataTransfer.types.includes(dragType)) return;
              e.preventDefault(); e.dataTransfer.dropEffect = 'move'; setDropTarget(id);
            }}
            onDragLeave={e => { if (!(e.relatedTarget instanceof Node) || !e.currentTarget.contains(e.relatedTarget)) setDropTarget(null); }}
            onDrop={e => {
              if (!e.dataTransfer.types.includes(dragType)) return;
              e.preventDefault(); setDropTarget(null);
              const from = e.dataTransfer.getData(dragType) as PaneId;
              if (!PANES.includes(from) || from === id) return;
              const r = e.currentTarget.getBoundingClientRect();
              const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
              const edge: Edge = Math.min(x, 1 - x) < Math.min(y, 1 - y) ? (x < .5 ? 'left' : 'right') : (y < .5 ? 'top' : 'bottom');
              s.move(from, id, edge);
            }}>
            <header className="dock-head">
              <span className="dock-title" draggable={!s.compact && !s.focused}
                title={!s.compact ? 'Glisser vers un bord d’un autre panneau' : undefined}
                onDragStart={e => { e.dataTransfer.setData(dragType, id); e.dataTransfer.effectAllowed = 'move'; }}
                onDragEnd={() => setDropTarget(null)}>
                {!s.compact && <span className="dock-grip" aria-hidden="true">⠿</span>}{labels[id]}
              </span>
              {!s.compact && others.length > 0 && <select className="dock-anchor" aria-label={'Ancrer ' + labels[id]} value="" onChange={e => {
                const [target, edge] = e.target.value.split(':') as [PaneId, Edge];
                if (PANES.includes(target) && edges.some(x => x.id === edge)) s.move(id, target, edge);
              }}>
                <option value="" disabled>Ancrer</option>
                {others.map(target => <optgroup key={target} label={labels[target]}>{edges.map(edge => <option key={edge.id} value={target + ':' + edge.id}>{edge.label} {labels[target]}</option>)}</optgroup>)}
              </select>}
              {!s.comparing && <>
                <button aria-label={'Réduire ' + labels[id]} title="Réduire" disabled={s.visible.length === 1 && !s.focused} onClick={() => s.close(id, true)}>−</button>
                <button aria-label={(s.focused === id ? 'Restaurer ' : 'Agrandir ') + labels[id]} title={s.focused === id ? 'Restaurer la disposition' : 'Plein écran du panneau'} aria-pressed={s.focused === id} onClick={() => s.maximize(id)}>{s.focused === id ? '↙' : '⛶'}</button>
                <button aria-label={'Masquer ' + labels[id]} title="Masquer" disabled={s.visible.length === 1 && !s.focused} onClick={() => s.close(id)}>×</button>
              </>}
            </header>
            <div className="dock-content">{slots[id]}</div>
          </section>
        );
      })}
      {!s.compact && !s.focused && dividers.map(d => {
        const { rect: r, ratio, axis } = d;
        const vertical = axis === 'x';
        const style: CSSProperties = vertical
          ? { left: 'calc(' + (r.x + r.w * ratio) * 100 + '% - 5px)', top: r.y * 100 + '%', width: 10, height: r.h * 100 + '%' }
          : { top: 'calc(' + (r.y + r.h * ratio) * 100 + '% - 5px)', left: r.x * 100 + '%', height: 10, width: r.w * 100 + '%' };
        return <div key={d.path} className={'dock-divider ' + axis} style={style} role="separator" tabIndex={0}
          aria-label="Redimensionner les panneaux" aria-orientation={vertical ? 'vertical' : 'horizontal'}
          aria-valuemin={Math.round(d.min * 100)} aria-valuemax={Math.round(d.max * 100)} aria-valuenow={Math.round(ratio * 100)}
          onPointerDown={e => { if (e.button === 0) { e.preventDefault(); e.currentTarget.focus(); e.currentTarget.setPointerCapture(e.pointerId); } }}
          onPointerMove={e => {
            if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
            const parent = e.currentTarget.parentElement?.getBoundingClientRect();
            if (!parent || !parent.width || !parent.height) return;
            const position = vertical ? ((e.clientX - parent.left) / parent.width - r.x) / r.w : ((e.clientY - parent.top) / parent.height - r.y) / r.h;
            s.size(d.path, position);
          }}
          onPointerUp={e => { if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId); }}
          onDoubleClick={() => s.size(d.path, .5)}
          onKeyDown={e => {
            const minus = vertical ? 'ArrowLeft' : 'ArrowUp', plus = vertical ? 'ArrowRight' : 'ArrowDown';
            if (![minus, plus, 'Home', 'End'].includes(e.key)) return;
            e.preventDefault();
            s.size(d.path, e.key === 'Home' ? d.min : e.key === 'End' ? d.max : ratio + (e.key === minus ? -.03 : .03));
          }} />;
      })}
    </div>
  );
}
