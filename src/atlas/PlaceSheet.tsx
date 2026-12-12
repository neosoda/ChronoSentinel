import { useEffect, useRef, useState } from 'react';
import type { Corpus, Media, Place } from '../../shared/schema';
import { CATEGORY_LABELS, CERTAINTY_LABELS, PRECISION_LABELS, geometryCenter } from '../../shared/logic';
import type { CompareState } from './CompareView';
import { RichText } from './RichText';

const LETTER_LABEL: Record<string, string> = {
  A: 'A — attesté', B: 'B — probable', C: 'C — hypothèse', D: 'D — faible', E: 'E — inconnu', X: 'X — rejeté',
};

function SourceRefs({ ids, corpus }: { ids: string[]; corpus: Corpus }) {
  if (!ids.length) return null;
  return (
    <span className="refs">
      {ids.map((id) => {
        const s = corpus.sources.find((x) => x.id === id);
        if (!s) return null;
        const label = s.legacyId ?? s.title.slice(0, 24);
        return s.url ? (
          <a key={id} href={s.url} target="_blank" rel="noreferrer" title={s.title}>[{label}]</a>
        ) : (
          <span key={id} title={s.title}>[{label}]</span>
        );
      })}
    </span>
  );
}

function MediaFigure({ m, onOpen }: { m: Media; onOpen?: () => void }) {
  return (
    <figure className={m.aiGenerated ? 'media ai' : 'media'}>
      {m.aiGenerated && <p className="ai-flag">Illustration générée par IA — hypothèse, pas une preuve</p>}
      {onOpen ? <button className="media-open" onClick={onOpen} aria-label={`Agrandir : ${m.title}`}><img src={m.thumbUrl ?? m.url} alt={m.alt} loading="lazy" referrerPolicy="no-referrer" /></button> : <a href={m.pageUrl ?? m.url} target="_blank" rel="noreferrer"><img src={m.thumbUrl ?? m.url} alt={m.alt} loading="lazy" referrerPolicy="no-referrer" /></a>}
      <figcaption>
        <strong>{m.title}</strong>
        {m.caption && <span> {m.caption}</span>}
        <small>
          {m.dateLabel ? `Date : ${m.dateLabel}` : 'Date inconnue'}
          {m.author && ` · ${m.author}`} · {m.licenceUrl ? <a href={m.licenceUrl} target="_blank" rel="noreferrer">{m.licence}</a> : m.licence}
        </small>
      </figcaption>
    </figure>
  );
}

function ImageViewer({ images, index, onChange, onClose }: { images: Media[]; index: number; onChange: (i: number) => void; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [zoom, setZoom] = useState(false);
  const image = images[index];
  useEffect(() => { dialog.current?.showModal(); }, []);
  useEffect(() => { setZoom(false); }, [index]);
  if (!image) return null;
  return <dialog ref={dialog} className="image-viewer" aria-label="Visionneuse d’images" onClose={onClose} onKeyDown={(e) => {
    if (e.key === 'ArrowLeft') onChange((index + images.length - 1) % images.length);
    if (e.key === 'ArrowRight') onChange((index + 1) % images.length);
  }}>
    <header><strong>{image.title}</strong><button onClick={onClose}>Fermer</button></header>
    <div className="image-viewer-stage"><img className={zoom ? 'zoomed' : ''} src={image.url} alt={image.alt} /></div>
    <div className="image-viewer-controls">
      <button onClick={() => onChange((index + images.length - 1) % images.length)} disabled={images.length < 2}>Précédente</button>
      <span>{index + 1} / {images.length}</span>
      <button onClick={() => onChange((index + 1) % images.length)} disabled={images.length < 2}>Suivante</button>
      <button onClick={() => setZoom(!zoom)} aria-pressed={zoom}>{zoom ? 'Réduire' : 'Zoomer'}</button>
    </div>
    <p>Illustration générée par IA — hypothèse, pas une preuve. {image.caption}</p>
  </dialog>;
}

function externalLinks(lon: number, lat: number) {
  const ll = `${lat.toFixed(6)},${lon.toFixed(6)}`;
  return [
    { label: 'Géoportail (IGN)', href: `https://www.geoportail.gouv.fr/carte?c=${lon.toFixed(6)},${lat.toFixed(6)}&z=17&l0=ORTHOIMAGERY.ORTHOPHOTOS::GEOPORTAIL:OGC:WMTS(1)&permalink=yes` },
    { label: 'Remonter le temps (IGN)', href: `https://remonterletemps.ign.fr/comparer?lon=${lon.toFixed(6)}&lat=${lat.toFixed(6)}&z=16` },
    { label: 'Street View (Google, si disponible)', href: `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${ll}` },
    { label: 'OpenStreetMap', href: `https://www.openstreetmap.org/?mlat=${lat.toFixed(6)}&mlon=${lon.toFixed(6)}#map=17/${lat.toFixed(6)}/${lon.toFixed(6)}` },
  ];
}

export function PlaceSheet({ place: p, corpus, onClose, onSelectPlace, onCompare, onShowLayer, view = 'all', separateImages = false, separateArchives = false }: {
  place: Place;
  corpus: Corpus;
  onClose: () => void;
  onSelectPlace: (id: string) => void;
  onCompare: (c: CompareState) => void;
  onShowLayer: (id: string) => void;
  view?: 'all' | 'images' | 'archives';
  separateImages?: boolean;
  separateArchives?: boolean;
}) {
  const ref = useRef<HTMLElement>(null);
  const [imageIndex, setImageIndex] = useState<number | null>(null);
  useEffect(() => {
    if (view === 'all' && ref.current?.getClientRects().length) ref.current.focus();
    ref.current?.scrollTo?.({ top: 0 });
    setImageIndex(null);
  }, [p.id, view]);
  const full = view === 'all';
  const showImages = view === 'images' || (full && !separateImages);
  const showArchives = view === 'archives' || (full && !separateArchives);

  const media = p.mediaIds.map((id) => corpus.media.find((m) => m.id === id)).filter(Boolean) as Media[];
  const present = media.filter((m) => m.kind === 'photo_contemporaine');
  const old = media.filter((m) => m.kind !== 'photo_contemporaine' && !m.aiGenerated);
  const ai = media.filter((m) => m.aiGenerated);
  const claims = p.claimIds.map((id) => corpus.claims.find((c) => c.id === id)).filter((c) => c !== undefined);
  const events = p.eventIds.map((id) => corpus.events.find((e) => e.id === id)).filter((e) => e !== undefined)
    .sort((a, b) => (a.date.start ?? 0) - (b.date.start ?? 0));
  const people = p.personIds.map((id) => corpus.people.find((x) => x.id === id)).filter((x) => x !== undefined);
  const stories = p.storyIds.map((id) => corpus.stories.find((x) => x.id === id)).filter((x) => x !== undefined);
  const docs = p.documentIds.map((id) => corpus.documents.find((x) => x.id === id)).filter((x) => x !== undefined);
  const recs = p.reconstructionIds.map((id) => corpus.reconstructions.find((x) => x.id === id)).filter((x) => x !== undefined);
  const related = p.relatedPlaceIds.map((id) => corpus.places.find((x) => x.id === id)).filter((x) => x !== undefined);
  const allSources = [...new Set([...p.sourceIds, ...p.location.sourceIds, ...p.present.sourceIds, ...claims.flatMap((c) => c.sourceIds)])]
    .map((id) => corpus.sources.find((s) => s.id === id)).filter((s) => s !== undefined);
  const center = p.geometry ? geometryCenter(p.geometry) : null;
  const layerTitle = (id?: string) => corpus.mapLayers.find((l) => l.id === id)?.title ?? id ?? '';

  return (
    <aside className="sheet" aria-label={`${view === 'all' ? 'Fiche' : view === 'images' ? 'Images' : 'Archives'} : ${p.name}`} tabIndex={-1} ref={ref} data-testid={full ? 'place-sheet' : 'place-' + view}>
      <header className="sheet-head">
        <p className="kicker">{CATEGORY_LABELS[p.category]}</p>
        {full ? <h1>{p.name}</h1> : <h2>{p.name}</h2>}
        <button className="close" onClick={onClose} aria-label={full ? "Fermer la fiche" : "Fermer ce dossier"}>×</button>
        <p className="badges">
          <span className={`badge cert-${p.certainty}`}>Historicité : {CERTAINTY_LABELS[p.certainty]}</span>
          <span className="badge">{PRECISION_LABELS[p.location.precision]}</span>
          {p.sensitivity === 'generalise' && <span className="badge warn">Localisation volontairement généralisée</span>}
          {p.sensitivity === 'masque' && <span className="badge warn">Localisation non diffusée</span>}
        </p>
      </header>

      {full && p.summary && <p className="lead">{p.summary}</p>}

      {full && stories.length > 0 && (
        <section className="dyk" aria-label="Le saviez-vous ?">
          <h2>Le saviez-vous ?</h2>
          {stories.map((s) => (
            <article key={s.id} className="dyk-card">
              <h3>
                {s.title}{' '}
                <span className={`badge cert-${s.certainty}`}>{s.kind === 'recit' ? 'Récit, légende' : CERTAINTY_LABELS[s.certainty]}</span>
              </h3>
              <RichText text={s.body} />
              <p className="small muted">{s.dates?.label && `${s.dates.label} · `}<SourceRefs ids={s.sourceIds} corpus={corpus} /></p>
            </article>
          ))}
        </section>
      )}

      {full && <section className="present-block">
        <h2>Aujourd’hui</h2>
        {p.present.description ? <p>{p.present.description}</p> : <p className="muted">État actuel à documenter.</p>}
        {p.present.landmarks.length > 0 && (
          <ul className="landmarks">{p.present.landmarks.map((l) => <li key={l}>{l}</li>)}</ul>
        )}
        {p.present.observedAt && <p className="muted small">Observé ou vérifié : {p.present.observedAt} <SourceRefs ids={p.present.sourceIds} corpus={corpus} /></p>}
        {present.length > 0 ? (showImages ? (
          <div className="gallery">{present.map((m) => <MediaFigure key={m.id} m={m} />)}</div>
        ) : <p className="small muted">Photographies dans le panneau Images.</p>) : (
          <p className="muted small">Aucune photographie contemporaine datée et libre de droits n’est encore associée.</p>
        )}
        {center && p.sensitivity !== 'masque' && (
          <ul className="ext-links">
            {externalLinks(center[0], center[1]).map((l) => (
              <li key={l.label}><a href={l.href} target="_blank" rel="noreferrer">{l.label} ↗</a></li>
            ))}
          </ul>
        )}
      </section>}

      {view === 'images' && present.length > 0 && <section><h2>Photographies contemporaines</h2><div className="gallery">{present.map(m => <MediaFigure key={m.id} m={m} />)}</div></section>}
      {view === 'images' && !media.length && !recs.length && <p className="muted">Aucune illustration publiée pour ce lieu.</p>}
      {view === 'archives' && !docs.length && !claims.length && !allSources.length && <p className="muted">Aucune archive ou source publiée pour ce lieu.</p>}

      {full && p.comparisons.length > 0 && (
        <section>
          <h2>Passé et présent</h2>
          <ul className="comparisons">
            {p.comparisons.map((c) => (
              <li key={c.id}>
                <strong>{c.title}</strong>
                <p className="small">{c.justification}</p>
                {c.limits && <p className="small muted">Limites : {c.limits}</p>}
                {c.mode === 'aligned' && c.before.layerId && c.after.layerId ? (
                  <button className="primary" onClick={() => onCompare({ before: c.before.layerId!, after: c.after.layerId!, mode: 'swipe', label: c.title })}>
                    Comparer {c.before.label} / {c.after.label}
                  </button>
                ) : (
                  <div className="doc-compare">
                    {c.before.mediaId && corpus.media.find((m) => m.id === c.before.mediaId) && (
                      <MediaFigure m={corpus.media.find((m) => m.id === c.before.mediaId)!} />
                    )}
                    {c.after.layerId && (
                      <button onClick={() => onShowLayer(c.after.layerId!)}>Afficher {layerTitle(c.after.layerId)}</button>
                    )}
                    <p className="small muted">Comparaison documentaire : pas de superposition exacte possible.</p>
                  </div>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      {full && p.history && (
        <section>
          <h2>Histoire</h2>
          <div className="history"><RichText text={p.history} /></div>
          {p.sourceIds.length > 0 && <p className="small muted">Sources de ce récit : <SourceRefs ids={p.sourceIds} corpus={corpus} /></p>}
        </section>
      )}

      {full && p.dates.length > 0 && (
        <section>
          <h2>Dates</h2>
          <ul className="dates">
            {p.dates.map((d, i) => (
              <li key={i}><span className={`badge cert-${d.certainty}`}>{CERTAINTY_LABELS[d.certainty]}</span> {d.label}</li>
            ))}
          </ul>
        </section>
      )}

      {full && p.altNames.length > 0 && (
        <section>
          <h2>Noms et variantes</h2>
          <ul className="names">
            {p.altNames.map((n, i) => (
              <li key={i}><em>{n.name}</em>{n.date && ` — ${n.date}`} <SourceRefs ids={n.sourceIds} corpus={corpus} /></li>
            ))}
          </ul>
        </section>
      )}

      {showArchives && claims.length > 0 && (
        <section>
          <h2>Ce que disent les sources</h2>
          <ul className="claims">
            {claims.map((c) => (
              <li key={c.id} className={c.confidence === 'X' ? 'rejected' : ''}>
                <span className={`badge cert-${c.certainty}`}>{LETTER_LABEL[c.confidence]}</span>
                <p>{c.statement} <SourceRefs ids={c.sourceIds} corpus={corpus} /></p>
                {c.limits && <p className="small muted">Limites : {c.limits}</p>}
              </li>
            ))}
          </ul>
        </section>
      )}

      {showImages && old.length > 0 && (
        <section>
          <h2>Images anciennes</h2>
          <div className="gallery">{old.map((m) => <MediaFigure key={m.id} m={m} />)}</div>
        </section>
      )}

      {showImages && (ai.length > 0 || recs.length > 0) && (
        <section>
          <h2>Restitutions hypothétiques</h2>
          {recs.map((r) => (
            <div key={r.id} className="rec">
              <strong>{r.title}</strong> <span className="badge cert-hypothetique">{CERTAINTY_LABELS[r.certainty]}</span>
              <ul className="small">{r.hypotheses.map((h, i) => <li key={i}>{h}</li>)}</ul>
              {r.sourceIds.length > 0 && <p className="small">Sources : <SourceRefs ids={r.sourceIds} corpus={corpus} /></p>}
            </div>
          ))}
          <div className="gallery">{ai.map((m, i) => <MediaFigure key={m.id} m={m} onOpen={() => setImageIndex(i)} />)}</div>
          {imageIndex !== null && <ImageViewer images={ai} index={imageIndex} onChange={setImageIndex} onClose={() => setImageIndex(null)} />}
        </section>
      )}

      {full && events.length > 0 && (
        <section>
          <h2>Chronologie du lieu</h2>
          <ol className="events">
            {events.map((e) => (
              <li key={e.id} className={e.kind === 'jalon_rejete' ? 'rejected' : ''}>
                <time>{e.date.label}</time> {e.title}{' '}
                <span className={`badge cert-${e.certainty}`}>{e.kind === 'jalon_rejete' ? 'Rejeté' : CERTAINTY_LABELS[e.certainty]}</span>
                <SourceRefs ids={e.sourceIds} corpus={corpus} />
              </li>
            ))}
          </ol>
        </section>
      )}

      {full && people.length > 0 && (
        <section>
          <h2>Personnages</h2>
          <ul>
            {people.map((x) => (
              <li key={x.id}><strong>{x.name}</strong>{x.dates?.label && ` (${x.dates.label})`} — {x.summary} <SourceRefs ids={x.sourceIds} corpus={corpus} /></li>
            ))}
          </ul>
        </section>
      )}

      {showArchives && docs.length > 0 && (
        <section>
          <h2>Documents et archives</h2>
          <ul>
            {docs.map((d) => (
              <li key={d.id}>
                {d.url ? <a href={d.url} target="_blank" rel="noreferrer">{d.title}</a> : d.title}
                {d.holder && ` — ${d.holder}`}{d.reference && `, ${d.reference}`}
                <span className="badge">{d.availability === 'en_ligne' ? 'En ligne' : d.availability === 'consulte' ? 'Consulté' : d.availability === 'inaccessible' ? 'Inaccessible' : 'À obtenir'}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {full && related.length > 0 && (
        <section>
          <h2>À découvrir aussi</h2>
          <ul className="related">
            {related.map((r) => (
              <li key={r.id}>
                <button onClick={() => onSelectPlace(r.id)}>
                  <span>{r.name}</span>
                  <small>{CATEGORY_LABELS[r.category]}</small>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {full && <section>
        <h2>Localisation</h2>
        <p>
          {PRECISION_LABELS[p.location.precision]} · certitude de l’emplacement : {CERTAINTY_LABELS[p.location.certainty]}
        </p>
        {p.location.method && <p className="small">{p.location.method} <SourceRefs ids={p.location.sourceIds} corpus={corpus} /></p>}
      </section>}

      {showArchives && allSources.length > 0 && (
        <section>
          <h2>Sources</h2>
          <ol className="sources">
            {allSources.map((s) => (
              <li key={s.id}>
                {s.legacyId && <code>{s.legacyId}</code>}{' '}
                {s.url ? <a href={s.url} target="_blank" rel="noreferrer">{s.title}</a> : s.title}
                {s.superseded && <span className="badge warn">Contredite — ne pas utiliser comme preuve</span>}
                {s.access && <small className="muted"> {s.access}</small>}
              </li>
            ))}
          </ol>
        </section>
      )}
    </aside>
  );
}
