import { useEffect, useRef, useState } from 'react';
import type { Corpus, Period, Place } from '../../shared/schema';
import { CATEGORY_LABELS } from '../../shared/logic';
import {
  HERO_SIZES, coverOf, eventTitle, eventsOfPeriod, periodRange, placeSpan, placesAppearing, placesOfPeriod, restitutionsOfPeriod,
  sortedPeriods, vanishedDuring,
} from '../app/content';
import { setActivePeriod } from '../app/period';
import { linkProps, paths } from '../app/router';
import { useCorpus } from '../app/useCorpus';
import { layersForWindow } from '../atlas/time';
import { CertaintyLabel } from '../ui/Certainty';
import { AiNotice, Picture } from '../ui/Figure';
import { Icon } from '../ui/Icon';
import { Failure, Loading, Shell } from '../ui/Shell';
import { Viewer } from '../ui/Viewer';

/** Frise générale : chaque époque est un chapitre, avec ce qui est documenté (et ce qui ne l'est pas). */
export function PeriodsPage() {
  const { data, error } = useCorpus();
  useEffect(() => { document.title = 'Les époques — ChronoSentinel'; }, []);
  return (
    <Shell section="periods" corpus={data?.corpus ?? null}>
      {error ? <Failure error={error} /> : !data ? <Loading /> : <Chapters corpus={data.corpus} />}
    </Shell>
  );
}

function Chapters({ corpus }: { corpus: Corpus }) {
  const periods = sortedPeriods(corpus.periods);
  return (
    <div className="periods">
      <header className="page-head wrap">
        <h1>L’histoire de Champigneulles par époque</h1>
        <p className="page-lede">
          Les lieux, événements et cartes sont classés par période. Certaines époques restent peu documentées.
        </p>
      </header>
      <ol className="chapters wrap">
        {periods.map((p, n) => {
          const places = placesOfPeriod(corpus, p);
          const events = eventsOfPeriod(corpus, p);
          const img = restitutionsOfPeriod(corpus, p)[0];
          const thin = places.length + events.length < 3;
          return (
            <li key={p.id} className={`chapter ${img ? 'has-image' : ''}`}>
              <a {...linkProps(paths.period(p.id), () => setActivePeriod(p.id))}>
                <span className="chapter-n">{String(n + 1).padStart(2, '0')}</span>
                <span className="chapter-text">
                  <span className="chapter-range">{periodRange(p)}</span>
                  <span className="chapter-name">{p.name}</span>
                  <span className="chapter-desc">{p.description}</span>
                  <span className="chapter-count">
                    {places.length} lieu{places.length > 1 ? 'x' : ''} · {events.length} événement{events.length > 1 ? 's' : ''}
                    {thin && ' · peu de lieux et d’événements documentés'}
                  </span>
                </span>
                <span className="chapter-img">{img && <><Picture m={img} thumb sizes="320px" /><AiNotice compact /></>}</span>
              </a>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

export function PeriodPage({ id }: { id: string }) {
  const { data, error } = useCorpus();
  const period = data?.corpus.periods.find((p) => p.id === id) ?? null;
  useEffect(() => {
    if (period) { setActivePeriod(period.id); document.title = `${period.name} — ChronoSentinel`; }
  }, [period]);
  return (
    <Shell section="periods" corpus={data?.corpus ?? null}>
      {error ? <Failure error={error} /> : !data ? <Loading /> : period ? <Chapter key={period.id} corpus={data.corpus} p={period} /> : (
        <div className="state-empty wrap"><h1>Époque introuvable</h1><p><a className="btn" {...linkProps(paths.periods)}>Toutes les époques</a></p></div>
      )}
    </Shell>
  );
}

function PlaceRow({ corpus, p }: { corpus: Corpus; p: Place }) {
  const c = coverOf(corpus, p);
  return (
    <li>
      <a className="row-link" {...linkProps(paths.place(p.id))}>
        <span className="row-img">{c && <Picture m={c} thumb sizes="96px" />}</span>
        <span className="row-text">
          <span className="row-name">{p.name}</span>
          <span className="row-meta">{CATEGORY_LABELS[p.category]}{placeSpan(p) && ` · ${placeSpan(p)}`}{c?.aiGenerated && ' · vignette : restitution IA'}</span>
        </span>
        <Icon name="right" size={18} />
      </a>
    </li>
  );
}

function Chapter({ corpus, p }: { corpus: Corpus; p: Period }) {
  const periods = sortedPeriods(corpus.periods);
  const idx = periods.findIndex((x) => x.id === p.id);
  const prev = periods[idx - 1];
  const next = periods[idx + 1];
  const places = placesOfPeriod(corpus, p);
  const appearing = placesAppearing(corpus, p);
  const vanished = vanishedDuring(corpus, p);
  const events = eventsOfPeriod(corpus, p);
  const images = restitutionsOfPeriod(corpus, p);
  const maps = layersForWindow(corpus.mapLayers, { mode: 'periode', periodId: p.id }, corpus.periods);
  const hero = images[0];
  const [view, setView] = useState<number | null>(null);

  return (
    <article className="chapter-page">
      <header className={`chapter-hero ${hero ? 'has-image theme-dark' : ''}`}>
        {hero && <div className="chapter-cover"><Picture m={hero} eager sizes={HERO_SIZES} /><AiNotice /></div>}
        <div className="wrap chapter-head">
          <nav className="crumbs" aria-label="Fil d’Ariane"><a {...linkProps(paths.periods)}><Icon name="left" size={16} /> Toutes les époques</a></nav>
          <p className="eyebrow">{periodRange(p)}</p>
          <h1>{p.name}</h1>
          {p.description && <p className="dossier-lede">{p.description}</p>}
          <div className="dossier-actions">
            <a className="btn btn-primary" {...linkProps(paths.map({ periode: p.id }))}><Icon name="map" size={18} /> La carte à cette époque</a>
            {hero && <button className="btn btn-ghost" onClick={() => setView(0)}><Icon name="image" size={18} /> Agrandir l’image de couverture</button>}
          </div>
          {hero && <p className="chapter-cover-cap">{hero.title}</p>}
        </div>
      </header>

      <ChapterRuler periods={periods} current={p.id} />

      <div className="wrap chapter-body">
        <section className="c-col" aria-labelledby="h-exist">
          <h2 id="h-exist">Lieux documentés</h2>
          {places.length ? (
            <ul className="rows">{places.map((x) => <PlaceRow key={x.id} corpus={corpus} p={x} />)}</ul>
          ) : (
            <p className="empty-note">Les recherches sur cette époque se poursuivent.</p>
          )}
        </section>

        <section className="c-col" aria-labelledby="h-events">
          <h2 id="h-events">Événements documentés</h2>
          {events.length ? (
            <ol className="timeline">
              {events.map((e) => {
                const rejected = e.kind === 'jalon_rejete';
                const place = corpus.places.find((x) => e.placeIds.includes(x.id));
                return (
                  <li key={e.id} className={rejected ? 'rejected' : ''}>
                    <time>{e.date.label}</time>
                    <div>
                      <p className="tl-title">{eventTitle(e)}</p>
                      {e.summary && <p className="tl-sum">{e.summary}</p>}
                      <p className="small">
                        <CertaintyLabel value={rejected ? 'rejete' : e.certainty} label={rejected ? 'Date rejetée (faux)' : undefined} />
                        {place && <> · <a {...linkProps(paths.place(place.id))}>{place.name}</a></>}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ol>
          ) : <p className="empty-note">Les dates de cette époque restent à préciser.</p>}
        </section>
      </div>

      {(appearing.length > 0 || vanished.length > 0) && (
        <section className="changes wrap" aria-labelledby="h-changes">
          <h2 id="h-changes">Apparitions et disparitions</h2>
          <div className="changes-grid">
            {appearing.length > 0 && (
              <div>
                <p className="eyebrow">Première mention ou apparition</p>
                <ul className="rows">{appearing.map((x) => <PlaceRow key={x.id} corpus={corpus} p={x} />)}</ul>
              </div>
            )}
            {vanished.length > 0 && (
              <div>
                <p className="eyebrow">Disparition</p>
                <ul className="rows">{vanished.map((x) => <PlaceRow key={x.id} corpus={corpus} p={x} />)}</ul>
              </div>
            )}
          </div>
        </section>
      )}

      {images.length > 0 && (
        <section className="chapter-gallery wrap" aria-labelledby="h-imgs">
          <h2 id="h-imgs">Restitutions de l’époque</h2>
          <ul>
            {images.map((m, index) => {
              // Une scène générique de Champigneulles ne représente pas un lieu précis.
              const related = corpus.places.filter((x) => m.placeIds.includes(x.id) && x.category !== 'commune');
              return (
                <li key={m.id}>
                  <button type="button" className="cg-open" onClick={() => setView(index)} aria-label={`Agrandir : ${m.title}`}>
                    <span className="cg-img"><Picture m={m} sizes="(min-width: 900px) 33vw, 100vw" /></span>
                    <span className="cg-title">{m.title}</span>
                  </button>
                  <AiNotice compact />
                  {related.length > 0 && <div className="cg-links">
                    {related.map((place) => <a key={place.id} {...linkProps(paths.place(place.id))}>Découvrir {place.name} <Icon name="right" size={14} /></a>)}
                  </div>}
                </li>
              );
            })}
          </ul>
        </section>
      )}
      {view !== null && <Viewer images={images} index={view} corpus={corpus} onChange={setView} onClose={() => setView(null)} />}

      <section className="chapter-maps wrap" aria-labelledby="h-maps">
        <h2 id="h-maps">Cartes de l’époque</h2>
        {maps.length ? (
          <ul className="rows">
            {maps.map((l) => (
              <li key={l.id}>
                <a className="row-link" {...linkProps(paths.map({ periode: p.id, couches: `${l.id}:${Math.round(l.defaultOpacity * 100)}` }))}>
                  <span className="row-text"><span className="row-name">{l.title}</span><span className="row-meta">{l.dateLabel} · {l.provider}</span></span>
                  <span className="row-action">Superposer sur la carte <Icon name="right" size={16} /></span>
                </a>
              </li>
            ))}
          </ul>
        ) : <p className="empty-note">Explorez les lieux sur la carte actuelle.</p>}
      </section>

      <nav className="pager wrap" aria-label="Époques voisines">
        {prev ? <a className="pager-prev" {...linkProps(paths.period(prev.id))}><span className="eyebrow"><Icon name="left" size={14} /> Époque précédente</span><span>{prev.name}</span></a> : <span />}
        {next ? <a className="pager-next" {...linkProps(paths.period(next.id))}><span className="eyebrow">Époque suivante <Icon name="right" size={14} /></span><span>{next.name}</span></a> : <span />}
      </nav>
    </article>
  );
}

function ChapterRuler({ periods, current }: { periods: Period[]; current: string }) {
  const list = useRef<HTMLOListElement>(null);
  // Sur petit écran la règle défile : on amène l'époque courante au centre, sans bouger la page.
  useEffect(() => {
    const ol = list.current;
    const a = ol?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!ol || !a) return;
    ol.scrollLeft = a.offsetLeft - ol.clientWidth / 2 + a.offsetWidth / 2;
  }, [current]);
  return (
    <nav className="ruler" aria-label="Changer d’époque">
      <ol className="wrap" ref={list}>
        {periods.map((p) => (
          <li key={p.id}>
            <a {...linkProps(paths.period(p.id), () => setActivePeriod(p.id))} aria-current={p.id === current ? 'page' : undefined}>
              {p.name}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
