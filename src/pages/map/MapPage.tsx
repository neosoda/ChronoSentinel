import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Corpus, Place } from '../../../shared/schema';
import { CATEGORY_LABELS, geometryBounds } from '../../../shared/logic';
import { coverOf, placeSpan } from '../../app/content';
import { getActivePeriod, setActivePeriod } from '../../app/period';
import { linkProps, paths } from '../../app/router';
import { useCorpus, type AtlasData } from '../../app/useCorpus';
import { CompareView, type CompareState } from '../../atlas/CompareView';
import { LayerPanel } from '../../atlas/LayerPanel';
import { PlaceList } from '../../atlas/PlaceList';
import { visiblePlaces, type TimeState } from '../../atlas/time';
import { AtlasMap, type BasemapState, type OverlayState } from '../../map/atlasMap';
import { normalizeBasemap } from '../../map/basemapFallback';
import { CertaintyLabel } from '../../ui/Certainty';
import { AiNotice, Picture } from '../../ui/Figure';
import { Icon } from '../../ui/Icon';
import { RasterFallback } from './RasterFallback';
import { Failure, Loading, Shell } from '../../ui/Shell';
import { TimeBar } from './TimeBar';

type Drawer = 'lieux' | 'cartes' | null;

/** Année lue dans l'URL : entier borné, sinon null (lien partagé altéré). */
function yearParam(v: string | null): number | null {
  if (v === null || v.trim() === '') return null;
  const n = Number(v);
  return Number.isInteger(n) && n >= -1_000_000 && n <= 2100 ? n : null;
}

export function readMapUrl(search = window.location.search) {
  const q = new URLSearchParams(search);
  const annee = yearParam(q.get('annee'));
  const de = yearParam(q.get('de'));
  const a = yearParam(q.get('a'));
  const remembered = getActivePeriod();
  const time: TimeState = q.get('periode')
    ? { mode: 'periode', periodId: q.get('periode')! }
    : annee !== null
      ? { mode: 'annee', year: annee }
      : de !== null && a !== null
        ? { mode: 'plage', from: de, to: a }
        : remembered && !q.get('lieu')
          ? { mode: 'periode', periodId: remembered }
          : { mode: 'tout' };
  const seen = new Set<string>();
  const overlays: OverlayState[] = (q.get('couches') ?? '')
    .split(',')
    .filter(Boolean)
    .map((s) => {
      const [id, op] = s.split(':');
      const n = Number(op);
      return { id, opacity: op && Number.isFinite(n) ? Math.min(1, Math.max(0, n / 100)) : 0.8 };
    })
    .filter((o) => o.id && !seen.has(o.id) && Boolean(seen.add(o.id)));
  const [cb, ca] = (q.get('comparer') ?? '').split(',');
  const compare: CompareState | null = cb && ca ? { before: cb, after: ca, mode: 'swipe', label: 'Comparer deux époques' } : null;
  return { lieu: q.get('lieu'), fond: normalizeBasemap(q.get('fond') ?? 'plan-ign'), overlays, time, compare };
}

export function MapPage() {
  const { data, error } = useCorpus();
  useEffect(() => { document.title = 'La carte — ChronoSentinel'; }, []);
  return (
    <Shell section="map" corpus={data?.corpus ?? null} tone="dark" footer={false}>
      {error ? <Failure error={error} /> : !data ? <Loading label="Chargement de la carte…" /> : <Explorer data={data} />}
    </Shell>
  );
}

function Explorer({ data }: { data: AtlasData }) {
  const corpus = data.corpus;
  const initial = useMemo(() => readMapUrl(), []);
  const [basemap, setBasemap] = useState(initial.fond);
  const [overlays, setOverlays] = useState<OverlayState[]>(initial.overlays);
  const [time, setTime] = useState<TimeState>(initial.time);
  const [showPresent, setShowPresent] = useState(true);
  const [selected, setSelected] = useState<string | null>(initial.lieu);
  const [terrain, setTerrain] = useState(false);
  const [compare, setCompare] = useState<CompareState | null>(() => initial.compare && [initial.compare.before, initial.compare.after].every(id => corpus.mapLayers.some(l => l.id === id && l.kind === 'raster')) ? initial.compare : null);
  const [drawer, setDrawer] = useState<Drawer>(null);
  const [noticeHidden, setNoticeHidden] = useState(false);
  const [bm, setBm] = useState<{ state: BasemapState; active: string | null }>({ state: 'loading', active: null });
  const mapEl = useRef<HTMLDivElement>(null);
  const stageEl = useRef<HTMLDivElement>(null);
  const [atlas, setAtlas] = useState<AtlasMap | null>(null);

  const places = useMemo(() => visiblePlaces(corpus.places, time, corpus.periods, showPresent, corpus.reconstructions), [corpus, time, showPresent]);
  const place = corpus.places.find((p) => p.id === selected) ?? null;

  // Une seule instance de carte : la vue est conservée en changeant d'époque.
  // Sans WebGL (navigateur ancien, accélération désactivée), MapLibre ne peut pas démarrer :
  // on bascule sur une carte raster 2D indépendante de WebGL.
  const [noWebgl, setNoWebgl] = useState(false);
  useEffect(() => {
    if (!mapEl.current || noWebgl) return;
    let m: AtlasMap;
    try {
      m = new AtlasMap({
      container: mapEl.current,
      catalogue: corpus.mapLayers,
      commune: data.commune,
      withPlaces: true,
      onSelect: (id) => setSelected(id),
      onBasemapState: (state, active) => setBm({ state, active }),
      });
    } catch {
      setNoWebgl(true);
      setCompare(null);
      return;
    }
    let alive = true;
    const fallback = () => {
      if (!alive) return;
      setCompare(null);
      setTerrain(false);
      setNoWebgl(true);
    };
    const deadline = window.setTimeout(fallback, 12_000);
    const canvas = m.map.getCanvas();
    canvas.addEventListener('webglcontextlost', fallback);
    void m.whenReady().then(() => window.clearTimeout(deadline));
    setAtlas(m);
    (window as unknown as { __atlas?: AtlasMap }).__atlas = m;
    return () => {
      alive = false;
      window.clearTimeout(deadline);
      canvas.removeEventListener('webglcontextlost', fallback);
      const debug = window as unknown as { __atlas?: AtlasMap };
      if (debug.__atlas === m) delete debug.__atlas;
      m.destroy();
      setAtlas(null);
    };
  }, [corpus, data.commune, noWebgl]);

  useEffect(() => {
    const el = mapEl.current;
    if (!atlas || !el) return;
    let frame = 0;
    const ro = new ResizeObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => { if (el.clientWidth && el.clientHeight) atlas.map.resize(); });
    });
    ro.observe(el);
    return () => { ro.disconnect(); cancelAnimationFrame(frame); };
  }, [atlas]);

  const compareAfter = compare?.after;
  useEffect(() => { atlas?.setBasemap(compareAfter ?? basemap, !compareAfter); }, [atlas, basemap, compareAfter]);
  useEffect(() => {
    if (!atlas) return;
    atlas.setOverlays(compare ? [] : overlays);
  }, [atlas, overlays, compare]);
  useEffect(() => { atlas?.setPlaces(compare ? [] : places); }, [atlas, places, compare]);
  useEffect(() => { atlas?.setSelected(selected); }, [atlas, selected]);
  useEffect(() => {
    if (!atlas) return;
    const w = time.mode === 'periode' ? corpus.periods.find((p) => p.id === time.periodId) : null;
    const y = time.mode === 'annee' ? time.year : time.mode === 'plage' ? time.to : w ? Math.min(w.end, new Date().getFullYear()) : null;
    atlas.setYear(y);
  }, [atlas, time, corpus]);
  useEffect(() => { atlas?.setTerrain(terrain); }, [atlas, terrain]);

  // L'époque choisie suit le visiteur dans les autres perspectives.
  useEffect(() => { setActivePeriod(time.mode === 'periode' ? time.periodId : null); }, [time]);

  // Lien partageable : l'état de la carte est dans l'URL.
  useEffect(() => {
    const q = new URLSearchParams();
    if (selected) q.set('lieu', selected);
    if (basemap !== 'plan-ign') q.set('fond', basemap);
    if (overlays.length) q.set('couches', overlays.map((o) => `${o.id}:${Math.round(o.opacity * 100)}`).join(','));
    if (time.mode === 'periode') q.set('periode', time.periodId);
    if (time.mode === 'annee') q.set('annee', String(time.year));
    if (time.mode === 'plage') { q.set('de', String(time.from)); q.set('a', String(time.to)); }
    if (compare) q.set('comparer', `${compare.before},${compare.after}`);
    if (!/^\/(explorer|atlas)/.test(window.location.pathname)) return;
    const s = q.toString();
    window.history.replaceState(null, '', s ? `/explorer?${s}` : '/explorer');
  }, [selected, basemap, overlays, time, compare]);

  const focusPlace = useCallback((id: string) => {
    setSelected(id);
    const p = corpus.places.find((x) => x.id === id);
    if (p?.geometry && atlas) atlas.focus(geometryBounds(p.geometry), p.geometry.type === 'Point');
    if (window.matchMedia('(max-width: 899px)').matches) setDrawer(null);
  }, [corpus, atlas]);

  // Ouverture depuis un lien : recentrer sur le lieu.
  const centered = useRef(false);
  useEffect(() => {
    if (!atlas || !initial.lieu || centered.current) return;
    centered.current = true;
    atlas.whenReady().then(() => {
      const p = corpus.places.find((x) => x.id === initial.lieu);
      if (p?.geometry) atlas.focus(geometryBounds(p.geometry), p.geometry.type === 'Point');
    });
  }, [atlas, initial.lieu, corpus]);

  // Échap : ferme d'abord le tiroir, puis la carte du lieu (la comparaison gère sa propre touche).
  useEffect(() => {
    if (compare) return;
    const on = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || e.defaultPrevented || document.querySelector('dialog[open]')) return;
      if (drawer) setDrawer(null);
      else if (selected) setSelected(null);
    };
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  }, [drawer, selected, compare]);

  const toggleFullscreen = () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else stageEl.current?.requestFullscreen?.();
  };

  const notice = !noWebgl && !compare && !noticeHidden && (bm.state === 'fallback' || bm.state === 'offline')
    ? bm.state === 'fallback' ? `${corpus.mapLayers.find(l => l.id === bm.active)?.title ?? 'Autre fond IGN'} affiché à la place du fond demandé.` : 'La carte est temporairement indisponible. Les lieux restent visibles.'
    : null;
  const activeLayers = overlays.length;

  return (
    <div className={`explorer ${drawer ? 'has-drawer' : ''} ${place ? 'has-card' : ''} ${compare ? 'is-comparing' : ''}`} ref={stageEl}>
      <h1 className="sr-only">Carte historique de Champigneulles</h1>
      <div ref={mapEl} className="explorer-map" data-testid="map" role="application" aria-label="Carte interactive. Le bouton Lieux ouvre une liste accessible des lieux." />
      {noWebgl && (
        <RasterFallback
          commune={data.commune}
          places={places}
          layers={corpus.mapLayers}
          basemap={basemap}
          overlays={overlays}
          selected={selected}
          onSelect={setSelected}
          onBasemapState={setBm}
        />
      )}

      <div className="map-dock" role="toolbar" aria-label="Outils de la carte">
        <button className={`dock-btn ${drawer === 'lieux' ? 'is-on' : ''}`} aria-pressed={drawer === 'lieux'} aria-controls={drawer ? 'map-drawer' : undefined} onClick={() => setDrawer(drawer === 'lieux' ? null : 'lieux')}>
          <Icon name="list" size={18} /> <span>Lieux</span> <span className="dock-n">{places.length}</span>
        </button>
        <button className={`dock-btn ${drawer === 'cartes' ? 'is-on' : ''}`} aria-pressed={drawer === 'cartes'} aria-controls={drawer ? 'map-drawer' : undefined} onClick={() => setDrawer(drawer === 'cartes' ? null : 'cartes')}>
          <Icon name="layers" size={18} /> <span>Cartes<span className="wide-only"> anciennes</span></span> {activeLayers > 0 && <span className="dock-n">{activeLayers}</span>}
        </button>
        <button
          className={`dock-btn ${compare ? 'is-on' : ''}`}
          aria-pressed={Boolean(compare)}
          disabled={noWebgl}
          onClick={() => setCompare(compare ? null : { before: 'etat-major-40', after: 'ortho-ign', mode: 'swipe', label: 'Comparer deux époques' })}
        >
          <Icon name="compare" size={18} /> <span>{compare ? 'Quitter' : 'Comparer'}<span className="wide-only">{compare ? ' la comparaison' : ''}</span></span>
        </button>
      </div>

      {!noWebgl && <div className="map-actions" role="group" aria-label="Vue">
        <button className="btn-icon" onClick={() => atlas?.fitCommune()} aria-label="Recentrer sur la commune" title="Recentrer sur la commune"><Icon name="locate" /></button>
        <button className="btn-icon" aria-pressed={terrain} onClick={() => setTerrain(!terrain)} aria-label="Relief en 3D" title="Relief en 3D"><Icon name="terrain" /></button>
        <button className="btn-icon" onClick={toggleFullscreen} aria-label="Plein écran" title="Plein écran"><Icon name="expand" /></button>
      </div>}

      {notice && (
        <p className="map-notice" role="status">
          {notice}
          <button className="btn-icon btn-icon-sm" aria-label="Masquer ce message" onClick={() => setNoticeHidden(true)}><Icon name="close" size={16} /></button>
        </p>
      )}

      {drawer && (
        <aside id="map-drawer" className="drawer" aria-label={drawer === 'lieux' ? 'Lieux' : 'Cartes et couches'}>
          <header className="drawer-head">
            <h2>{drawer === 'lieux' ? 'Lieux' : 'Cartes et couches'}</h2>
            <button className="btn-icon" onClick={() => setDrawer(null)} aria-label="Fermer le panneau"><Icon name="close" /></button>
          </header>
          <div className="drawer-body">
            {drawer === 'lieux' ? (
              <PlaceList
                places={places}
                total={corpus.places.length}
                selected={selected}
                onSelect={focusPlace}
                showPresent={showPresent}
                onShowPresent={setShowPresent}
              />
            ) : (
              <LayerPanel
                layers={corpus.mapLayers}
                periods={corpus.periods}
                time={time}
                basemap={basemap}
                onBasemap={setBasemap}
                overlays={overlays}
                onOverlays={setOverlays}
                terrain={terrain}
                onTerrain={setTerrain}
                basemapState={bm}
                rasterOnly={noWebgl}
                hasNaudin={corpus.documents.some(d => d.id.startsWith('doc-naudin-'))}
              />
            )}
          </div>
        </aside>
      )}

      {place && !compare && <PlaceCard corpus={corpus} p={place} onClose={() => setSelected(null)} onCompare={noWebgl ? undefined : setCompare} />}

      {!compare && <TimeBar periods={corpus.periods} time={time} onTime={setTime} count={places.length} />}

      {compare && atlas && (
        <CompareView atlas={atlas} layers={corpus.mapLayers} commune={data.commune} state={compare} afterState={bm} onChange={setCompare} onClose={() => setCompare(null)} />
      )}
    </div>
  );
}

/** Résumé du lieu sélectionné et lien vers son dossier. */
function PlaceCard({ corpus, p, onClose, onCompare }: { corpus: Corpus; p: Place; onClose: () => void; onCompare?: (c: CompareState) => void }) {
  const cover = coverOf(corpus, p);
  const aligned = p.comparisons.find((c) => c.mode === 'aligned' && c.before.layerId && c.after.layerId);
  const ref = useRef<HTMLElement>(null);
  useEffect(() => { ref.current?.focus({ preventScroll: true }); }, [p.id]);
  return (
    <article className="place-card" aria-labelledby="pc-title" tabIndex={-1} ref={ref} data-testid="place-card">
      {cover && (
        <div className="pc-media">
          <Picture m={cover} sizes="400px" thumb />
          {cover.aiGenerated && <AiNotice compact />}
        </div>
      )}
      <div className="pc-body">
        <p className="eyebrow">{CATEGORY_LABELS[p.category]}{placeSpan(p) && ` · ${placeSpan(p)}`}</p>
        <h2 id="pc-title">{p.name}</h2>
        <CertaintyLabel value={p.certainty} />
        {p.summary && <p className="pc-sum">{p.summary}</p>}
        <div className="pc-actions">
          <a className="btn btn-primary" {...linkProps(paths.place(p.id))}>Ouvrir le dossier <Icon name="right" size={16} /></a>
          {aligned && onCompare && (
            <button className="btn btn-ghost" onClick={() => onCompare({ before: aligned.before.layerId!, after: aligned.after.layerId!, mode: 'swipe', label: aligned.title })}>
              <Icon name="compare" size={16} /> Comparer
            </button>
          )}
        </div>
      </div>
      <button className="pc-close btn-icon" onClick={onClose} aria-label="Fermer la fiche du lieu"><Icon name="close" /></button>
    </article>
  );
}
