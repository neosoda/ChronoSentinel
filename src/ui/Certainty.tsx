import type { Certainty as C } from '../../shared/schema';
import { CERTAINTY_LABELS } from '../../shared/logic';

/**
 * Statut de preuve : la forme reprend celle des marqueurs de la carte
 * (plein = attesté, anneau = plausible, tireté = hypothèse, point d'interrogation = inconnu, barré = rejeté).
 */
export function CertaintyMark({ value, size = 12 }: { value: C; size?: number }) {
  const s = size;
  const c = s / 2;
  const r = s / 2 - 1.25;
  return (
    <svg className={`cert-mark cert-${value}`} width={s} height={s} viewBox={`0 0 ${s} ${s}`} aria-hidden="true">
      {value === 'atteste' && <circle cx={c} cy={c} r={r} fill="currentColor" />}
      {value === 'plausible' && <><circle cx={c} cy={c} r={r} fill="none" stroke="currentColor" strokeWidth="1.5" /><circle cx={c} cy={c} r={r / 2.6} fill="currentColor" /></>}
      {value === 'hypothetique' && <circle cx={c} cy={c} r={r} fill="none" stroke="currentColor" strokeWidth="1.5" strokeDasharray="2.2 1.8" />}
      {value === 'inconnu' && <><circle cx={c} cy={c} r={r} fill="none" stroke="currentColor" strokeWidth="1" opacity=".6" /><text x={c} y={c + s * 0.18} textAnchor="middle" fontSize={s * 0.62} fill="currentColor" fontFamily="sans-serif">?</text></>}
      {value === 'rejete' && <><circle cx={c} cy={c} r={r} fill="none" stroke="currentColor" strokeWidth="1.5" /><path d={`M${c - r * 0.7} ${c + r * 0.7}L${c + r * 0.7} ${c - r * 0.7}`} stroke="currentColor" strokeWidth="1.5" /></>}
    </svg>
  );
}

export function CertaintyLabel({ value, prefix, label }: { value: C; prefix?: string; label?: string }) {
  return (
    <span className={`cert cert-${value}`}>
      <CertaintyMark value={value} />
      <span>{prefix && <span className="cert-prefix">{prefix} </span>}{label ?? CERTAINTY_LABELS[value]}</span>
    </span>
  );
}

export const CERTAINTY_HELP: Record<C, string> = {
  atteste: 'Preuve identifiable effectivement consultée.',
  plausible: 'Indices convergents, sans preuve directe.',
  hypothetique: 'Proposition utile à l’enquête ou à la restitution, non démontrée.',
  inconnu: 'Données absentes, contradictoires ou non consultables.',
  rejete: 'Écarté par la critique des sources ; conservé pour mémoire.',
};
