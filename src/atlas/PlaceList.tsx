import { useMemo, useState } from 'react';
import type { Place } from '../../shared/schema';
import { CATEGORY_LABELS } from '../../shared/logic';
import { THEMES, placeSpan, themeOf } from '../app/content';
import { norm } from '../app/useCorpus';
import { CertaintyMark } from '../ui/Certainty';

/** Alternative accessible à la carte : liste des lieux visibles, filtrable par thème et par mot. */
export function PlaceList({ places, total, selected, onSelect, showPresent, onShowPresent }: {
  places: Place[]; total: number; selected: string | null; onSelect: (id: string) => void;
  showPresent: boolean; onShowPresent: (b: boolean) => void;
}) {
  const [query, setQuery] = useState('');
  const [theme, setTheme] = useState<string | null>(null);
  const counts = useMemo(() => {
    const c: Record<string, number> = {};
    for (const p of places) c[themeOf(p)] = (c[themeOf(p)] ?? 0) + 1;
    return c;
  }, [places]);

  const q = norm(query.trim());
  const filtered = places
    .filter((p) => !theme || themeOf(p) === theme)
    .filter((p) => !q || norm(`${p.name} ${p.summary} ${p.altNames.map((a) => a.name).join(' ')}`).includes(q))
    .sort((a, b) => a.name.localeCompare(b.name, 'fr'));
  const groups = THEMES.map((t) => ({ ...t, items: filtered.filter((p) => themeOf(p) === t.id) })).filter((g) => g.items.length);

  return (
    <div className="place-list">
      <label className="field-search">
        <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" className="icon"><path d="M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4" /></svg>
        <span className="sr-only">Filtrer les lieux</span>
        <input type="search" placeholder="Filtrer : château, moulin…" value={query} onChange={(e) => setQuery(e.target.value)} />
      </label>
      <div className="chips" role="group" aria-label="Thèmes">
        <button className="chip" aria-pressed={theme === null} onClick={() => setTheme(null)}>Tous <span className="chip-n">{places.length}</span></button>
        {THEMES.filter((t) => counts[t.id]).map((t) => (
          <button key={t.id} className="chip" aria-pressed={theme === t.id} onClick={() => setTheme(theme === t.id ? null : t.id)}>
            {t.label} <span className="chip-n">{counts[t.id]}</span>
          </button>
        ))}
      </div>
      <div className="pl-meta">
        <span>{filtered.length} sur {total}</span>
        <label className="check">
          <input type="checkbox" checked={showPresent} onChange={(e) => onShowPresent(e.target.checked)} /> Garder les repères actuels
        </label>
      </div>
      {groups.length === 0 && <p className="muted">Aucun lieu ne correspond.</p>}
      {groups.map((g) => (
        <section key={g.id} aria-label={g.label}>
          {!theme && <h3 className="pl-group">{g.label}</h3>}
          <ul>
            {g.items.map((p) => (
              <li key={p.id}>
                <button className={selected === p.id ? 'pl-item is-on' : 'pl-item'} onClick={() => onSelect(p.id)} aria-current={selected === p.id}>
                  <CertaintyMark value={p.certainty} />
                  <span className="pl-name">{p.name}</span>
                  <small>{CATEGORY_LABELS[p.category]}{placeSpan(p) && ` · ${placeSpan(p)}`}{!p.geometry && ' · non localisé'}</small>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
