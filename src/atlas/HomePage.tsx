import { useMemo } from 'react';
import type { Media } from '../../shared/schema';
import { CATEGORY_LABELS, formatYear } from '../../shared/logic';
import { linkProps } from '../App';
import { Header } from './Header';
import { CURRENT_YEAR, visiblePlaces } from './time';
import { useAtlasData } from './useAtlasData';

/** Silhouette réelle de la commune (limite officielle), projetée simplement pour l'accueil. */
function CommuneOutline({ fc }: { fc: GeoJSON.FeatureCollection }) {
  const d = useMemo(() => {
    const rings: number[][][] = [];
    for (const f of fc.features) {
      const g = f.geometry;
      if (g.type === 'Polygon') rings.push(g.coordinates[0]);
      else if (g.type === 'MultiPolygon') for (const p of g.coordinates) rings.push(p[0]);
    }
    const pts = rings.flat();
    if (!pts.length) return '';
    const lat0 = pts.reduce((a, p) => a + p[1], 0) / pts.length;
    const k = Math.cos((lat0 * Math.PI) / 180);
    const xs = pts.map((p) => p[0] * k);
    const ys = pts.map((p) => p[1]);
    const [minX, maxX, minY, maxY] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    const scale = 380 / Math.max(maxX - minX, maxY - minY);
    return rings
      .map((r) => 'M' + r.map((p) => `${((p[0] * k - minX) * scale + 10).toFixed(1)},${((maxY - p[1]) * scale + 10).toFixed(1)}`).join('L') + 'Z')
      .join('');
  }, [fc]);
  return (
    <svg className="hero-map" viewBox="0 0 400 400" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}

/** Accueil communal : trois portes d'entrée vers la carte, les époques et les lieux. */
export function HomePage() {
  const { data, error } = useAtlasData();
  const corpus = data?.corpus;

  const periods = useMemo(() => {
    if (!corpus) return [];
    return [...corpus.periods]
      .sort((a, b) => a.order - b.order)
      .map((p) => ({ p, count: visiblePlaces(corpus.places, { mode: 'periode', periodId: p.id }, corpus.periods, false).length }));
  }, [corpus]);

  const featured = useMemo(() => {
    if (!corpus) return [];
    const thumb = (ids: string[]): Media | undefined => {
      const media = ids.map((id) => corpus.media.find((m) => m.id === id)).filter((m): m is Media => Boolean(m) && !m!.aiGenerated);
      return media.find((m) => m.kind === 'photo_contemporaine') ?? media[0];
    };
    return corpus.places
      .filter((p) => p.category !== 'commune' && p.geometry)
      .map((p) => ({ p, m: thumb(p.mediaIds) }))
      .sort((a, b) => Number(Boolean(b.m)) - Number(Boolean(a.m)) || a.p.name.localeCompare(b.p.name, 'fr'))
      .slice(0, 6);
  }, [corpus]);

  return (
    <div className="page home">
      <Header corpus={corpus ?? null} />
      <main>
        <section className="hero">
          {data?.commune && <CommuneOutline fc={data.commune} />}
          <div className="hero-inner">
            <p className="kicker">Champigneulles · Meurthe-et-Moselle</p>
            <h1>Champigneulles à travers les siècles</h1>
            <p className="lead">
              Partez de la ville d’aujourd’hui et remontez le temps : lieux disparus, sites archéologiques, cartes anciennes et
              sources, de la Préhistoire à nos jours. Chaque information indique son degré de certitude.
            </p>
            <div className="hero-cta">
              <a className="btn primary" {...linkProps('/explorer')}>Explorer la carte</a>
              <a className="btn" {...linkProps('/cartes')}>Voir les cartes anciennes</a>
            </div>
          </div>
        </section>

        {error && <p role="alert" className="wrap">Impossible de charger le contenu : {error}</p>}

        <section className="wrap" aria-labelledby="h-epoques">
          <h2 id="h-epoques">Traverser les époques</h2>
          <p className="muted">Choisissez une période : la carte n’affiche que les lieux qui la concernent.</p>
          <ol className="period-grid">
            {periods.map(({ p, count }) => (
              <li key={p.id}>
                <a {...linkProps(`/explorer?periode=${encodeURIComponent(p.id)}`)}>
                  <small>{formatYear(p.start)} – {p.end >= CURRENT_YEAR ? 'aujourd’hui' : formatYear(p.end)}</small>
                  <strong>{p.name}</strong>
                  <span>{p.description}</span>
                  <em>{count ? `${count} lieu${count > 1 ? 'x' : ''}` : 'Recherche en cours'}</em>
                </a>
              </li>
            ))}
          </ol>
        </section>

        <section className="wrap" aria-labelledby="h-lieux">
          <h2 id="h-lieux">Lieux à découvrir</h2>
          <ul className="place-cards">
            {featured.map(({ p, m }) => (
              <li key={p.id}>
                <a {...linkProps(`/explorer?lieu=${encodeURIComponent(p.id)}`)}>
                  {m ? (
                    <img src={m.thumbUrl ?? m.url} alt="" loading="lazy" referrerPolicy="no-referrer" />
                  ) : (
                    <span className="ph" aria-hidden="true" />
                  )}
                  <span className="pc-body">
                    <small>{CATEGORY_LABELS[p.category] ?? p.category}</small>
                    <strong>{p.name}</strong>
                    <span>{p.summary.length > 140 ? `${p.summary.slice(0, 137).trimEnd()}…` : p.summary}</span>
                  </span>
                </a>
              </li>
            ))}
          </ul>
          <p>
            <a className="btn" {...linkProps('/explorer')}>Tous les lieux sur la carte</a>
          </p>
        </section>
      </main>
      <footer className="foot wrap">
        <p className="muted small">
          Fonds cartographiques : IGN, OpenStreetMap, OpenHistoricalMap. Les restitutions et illustrations générées sont signalées
          comme hypothèses, jamais comme preuves.
        </p>
      </footer>
    </div>
  );
}
