import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Claim, Content, Place, Scene, Source, Visit } from '../types/content';

const FILES = {
  periods: '/data/periods.json',
  places: '/data/places.json',
  scenes: '/data/scenes.json',
  pois: '/data/pois.json',
  visits: '/data/visits.json',
  comparisons: '/data/comparisons.json',
  gallery: '/data/gallery.json',
  stories: '/data/stories.json',
  chronologie: '/data/chronologie.json',
  affirmations: '/data/affirmations.json',
  sources: '/data/sources.json',
  reperesGeojson: '/data/reperes.geojson',
} as const;

async function loadJson<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Chargement impossible: ${url} (${res.status})`);
  return (await res.json()) as T;
}

interface ContentState {
  content: Content | null;
  error: string | null;
}

const ContentContext = createContext<Content | null>(null);

export function ContentProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<ContentState>({ content: null, error: null });

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [periods, places, scenes, pois, visits, comparisons, gallery, stories, chronologie, affirmations, sources, reperesGeojson] =
          await Promise.all([
            loadJson<{ periods: Content['periods'] }>(FILES.periods),
            loadJson<{ places: Content['places'] }>(FILES.places),
            loadJson<{ scenes: Content['scenes'] }>(FILES.scenes),
            loadJson<{ pois: Content['pois'] }>(FILES.pois),
            loadJson<{ visits: Content['visits'] }>(FILES.visits),
            loadJson<{ comparisons: Content['comparisons'] }>(FILES.comparisons),
            loadJson<{ items: Content['gallery'] }>(FILES.gallery),
            loadJson<{ stories: Content['stories'] }>(FILES.stories),
            loadJson<{ timeline: Content['timeline'] }>(FILES.chronologie),
            loadJson<{ claims: Content['claims'] }>(FILES.affirmations),
            loadJson<{ sources: Content['sources'] }>(FILES.sources),
            loadJson<unknown>(FILES.reperesGeojson),
          ]);
        if (cancelled) return;
        setState({
          content: {
            periods: periods.periods,
            places: places.places,
            scenes: scenes.scenes,
            pois: pois.pois,
            visits: visits.visits,
            comparisons: comparisons.comparisons,
            gallery: gallery.items,
            stories: stories.stories,
            timeline: chronologie.timeline,
            claims: affirmations.claims,
            sources: sources.sources,
            reperesGeojson,
          },
          error: null,
        });
      } catch (e) {
        if (!cancelled) setState({ content: null, error: e instanceof Error ? e.message : String(e) });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  if (state.error) {
    return (
      <main className="state-page" role="alert">
        <p className="eyebrow">ChronoSentinel</p>
        <h1>Contenus indisponibles</h1>
        <p>{state.error}</p>
      </main>
    );
  }
  if (!state.content) {
    return (
      <main className="state-page" aria-busy="true">
        <p className="eyebrow">ChronoSentinel</p>
        <h1>Chargement du musée…</h1>
      </main>
    );
  }
  return <ContentContext.Provider value={state.content}>{children}</ContentContext.Provider>;
}

export function useContent(): Content {
  const ctx = useContext(ContentContext);
  if (!ctx) throw new Error('useContent doit être utilisé sous ContentProvider');
  return ctx;
}

export function usePlace(id: string | undefined): Place | undefined {
  const { places } = useContent();
  return useMemo(() => places.find((p) => p.id === id), [places, id]);
}

export function useVisit(id: string | undefined): Visit | undefined {
  const { visits } = useContent();
  return useMemo(() => visits.find((v) => v.id === id), [visits, id]);
}

export function useScenesOfVisit(visitId: string | undefined): Scene[] {
  const { scenes } = useContent();
  return useMemo(
    () => scenes.filter((s) => s.visitId === visitId).sort((a, b) => a.ordre - b.ordre),
    [scenes, visitId],
  );
}

export function useClaimsMap(): Map<string, Claim> {
  const { claims } = useContent();
  return useMemo(() => new Map(claims.map((c) => [c.id, c])), [claims]);
}

export function useSourcesMap(): Map<string, Source> {
  const { sources } = useContent();
  return useMemo(() => new Map(sources.map((s) => [s.id, s])), [sources]);
}
