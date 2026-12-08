import type { Place } from '../../shared/schema';
import { CATEGORY_LABELS, CERTAINTY_LABELS, PRECISION_LABELS } from '../../shared/logic';

/** Alternative accessible à la carte : liste des lieux visibles pour l'époque choisie. */
export function PlaceList({ places, total, selected, onSelect, label, showPresent, onShowPresent }: {
  places: Place[]; total: number; selected: string | null; onSelect: (id: string) => void; label: string;
  showPresent: boolean; onShowPresent: (b: boolean) => void;
}) {
  const sorted = [...places].sort((a, b) => a.name.localeCompare(b.name, 'fr'));
  return (
    <div className="place-list">
      <p className="muted">{places.length} lieu(x) sur {total} · {label}</p>
      <label className="present">
        <input type="checkbox" checked={showPresent} onChange={(e) => onShowPresent(e.target.checked)} /> Toujours montrer les repères actuels
      </label>
      <ul>
        {sorted.map((p) => (
          <li key={p.id}>
            <button className={selected === p.id ? 'on' : ''} onClick={() => onSelect(p.id)} aria-current={selected === p.id}>
              <span className={`cert cert-${p.certainty}`} aria-hidden="true" />
              <span className="pl-name">{p.name}</span>
              <small>
                {CATEGORY_LABELS[p.category]} · {CERTAINTY_LABELS[p.certainty]}
                {p.geometry ? ` · ${PRECISION_LABELS[p.location.precision]}` : ' · non cartographié'}
              </small>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
