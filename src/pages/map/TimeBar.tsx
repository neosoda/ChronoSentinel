import { useEffect, useRef, useState } from 'react';
import type { Period } from '../../../shared/schema';
import { formatYear } from '../../../shared/logic';
import { CURRENT_YEAR, timeLabel, type TimeState } from '../../atlas/time';

/**
 * Règle temporelle flottante : les époques toujours visibles (défilantes sur
 * mobile), l'année précise repliée. L'époque choisie filtre les lieux et
 * suggère les cartes de la période.
 */
export function TimeBar({ periods, time, onTime, count }: {
  periods: Period[]; time: TimeState; onTime: (t: TimeState) => void; count: number;
}) {
  const sorted = [...periods].sort((a, b) => a.order - b.order);
  const [precise, setPrecise] = useState(false);
  const [year, setYear] = useState(time.mode === 'annee' ? time.year : 1350);
  const list = useRef<HTMLOListElement>(null);
  const today = time.mode === 'annee' && time.year === CURRENT_YEAR;

  // L'époque active reste visible dans la règle défilante.
  useEffect(() => {
    list.current?.querySelector('[aria-pressed="true"]')?.scrollIntoView?.({ inline: 'center', block: 'nearest', behavior: 'smooth' });
  }, [time]);

  return (
    <section className="timebar" aria-label="Frise chronologique">
      <div className="timebar-head">
        <p className="timebar-label" aria-live="polite">
          <strong>{timeLabel(time, periods)}</strong>
          <span>{count} lieu{count > 1 ? 'x' : ''} sur la carte</span>
        </p>
        <div className="timebar-quick">
          <button className="chip" aria-pressed={time.mode === 'tout'} onClick={() => onTime({ mode: 'tout' })}>Toutes</button>
          <button className="chip" aria-pressed={today} onClick={() => onTime({ mode: 'annee', year: CURRENT_YEAR })}>Aujourd’hui</button>
          <button className="chip" aria-expanded={precise} onClick={() => setPrecise(!precise)}>Année…</button>
        </div>
      </div>
      {precise && (
        <form className="timebar-year" onSubmit={(e) => { e.preventDefault(); onTime({ mode: 'annee', year }); setPrecise(false); }}>
          <input type="range" min={-1000} max={CURRENT_YEAR} value={Math.max(-1000, year)} onChange={(e) => setYear(Number(e.target.value))} aria-label="Année (curseur)" />
          <label><span className="sr-only">Année</span><input type="number" min={-500000} max={CURRENT_YEAR} value={year} onChange={(e) => setYear(Number(e.target.value))} /></label>
          <button className="btn btn-primary btn-sm" type="submit">Afficher</button>
          <small>Années négatives : avant notre ère.</small>
        </form>
      )}
      <ol className="timebar-periods" ref={list}>
        {sorted.map((p) => {
          const on = time.mode === 'periode' && time.periodId === p.id;
          return (
            <li key={p.id}>
              <button
                aria-pressed={on}
                title={p.convention || undefined}
                onClick={() => onTime(on ? { mode: 'tout' } : { mode: 'periode', periodId: p.id })}
              >
                <span className="tb-name">{p.name}</span>
                <span className="tb-range">{formatYear(p.start)} – {p.end >= CURRENT_YEAR ? 'auj.' : formatYear(p.end)}</span>
              </button>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
