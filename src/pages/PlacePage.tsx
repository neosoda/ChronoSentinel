import { useEffect, useState } from 'react';
import type { Certainty, Claim, Corpus, Media, Place } from '../../shared/schema';
import { CATEGORY_LABELS, CERTAINTY_LABELS, PRECISION_LABELS, geometryCenter } from '../../shared/logic';
import { HERO_SIZES, coverOf, eventTitle, periodRange, placeMedia, placeSpan, sortedPeriods } from '../app/content';
import { linkProps, navigate, paths, previousPath } from '../app/router';
import { useCorpus, type AtlasData } from '../app/useCorpus';
import { RichText } from '../atlas/RichText';
import { CertaintyLabel, CertaintyMark } from '../ui/Certainty';
import { AiNotice, Credit, Figure, Picture } from '../ui/Figure';
import { Icon } from '../ui/Icon';
import { Locator } from '../ui/Locator';
import { Failure, Loading, Shell } from '../ui/Shell';
import { Viewer } from '../ui/Viewer';

const LETTER: Record<string, { label: string; c: Certainty }> = {
  A: { label: 'Attesté', c: 'atteste' },
  B: { label: 'Probable', c: 'plausible' },
  C: { label: 'Hypothèse', c: 'hypothetique' },
  D: { label: 'Indice faible', c: 'hypothetique' },
  E: { label: 'Inconnu', c: 'inconnu' },
  X: { label: 'Rejeté', c: 'rejete' },
};

export function PlacePage({ id }: { id: string }) {
  const { data, error } = useCorpus();
  const place = data?.corpus.places.find((p) => p.id === id) ?? null;
  useEffect(() => {
    document.title = place ? `${place.name} — ChronoSentinel` : 'ChronoSentinel — Champigneulles';
  }, [place]);
  return (
    <Shell section="places" corpus={data?.corpus ?? null}>
      {error ? <Failure error={error} /> : !data ? <Loading /> : place ? <Dossier key={place.id} data={data} p={place} /> : <NotFound />}
    </Shell>
  );
}

function NotFound() {
  return (
    <div className="state-empty wrap">
      <p className="eyebrow">Lieu introuvable</p>
      <h1>Ce dossier n’existe pas ou n’est pas encore publié.</h1>
      <p><a className="btn" {...linkProps(paths.places)}>Parcourir les lieux</a></p>
    </div>
  );
}

function SourceRefs({ ids, corpus }: { ids: string[]; corpus: Corpus }) {
  const list = ids.map((id) => corpus.sources.find((s) => s.id === id)).filter((s) => s !== undefined);
  if (!list.length) return null;
  return (
    <span className="refs">
      {list.map((s) => {
        const label = s.legacyId ?? s.title.slice(0, 22) + (s.title.length > 22 ? '…' : '');
        return s.url
          ? <a key={s.id} href={s.url} target="_blank" rel="noreferrer" title={s.title}>{label}</a>
          : <span key={s.id} title={s.title}>{label}</span>;
      })}
    </span>
  );
}

function externalLinks(lon: number, lat: number) {
  return [
    { label: 'Géoportail', href: `https://www.geoportail.gouv.fr/carte?c=${lon.toFixed(6)},${lat.toFixed(6)}&z=17&l0=ORTHOIMAGERY.ORTHOPHOTOS::GEOPORTAIL:OGC:WMTS(1)&permalink=yes` },
    { label: 'Remonter le temps (IGN)', href: `https://remonterletemps.ign.fr/comparer?lon=${lon.toFixed(6)}&lat=${lat.toFixed(6)}&z=16` },
    { label: 'OpenStreetMap', href: `https://www.openstreetmap.org/?mlat=${lat.toFixed(6)}&mlon=${lon.toFixed(6)}#map=17/${lat.toFixed(6)}/${lon.toFixed(6)}` },
  ];
}

function Dossier({ data, p }: { data: AtlasData; p: Place }) {
  const { corpus, commune } = data;
  const media = placeMedia(corpus, p);
  const gallery = [...media.restitutions, ...media.archive, ...media.present];
  const [view, setView] = useState<number | null>(null);
  const open = (m: Media) => setView(gallery.indexOf(m));
  const cover = coverOf(corpus, p);

  const claims = p.claimIds.map((id) => corpus.claims.find((c) => c.id === id)).filter((c): c is Claim => c !== undefined);
  const events = p.eventIds.map((id) => corpus.events.find((e) => e.id === id)).filter((e) => e !== undefined)
    .sort((a, b) => (a.date.start ?? 0) - (b.date.start ?? 0));
  const people = p.personIds.map((id) => corpus.people.find((x) => x.id === id)).filter((x) => x !== undefined);
  const stories = p.storyIds.map((id) => corpus.stories.find((x) => x.id === id)).filter((x) => x !== undefined);
  const docs = p.documentIds.map((id) => corpus.documents.find((x) => x.id === id)).filter((x) => x !== undefined);
  const recs = p.reconstructionIds.map((id) => corpus.reconstructions.find((x) => x.id === id)).filter((x) => x !== undefined);
  const related = p.relatedPlaceIds.map((id) => corpus.places.find((x) => x.id === id)).filter((x) => x !== undefined);
  const periods = sortedPeriods(corpus.periods).filter((per) => p.periodIds.includes(per.id) || p.dates.some((d) => (d.start ?? -Infinity) <= per.end && (d.end ?? Infinity) >= per.start && d.certainty !== 'rejete'));
  const allSources = [...new Set([...p.sourceIds, ...p.location.sourceIds, ...p.present.sourceIds, ...claims.flatMap((c) => c.sourceIds)])]
    .map((id) => corpus.sources.find((s) => s.id === id)).filter((s) => s !== undefined);
  const center = p.geometry ? geometryCenter(p.geometry) : null;
  const back = previousPath();
  const fromMap = back?.startsWith('/explorer');

  const groups = ['A', 'B', 'C', 'D', 'E', 'X']
    .map((l) => ({ l, items: claims.filter((c) => c.confidence === l) }))
    .filter((g) => g.items.length);

  const toc = [
    ['aujourdhui', 'Aujourd’hui'],
    gallery.length > media.present.length && ['images', 'Autrefois'],
    p.comparisons.length > 0 && ['comparer', 'Passé et présent'],
    p.history && ['recit', 'Histoire'],
    stories.length > 0 && ['saviez', 'Le saviez-vous ?'],
    events.length > 0 && ['chronologie', 'Chronologie'],
    claims.length > 0 && ['preuves', 'Preuves'],
    (docs.length > 0 || allSources.length > 0) && ['sources', 'Sources'],
  ].filter(Boolean) as [string, string][];

  return (
    <article className="dossier">
      <header className={`dossier-hero ${cover ? 'has-image theme-dark' : ''}`}>
        {cover && (
          <div className="dossier-cover">
            <Picture m={cover} eager sizes={HERO_SIZES} />
            {cover.aiGenerated && <AiNotice />}
          </div>
        )}
        <div className="dossier-head wrap">
          <nav className="crumbs" aria-label="Fil d’Ariane">
            {fromMap
              ? <a href={back!} onClick={(e) => { e.preventDefault(); window.history.back(); }}><Icon name="left" size={16} /> Retour à la carte</a>
              : <a {...linkProps(paths.places)}><Icon name="left" size={16} /> Tous les lieux</a>}
          </nav>
          <p className="eyebrow">{CATEGORY_LABELS[p.category]}{placeSpan(p) && ` · ${placeSpan(p)}`}</p>
          <h1>{p.name}</h1>
          {p.summary && <p className="dossier-lede">{p.summary}</p>}
          <div className="dossier-facts">
            <CertaintyLabel value={p.certainty} prefix="Existence :" />
            <span className="fact">{PRECISION_LABELS[p.location.precision]}</span>
            {p.sensitivity !== 'public' && <span className="fact fact-warn">Localisation volontairement {p.sensitivity === 'masque' ? 'non diffusée' : 'généralisée'}</span>}
          </div>
          <div className="dossier-actions">
            {p.geometry && <a className="btn btn-primary" {...linkProps(paths.map({ lieu: p.id }))}><Icon name="map" size={18} /> Voir sur la carte</a>}
            {gallery.length > 0 && <button className="btn btn-ghost" onClick={() => setView(0)}><Icon name="image" size={18} /> {gallery.length} image{gallery.length > 1 ? 's' : ''} en plein écran</button>}
          </div>
        </div>
      </header>

      <div className="dossier-body wrap">
        <aside className="dossier-aside" aria-label="Repères">
          {p.geometry && commune && (
            <a className="aside-map" {...linkProps(paths.map({ lieu: p.id }))}>
              <Locator commune={commune} marks={[{ id: p.id, geometry: p.geometry, certainty: p.location.certainty }]} focus={p.id} title={`Situation de ${p.name} dans la commune`} />
              <span>Situer sur la carte <Icon name="right" size={14} /></span>
            </a>
          )}
          {!p.geometry && <p className="aside-note">Emplacement non établi par les sources consultées.</p>}
          {toc.length > 2 && (
            <nav className="toc" aria-label="Dans ce dossier">
              <p className="eyebrow">Dans ce dossier</p>
              <ol>{toc.map(([id, label]) => <li key={id}><a href={`#${id}`}>{label}</a></li>)}</ol>
            </nav>
          )}
          {periods.length > 0 && (
            <div className="aside-block">
              <p className="eyebrow">Époques</p>
              <ul className="chips">{periods.map((per) => <li key={per.id}><a className="chip" {...linkProps(paths.period(per.id))}>{per.name}</a></li>)}</ul>
            </div>
          )}
          {p.altNames.length > 0 && (
            <div className="aside-block">
              <p className="eyebrow">Noms anciens</p>
              <ul className="names">
                {p.altNames.map((n, i) => <li key={i}><em>{n.name}</em>{n.date && <span> {n.date}</span>}</li>)}
              </ul>
            </div>
          )}
        </aside>

        <div className="dossier-main">
          <section id="aujourdhui" className="d-section" aria-labelledby="h-aujourdhui">
            <h2 id="h-aujourdhui">Aujourd’hui</h2>
            {p.present.description ? <p className="read">{p.present.description}</p> : <p className="read muted">Aucune description actuelle disponible.</p>}
            {p.present.landmarks.length > 0 && (
              <div className="landmarks">
                <p className="eyebrow">Repères pour le retrouver</p>
                <ul>{p.present.landmarks.map((l) => <li key={l}>{l}</li>)}</ul>
              </div>
            )}
            {media.present.length > 0 ? (
              <div className={`gallery n-${Math.min(media.present.length, 3)}`}>
                {media.present.map((m) => <Figure key={m.id} m={m} corpus={corpus} onOpen={() => open(m)} sizes="(min-width: 1100px) 34vw, 100vw" />)}
              </div>
            ) : <p className="muted small">Aucune photographie actuelle datée et dont les droits de diffusion sont établis n’est encore associée à ce lieu.</p>}
            {(p.present.observedAt || center) && (
              <p className="small muted meta-line">
                {p.present.observedAt && <>Vérifié : {p.present.observedAt} <SourceRefs ids={p.present.sourceIds} corpus={corpus} /> · </>}
                {center && p.sensitivity === 'public' && externalLinks(center[0], center[1]).map((l, i) => (
                  <span key={l.label}>{i > 0 && ' · '}<a href={l.href} target="_blank" rel="noreferrer">{l.label}</a></span>
                ))}
              </p>
            )}
          </section>

          {gallery.length > media.present.length && (
            <section id="images" className="d-section" aria-labelledby="h-images">
              <h2 id="h-images">Autrefois</h2>
              {media.archive.length > 0 && (
                <div className={`gallery n-${Math.min(media.archive.length, 3)}`}>
                  {media.archive.map((m) => <Figure key={m.id} m={m} corpus={corpus} onOpen={() => open(m)} sizes="(min-width: 1100px) 34vw, 100vw" />)}
                </div>
              )}
              {media.restitutions.length > 0 && (
                <div className="restitutions">
                  <p className="callout">
                    <strong>Restitutions générées par IA.</strong> Ces images proposent une apparence possible du lieu :
                    elles ne constituent pas des documents d’époque. Les bâtiments, personnages et cadrages restent hypothétiques.
                  </p>
                  <div className={`gallery n-${Math.min(media.restitutions.length, 2)}`}>
                    {media.restitutions.map((m) => <Figure key={m.id} m={m} corpus={corpus} onOpen={() => open(m)} sizes="(min-width: 1100px) 45vw, 100vw" />)}
                  </div>
                  {recs.some((r) => r.hypotheses.length) && (
                    <details className="disclosure">
                      <summary>Hypothèses de restitution</summary>
                      {recs.map((r) => (
                        <div key={r.id} className="hyp">
                          <p><strong>{r.title}</strong> · {r.periodLabel}</p>
                          <ul>{r.hypotheses.map((h, i) => <li key={i}>{h}</li>)}</ul>
                          <p className="small muted"><SourceRefs ids={r.sourceIds} corpus={corpus} /></p>
                        </div>
                      ))}
                    </details>
                  )}
                </div>
              )}
            </section>
          )}

          {p.comparisons.length > 0 && (
            <section id="comparer" className="d-section" aria-labelledby="h-comparer">
              <h2 id="h-comparer">Passé et présent</h2>
              <ul className="comparisons">
                {p.comparisons.map((c) => {
                  const before = c.before.mediaId ? corpus.media.find((m) => m.id === c.before.mediaId) : undefined;
                  const after = c.after.mediaId ? corpus.media.find((m) => m.id === c.after.mediaId) : undefined;
                  const figure = (m: Media) => (
                    <Figure m={m} corpus={corpus} onOpen={gallery.includes(m) ? () => open(m) : undefined} sizes="(min-width: 1100px) 40vw, 100vw" />
                  );
                  return (
                    <li key={c.id}>
                      <h3>{c.title}</h3>
                      <p>{c.justification}</p>
                      {c.limits && <p className="small muted">Limites : {c.limits}</p>}
                      {c.mode === 'aligned' && c.before.layerId && c.after.layerId ? (
                        <a className="btn" {...linkProps(paths.map({ lieu: p.id, comparer: `${c.before.layerId},${c.after.layerId}` }))}>
                          <Icon name="compare" size={18} /> Comparer {c.before.label} et {c.after.label}
                        </a>
                      ) : (
                        <div className="doc-compare">
                          {before && after ? (
                            // Deux images juxtaposées, sans curseur : aucun cadrage commun n'est revendiqué.
                            <div className="doc-compare-pair">
                              <div><p className="doc-compare-label">{c.before.label}</p>{figure(before)}</div>
                              <div><p className="doc-compare-label">{c.after.label}</p>{figure(after)}</div>
                            </div>
                          ) : before && figure(before)}
                          {c.after.layerId && (
                            <a className="btn" {...linkProps(paths.map({ lieu: p.id, couches: `${c.after.layerId}:80` }))}>
                              <Icon name="layers" size={18} /> Afficher {corpus.mapLayers.find((l) => l.id === c.after.layerId)?.title ?? c.after.label} sur la carte
                            </a>
                          )}
                          <p className="small muted">Comparaison documentaire : superposition exacte impossible.</p>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>
          )}

          {p.history && (
            <section id="recit" className="d-section" aria-labelledby="h-recit">
              <h2 id="h-recit">Histoire du lieu</h2>
              <div className="read prose"><RichText text={p.history} /></div>
              {p.sourceIds.length > 0 && <p className="small muted">Sources : <SourceRefs ids={p.sourceIds} corpus={corpus} /></p>}
            </section>
          )}

          {stories.length > 0 && (
            <section id="saviez" className="d-section" aria-labelledby="h-saviez">
              <h2 id="h-saviez">Le saviez-vous ?</h2>
              {stories.map((s) => (
                <article key={s.id} className="story">
                  <p className="eyebrow">{s.kind === 'recit' ? 'Récit, légende' : s.kind === 'temoignage' ? 'Témoignage' : s.kind === 'hypothese' ? 'Hypothèse' : 'Anecdote'}{s.dates?.label && ` · ${s.dates.label}`}</p>
                  <h3>{s.title}</h3>
                  <div className="prose"><RichText text={s.body} /></div>
                  <p className="small muted"><CertaintyLabel value={s.certainty} /> <SourceRefs ids={s.sourceIds} corpus={corpus} /></p>
                </article>
              ))}
            </section>
          )}

          {events.length > 0 && (
            <section id="chronologie" className="d-section" aria-labelledby="h-chrono">
              <h2 id="h-chrono">Chronologie du lieu</h2>
              <ol className="timeline">
                {events.map((e) => {
                  const rejected = e.kind === 'jalon_rejete';
                  return (
                    <li key={e.id} className={rejected ? 'rejected' : ''}>
                      <time>{e.date.label}</time>
                      <div>
                        <p className="tl-title">{eventTitle(e)}</p>
                        {e.summary && <p className="tl-sum">{e.summary}</p>}
                        <p className="small"><CertaintyLabel value={rejected ? 'rejete' : e.certainty} label={rejected ? 'Date rejetée' : undefined} /> <SourceRefs ids={e.sourceIds} corpus={corpus} /></p>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </section>
          )}

          {claims.length > 0 && (
            <section id="preuves" className="d-section" aria-labelledby="h-preuves">
              <h2 id="h-preuves">Ce que disent les sources</h2>
              <p className="small muted">Les informations sont classées de A (attesté) à E (inconnu). X désigne les affirmations rejetées.</p>
              {groups.map((g) => (
                <div key={g.l} className={`proof proof-${LETTER[g.l].c}`}>
                  <h3><CertaintyMark value={LETTER[g.l].c} size={16} /> {g.l} · {LETTER[g.l].label}</h3>
                  <ul>
                    {g.items.map((c) => (
                      <li key={c.id}>
                        <p>{c.statement} <SourceRefs ids={c.sourceIds} corpus={corpus} /></p>
                        {c.limits && <p className="small muted">Limites : {c.limits}</p>}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </section>
          )}

          {people.length > 0 && (
            <section className="d-section" aria-labelledby="h-people">
              <h2 id="h-people">Personnages</h2>
              <ul className="people">
                {people.map((x) => (
                  <li key={x.id}><strong>{x.name}</strong>{x.dates?.label && <span className="muted"> {x.dates.label}</span>}<p>{x.summary} <SourceRefs ids={x.sourceIds} corpus={corpus} /></p></li>
                ))}
              </ul>
            </section>
          )}

          {p.dates.length > 0 && (
            <section className="d-section" aria-labelledby="h-dates">
              <h2 id="h-dates">Dates et localisation</h2>
              <ul className="dates">
                {p.dates.map((d, i) => <li key={i}><CertaintyLabel value={d.certainty} /> <span>{d.label}</span></li>)}
              </ul>
              <p className="small">{PRECISION_LABELS[p.location.precision]} · certitude de l’emplacement : {CERTAINTY_LABELS[p.location.certainty].toLowerCase()}</p>
              {p.location.method && <p className="small muted">{p.location.method} <SourceRefs ids={p.location.sourceIds} corpus={corpus} /></p>}
            </section>
          )}

          {(docs.length > 0 || allSources.length > 0) && (
            <section id="sources" className="d-section" aria-labelledby="h-sources">
              <h2 id="h-sources">Archives et sources</h2>
              {docs.length > 0 && (
                <ul className="docs">
                  {docs.map((d) => (
                    <li key={d.id}>
                      <span className={`avail avail-${d.availability}`}>{d.availability === 'en_ligne' ? 'En ligne' : d.availability === 'consulte' ? 'Consulté' : d.availability === 'inaccessible' ? 'Inaccessible' : 'À obtenir'}</span>
                      <span>{d.id === 'doc-charte-gauzelin-938' && d.reading ? <a {...linkProps(paths.archives('charte-gauzelin'))}>{d.title} — Explorer le document</a> : d.url ? <a href={d.url} target="_blank" rel="noreferrer">{d.title}</a> : d.title}{d.holder && <span className="muted"> — {d.holder}{d.reference && `, ${d.reference}`}</span>}</span>
                    </li>
                  ))}
                </ul>
              )}
              {allSources.length > 0 && (
                <details className="disclosure">
                  <summary>{allSources.length} source{allSources.length > 1 ? 's' : ''} citée{allSources.length > 1 ? 's' : ''}</summary>
                  <ol className="sources">
                    {allSources.map((s) => (
                      <li key={s.id}>
                        {s.legacyId && <code>{s.legacyId}</code>}{' '}
                        {s.url ? <a href={s.url} target="_blank" rel="noreferrer">{s.title}</a> : s.title}
                        {s.superseded && <strong className="warn"> Contredite : ne pas utiliser comme preuve.</strong>}
                        {s.access && <span className="muted"> {s.access}</span>}
                      </li>
                    ))}
                  </ol>
                </details>
              )}
            </section>
          )}
        </div>
      </div>

      {related.length > 0 && (
        <section className="related" aria-labelledby="h-related">
          <div className="wrap">
            <h2 id="h-related">Lieux associés</h2>
            <ul className="related-list">
              {related.map((r) => {
                const c = coverOf(corpus, r);
                return (
                  <li key={r.id}>
                    <a {...linkProps(paths.place(r.id))}>
                      <span className="related-img">{c ? <><Picture m={c} thumb sizes="240px" />{c.aiGenerated && <AiNotice compact />}</> : null}</span>
                      <span className="eyebrow">{CATEGORY_LABELS[r.category]}</span>
                      <span className="related-name">{r.name}</span>
                    </a>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>
      )}

      {periods.length > 0 && (
        <nav className="dossier-next wrap" aria-label="Continuer la visite">
          <a {...linkProps(paths.period(periods[0].id))}>
            <span className="eyebrow">Remonter le temps</span>
            <span>{periods[0].name} <small>{periodRange(periods[0])}</small></span>
          </a>
          <button className="btn" onClick={() => navigate(paths.map({ lieu: p.id }))} disabled={!p.geometry}>Explorer les environs sur la carte</button>
        </nav>
      )}

      {view !== null && <Viewer images={gallery} index={view} corpus={corpus} onChange={setView} onClose={() => setView(null)} />}
      {cover && !cover.aiGenerated && <p className="sr-only">Image d’en-tête : <Credit m={cover} /></p>}
    </article>
  );
}
