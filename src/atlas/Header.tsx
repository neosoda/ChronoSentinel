import { useMemo, useState } from 'react';
import type { Corpus } from '../../shared/schema';
import { CATEGORY_LABELS, formatYear } from '../../shared/logic';
import { navigate } from '../App';
import { norm } from './useAtlasData';

interface Hit {
  key: string;
  label: string;
  hint: string;
  placeId: string | null;
}

export function Header({ corpus, onSelect }: { corpus: Corpus | null; onSelect: (placeId: string) => void }) {
  const [q, setQ] = useState('');
  const hits = useMemo<Hit[]>(() => {
    if (!corpus || q.trim().length < 2) return [];
    const n = norm(q.trim());
    const out: Hit[] = [];
    for (const p of corpus.places) {
      const names = [p.name, ...p.altNames.map((a) => a.name)];
      if (names.some((x) => norm(x).includes(n)) || norm(p.summary).includes(n))
        out.push({ key: `p-${p.id}`, label: p.name, hint: CATEGORY_LABELS[p.category] ?? p.category, placeId: p.id });
    }
    for (const e of corpus.events) {
      if (norm(e.title).includes(n) || norm(e.summary).includes(n))
        out.push({ key: `e-${e.id}`, label: e.title, hint: `Événement · ${e.date.label || formatYear(e.date.start)}`, placeId: e.placeIds[0] ?? null });
    }
    for (const p of corpus.people) {
      if (norm(p.name).includes(n)) out.push({ key: `h-${p.id}`, label: p.name, hint: 'Personnage', placeId: p.placeIds[0] ?? null });
    }
    return out.slice(0, 12);
  }, [corpus, q]);

  return (
    <header className="top">
      <a className="brand" href="/" onClick={(e) => { e.preventDefault(); navigate('/'); }}>
        <img src="/favicon.svg" alt="" width="34" height="34" />
        <span>
          <strong>ChronoSentinel</strong>
          <em>Explorez les lieux. Traversez les siècles.</em>
        </span>
      </a>
      <div className="search" role="search">
        <label htmlFor="search" className="sr-only">Rechercher un lieu, un événement ou un personnage</label>
        <input
          id="search"
          type="search"
          placeholder="Rechercher un lieu, une date, un nom…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          autoComplete="off"
          aria-controls="search-results"
        />
        {hits.length > 0 && (
          <ul id="search-results" className="search-results" role="listbox">
            {hits.map((h) => (
              <li key={h.key} role="option" aria-selected={false}>
                <button
                  disabled={!h.placeId}
                  onClick={() => {
                    if (h.placeId) onSelect(h.placeId);
                    setQ('');
                  }}
                >
                  <span>{h.label}</span>
                  <small>{h.hint}</small>
                </button>
              </li>
            ))}
          </ul>
        )}
        {q.trim().length >= 2 && hits.length === 0 && <p className="search-empty">Aucun résultat.</p>}
      </div>
      <nav className="nav">
        <a href="/" onClick={(e) => { e.preventDefault(); navigate('/'); }} aria-current={window.location.pathname === '/' ? 'page' : undefined}>Atlas</a>
        <a href="/cartes" onClick={(e) => { e.preventDefault(); navigate('/cartes'); }} aria-current={window.location.pathname.startsWith('/cartes') ? 'page' : undefined}>Cartes anciennes</a>
      </nav>
    </header>
  );
}
