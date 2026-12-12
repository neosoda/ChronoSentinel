import type { Corpus } from '../../shared/schema';
import { CERTAINTY_LABELS } from '../../shared/logic';
import { eventsInWindow, timeLabel, type TimeState } from './time';
import { timeWindow } from './time';
import { overlaps } from '../../shared/logic';

export function ChronologyPanel({ corpus, time, onSelectPlace }: { corpus: Corpus; time: TimeState; onSelectPlace: (id: string) => void }) {
  const events = eventsInWindow(corpus, time);
  const window = timeWindow(time, corpus.periods);
  const illustrations = corpus.reconstructions.filter((r) => r.kind === 'illustration' && r.mediaIds.length > 0 && (!window || (r.dates && overlaps(r.dates, window[0], window[1]))));
  return (
    <div className="chrono">
      <p className="muted">{events.length} repère(s) · {timeLabel(time, corpus.periods)}</p>
      <ol>
        {events.map((e) => (
          <li key={e.id} className={e.kind === 'jalon_rejete' ? 'rejected' : ''}>
            <time>{e.date.label}</time>
            <strong>{e.title}</strong>
            <span className={`badge cert-${e.certainty}`}>{e.kind === 'jalon_rejete' ? 'Date rejetée (faux)' : CERTAINTY_LABELS[e.certainty]}</span>
            {e.summary && <p>{e.summary}</p>}
            {e.placeIds.length > 0 && (
              <p className="links">
                {e.placeIds.map((pid) => {
                  const p = corpus.places.find((x) => x.id === pid);
                  return p ? (
                    <button key={pid} className="link" onClick={() => onSelectPlace(pid)}>
                      {p.name}
                    </button>
                  ) : null;
                })}
              </p>
            )}
          </li>
        ))}
      </ol>
      {events.length === 0 && <p>Aucun événement documenté pour cette période. Recherche ouverte.</p>}
      {illustrations.length > 0 && <section aria-label="Restitutions de la période">
        <h2>Restitutions de la période</h2>
        <p className="muted">Images générées par IA : des hypothèses, pas des preuves.</p>
        <ul>{illustrations.map((r) => <li key={r.id}>
          <strong>{r.title}</strong> <span>{r.periodLabel}</span>
          {r.placeIds.map((id) => { const place = corpus.places.find((p) => p.id === id); return place ? <button className="link" key={id} onClick={() => onSelectPlace(id)}>{place.name}</button> : null; })}
        </li>)}</ul>
      </section>}
    </div>
  );
}
