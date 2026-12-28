import { useEffect, useState } from 'react';
import type { Corpus, Place } from '../../shared/schema';
import { CATEGORY_LABELS } from '../../shared/logic';
import { coverOf, depictedLabel, isVanished, periodRange, placeMedia, placeSpan, sortedPeriods } from '../app/content';
import { setActivePeriod } from '../app/period';
import { linkProps, paths } from '../app/router';
import { useCorpus } from '../app/useCorpus';
import { CERTAINTY_HELP, CertaintyMark } from '../ui/Certainty';
import { AiNotice, Credit, Picture } from '../ui/Figure';
import { Icon } from '../ui/Icon';
import { Failure, Loading, Shell } from '../ui/Shell';
import { Livre } from '../ui/livre/Livre';

const FEATURED = ['saint-barthelemy', 'chateau-de-bas', 'moulin-des-generations', 'gare', 'eglise-saint-epvre', 'fourasse'];
const DIPTYCHS = ['chateau-de-bas', 'gare', 'eglise-saint-epvre'];

export function HomePage() {
  const { data, error } = useCorpus();
  useEffect(() => { document.title = 'ChronoSentinel — Champigneulles'; }, []);
  return (
    <Shell section="home" corpus={data?.corpus ?? null} tone="dark" overlay>
      {error ? <Failure error={error} /> : !data ? <Loading /> : <Home corpus={data.corpus} />}
    </Shell>
  );
}

function Home({ corpus }: { corpus: Corpus }) {
  return (
    <>
      <Livre corpus={corpus} />
      <Perspectives />
      <Featured corpus={corpus} />
      <Diptychs corpus={corpus} />
      <Ages corpus={corpus} />
      <Vanished corpus={corpus} />
      <Method />
    </>
  );
}

/* -------------------------------------------------------------- Perspectives */

function Perspectives() {
  return (
    <section className="intro theme-light" aria-labelledby="intro-title">
      <div className="wrap intro-grid">
        <h2 id="intro-title" className="intro-statement">
          L’histoire de Champigneulles
        </h2>
        <div className="intro-body">
          <p className="lede">
            Le vieux bourg, les étangs de Bellefontaine, les usines et les sites archéologiques ont chacun leur histoire. Retrouvez-les dans les archives et sur la carte actuelle, lorsque leur emplacement est connu.
          </p>
          <ol className="ways">
            <li>
              <a {...linkProps(paths.map())}>
                <span className="ways-t">La carte</span>
                <span className="ways-d">Situer les lieux et superposer les cartes et vues aériennes anciennes.</span>
                <Icon name="right" />
              </a>
            </li>
            <li>
              <a {...linkProps(paths.periods)}>
                <span className="ways-t">Les époques</span>
                <span className="ways-d">Retrouver les lieux et événements de chaque période.</span>
                <Icon name="right" />
              </a>
            </li>
            <li>
              <a {...linkProps(paths.places)}>
                <span className="ways-t">Les lieux</span>
                <span className="ways-d">Lire les dossiers, consulter les photographies et leurs sources.</span>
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
          <h2 id="featured-title">Lieux remarquables</h2>
          <a className="link-arrow" {...linkProps(paths.places)}>Tous les lieux <Icon name="right" size={16} /></a>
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
            <figcaption><span className="diptych-when">{now.dateLabel ? `Photographie · ${now.dateLabel}` : 'Aujourd’hui'}</span>{now.title} — <Credit m={now} /></figcaption>
          </figure>
        </div>
        <p className="diptych-note">
          Les deux points de vue ne permettent pas de superposer les images.
          <a {...linkProps(paths.place(cur.p.id))}> Lire le dossier {cur.p.name} <Icon name="right" size={16} /></a>
        </p>
      </div>
    </section>
  );
}

/* --------------------------------------------------------------- Les âges */

function Ages({ corpus }: { corpus: Corpus }) {
  const periods = sortedPeriods(corpus.periods);
  return (
    <section className="ages theme-light" aria-labelledby="ages-title">
      <div className="wrap">
        <header className="section-head">
          <h2 id="ages-title">Les périodes historiques</h2>
        </header>
      </div>
      <ol className="ages-band wrap" aria-label="Époques">
        {periods.map((p) => (
          <li key={p.id}>
            <a {...linkProps(paths.period(p.id), () => setActivePeriod(p.id))}>
              <span className="ages-name">{p.name}</span>
              <span className="ages-range">{periodRange(p)}</span>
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
          <h2 id="vanished-title">Les lieux disparus</h2>
          <p className="section-lede">Retrouvez les villages, chapelles et ateliers disparus dans les dossiers historiques.</p>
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
          <h2 id="method-title">Les sources et les restitutions</h2>
          <p className="section-lede">
            ChronoSentinel est un projet patrimonial indépendant et amateur. Les sources et les niveaux de preuve accompagnent les recherches, qui restent ouvertes aux corrections. Les restitutions générées par IA évoquent le passé sans prétendre le reproduire exactement.
          </p>
          <a className="link-arrow" {...linkProps(paths.archives('methode'))}>Notre démarche et nos limites <Icon name="right" size={16} /></a>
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
