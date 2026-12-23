import { useEffect, useMemo, useRef, useState } from 'react';
import type { Corpus } from '../../shared/schema';
import { CATEGORY_LABELS, formatYear } from '../../shared/logic';
import { navigate, paths } from '../app/router';
import { norm } from '../app/useCorpus';
import { periodRange } from '../app/content';

interface Hit { key: string; label: string; hint: string; href: string; group: string }

/** Recherche globale (lieux, époques, événements, personnages, documents). Raccourcis : « / » ou Ctrl+K. */
export function SearchDialog({ corpus, open, onClose }: { corpus: Corpus | null; open: boolean; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [q, setQ] = useState('');
  const [active, setActive] = useState(0);

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (open && !d.open) { d.showModal(); setQ(''); setActive(0); setTimeout(() => input.current?.focus(), 0); }
    if (!open && d.open) d.close();
  }, [open]);

  const hits = useMemo<Hit[]>(() => {
    if (!corpus) return [];
    const n = norm(q.trim());
    const out: Hit[] = [];
    const docs: Hit[] = [];
    if (!n) {
      // Suggestions d'entrée : lieux phares et époques.
      for (const id of ['saint-barthelemy', 'chateau-de-bas', 'eglise-saint-epvre', 'brasserie', 'fourasse']) {
        const p = corpus.places.find((x) => x.id === id);
        if (p) out.push({ key: p.id, label: p.name, hint: CATEGORY_LABELS[p.category], href: paths.place(p.id), group: 'Suggestions' });
      }
      return out;
    }
    for (const p of corpus.places) {
      const names = [p.name, ...p.altNames.map((a) => a.name)];
      if (names.some((x) => norm(x).includes(n)) || norm(p.summary).includes(n))
        out.push({ key: `p-${p.id}`, label: p.name, hint: CATEGORY_LABELS[p.category], href: paths.place(p.id), group: 'Lieux' });
    }
    for (const p of corpus.periods)
      if (norm(p.name).includes(n)) out.push({ key: `t-${p.id}`, label: p.name, hint: periodRange(p), href: paths.period(p.id), group: 'Époques' });
    for (const e of corpus.events) {
      if (norm(e.title).includes(n) || norm(e.date.label).includes(n)) {
        const pid = e.placeIds[0];
        out.push({ key: `e-${e.id}`, label: e.title, hint: e.date.label || formatYear(e.date.start), href: pid ? paths.place(pid) : paths.periods, group: 'Événements' });
      }
    }
    for (const p of corpus.people)
      if (norm(p.name).includes(n)) out.push({ key: `h-${p.id}`, label: p.name, hint: p.roles[0] ?? 'Personnage', href: p.placeIds[0] ? paths.place(p.placeIds[0]) : paths.places, group: 'Personnages' });
    for (const d of corpus.documents)
      if (norm(`${d.title} ${d.reference}`).includes(n)) {
        const section = d.id === 'doc-charte-gauzelin-938' ? 'charte-gauzelin' : d.id.startsWith('doc-naudin-') ? 'naudin' : 'documents';
        docs.push({ key: `d-${d.id}`, label: d.title, hint: d.date?.label || 'Document', href: paths.archives(section), group: 'Documents' });
      }
    // Quelques places réservées aux documents, sinon masqués par une recherche large.
    const kept = docs.slice(0, Math.max(3, 14 - out.length));
    return [...out.slice(0, 14 - kept.length), ...kept];
  }, [corpus, q]);

  const choose = (h?: Hit) => {
    if (!h) return;
    onClose();
    navigate(h.href);
  };

  let lastGroup = '';
  return (
    <dialog ref={dialog} className="search-dialog" aria-label="Rechercher" onClose={onClose} onClick={(e) => { if (e.target === dialog.current) onClose(); }}>
      <div className="search-box">
        <label className="search-field">
          <span className="sr-only">Rechercher un lieu, une époque, un événement, un personnage ou un document</span>
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" className="icon"><path d="M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4" /></svg>
          <input
            ref={input}
            type="search"
            value={q}
            placeholder="Un lieu, une date, un nom…"
            role="combobox"
            aria-expanded={hits.length > 0}
            aria-controls="search-hits"
            aria-activedescendant={hits[active] ? `hit-${hits[active].key}` : undefined}
            aria-autocomplete="list"
            autoComplete="off"
            onChange={(e) => { setQ(e.target.value); setActive(0); }}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => Math.min(a + 1, hits.length - 1)); }
              else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
              else if (e.key === 'Enter') { e.preventDefault(); choose(hits[active]); }
            }}
          />
          <button className="search-close" onClick={onClose}>Fermer</button>
        </label>
        <ul id="search-hits" role="listbox" aria-label="Résultats" className="search-hits">
          {hits.map((h, i) => {
            const head = h.group !== lastGroup ? (lastGroup = h.group) : null;
            return (
              <li key={h.key} role="presentation">
                {head && <p className="search-group" aria-hidden="true">{head}</p>}
                <a
                  id={`hit-${h.key}`}
                  role="option"
                  aria-selected={i === active}
                  href={h.href}
                  className={i === active ? 'is-active' : ''}
                  onMouseEnter={() => setActive(i)}
                  onClick={(e) => { e.preventDefault(); choose(h); }}
                >
                  <span>{h.label}</span>
                  <small>{h.hint}</small>
                </a>
              </li>
            );
          })}
        </ul>
        {q.trim() && !hits.length && <p className="search-empty">Aucun résultat pour « {q} ». Essayez un nom de lieu, un siècle ou une date.</p>}
      </div>
    </dialog>
  );
}
