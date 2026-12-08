import { useEffect, useMemo, useRef, useState } from 'react';
import type { Corpus } from '../../shared/schema';
import { CATEGORY_LABELS, formatYear } from '../../shared/logic';
import { linkProps, navigate } from '../App';
import { norm } from './useAtlasData';

interface Hit {
  key: string;
  label: string;
  hint: string;
  placeId: string | null;
}

const NAV = [
  { path: '/', label: 'Accueil', match: (p: string) => p === '/' },
  { path: '/explorer', label: 'Explorer la carte', match: (p: string) => p.startsWith('/explorer') || p.startsWith('/atlas') },
  { path: '/cartes', label: 'Cartes anciennes', match: (p: string) => p.startsWith('/cartes') },
];

/** Hors de l'explorateur, choisir un résultat ouvre la carte sur le lieu. */
export const openPlace = (id: string) => navigate(`/explorer?lieu=${encodeURIComponent(id)}`);

export function Header({ corpus, onSelect = openPlace }: { corpus: Corpus | null; onSelect?: (placeId: string) => void }) {
  const [q, setQ] = useState('');
  const [active, setActive] = useState(0);
  const [menu, setMenu] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);
  const path = window.location.pathname;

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

  // Fermer les résultats et le menu en cliquant ailleurs.
  useEffect(() => {
    const on = (e: MouseEvent) => {
      if (!boxRef.current?.contains(e.target as Node)) setQ('');
    };
    document.addEventListener('mousedown', on);
    return () => document.removeEventListener('mousedown', on);
  }, []);

  const choose = (h: Hit | undefined) => {
    if (!h?.placeId) return;
    onSelect(h.placeId);
    setQ('');
  };

  return (
    <header className="top">
      <a className="brand" {...linkProps('/')}>
        <img src="/favicon.svg" alt="" width="32" height="32" />
        <span>
          <strong>ChronoSentinel</strong>
          <em>Explorez les lieux. Traversez les siècles.</em>
        </span>
      </a>
      <div className="search" role="search" ref={boxRef}>
        <label htmlFor="search" className="sr-only">Rechercher un lieu, un événement ou un personnage</label>
        <input
          id="search"
          type="search"
          placeholder="Rechercher un lieu, une date, un nom…"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setActive(0);
          }}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') {
              e.preventDefault();
              setActive((a) => Math.min(a + 1, hits.length - 1));
            } else if (e.key === 'ArrowUp') {
              e.preventDefault();
              setActive((a) => Math.max(a - 1, 0));
            } else if (e.key === 'Enter') {
              choose(hits[active]);
            } else if (e.key === 'Escape') {
              setQ('');
            }
          }}
          autoComplete="off"
          aria-controls="search-results"
          aria-expanded={hits.length > 0}
          role="combobox"
          aria-autocomplete="list"
        />
        {hits.length > 0 && (
          <ul id="search-results" className="search-results" role="listbox">
            {hits.map((h, i) => (
              <li key={h.key} role="option" aria-selected={i === active}>
                <button disabled={!h.placeId} className={i === active ? 'on' : ''} onClick={() => choose(h)}>
                  <span>{h.label}</span>
                  <small>{h.hint}</small>
                </button>
              </li>
            ))}
          </ul>
        )}
        {q.trim().length >= 2 && hits.length === 0 && <p className="search-empty">Aucun résultat.</p>}
      </div>
      <button className="menu-btn" aria-expanded={menu} aria-controls="main-nav" aria-label="Menu" onClick={() => setMenu(!menu)}>
        <span aria-hidden="true">☰</span>
      </button>
      <nav id="main-nav" className={menu ? 'nav open' : 'nav'} aria-label="Navigation principale">
        {NAV.map((n) => (
          <a key={n.path} {...linkProps(n.path)} aria-current={n.match(path) ? 'page' : undefined} onClickCapture={() => setMenu(false)}>
            {n.label}
          </a>
        ))}
      </nav>
    </header>
  );
}
