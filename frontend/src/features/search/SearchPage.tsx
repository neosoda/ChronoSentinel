import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useContent } from '../../data/store';
import { searchContent, type SearchKind } from './filter';

const KINDS: { id: SearchKind; label: string }[] = [
  { id: 'lieu', label: 'Lieux' },
  { id: 'periode', label: 'Périodes' },
  { id: 'scene', label: 'Scènes de visite' },
  { id: 'poi', label: 'Notices (POI)' },
  { id: 'histoire', label: 'Histoires' },
  { id: 'source', label: 'Sources' },
];

const KIND_LABEL: Record<SearchKind, string> = {
  lieu: 'Lieu', periode: 'Période', scene: 'Scène', poi: 'Notice', histoire: 'Histoire', source: 'Source',
};

/** Recherche globale et filtres sur tous les contenus du musée. */
export default function SearchPage() {
  const content = useContent();
  const [query, setQuery] = useState('');
  const [kinds, setKinds] = useState<SearchKind[]>(KINDS.map((k) => k.id));
  const [periodeId, setPeriodeId] = useState('');

  const results = useMemo(
    () => searchContent(content, query, kinds, periodeId || undefined),
    [content, query, kinds, periodeId],
  );

  return (
    <>
      <section className="section" aria-labelledby="titre-recherche" style={{ paddingBottom: 20 }}>
        <p className="eyebrow">Recherche</p>
        <h1 id="titre-recherche">Chercher dans le musée</h1>
        <form className="search-form" onSubmit={(e) => e.preventDefault()} role="search">
          <label htmlFor="q" className="sr">Rechercher</label>
          <input
            id="q"
            type="search"
            placeholder="Un lieu, une époque, un événement, une source… (ex. 1130, Fourasse, bois mort)"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            autoFocus
          />
          <div className="search-types" role="group" aria-label="Types de contenus">
            {KINDS.map((k) => (
              <label key={k.id}>
                <input
                  type="checkbox"
                  checked={kinds.includes(k.id)}
                  onChange={(e) =>
                    setKinds((prev) => (e.target.checked ? [...prev, k.id] : prev.filter((x) => x !== k.id)))
                  }
                />
                {k.label}
              </label>
            ))}
          </div>
          <label htmlFor="periode" className="sr">Filtrer par époque</label>
          <select id="periode" value={periodeId} onChange={(e) => setPeriodeId(e.target.value)}>
            <option value="">Toutes les époques</option>
            {content.periods.map((p) => (
              <option key={p.id} value={p.id}>{p.label} — {p.sousTitre}</option>
            ))}
          </select>
        </form>
      </section>
      <section className="section" style={{ paddingTop: 0 }} aria-label="Résultats de recherche" aria-live="polite">
        <p className="subtle">{query.trim() ? `${results.length} résultat(s) pour « ${query.trim()} »` : 'Saisissez une recherche.'}</p>
        <div className="results">
          {results.map((r) => (
            <Link key={`${r.kind}-${r.id}`} className="result" to={r.to}>
              <span className="kind">{KIND_LABEL[r.kind]}</span>
              <h3>{r.titre}</h3>
              <p>{r.extrait}</p>
            </Link>
          ))}
        </div>
      </section>
    </>
  );
}
