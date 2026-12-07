import { useState } from 'react';
import type { Period } from '../../shared/schema';
import { formatYear } from '../../shared/logic';
import { CURRENT_YEAR, timeLabel, type TimeState } from './time';

export function Timeline({ periods, time, onTime, showPresent, onShowPresent }: {
  periods: Period[];
  time: TimeState;
  onTime: (t: TimeState) => void;
  showPresent: boolean;
  onShowPresent: (b: boolean) => void;
}) {
  const [mode, setMode] = useState<'periode' | 'annee' | 'plage'>(time.mode === 'annee' ? 'annee' : time.mode === 'plage' ? 'plage' : 'periode');
  const [year, setYear] = useState(time.mode === 'annee' ? time.year : 1350);
  const [from, setFrom] = useState(time.mode === 'plage' ? time.from : 1130);
  const [to, setTo] = useState(time.mode === 'plage' ? time.to : 1600);
  const sorted = [...periods].sort((a, b) => a.order - b.order);

  return (
    <section className="timeline" aria-label="Frise chronologique">
      <div className="tl-head">
        <strong aria-live="polite">{timeLabel(time, periods)}</strong>
        <div className="seg" role="group" aria-label="Mode de sélection temporelle">
          <button aria-pressed={mode === 'periode'} onClick={() => setMode('periode')}>Période</button>
          <button aria-pressed={mode === 'annee'} onClick={() => setMode('annee')}>Année</button>
          <button aria-pressed={mode === 'plage'} onClick={() => setMode('plage')}>Plage</button>
        </div>
        <button className={time.mode === 'tout' ? 'chip on' : 'chip'} onClick={() => onTime({ mode: 'tout' })}>Toutes</button>
        <button
          className={time.mode === 'annee' && time.year === CURRENT_YEAR ? 'chip on' : 'chip'}
          onClick={() => onTime({ mode: 'annee', year: CURRENT_YEAR })}
        >
          Aujourd’hui
        </button>
        <label className="present">
          <input type="checkbox" checked={showPresent} onChange={(e) => onShowPresent(e.target.checked)} /> Repères actuels toujours visibles
        </label>
      </div>
      {mode === 'periode' && (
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
      )}
      {mode === 'annee' && (
        <form className="tl-year" onSubmit={(e) => { e.preventDefault(); onTime({ mode: 'annee', year }); }}>
          <input type="range" min={-1000} max={CURRENT_YEAR} step={1} value={Math.max(-1000, year)} onChange={(e) => setYear(Number(e.target.value))} aria-label="Année (curseur)" />
          <label>
            Année <input type="number" min={-500000} max={CURRENT_YEAR} value={year} onChange={(e) => setYear(Number(e.target.value))} />
          </label>
          <button className="primary" type="submit">Afficher {formatYear(year)}</button>
        </form>
      )}
      {mode === 'plage' && (
        <form className="tl-year" onSubmit={(e) => { e.preventDefault(); onTime({ mode: 'plage', from, to }); }}>
          <label>
            De <input type="number" min={-500000} max={CURRENT_YEAR} value={from} onChange={(e) => setFrom(Number(e.target.value))} />
          </label>
          <label>
            à <input type="number" min={-500000} max={CURRENT_YEAR} value={to} onChange={(e) => setTo(Number(e.target.value))} />
          </label>
          <button className="primary" type="submit">Afficher la plage</button>
          <small className="muted">Années négatives : avant notre ère.</small>
        </form>
      )}
    </section>
  );
}
