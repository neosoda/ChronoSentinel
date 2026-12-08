import { useMemo } from 'react';
import type { Media, Place } from '../../shared/schema';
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
      <path className="hero-map-glow" d={d} />
      <path className="hero-map-line" d={d} pathLength={1} />
    </svg>
  );
}

const firstPicture = (ids: string[], media: Media[]): Media | undefined => {
  const list = ids.map((id) => media.find((m) => m.id === id)).filter((m): m is Media => Boolean(m) && !m!.aiGenerated);
  return list.find((m) => m.kind === 'photo_contemporaine') ?? list[0];
};

const excerpt = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);

/** Accueil communal : la frise des âges (signature), puis les lieux et les cartes anciennes. */
export function HomePage() {
  const { data, error } = useAtlasData();
  const corpus = data?.corpus;

  const periods = useMemo(() => {
    if (!corpus) return [];
    return [...corpus.periods]
      .sort((a, b) => a.order - b.order)
      .map((p) => ({ p, count: visiblePlaces(corpus.places, { mode: 'periode', periodId: p.id }, corpus.periods, false).length }));
  }, [corpus]);
  const max = Math.max(1, ...periods.map((x) => x.count));

  const places = useMemo(() => {
    if (!corpus) return [] as { p: Place; m?: Media }[];
    return corpus.places
      .filter((p) => p.category !== 'commune' && p.geometry)
      .map((p) => ({ p, m: firstPicture(p.mediaIds, corpus.media) }))
      .sort((a, b) => Number(Boolean(b.m)) - Number(Boolean(a.m)) || a.p.name.localeCompare(b.p.name, 'fr'));
  }, [corpus]);
  const lead = places.find((x) => x.p.id === 'saint-barthelemy' && x.m) ?? places[0];
  const others = places.filter((x) => x !== lead).slice(0, 6);
  const mapCount = corpus?.mapLayers.filter((l) => l.group === 'historique').length ?? 0;

  return (
    <div className="page home">
      <Header corpus={corpus ?? null} />
      <main>
        <section className="hero" aria-labelledby="hero-title">
          {data?.commune && <CommuneOutline fc={data.commune} />}
          <div className="wrap hero-inner">
            <h1 id="hero-title">Champigneulles, de la Préhistoire à aujourd’hui</h1>
            <p className="lead">Une carte des lieux, époque par époque, sources à l’appui.</p>
            <div className="hero-cta">
              <a className="btn primary" {...linkProps('/explorer')}>Explorer la carte</a>
              <a className="btn ghost" {...linkProps('/cartes')}>Cartes anciennes</a>
            </div>
          </div>

          <nav className="wrap ages" aria-label="Choisir une époque">
            <p className="ages-legend">Lieux documentés par époque</p>
            <ol>
              {periods.map(({ p, count }, i) => (
                <li key={p.id} style={{ '--i': i } as React.CSSProperties}>
                  <a {...linkProps(`/explorer?periode=${encodeURIComponent(p.id)}`)} title={p.description}>
                    <span className="age-bar" style={{ '--h': count / max } as React.CSSProperties} aria-hidden="true" />
                    <span className="age-count" aria-hidden="true">{count || '–'}</span>
                    <span className="age-name">{p.name}</span>
                    <span className="age-dates">
                      {formatYear(p.start)} – {p.end >= CURRENT_YEAR ? 'aujourd’hui' : formatYear(p.end)}
                    </span>
                    <span className="sr-only">{count ? `, ${count} lieu${count > 1 ? 'x' : ''}` : ', recherche en cours'}</span>
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        </section>

        {error && <p role="alert" className="wrap">Impossible de charger le contenu : {error}</p>}

        {lead && (
          <section className="wrap places" aria-labelledby="h-lieux">
            <h2 id="h-lieux">Lieux à découvrir</h2>
            <div className="places-grid">
              <a className="place-lead" {...linkProps(`/explorer?lieu=${encodeURIComponent(lead.p.id)}`)}>
                {lead.m ? <img src={lead.m.thumbUrl ?? lead.m.url} alt={lead.m.alt} referrerPolicy="no-referrer" /> : <span className="ph" aria-hidden="true" />}
                <span className="place-lead-body">
                  <small>{CATEGORY_LABELS[lead.p.category] ?? lead.p.category}</small>
                  <strong>{lead.p.name}</strong>
                  <span>{excerpt(lead.p.summary, 180)}</span>
                </span>
              </a>
              <ul className="place-index">
                {others.map(({ p, m }) => (
                  <li key={p.id}>
                    <a {...linkProps(`/explorer?lieu=${encodeURIComponent(p.id)}`)}>
                      {m ? <img src={m.thumbUrl ?? m.url} alt="" loading="lazy" referrerPolicy="no-referrer" /> : <span className="ph" aria-hidden="true" />}
                      <span>
                        <strong>{p.name}</strong>
                        <small>{CATEGORY_LABELS[p.category] ?? p.category}</small>
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
            <a className="btn" {...linkProps('/explorer')}>Voir les {places.length} lieux sur la carte</a>
          </section>
        )}

        <section className="wrap maps-band" aria-labelledby="h-cartes">
          <div>
            <h2 id="h-cartes">Le même endroit, deux époques</h2>
            <p>
              Superposez Cassini, l’état-major ou les photographies aériennes à la carte actuelle, puis glissez le rideau pour voir ce
              qui a changé.
            </p>
          </div>
          <div className="maps-band-cta">
            <a className="btn primary" {...linkProps('/explorer?couches=etat-major-40:80')}>Ouvrir la carte d’état-major</a>
            <a className="btn ghost" {...linkProps('/cartes')}>Les {mapCount} cartes anciennes</a>
          </div>
        </section>
      </main>
      <footer className="foot">
        <div className="wrap">
          <p>
            Fonds cartographiques IGN, OpenStreetMap et OpenHistoricalMap. Les restitutions et images générées sont signalées comme
            hypothèses, jamais comme preuves.
          </p>
        </div>
      </footer>
    </div>
  );
}
