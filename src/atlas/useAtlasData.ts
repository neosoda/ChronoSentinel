import { useEffect, useState } from 'react';
import type { Corpus } from '../../shared/schema';
import { api } from '../api';

export interface AtlasData {
  corpus: Corpus;
  commune: GeoJSON.FeatureCollection | null;
}

/** Charge le corpus public et la limite communale (fichier local, toujours disponible). */
export function useAtlasData() {
  const [data, setData] = useState<AtlasData | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    Promise.all([
      api.atlas(),
      fetch('/geo/commune-54115.geojson').then((r) => (r.ok ? r.json() : null)).catch(() => null),
    ])
      .then(([corpus, commune]) => alive && setData({ corpus, commune }))
      .catch((e) => alive && setError(String(e.message ?? e)));
    return () => {
      alive = false;
    };
  }, []);
  return { data, error };
}

export const norm = (s: string) =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
