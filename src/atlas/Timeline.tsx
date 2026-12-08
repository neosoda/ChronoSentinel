import { useState } from 'react';
import type { Period } from '../../shared/schema';
import { formatYear } from '../../shared/logic';
import { CURRENT_YEAR, timeLabel, type TimeState } from './time';

/**
 * Frise compacte : les périodes sont toujours visibles ; l'année précise et
 * l'intervalle sont repliés dans « Date précise ». La frise peut se réduire.
 */
export function Timeline({ periods, time, onTime }: {
  periods: Period[];
  time: TimeState;
  onTime: (t: TimeState) => void;
}) {
  const [precise, setPrecise] = useState(time.mode === 'annee' || time.mode === 'plage');
  const [collapsed, setCollapsed] = useState(false);
  const [range, setRange] = useState(time.mode === 'plage');
  const [year, setYear] = useState(time.mode === 'annee' ? time.year : 1350);
  const [from, setFrom] = useState(time.mode === 'plage' ? time.from : 1130);
  const [to, setTo] = useState(time.mode === 'plage' ? time.to : 1600);
  const sorted = [...periods].sort((a, b) => a.order - b.order);
  const today = time.mode === 'annee' && time.year === CURRENT_YEAR;

  return (
    <section className={collapsed ? 'timeline collapsed' : 'timeline'} aria-label="Frise chronologique">
      <div className="tl-head">
        <strong aria-live="polite">{timeLabel(time, periods)}</strong>
        <div className="tl-quick">
          <button className={time.mode === 'tout' ? 'chip on' : 'chip'} aria-pressed={time.mode === 'tout'} onClick={() => onTime({ mode: 'tout' })}>
            Toutes
          </button>
          <button className={today ? 'chip on' : 'chip'} aria-pressed={today} onClick={() => onTime({ mode: 'annee', year: CURRENT_YEAR })}>
            Aujourd’hui
          </button>
          <button className="chip" aria-expanded={precise} onClick={() => { setPrecise(!precise); setCollapsed(false); }}>
            Date précise
          </button>
        </div>
        <button className="tl-toggle" aria-expanded={!collapsed} onClick={() => setCollapsed(!collapsed)} aria-label={collapsed ? 'Déplier la frise' : 'Replier la frise'}>
          <span aria-hidden="true">{collapsed ? '▴' : '▾'}</span>
        </button>
      </div>
      {!collapsed && (
        <>
          <ol className="tl-periods">
            {sorted.map((p) => {
              const on = time.mode === 'periode' && time.periodId === p.id;
              return (
                <li key={p.id}>
                  <button
                    className={on ? 'on' : ''}
                    aria-pressed={on}
                    title={`${p.name} : ${formatYear(p.start)} – ${formatYear(p.end)}. ${p.convention}`}
                    onClick={() => onTime(on ? { mode: 'tout' } : { mode: 'periode', periodId: p.id })}
                  >
                    <span className="dot" aria-hidden="true" />
                    <span className="pname">{p.name}</span>
                    <small>{formatYear(p.start)} – {p.end >= CURRENT_YEAR ? 'aujourd’hui' : formatYear(p.end)}</small>
                  </button>
                </li>
              );
            })}
          </ol>
          {precise && (
            <form
              className="tl-year"
              onSubmit={(e) => {
                e.preventDefault();
                onTime(range ? { mode: 'plage', from: Math.min(from, to), to: Math.max(from, to) } : { mode: 'annee', year });
              }}
            >
              <div className="seg" role="group" aria-label="Type de date">
                <button type="button" aria-pressed={!range} onClick={() => setRange(false)}>Une année</button>
                <button type="button" aria-pressed={range} onClick={() => setRange(true)}>Un intervalle</button>
              </div>
              {range ? (
                <>
                  <label>De <input type="number" min={-500000} max={CURRENT_YEAR} value={from} onChange={(e) => setFrom(Number(e.target.value))} /></label>
                  <label>à <input type="number" min={-500000} max={CURRENT_YEAR} value={to} onChange={(e) => setTo(Number(e.target.value))} /></label>
                </>
              ) : (
                <>
                  <input type="range" min={-1000} max={CURRENT_YEAR} step={1} value={Math.max(-1000, year)} onChange={(e) => setYear(Number(e.target.value))} aria-label="Année (curseur)" />
                  <label>Année <input type="number" min={-500000} max={CURRENT_YEAR} value={year} onChange={(e) => setYear(Number(e.target.value))} /></label>
                </>
              )}
              <button className="primary" type="submit">Afficher</button>
              <small className="muted">Années négatives : avant notre ère.</small>
            </form>
          )}
        </>
      )}
    </section>
  );
}
