import type { Corpus } from '../../shared/schema';
import { CERTAINTY_LABELS } from '../../shared/logic';
import { eventsInWindow, timeLabel, type TimeState } from './time';

export function ChronologyPanel({ corpus, time, onSelectPlace }: { corpus: Corpus; time: TimeState; onSelectPlace: (id: string) => void }) {
  const events = eventsInWindow(corpus, time);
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
    </div>
  );
}
