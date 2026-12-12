import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { geometryBounds } from '../../shared/logic';
import { AtlasMap, type BasemapState, type OverlayState } from '../map/atlasMap';
import { Header } from './Header';
import { LayerPanel } from './LayerPanel';
import { PlaceList } from './PlaceList';
import { PlaceSheet } from './PlaceSheet';
import { Timeline } from './Timeline';
import { ChronologyPanel } from './ChronologyPanel';
import { CompareView, type CompareState } from './CompareView';
import { representativeYear, timeLabel, visiblePlaces, type TimeState } from './time';
import { useAtlasData } from './useAtlasData';
import { Workspace, WorkspaceBar, useWorkspace } from './Workspace';

type Tab = 'lieux' | 'couches' | 'chronologie';

const ICONS: Record<string, string> = {
  lieux: 'M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21zM12 12.5a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  couches: 'M12 3 2.5 8 12 13l9.5-5zM2.5 12.5 12 17.5l9.5-5M2.5 16.5 12 21.5l9.5-5',
  chronologie: 'M12 7v5l3 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z',
  comparer: 'M12 3v18M4 6h5v12H4zM15 6h5v12h-5z',
};
const Icon = ({ name }: { name: string }) => (
  <svg className="ico" viewBox="0 0 24 24" aria-hidden="true"><path d={ICONS[name]} /></svg>
);

/** Année lue dans l'URL : entier borné, sinon null (lien partagé altéré). */
function yearParam(v: string | null): number | null {
  if (v === null || v.trim() === '') return null;
  const n = Number(v);
  return Number.isInteger(n) && n >= -1_000_000 && n <= 2100 ? n : null;
}

function readUrl(search = window.location.search) {
  const q = new URLSearchParams(search);
  const annee = yearParam(q.get('annee'));
  const de = yearParam(q.get('de'));
  const a = yearParam(q.get('a'));
  const time: TimeState = q.get('periode')
    ? { mode: 'periode', periodId: q.get('periode')! }
    : annee !== null
      ? { mode: 'annee', year: annee }
      : de !== null && a !== null
        ? { mode: 'plage', from: de, to: a }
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
  return { lieu: q.get('lieu'), fond: q.get('fond') ?? 'plan-ign', overlays, time };
}

export function AtlasPage() {
  const { data, error } = useAtlasData();
  const initial = useMemo(() => readUrl(), []);
  const [basemap, setBasemap] = useState<string>(initial.fond);
  const [overlays, setOverlays] = useState<OverlayState[]>(initial.overlays);
  const [time, setTime] = useState<TimeState>(initial.time);
  const [showPresent, setShowPresent] = useState(true);
  const [selected, setSelected] = useState<string | null>(initial.lieu);
  const [terrain, setTerrain] = useState(false);
  const [compare, setCompare] = useState<CompareState | null>(null);
  // Panneau fermé par défaut : la carte d'abord, les outils à la demande.
  const [panel, setPanel] = useState<Tab>('lieux');
  const [noticeHidden, setNoticeHidden] = useState(false);
  const [bm, setBm] = useState<{ state: BasemapState; active: string | null }>({ state: 'loading', active: null });
  const mapEl = useRef<HTMLDivElement>(null);
  const appEl = useRef<HTMLDivElement>(null);
  const [atlas, setAtlas] = useState<AtlasMap | null>(null);

  const corpus = data?.corpus;
  const places = useMemo(() => (corpus ? visiblePlaces(corpus.places, time, corpus.periods, showPresent, corpus.reconstructions) : []), [corpus, time, showPresent]);
  const place = corpus?.places.find((p) => p.id === selected) ?? null;
  const workspace = useWorkspace(Boolean(place), Boolean(compare), Boolean(initial.lieu));
  const { open: openPane, openSelected, close: closePane } = workspace;
  const toolsVisible = workspace.visible.includes('outils');

  // Création de la carte (une seule instance : la vue est conservée en changeant d'époque).
  useEffect(() => {
    if (!data || !mapEl.current) return;
    const m = new AtlasMap({
      container: mapEl.current,
      catalogue: data.corpus.mapLayers,
      commune: data.commune,
      withPlaces: true,
      onSelect: (id) => { setSelected(id); openSelected(); },
      onBasemapState: (state, active) => setBm({ state, active }),
    });
    setAtlas(m);
    (window as unknown as { __atlas?: AtlasMap }).__atlas = m;
    return () => {
      m.destroy();
      setAtlas(null);
    };
  }, [data, openSelected]);

  // MapLibre suit le conteneur, pas uniquement la fenêtre.
  useEffect(() => {
    const el = mapEl.current;
    if (!atlas || !el) return;
    let frame = 0;
    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => { if (el.clientWidth && el.clientHeight) atlas.map.resize(); });
    });
    observer.observe(el);
    return () => { observer.disconnect(); cancelAnimationFrame(frame); };
  }, [atlas]);

  useEffect(() => {
    atlas?.setBasemap(basemap);
  }, [atlas, basemap]);
  useEffect(() => {
    if (!atlas) return;
    if (compare) atlas.setOverlays([{ id: compare.after, opacity: 1 }]);
    else atlas.setOverlays(overlays);
  }, [atlas, overlays, compare]);
  useEffect(() => {
    atlas?.setPlaces(compare ? [] : places);
  }, [atlas, places, compare]);
  useEffect(() => {
    atlas?.setSelected(selected);
  }, [atlas, selected]);
  useEffect(() => {
    if (corpus) atlas?.setYear(representativeYear(time, corpus.periods));
  }, [atlas, time, corpus]);
  useEffect(() => {
    atlas?.setTerrain(terrain);
  }, [atlas, terrain]);

  // Lien partageable : état de la carte dans l'URL.
  useEffect(() => {
    const q = new URLSearchParams();
    if (selected) q.set('lieu', selected);
    if (basemap !== 'plan-ign') q.set('fond', basemap);
    if (overlays.length) q.set('couches', overlays.map((o) => `${o.id}:${Math.round(o.opacity * 100)}`).join(','));
    if (time.mode === 'periode') q.set('periode', time.periodId);
    if (time.mode === 'annee') q.set('annee', String(time.year));
    if (time.mode === 'plage') {
      q.set('de', String(time.from));
      q.set('a', String(time.to));
    }
    const s = q.toString();
    if (!/^\/(explorer|atlas)/.test(window.location.pathname)) return;
    window.history.replaceState(null, '', s ? `/explorer?${s}` : '/explorer');
  }, [selected, basemap, overlays, time]);

  const focusPlace = useCallback(
    (id: string) => {
      setSelected(id);
      openSelected();
      const p = corpus?.places.find((x) => x.id === id);
      if (p?.geometry && atlas) atlas.focus(geometryBounds(p.geometry), p.geometry.type === 'Point');
    },
    [corpus, atlas, openSelected],
  );

  // Ouverture initiale depuis l'URL : recentrer sur le lieu.
  const centered = useRef(false);
  useEffect(() => {
    if (!atlas || !initial.lieu || centered.current) return;
    centered.current = true;
    atlas.whenReady().then(() => {
      const p = corpus?.places.find((x) => x.id === initial.lieu);
      if (p?.geometry) atlas.focus(geometryBounds(p.geometry), p.geometry.type === 'Point');
    });
  }, [atlas, initial.lieu, corpus]);

  // Le comparateur prend temporairement tout l’espace, sans modifier la disposition.
  const startCompare = (c: CompareState | null) => setCompare(c);

  // Échap ferme le panneau ouvert (la comparaison gère sa propre touche).
  useEffect(() => {
    if (!toolsVisible || compare) return;
    const on = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !e.defaultPrevented) closePane('outils');
    };
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  }, [toolsVisible, compare, closePane]);

  const toggleFullscreen = () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else appEl.current?.requestFullscreen?.();
  };

  const showLayer = (id: string) => {
    const l = corpus?.mapLayers.find((x) => x.id === id);
    if (l?.basemap) setBasemap(id);
    else if (l && !overlays.some((o) => o.id === id)) setOverlays([...overlays, { id, opacity: l.defaultOpacity }]);
    if (l) openPane('carte');
  };

  if (error) return <div className="fatal" role="alert">Impossible de charger l’atlas : {error}</div>;

  const tabLabel = (t: Tab) => (t === 'couches' ? 'Cartes' : t === 'lieux' ? `Lieux (${places.length})` : 'Chronologie');
  const notice =
    !compare && !noticeHidden && data && (bm.state === 'fallback' || bm.state === 'offline')
      ? bm.state === 'fallback'
        ? 'Fond IGN indisponible : fond OpenStreetMap de secours.'
        : 'Fonds cartographiques injoignables : affichage hors ligne (limite communale et lieux).'
      : null;

  return (
    <div className={`atlas workspace-atlas ${place ? 'has-sheet' : ''} ${toolsVisible ? 'panel-open' : ''} ${compare ? 'comparing' : ''}`} ref={appEl}>
      <Header corpus={corpus ?? null} onSelect={focusPlace} />
      <WorkspaceBar state={workspace} />
      <Workspace state={workspace} slots={{
      carte: (<main className="stage" aria-label="Carte de Champigneulles">
        <div ref={mapEl} className="map" data-testid="map" role="application" aria-label="Carte interactive. Le bouton Lieux ouvre une liste accessible." />
        {!data && <p className="loading">Chargement de l’atlas…</p>}

        <div className="toolbar" role="toolbar" aria-label="Outils de la carte">
          {(['lieux', 'couches', 'chronologie'] as Tab[]).map((t) => (
            <button key={t} aria-pressed={toolsVisible && panel === t} aria-controls="atlas-panel" onClick={() => { if (toolsVisible && panel === t) closePane('outils'); else { setPanel(t); openPane('outils'); } }}>
              <Icon name={t} />
              {tabLabel(t)}
            </button>
          ))}
          <button
            className="accent"
            aria-pressed={Boolean(compare)}
            aria-label={compare ? 'Quitter la comparaison' : 'Comparer deux époques'}
            onClick={() => startCompare(compare ? null : { before: 'etat-major-40', after: 'ortho-ign', mode: 'swipe', label: 'Comparer deux époques' })}
          >
            <Icon name="comparer" />
            <span>{compare ? 'Quitter la comparaison' : <>Comparer<span className="wide-only"> deux époques</span></>}</span>
          </button>
        </div>

        <div className="map-actions">
          <button onClick={() => atlas?.fitCommune()} title="Revenir à la commune entière" aria-label="Recentrer sur la commune">
            <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4" /><path d="M12 2v4M12 18v4M2 12h4M18 12h4" /></svg>
          </button>
          <button aria-pressed={terrain} onClick={() => setTerrain(!terrain)} title="Relief 3D" aria-label="Relief 3D">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 20 9 8l4 6 3-4 6 10z" /></svg>
          </button>
          <button onClick={toggleFullscreen} title="Plein écran" aria-label="Plein écran">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" /></svg>
          </button>
        </div>

        {notice && (
          <p className="notice" role="status">
            {notice}
            <button aria-label="Masquer ce message" onClick={() => setNoticeHidden(true)}>×</button>
          </p>
        )}
        {compare && atlas && corpus && (
          <CompareView atlas={atlas} layers={corpus.mapLayers} commune={data?.commune} state={compare} onChange={setCompare} onClose={() => setCompare(null)} />
        )}
      </main>),
      outils: corpus ? (
        <aside id="atlas-panel" className="side" aria-label={tabLabel(panel)}>
            <div className="side-head">
              <h2>{panel === 'couches' ? 'Cartes et couches' : tabLabel(panel)}</h2>
              <button className="drawer-close" aria-label="Fermer le panneau" onClick={() => closePane('outils')}>×</button>
            </div>
            <div className="tabs" role="group" aria-label="Contenu du panneau de navigation">
              {([["lieux", "Liste des lieux"], ["couches", "Cartes et couches"], ["chronologie", "Repères chronologiques"]] as const).map(([id, label]) => <button key={id} aria-pressed={panel === id} onClick={() => setPanel(id)}>{label}</button>)}
            </div>
            <div className="side-body">
              {panel === 'couches' && (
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
                />
              )}
              {panel === 'lieux' && (
                <PlaceList
                  places={places}
                  total={corpus.places.length}
                  selected={selected}
                  onSelect={focusPlace}
                  label={timeLabel(time, corpus.periods)}
                  showPresent={showPresent}
                  onShowPresent={setShowPresent}
                />
              )}
              {panel === 'chronologie' && <ChronologyPanel corpus={corpus} time={time} onSelectPlace={focusPlace} />}
            </div>
          </aside>
      ) : null,
      frise: corpus ? <Timeline periods={corpus.periods} time={time} onTime={setTime} /> : null,
      fiche: place && corpus ? (
        <PlaceSheet
          place={place}
          corpus={corpus}
          separateImages={!workspace.compact && workspace.desired.includes('images')}
          separateArchives={!workspace.compact && workspace.desired.includes('archives')}
          onClose={() => setSelected(null)}
          onSelectPlace={focusPlace}
          onCompare={startCompare}
          onShowLayer={showLayer}
        />
      ) : null,
      images: place && corpus ? <PlaceSheet place={place} corpus={corpus} view="images" onClose={() => closePane('images')} onSelectPlace={focusPlace} onCompare={startCompare} onShowLayer={showLayer} /> : null,
      archives: place && corpus ? <PlaceSheet place={place} corpus={corpus} view="archives" onClose={() => closePane('archives')} onSelectPlace={focusPlace} onCompare={startCompare} onShowLayer={showLayer} /> : null,
      }} />
    </div>
  );
}
