import { useEffect, useMemo, useState } from 'react';
import type { Corpus } from '../../shared/schema';
import { CATEGORY_LABELS } from '../../shared/logic';
import { THEMES, coverOf, isVanished, placeSpan, themeOf } from '../app/content';
import { linkProps, paths } from '../app/router';
import { norm, useCorpus } from '../app/useCorpus';
import { CertaintyLabel } from '../ui/Certainty';
import { AiNotice, Picture } from '../ui/Figure';
import { Icon } from '../ui/Icon';
import { Failure, Loading, Shell } from '../ui/Shell';

export function PlacesPage() {
  const { data, error } = useCorpus();
  useEffect(() => { document.title = 'Les lieux — ChronoSentinel'; }, []);
  return (
    <Shell section="places" corpus={data?.corpus ?? null}>
      {error ? <Failure error={error} /> : !data ? <Loading /> : <Index corpus={data.corpus} />}
    </Shell>
  );
}

type Sort = 'theme' | 'chrono' | 'az';

function firstYear(p: { dates: { start: number | null; certainty: string }[] }) {
  const ys = p.dates.filter((d) => d.certainty !== 'rejete').map((d) => d.start ?? Infinity);
  return ys.length ? Math.min(...ys) : Infinity;
}

function Index({ corpus }: { corpus: Corpus }) {
  const initial = new URLSearchParams(window.location.search);
  const [q, setQ] = useState(initial.get('q') ?? '');
  const [theme, setTheme] = useState<string | null>(initial.get('theme'));
  const [vanished, setVanished] = useState(initial.get('disparus') === '1');
  const [sort, setSort] = useState<Sort>((initial.get('tri') as Sort) || 'theme');

  // Filtres dans l'URL : un lien partagé rouvre la même sélection.
  useEffect(() => {
    const s = new URLSearchParams();
    if (q) s.set('q', q);
    if (theme) s.set('theme', theme);
    if (vanished) s.set('disparus', '1');
    if (sort !== 'theme') s.set('tri', sort);
    const str = s.toString();
    window.history.replaceState(null, '', str ? `/lieux?${str}` : '/lieux');
  }, [q, theme, vanished, sort]);

  const places = useMemo(() => corpus.places.filter((p) => p.category !== 'lieu_dit'), [corpus]);
  const n = norm(q.trim());
  const filtered = places
    .filter((p) => !theme || themeOf(p) === theme)
    .filter((p) => !vanished || isVanished(p))
    .filter((p) => !n || norm(`${p.name} ${p.summary} ${p.altNames.map((a) => a.name).join(' ')}`).includes(n));
  const sorted = [...filtered].sort((a, b) =>
    sort === 'chrono' ? firstYear(a) - firstYear(b) || a.name.localeCompare(b.name, 'fr') : a.name.localeCompare(b.name, 'fr'));
  const groups = sort === 'theme'
    ? THEMES.map((t) => ({ id: t.id, label: t.label, items: sorted.filter((p) => themeOf(p) === t.id) })).filter((g) => g.items.length)
    : [{ id: 'all', label: '', items: sorted }];
  const counts = Object.fromEntries(THEMES.map((t) => [t.id, places.filter((p) => themeOf(p) === t.id).length]));

  return (
    <div className="places">
      <header className="page-head wrap">
        <p className="eyebrow">Les lieux</p>
        <h1>{places.length} lieux, chacun avec son dossier</h1>
        <p className="page-lede">Monuments, ateliers disparus, sites archéologiques, sentiers : chaque dossier relie le lieu d’aujourd’hui à son histoire et à ses sources.</p>
      </header>

      <div className="filters-bar">
        <div className="wrap filters">
          <label className="field-search">
            <Icon name="search" size={18} />
            <span className="sr-only">Filtrer les lieux</span>
            <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filtrer : moulin, château, 1711…" />
          </label>
          <div className="chips" role="group" aria-label="Thèmes">
            <button className="chip" aria-pressed={theme === null} onClick={() => setTheme(null)}>Tous</button>
            {THEMES.filter((t) => counts[t.id]).map((t) => (
              <button key={t.id} className="chip" aria-pressed={theme === t.id} onClick={() => setTheme(theme === t.id ? null : t.id)}>
                {t.label} <span className="chip-n">{counts[t.id]}</span>
              </button>
            ))}
            <button className="chip" aria-pressed={vanished} onClick={() => setVanished(!vanished)}>Lieux disparus</button>
          </div>
          <label className="field-select">
            <span>Trier</span>
            <select value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
              <option value="theme">par thème</option>
              <option value="chrono">par ancienneté</option>
              <option value="az">de A à Z</option>
            </select>
          </label>
        </div>
      </div>

      <div className="wrap">
        <p className="result-count" role="status">{filtered.length} lieu{filtered.length > 1 ? 'x' : ''}</p>
        {filtered.length === 0 && (
          <div className="state-empty-inline">
            <p>Aucun lieu ne correspond à ces filtres.</p>
            <button className="btn" onClick={() => { setQ(''); setTheme(null); setVanished(false); }}>Effacer les filtres</button>
          </div>
        )}
        {groups.map((g) => (
          <section key={g.id} className="index-group" aria-label={g.label || 'Résultats'}>
            {g.label && <h2 className="index-title">{g.label}</h2>}
            <ul className="index">
              {g.items.map((p) => {
                const c = coverOf(corpus, p);
                return (
                  <li key={p.id}>
                    <a {...linkProps(paths.place(p.id))}>
                      <span className="index-img">{c ? <><Picture m={c} thumb sizes="(min-width: 900px) 220px, 40vw" />{c.aiGenerated && <AiNotice compact />}</> : <span className="index-blank" aria-hidden="true" />}</span>
                      <span className="index-text">
                        <span className="eyebrow">{CATEGORY_LABELS[p.category]}{placeSpan(p) && ` · ${placeSpan(p)}`}</span>
                        <span className="index-name">{p.name}</span>
                        {p.summary && <span className="index-sum">{p.summary}</span>}
                        <span className="index-meta"><CertaintyLabel value={p.certainty} prefix="Existence :" />{!p.geometry && <span className="muted"> · non localisé</span>}</span>
                      </span>
                    </a>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
