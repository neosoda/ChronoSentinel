import { useMemo, useState } from 'react';
import type { Place } from '../../shared/schema';
import { CATEGORY_LABELS, CERTAINTY_LABELS, PRECISION_LABELS } from '../../shared/logic';

/** Regroupement des catégories en thèmes lisibles pour le visiteur. */
export const THEMES: { id: string; label: string; categories: string[] }[] = [
  { id: 'monuments', label: 'Châteaux et monuments', categories: ['batiment_ancien', 'monument', 'quartier'] },
  { id: 'religieux', label: 'Églises et mémoire', categories: ['patrimoine_religieux', 'village_disparu'] },
  { id: 'industrie', label: 'Industrie et transports', categories: ['patrimoine_industriel', 'ancien_commerce'] },
  { id: 'nature', label: 'Nature et eau', categories: ['patrimoine_naturel'] },
  { id: 'archeologie', label: 'Archéologie', categories: ['site_archeologique', 'decouverte_archeologique', 'reconstitution'] },
  { id: 'balades', label: 'Balades et repères', categories: ['itineraire', 'ancien_chemin', 'repere_contemporain', 'lieu_dit', 'commune'] },
];

export function themeOf(p: Place): string {
  return THEMES.find((t) => t.categories.includes(p.category))?.id ?? 'balades';
}

/** Normalisation pour une recherche insensible aux accents et à la casse. */
const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/** Alternative accessible à la carte : liste des lieux visibles, filtrable par thème et par mot. */
export function PlaceList({ places, total, selected, onSelect, label, showPresent, onShowPresent }: {
  places: Place[]; total: number; selected: string | null; onSelect: (id: string) => void; label: string;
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
      <label className="pl-search">
        <span className="sr-only">Filtrer les lieux</span>
        <input type="search" placeholder="Filtrer : château, moulin, 1711…" value={query} onChange={(e) => setQuery(e.target.value)} />
      </label>
      <div className="pl-themes" role="group" aria-label="Thèmes">
        <button aria-pressed={theme === null} onClick={() => setTheme(null)}>Tout <span>{places.length}</span></button>
        {THEMES.filter((t) => counts[t.id]).map((t) => (
          <button key={t.id} aria-pressed={theme === t.id} onClick={() => setTheme(theme === t.id ? null : t.id)}>
            {t.label} <span>{counts[t.id]}</span>
          </button>
        ))}
      </div>
      <p className="muted small">{filtered.length} lieu(x) sur {total} · {label}</p>
      <label className="present">
        <input type="checkbox" checked={showPresent} onChange={(e) => onShowPresent(e.target.checked)} /> Toujours montrer les repères actuels
      </label>
      {groups.length === 0 && <p className="muted">Aucun lieu ne correspond.</p>}
      {groups.map((g) => (
        <section key={g.id} aria-label={g.label}>
          {!theme && <h3 className="pl-group">{g.label}</h3>}
          <ul>
            {g.items.map((p) => (
              <li key={p.id}>
                <button className={selected === p.id ? 'on' : ''} onClick={() => onSelect(p.id)} aria-current={selected === p.id}>
                  <span className={`cert cert-${p.certainty}`} aria-hidden="true" />
                  <span className="pl-name">{p.name}</span>
                  {p.summary && <span className="pl-sum">{p.summary}</span>}
                  <small>
                    {CATEGORY_LABELS[p.category]} · {CERTAINTY_LABELS[p.certainty]}
                    {p.geometry ? ` · ${PRECISION_LABELS[p.location.precision]}` : ' · non localisé sur la carte'}
                  </small>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
