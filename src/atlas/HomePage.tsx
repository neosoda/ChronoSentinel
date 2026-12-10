import { useMemo } from 'react';
import './home-editorial.css';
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
  const visual = places.find(({ m }) => m?.kind === 'photo_contemporaine')
    ?? places.find(({ m }) => m?.kind === 'photo_ancienne' || m?.kind === 'carte_postale');
  const visualMedia = visual?.m;

  return (
    <div className="page home">
      <Header corpus={corpus ?? null} />
      <main>
        <section className="hero" aria-labelledby="hero-title">
          <div className="wrap hero-inner">
            <div className="hero-copy">
              <p className="home-kicker">Atlas historique de Champigneulles</p>
              <h1 id="hero-title">Champigneulles, <span>à travers les siècles.</span></h1>
              <p className="lead">De la Préhistoire à aujourd’hui, retrouvez les traces du passé dans les lieux que vous connaissez. Explorez la commune, ses cartes et ses histoires, sources à l’appui.</p>
              <div className="hero-cta">
                <a className="btn primary" {...linkProps('/explorer')}>Explorer la carte <span aria-hidden="true">&nbsp;↗</span></a>
                <a className="btn ghost" {...linkProps('/cartes')}>Cartes anciennes</a>
              </div>
              {corpus && (
                <dl className="home-stats">
                  <div><dt>Lieux cartographiés</dt><dd>{places.length}</dd></div>
                  <div><dt>Époques</dt><dd>{periods.length}</dd></div>
                  <div><dt>Cartes historiques</dt><dd>{mapCount}</dd></div>
                </dl>
              )}
            </div>
            <div className={`home-visual${visualMedia ? ' has-photo' : ''}`}>
              {visual && visualMedia && (
                <a className="home-photo" {...linkProps(`/explorer?lieu=${encodeURIComponent(visual.p.id)}`)}>
                  <img src={visualMedia.thumbUrl ?? visualMedia.url} alt={visualMedia.alt} referrerPolicy="no-referrer" />
                  <span className="home-photo-label">
                    <small>{visualMedia.kind === 'photo_contemporaine' ? 'Photographie contemporaine' : 'Archive iconographique'}</small>
                    <strong>{visual.p.name}</strong>
                    {visualMedia.dateLabel && <small>{visualMedia.dateLabel}</small>}
                  </span>
                </a>
              )}
              <a className="home-map-panel" {...linkProps('/explorer')}>
                {data?.commune && <CommuneOutline fc={data.commune} />}
                <strong>Champigneulles ↗</strong>
                <small>Explorer le territoire</small>
              </a>
              <p className="home-visual-caption">
                {visualMedia ? [visualMedia.title, visualMedia.credit || visualMedia.author, visualMedia.licence].filter(Boolean).join(' · ') : 'Atlas communal'}
                {data?.commune && ' · Limite communale'}
              </p>
            </div>
          </div>

          <nav className="wrap ages" aria-label="Choisir une époque">
            <div className="home-section-head">
              <div>
                <h2>Choisissez votre époque</h2>
                <p>Lieux documentés par époque. Sélectionnez une période pour ouvrir la carte.</p>
              </div>
              <a {...linkProps('/explorer')}>Toutes les époques ↗</a>
            </div>
            {periods.length ? (
              <ol>
                {periods.map(({ p, count }, i) => (
                  <li key={p.id}>
                    <a {...linkProps(`/explorer?periode=${encodeURIComponent(p.id)}`)} title={p.description}>
                      <span className="age-index" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
                      <span className="age-name">{p.name}</span>
                      <span className="age-dates">
                        {formatYear(p.start)} – {p.end >= CURRENT_YEAR ? 'aujourd’hui' : formatYear(p.end)}
                      </span>
                      <span className="age-count">{count ? `${count} lieu${count > 1 ? 'x' : ''}` : 'Recherche en cours'}</span>
                    </a>
                  </li>
                ))}
              </ol>
            ) : <p className="home-empty" role="status">{error ? 'Chronologie indisponible.' : 'Chargement des époques…'}</p>}
          </nav>
        </section>

        {error && <p role="alert" className="wrap">Impossible de charger le contenu : {error}</p>}

        {lead && (
          <section className="wrap places" aria-labelledby="h-lieux">
            <div className="home-section-head"><div><p className="home-kicker">Le patrimoine près de chez vous</p><h2 id="h-lieux">Lieux à découvrir</h2></div><a {...linkProps('/explorer')}>Tous les lieux ↗</a></div>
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
