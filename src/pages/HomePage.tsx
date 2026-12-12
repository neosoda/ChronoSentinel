import { useEffect, useMemo, useState } from 'react';
import type { Corpus, Media, Place } from '../../shared/schema';
import { CATEGORY_LABELS } from '../../shared/logic';
import {
  HERO_SIZES, coverOf, depictedLabel, depictedYear, eventsOfPeriod, isVanished, periodOfYear, periodRange, placeMedia,
  placeSpan, placesOfPeriod, restitutions, sortedPeriods,
} from '../app/content';
import { setActivePeriod } from '../app/period';
import { linkProps, paths } from '../app/router';
import { useCorpus } from '../app/useCorpus';
import { CERTAINTY_HELP, CertaintyMark } from '../ui/Certainty';
import { AiNotice, Credit, Picture } from '../ui/Figure';
import { Icon } from '../ui/Icon';
import { Failure, Loading, Shell } from '../ui/Shell';

/** Escales de l'ouverture : une restitution par grande époque, dans l'ordre du temps. */
const HERO_STOPS = [
  'ia-lot-complementaire-14',
  'ia-lot-complementaire-11',
  'ia-lot-complementaire-15',
  'ia-lot-complementaire-03',
  'ia-lot-complementaire-07',
  'ia-lot-complementaire-05',
  'ia-lot-complementaire-06',
  'ia-lot-complementaire-12',
];
const FEATURED = ['saint-barthelemy', 'chateau-de-bas', 'moulin-des-generations', 'gare', 'eglise-saint-epvre', 'fourasse'];
const DIPTYCHS = ['chateau-de-bas', 'gare', 'eglise-saint-epvre'];

export function HomePage() {
  const { data, error } = useCorpus();
  return (
    <Shell section="home" corpus={data?.corpus ?? null} tone="dark" overlay>
      {error ? <Failure error={error} /> : !data ? <Loading /> : <Home corpus={data.corpus} />}
    </Shell>
  );
}

function Home({ corpus }: { corpus: Corpus }) {
  const stops = useMemo(() => {
    const list = HERO_STOPS.map((id) => corpus.media.find((m) => m.id === id)).filter((m): m is Media => Boolean(m));
    return list.length ? list : restitutions(corpus).slice(0, 8);
  }, [corpus]);
  return (
    <>
      {stops.length > 0 ? <TimeGate corpus={corpus} stops={stops} /> : <PlainHero corpus={corpus} />}
      <Perspectives corpus={corpus} />
      <Featured corpus={corpus} />
      <Diptychs corpus={corpus} />
      <Ages corpus={corpus} />
      <Vanished corpus={corpus} />
      <Method />
    </>
  );
}

/* ------------------------------------------------------------------ Ouverture */

function TimeGate({ corpus, stops }: { corpus: Corpus; stops: Media[] }) {
  const [i, setI] = useState(0);
  const [playing, setPlaying] = useState(() => !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  const [hold, setHold] = useState(false);
  const [warm, setWarm] = useState(false);
  const [prev, setPrev] = useState<number | null>(null);
  const go = (k: number) => { setPrev(i); setI(k); };
  useEffect(() => { const t = window.setTimeout(() => setWarm(true), 2500); return () => window.clearTimeout(t); }, []);
  const m = stops[i];
  const place = corpus.places.find((p) => m.placeIds.includes(p.id) && p.id !== 'champigneulles') ?? null;
  const period = periodOfYear(corpus.periods, depictedYear(corpus, m));

  // Défilement lent, suspendu au survol, au focus, ou par le bouton Pause (WCAG 2.2.2).
  useEffect(() => {
    if (!playing || hold || stops.length < 2) return;
    const t = window.setTimeout(() => { setPrev(i); setI((i + 1) % stops.length); }, 7000);
    return () => window.clearTimeout(t);
  }, [i, playing, hold, stops.length]);

  return (
    <section
      className="gate"
      aria-labelledby="gate-title"
      onMouseEnter={() => setHold(true)}
      onMouseLeave={() => setHold(false)}
      onFocus={() => setHold(true)}
      onBlur={() => setHold(false)}
    >
      <div className="gate-images" aria-hidden="true">
        {stops.map((s, k) => {
          // L'image courante d'abord ; la suivante n'est demandée qu'après l'affichage de la première (LCP).
          const near = k === i || k === prev || (warm && k === (i + 1) % stops.length);
          return near ? <Picture key={s.id} m={s} eager={k === i} sizes={HERO_SIZES} className={k === i ? 'is-on' : ''} /> : null;
        })}
      </div>
      <div className="gate-shade" aria-hidden="true" />

      <div className="gate-content wrap-wide">
        <p className="eyebrow">Musée numérique · de la Préhistoire à nos jours</p>
        <h1 id="gate-title" className="gate-title">Champigneulles</h1>
        <p className="gate-sign">Explorez les lieux. Traversez les siècles.</p>
        <div className="gate-actions">
          <a className="btn btn-primary btn-lg" {...linkProps(paths.map())}>Explorer la carte <Icon name="right" size={18} /></a>
          <a className="btn btn-ghost btn-lg" {...linkProps(paths.periods)}>Voyager dans le temps</a>
        </div>
      </div>

      <div className="gate-foot wrap-wide">
        <div className="gate-caption" aria-live="polite">
          <AiNotice />
          <p>
            <strong>{m.title}</strong>
            {place && <> · <a {...linkProps(paths.place(place.id))}>Découvrir {place.name}</a></>}
          </p>
        </div>
        <div className="gate-ruler" role="group" aria-label="Choisir une époque de l’ouverture">
          {stops.map((s, k) => (
            <button key={s.id} aria-pressed={k === i} onClick={() => { go(k); setPlaying(false); }}>
              <span className="gate-year">{depictedLabel(corpus, s).replace(/^Vers /, 'v. ').replace(' — évocation générale', '')}</span>
              <span className="gate-tick" aria-hidden="true">{k === i && playing && !hold && <span className="gate-progress" key={i} />}</span>
            </button>
          ))}
          <button className="gate-play" onClick={() => setPlaying(!playing)} aria-label={playing ? 'Mettre en pause le défilement' : 'Reprendre le défilement'}>
            {playing ? <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" className="icon"><path d="M8 5v14M16 5v14" /></svg>
              : <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" className="icon"><path d="M7 5l12 7-12 7z" /></svg>}
          </button>
        </div>
        {period && <p className="sr-only">Époque : {period.name}</p>}
      </div>
    </section>
  );
}

function PlainHero({ corpus }: { corpus: Corpus }) {
  return (
    <section className="gate gate-plain" aria-labelledby="gate-title">
      <div className="gate-content wrap-wide">
        <p className="eyebrow">Musée numérique · {corpus.places.length} lieux documentés</p>
        <h1 id="gate-title" className="gate-title">Champigneulles</h1>
        <p className="gate-sign">Explorez les lieux. Traversez les siècles.</p>
        <div className="gate-actions">
          <a className="btn btn-primary btn-lg" {...linkProps(paths.map())}>Explorer la carte <Icon name="right" size={18} /></a>
          <a className="btn btn-ghost btn-lg" {...linkProps(paths.periods)}>Voyager dans le temps</a>
        </div>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------- Perspectives */

function Perspectives({ corpus }: { corpus: Corpus }) {
  const docs = corpus.media.filter((m) => !m.aiGenerated).length;
  const recs = corpus.media.filter((m) => m.aiGenerated).length;
  return (
    <section className="intro theme-light" aria-labelledby="intro-title">
      <div className="wrap intro-grid">
        <h2 id="intro-title" className="intro-statement">
          Une même rue, un même vallon, <em>à des siècles d’écart.</em>
        </h2>
        <div className="intro-body">
          <p className="lede">
            ChronoSentinel part de la ville que vous connaissez pour remonter le temps : chaque lieu est situé sur la carte
            d’aujourd’hui, raconté à partir des archives, et chaque restitution dit clairement ce qui est prouvé et ce qui est supposé.
          </p>
          <ol className="ways">
            <li>
              <a {...linkProps(paths.map())}>
                <span className="ways-n">01</span>
                <span className="ways-t">La carte</span>
                <span className="ways-d">{corpus.places.length} lieux, {corpus.mapLayers.filter((l) => l.group === 'historique').length} cartes et vues aériennes anciennes à superposer.</span>
                <Icon name="right" />
              </a>
            </li>
            <li>
              <a {...linkProps(paths.periods)}>
                <span className="ways-n">02</span>
                <span className="ways-t">Les époques</span>
                <span className="ways-d">{corpus.periods.length} chapitres, de la Préhistoire à aujourd’hui : ce qui existait, ce qui a changé, ce qui a disparu.</span>
                <Icon name="right" />
              </a>
            </li>
            <li>
              <a {...linkProps(paths.places)}>
                <span className="ways-n">03</span>
                <span className="ways-t">Les lieux</span>
                <span className="ways-d">Des dossiers complets : récit, {docs} photographies et documents, {recs} restitutions, sources.</span>
                <Icon name="right" />
              </a>
            </li>
          </ol>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------ Lieux phares */

function PlaceTeaser({ corpus, p, size }: { corpus: Corpus; p: Place; size: 'xl' | 'md' }) {
  const cover = coverOf(corpus, p);
  return (
    <article className={`teaser teaser-${size}`}>
      <a className="teaser-link" {...linkProps(paths.place(p.id))}>
        <div className="teaser-media">
          {cover ? <Picture m={cover} sizes={size === 'xl' ? '(min-width: 900px) 62vw, 100vw' : '(min-width: 900px) 30vw, 100vw'} /> : <div className="teaser-blank" />}
          {cover?.aiGenerated && <AiNotice compact />}
        </div>
        <div className="teaser-text">
          <p className="eyebrow">{CATEGORY_LABELS[p.category]}{placeSpan(p) && ` · ${placeSpan(p)}`}</p>
          <h3>{p.name}</h3>
          {size === 'xl' && <p className="teaser-sum">{p.summary}</p>}
          <span className="link-arrow">Ouvrir le dossier <Icon name="right" size={16} /></span>
        </div>
      </a>
    </article>
  );
}

function Featured({ corpus }: { corpus: Corpus }) {
  const places = FEATURED.map((id) => corpus.places.find((p) => p.id === id)).filter((p): p is Place => Boolean(p));
  if (!places.length) return null;
  const [first, ...rest] = places;
  const others = corpus.places
    .filter((p) => !FEATURED.includes(p.id) && p.summary && !['lieu_dit', 'commune', 'itineraire'].includes(p.category))
    .slice(0, 8);
  return (
    <section className="featured theme-light" aria-labelledby="featured-title">
      <div className="wrap">
        <header className="section-head">
          <p className="eyebrow">Salle 1</p>
          <h2 id="featured-title">Lieux remarquables</h2>
          <a className="link-arrow" {...linkProps(paths.places)}>Les {corpus.places.length} lieux <Icon name="right" size={16} /></a>
        </header>
        <div className="featured-grid">
          <PlaceTeaser corpus={corpus} p={first} size="xl" />
          <div className="featured-side">
            {rest.slice(0, 2).map((p) => <PlaceTeaser key={p.id} corpus={corpus} p={p} size="md" />)}
          </div>
        </div>
        <div className="featured-row">
          {rest.slice(2).map((p) => <PlaceTeaser key={p.id} corpus={corpus} p={p} size="md" />)}
        </div>
        {others.length > 0 && (
          <div className="also">
            <p className="eyebrow">Et aussi</p>
            <ul>
              {others.map((p) => (
                <li key={p.id}><a {...linkProps(paths.place(p.id))}>{p.name}</a></li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}

/* ---------------------------------------------------- Aujourd'hui / autrefois */

function Diptychs({ corpus }: { corpus: Corpus }) {
  const items = DIPTYCHS.map((id) => corpus.places.find((p) => p.id === id))
    .filter((p): p is Place => Boolean(p))
    .map((p) => ({ p, ...placeMedia(corpus, p) }))
    .filter((x) => x.present.length && (x.restitutions.length || x.archive.length));
  const [k, setK] = useState(0);
  if (!items.length) return null;
  const cur = items[Math.min(k, items.length - 1)];
  const then = cur.restitutions[0] ?? cur.archive[0];
  const now = cur.present.find((m) => /rue|depuis|façade|2009/i.test(m.title)) ?? cur.present[0];
  return (
    <section className="diptych theme-dark" aria-labelledby="diptych-title">
      <div className="wrap-wide">
        <header className="section-head">
          <p className="eyebrow">Salle 2</p>
          <h2 id="diptych-title">Hier et aujourd’hui</h2>
          <div className="seg" role="tablist" aria-label="Choisir un lieu">
            {items.map((x, n) => (
              <button key={x.p.id} role="tab" aria-selected={n === k} onClick={() => setK(n)}>{x.p.name}</button>
            ))}
          </div>
        </header>
        <div className="diptych-pair" role="tabpanel" aria-label={cur.p.name}>
          <figure>
            <div className="diptych-img"><Picture m={then} sizes="(min-width: 900px) 50vw, 100vw" />{then.aiGenerated && <AiNotice compact />}</div>
            <figcaption><span className="diptych-when">{depictedLabel(corpus, then) || 'Autrefois'}</span>{then.title}</figcaption>
          </figure>
          <figure>
            <div className="diptych-img"><Picture m={now} sizes="(min-width: 900px) 50vw, 100vw" /></div>
            <figcaption><span className="diptych-when">Aujourd’hui{now.dateLabel && ` · ${now.dateLabel}`}</span>{now.title} — <Credit m={now} /></figcaption>
          </figure>
        </div>
        <p className="diptych-note">
          Comparaison documentaire : les deux points de vue ne sont pas superposables, aucun curseur n’est proposé.
          <a {...linkProps(paths.place(cur.p.id))}> Lire le dossier {cur.p.name} <Icon name="right" size={16} /></a>
        </p>
      </div>
    </section>
  );
}

/* --------------------------------------------------------------- Les âges */

function Ages({ corpus }: { corpus: Corpus }) {
  const periods = sortedPeriods(corpus.periods);
  const stats = periods.map((p) => ({ p, places: placesOfPeriod(corpus, p).length, events: eventsOfPeriod(corpus, p).length }));
  const max = Math.max(1, ...stats.map((s) => s.places + s.events));
  return (
    <section className="ages theme-light" aria-labelledby="ages-title">
      <div className="wrap">
        <header className="section-head">
          <p className="eyebrow">Salle 3</p>
          <h2 id="ages-title">Les âges de Champigneulles</h2>
          <p className="section-lede">La hauteur de chaque trait indique la quantité de lieux et d’événements documentés : les silences de l’histoire restent visibles.</p>
        </header>
      </div>
      <ol className="ages-band wrap" aria-label="Époques">
        {stats.map(({ p, places, events }, n) => (
          <li key={p.id}>
            <a {...linkProps(paths.period(p.id), () => setActivePeriod(p.id))}>
              <span className="ages-bar" aria-hidden="true"><span style={{ height: `${Math.max(4, ((places + events) / max) * 100)}%` }} /></span>
              <span className="ages-n">{String(n + 1).padStart(2, '0')}</span>
              <span className="ages-name">{p.name}</span>
              <span className="ages-range">{periodRange(p)}</span>
              <span className="ages-count">{places} lieu{places > 1 ? 'x' : ''} · {events} évén.</span>
            </a>
          </li>
        ))}
      </ol>
    </section>
  );
}

/* ------------------------------------------------------------- Disparus */

function Vanished({ corpus }: { corpus: Corpus }) {
  const list = corpus.places.filter(isVanished);
  if (!list.length) return null;
  return (
    <section className="vanished theme-dark" aria-labelledby="vanished-title">
      <div className="wrap vanished-grid">
        <header>
          <p className="eyebrow">Salle 4</p>
          <h2 id="vanished-title">Ce qui a disparu</h2>
          <p className="section-lede">Un village, une chapelle, des ateliers : leurs noms survivent dans les rues et les archives.</p>
        </header>
        <ol className="vanished-list">
          {list.map((p) => (
            <li key={p.id}>
              <a {...linkProps(paths.place(p.id))}>
                <span className="vanished-span">{placeSpan(p)}</span>
                <span className="vanished-name">{p.name}</span>
                <span className="vanished-now">{p.summary.split(/(?<=\.)\s/)[0]}</span>
              </a>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/* --------------------------------------------------------------- Méthode */

function Method() {
  const levels = ['atteste', 'plausible', 'hypothetique', 'inconnu'] as const;
  const names = { atteste: 'Attesté', plausible: 'Plausible', hypothetique: 'Hypothèse', inconnu: 'Inconnu' };
  return (
    <section className="method theme-light" aria-labelledby="method-title">
      <div className="wrap method-grid">
        <header>
          <p className="eyebrow">La méthode</p>
          <h2 id="method-title">Ce que l’on sait, ce que l’on suppose</h2>
          <p className="section-lede">
            Chaque date, chaque emplacement et chaque image porte son niveau de preuve. Les restitutions générées par IA sont signalées
            partout comme des hypothèses de travail.
          </p>
          <a className="link-arrow" {...linkProps(paths.archives('methode'))}>La méthode en détail <Icon name="right" size={16} /></a>
        </header>
        <dl className="levels">
          {levels.map((l) => (
            <div key={l} className={`level cert-${l}`}>
              <dt><CertaintyMark value={l} size={18} /> {names[l]}</dt>
              <dd>{CERTAINTY_HELP[l]}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
