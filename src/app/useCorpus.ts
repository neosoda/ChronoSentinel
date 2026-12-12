import { useEffect, useState } from 'react';
import type { Corpus } from '../../shared/schema';

export interface AtlasData {
  corpus: Corpus;
  commune: GeoJSON.FeatureCollection | null;
}

/**
 * Corpus public et limite communale, chargés une seule fois pour toute la
 * session : passer de la carte à une fiche ou à une époque ne relance aucune requête.
 */
let cache: Promise<AtlasData> | null = null;
let resolved: AtlasData | null = null;

function load(): Promise<AtlasData> {
  cache ??= Promise.all([
    // Requête simple (sans en-tête personnalisé) : elle réutilise le préchargement déclaré dans index.html.
    fetch('/api/atlas', { credentials: 'same-origin' }).then(async (r) => {
      if (!r.ok) throw new Error(`Corpus indisponible (${r.status})`);
      return (await r.json()) as Corpus;
    }),
    fetch('/geo/commune-54115.geojson').then((r) => (r.ok ? r.json() : null)).catch(() => null),
  ]).then(([corpus, commune]) => (resolved = { corpus, commune }));
  cache.catch(() => { cache = null; });
  return cache;
}

export function useCorpus() {
  const [data, setData] = useState<AtlasData | null>(resolved);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (resolved) return;
    let alive = true;
    load().then((d) => alive && setData(d)).catch((e) => alive && setError(String(e?.message ?? e)));
    return () => { alive = false; };
  }, []);
  return { data, error };
}

export const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
