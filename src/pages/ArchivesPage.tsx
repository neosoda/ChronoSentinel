import { useEffect, useMemo, useState } from 'react';
import type { Corpus, MapLayer } from '../../shared/schema';
import { formatYear } from '../../shared/logic';
import { linkProps, paths } from '../app/router';
import { norm, useCorpus } from '../app/useCorpus';
import { LayerMeta } from '../atlas/LayerPanel';
import { CERTAINTY_HELP, CertaintyMark } from '../ui/Certainty';
import { Icon } from '../ui/Icon';
import { Figure } from '../ui/Figure';
import { ArchiveReading } from '../ui/ArchiveReading';
import { Viewer } from '../ui/Viewer';
import { Failure, Loading, Shell } from '../ui/Shell';

export const EXTERNAL = [
  {
    title: 'IGN — Remonter le temps',
    href: 'https://remonterletemps.ign.fr/',
    note: 'Comparateur officiel des cartes et photographies aériennes de l’IGN. Les couches Cassini, état-major, SCAN 50 type 1950 et orthophotographies historiques de l’atlas proviennent des mêmes services (Géoplateforme).',
    status: 'Intégré (couches IGN) + lien',
  },
  {
    title: 'OpenHistoricalMap',
    href: 'https://www.openhistoricalmap.org/#map=14/48.7330/6.1500',
    note: 'Données vectorielles datées (CC0). Objets présents sur Champigneulles : canal de la Marne au Rhin, voies ferrées, village. Filtrage par année dans l’atlas.',
    status: 'Intégré (tuiles vectorielles)',
  },
  {
    title: 'Allmaps',
    href: 'https://allmaps.org/',
    note: 'Géoréférencement d’images IIIF (Gallica, bibliothèques). Aucune carte géoréférencée de Champigneulles n’a été trouvée : piste pour géoréférencer le plan H 204 ou le cadastre napoléonien une fois les images obtenues.',
    status: 'À explorer',
  },
  {
    title: 'Gallica (BnF) — cartes et plans',
    href: 'https://gallica.bnf.fr/services/engine/search/sru?operation=searchRetrieve&version=1.2&query=%28gallica%20all%20%22Champigneulles%22%29',
    note: 'Recherche de cartes, plans et cartes postales anciennes. Chaque document retenu doit être référencé avec sa cote et ses conditions de réutilisation.',
    status: 'Recherche documentaire',
  },
  {
    title: 'Archives départementales de Meurthe-et-Moselle',
    href: 'https://archives.meurthe-et-moselle.fr/',
    note: 'Plan de 1741 (H 204, non encore vu), comptes des séries B, cadastre napoléonien (numérisations 2 Num 162 importées dans le dépôt, à géoréférencer ; dates à établir).',
    status: 'Originaux à consulter',
  },
];

const GROUP_TITLES: Record<string, string> = {
  fond: 'Fonds actuels',
  historique: 'Cartes et photographies anciennes',
  relief: 'Relief et LiDAR',
  cadastre: 'Cadastre et toponymie',
  restitution: 'Restitutions',
  donnees: 'Données',
};

const SECTIONS = [
  { id: 'cartes', label: 'Cartes anciennes' },
  { id: 'photos', label: 'Photothèque' },
  { id: 'documents', label: 'Documents' },
  { id: 'sources', label: 'Sources' },
  { id: 'methode', label: 'Méthode' },
] as const;
type SectionId = (typeof SECTIONS)[number]['id'];

const SOURCE_KINDS: Record<string, string> = {
  archive: 'Archives', edition: 'Éditions', article: 'Articles', rapport: 'Rapports', notice: 'Notices',
  base_de_donnees: 'Bases de données', site_web: 'Sites web', carte: 'Cartes', autre: 'Autres',
};

function layerHref(l: MapLayer) {
  return l.basemap ? paths.map({ fond: l.id }) : paths.map({ couches: `${l.id}:${Math.round(l.defaultOpacity * 100)}` });
}

export function ArchivesPage({ section }: { section: string | null }) {
  const { data, error } = useCorpus();
  const current: SectionId = (SECTIONS.find((s) => s.id === section)?.id ?? 'cartes') as SectionId;
  useEffect(() => { document.title = 'Archives et méthode — ChronoSentinel'; }, []);
  if (section === 'charte-gauzelin') {
    const charter = data?.corpus.documents.find(d => d.id === 'doc-charte-gauzelin-938' && d.reading);
    return <Shell section="archives" corpus={data?.corpus ?? null}>
      <div className="wrap archives-body">
        <p><a className="btn btn-quiet" {...linkProps(paths.archives('documents'))}>← Documents d’archives</a></p>
        {error ? <Failure error={error} /> : !data ? <Loading /> : charter ? <ArchiveReading document={charter} corpus={data.corpus} /> : <p className="empty-note">Document non publié ou indisponible.</p>}
      </div>
    </Shell>;
  }
  return (
    <Shell section="archives" corpus={data?.corpus ?? null}>
      {error ? <Failure error={error} /> : !data ? <Loading /> : (
        <div className="archives">
          <header className="page-head wrap">
            <p className="eyebrow">Archives et méthode</p>
            <h1>Les preuves derrière chaque récit</h1>
            <p className="page-lede">
              Cartes anciennes, documents d’archives, bibliographie et règles de preuve : tout ce qui fonde le musée est consultable,
              avec ses limites et ses contradictions.
            </p>
          </header>
          <nav className="subnav" aria-label="Rubriques des archives">
            <ul className="wrap">
              {SECTIONS.map((s) => (
                <li key={s.id}><a {...linkProps(paths.archives(s.id))} aria-current={current === s.id ? 'page' : undefined}>{s.label}</a></li>
              ))}
            </ul>
          </nav>
          <div className="wrap archives-body">
            {current === 'cartes' && <Maps corpus={data.corpus} />}
            {current === 'photos' && <Phototheque corpus={data.corpus} />}
            {current === 'documents' && <Documents corpus={data.corpus} />}
            {current === 'sources' && <Sources corpus={data.corpus} />}
            {current === 'methode' && <Method corpus={data.corpus} />}
          </div>
        </div>
      )}
    </Shell>
  );
}


function Phototheque({ corpus }: { corpus: Corpus }) {
  const [query, setQuery] = useState('');
  const [kind, setKind] = useState('all');
  const [view, setView] = useState<number | null>(null);
  const pictures = useMemo(() => corpus.media
    .filter((m) => !m.aiGenerated && m.status === 'publie' &&
      ['photo_contemporaine', 'photo_ancienne', 'carte_postale'].includes(m.kind))
    .sort((a, b) => a.title.localeCompare(b.title, 'fr')), [corpus]);
  const normalized = norm(query.trim());
  const shown = pictures.filter((m) => (kind === 'all' || m.kind === kind) &&
    (!normalized || norm([m.title, m.caption, m.author, m.dateLabel,
      ...m.placeIds.map((id) => corpus.places.find((p) => p.id === id)?.name ?? '')].join(' ')).includes(normalized)));
  const filters = [
    ['all', 'Toutes'], ['carte_postale', 'Cartes postales'],
    ['photo_ancienne', 'Photographies anciennes'], ['photo_contemporaine', 'Photographies récentes'],
  ];
  return (
    <section aria-labelledby="h-phototheque">
      <h2 id="h-phototheque">Photothèque patrimoniale</h2>
      <p className="read">Documents authentiques, photographies datées et cartes postales. Les légendes distinguent les dates connues des estimations. Les restitutions IA ne figurent pas dans cette collection.</p>
      <div className="filters filters-inline">
        <label className="field-search">
          <Icon name="search" size={18} />
          <span className="sr-only">Rechercher dans la photothèque</span>
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Lieu, auteur, date…" />
        </label>
        <div className="chips" role="group" aria-label="Types de photographies">
          {filters.map(([id, title]) => <button key={id} className="chip" aria-pressed={kind === id}
            onClick={() => setKind(id)}>{title} <span className="chip-n">{pictures.filter((m) => id === 'all' || m.kind === id).length}</span></button>)}
        </div>
      </div>
      <p className="result-count" role="status">{shown.length} document{shown.length !== 1 ? 's' : ''}</p>
      {shown.length ? (
        <div className="gallery n-3">
          {shown.map((m, i) => <div key={m.id} className="archive-photo">
            <Figure m={m} corpus={corpus} onOpen={() => setView(i)} sizes="(min-width: 1100px) 30vw, (min-width: 700px) 45vw, 100vw" />
            <div className="ledger-places">{m.placeIds.map((id) => corpus.places.find((p) => p.id === id))
              .filter((p) => p !== undefined).map((p) => <a key={p.id} className="chip" {...linkProps(paths.place(p.id))}>{p.name}</a>)}</div>
          </div>)}
        </div>
      ) : <p className="empty-note">Aucun document ne correspond à ces critères.</p>}
      {view !== null && <Viewer images={shown} index={view} corpus={corpus} onChange={setView} onClose={() => setView(null)} />}
    </section>
  );
}

function Maps({ corpus }: { corpus: Corpus }) {
  const sorted = [...corpus.mapLayers].sort((a, b) => (a.yearStart ?? 9999) - (b.yearStart ?? 9999));
  const [info, setInfo] = useState<string | null>(null);
  return (
    <>
      <h2 className="sr-only">Cartes anciennes</h2>
      <p className="read">
        Catalogue des cartes et couches réellement disponibles sur la commune, avec leur date, leur source, leur licence et leur précision.
        Chaque couche a été testée sur Champigneulles ; aucune tuile n’est copiée ni téléchargée en masse.
      </p>
      {Object.keys(GROUP_TITLES).map((g) => {
        const list = sorted.filter((l) => l.group === g);
        if (!list.length) return null;
        return (
          <section key={g} className="ledger-group" aria-labelledby={`g-${g}`}>
            <h3 id={`g-${g}`} className="ledger-title">{GROUP_TITLES[g]}</h3>
            <ul className="ledger">
              {list.map((l) => (
                <li key={l.id}>
                  <div className="ledger-row">
                    <span className="ledger-date">{l.yearStart !== null ? formatYear(l.yearStart) : '—'}</span>
                    <span className="ledger-main">
                      <span className="ledger-name">{l.title}</span>
                      <span className="ledger-meta">{l.dateLabel || 'Date non précisée'} · {l.provider}</span>
                    </span>
                    <span className="ledger-actions">
                      <button className="btn btn-quiet" aria-expanded={info === l.id} onClick={() => setInfo(info === l.id ? null : l.id)}>Notice</button>
                      {l.kind !== 'raster-dem' && <a className="btn" {...linkProps(layerHref(l))}>Ouvrir sur la carte</a>}
                    </span>
                  </div>
                  {info === l.id && <LayerMeta l={l} />}
                </li>
              ))}
            </ul>
          </section>
        );
      })}
      <section className="ledger-group" aria-labelledby="g-ext">
        <h3 id="g-ext" className="ledger-title">Autres catalogues et fonds à exploiter</h3>
        <ul className="ledger">
          {EXTERNAL.map((e) => (
            <li key={e.title}>
              <div className="ledger-row">
                <span className="ledger-date small">{e.status}</span>
                <span className="ledger-main">
                  <a className="ledger-name" href={e.href} target="_blank" rel="noreferrer">{e.title} <Icon name="external" size={14} /></a>
                  <span className="ledger-meta">{e.note}</span>
                </span>
              </div>
            </li>
          ))}
        </ul>
      </section>
      <section className="ledger-group" aria-labelledby="g-lim">
        <h3 id="g-lim" className="ledger-title">Limites connues</h3>
        <ul className="plain-list">
          <li>Aucune orthophotographie IGN pour 1980–1995, 2000, 2006, 2021 et 2024 sur Champigneulles (tuiles vides au test).</li>
          <li>Le MNT LiDAR de la Fourasse ne couvre pas Bellefontaine : il n’est jamais utilisé pour représenter Saint-Barthélemy.</li>
          <li>Les cartes de Cassini et d’état-major sont géoréférencées de façon indicative : les décalages sont signalés dans les notices.</li>
          <li>Le cadastre napoléonien n’est pas encore géoréférencé ; ses feuilles et leurs dates restent à établir aux Archives.</li>
        </ul>
      </section>
    </>
  );
}

const AVAIL: Record<string, string> = { en_ligne: 'En ligne', consulte: 'Consulté', a_obtenir: 'À obtenir', inaccessible: 'Inaccessible' };

function Documents({ corpus }: { corpus: Corpus }) {
  const docs = [...corpus.documents].sort((a, b) => (a.date?.start ?? 9999) - (b.date?.start ?? 9999));
  return (
    <section aria-labelledby="h-docs">
      <h2 id="h-docs" className="sr-only">Documents</h2>
      <p className="read">Pièces d’archives, plans et rapports identifiés. « À obtenir » signale un document repéré dans un inventaire mais pas encore lu.</p>
      <ul className="ledger">
        {docs.map((d) => (
          <li key={d.id}>
            <div className="ledger-row">
              <span className="ledger-date">{d.date?.label ?? '—'}</span>
              <span className="ledger-main">
                {d.id === 'doc-charte-gauzelin-938' && d.reading ? <a className="ledger-name" {...linkProps(paths.archives('charte-gauzelin'))}>{d.title} — Explorer le document</a> : d.url ? <a className="ledger-name" href={d.url} target="_blank" rel="noreferrer">{d.title}</a> : <span className="ledger-name">{d.title}</span>}
                <span className="ledger-meta">{[d.holder, d.reference].filter(Boolean).join(' · ')}</span>
                {d.placeIds.length > 0 && (
                  <span className="ledger-places">
                    {d.placeIds.map((id) => corpus.places.find((p) => p.id === id)).filter((p) => p !== undefined).map((p) => (
                      <a key={p.id} className="chip" {...linkProps(paths.place(p.id))}>{p.name}</a>
                    ))}
                  </span>
                )}
              </span>
              <span className={`avail avail-${d.availability}`}>{AVAIL[d.availability]}</span>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Sources({ corpus }: { corpus: Corpus }) {
  const [q, setQ] = useState('');
  const [kind, setKind] = useState<string | null>(null);
  const kinds = useMemo(() => [...new Set(corpus.sources.map((s) => s.kind))], [corpus]);
  const n = norm(q.trim());
  const list = corpus.sources
    .filter((s) => !kind || s.kind === kind)
    .filter((s) => !n || norm(`${s.title} ${s.legacyId ?? ''} ${s.access}`).includes(n))
    .sort((a, b) => (a.legacyId ?? 'zz').localeCompare(b.legacyId ?? 'zz', 'fr', { numeric: true }) || a.title.localeCompare(b.title, 'fr'));
  return (
    <section aria-labelledby="h-src">
      <h2 id="h-src" className="sr-only">Sources</h2>
      <div className="filters filters-inline">
        <label className="field-search">
          <Icon name="search" size={18} />
          <span className="sr-only">Filtrer les sources</span>
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Titre, cote, auteur…" />
        </label>
        <div className="chips" role="group" aria-label="Types de sources">
          <button className="chip" aria-pressed={kind === null} onClick={() => setKind(null)}>Toutes <span className="chip-n">{corpus.sources.length}</span></button>
          {kinds.map((k) => (
            <button key={k} className="chip" aria-pressed={kind === k} onClick={() => setKind(kind === k ? null : k)}>
              {SOURCE_KINDS[k] ?? k} <span className="chip-n">{corpus.sources.filter((s) => s.kind === k).length}</span>
            </button>
          ))}
        </div>
      </div>
      <p className="result-count" role="status">{list.length} source{list.length > 1 ? 's' : ''}</p>
      <ol className="ledger sources-ledger">
        {list.map((s) => (
          <li key={s.id}>
            <div className="ledger-row">
              <span className="ledger-date"><code>{s.legacyId ?? '—'}</code></span>
              <span className="ledger-main">
                {s.url ? <a className="ledger-name" href={s.url} target="_blank" rel="noreferrer">{s.title}</a> : <span className="ledger-name">{s.title}</span>}
                {s.access && <span className="ledger-meta">{s.access}</span>}
                {s.superseded && <strong className="warn">Contredite : ne pas utiliser comme preuve.</strong>}
              </span>
              <span className="ledger-kind">{SOURCE_KINDS[s.kind] ?? s.kind}</span>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

function Method({ corpus }: { corpus: Corpus }) {
  const letters = [
    ['A', 'atteste', 'Attesté', 'Preuve identifiable consultée et adaptée à l’affirmation.'],
    ['B', 'plausible', 'Probable', 'Indices convergents ou source secondaire sérieuse.'],
    ['C', 'hypothetique', 'Hypothèse', 'Proposition argumentée, non démontrée.'],
    ['D', 'hypothetique', 'Indice faible', 'Piste isolée ou tardive, à vérifier.'],
    ['E', 'inconnu', 'Inconnu', 'Information absente ou non consultable.'],
    ['X', 'rejete', 'Rejeté', 'Écarté par la critique (faux, confusion) ; conservé pour mémoire.'],
  ] as const;
  const rejected = corpus.events.filter((e) => e.kind === 'jalon_rejete');
  return (
    <div className="method-page">
      <section aria-labelledby="h-levels">
        <h2 id="h-levels">Niveaux de preuve</h2>
        <p className="read">Chaque affirmation, date ou emplacement du musée porte un niveau. La forme du symbole est la même sur la carte et dans les dossiers ; elle est toujours accompagnée de son libellé.</p>
        <dl className="levels levels-full">
          {letters.map(([l, c, name, help]) => (
            <div key={l} className={`level cert-${c}`}>
              <dt><CertaintyMark value={c} size={18} /> {l} · {name}</dt>
              <dd>{help}</dd>
            </div>
          ))}
        </dl>
      </section>
      <section aria-labelledby="h-ai">
        <h2 id="h-ai">Restitutions générées par IA</h2>
        <div className="read prose">
          <p>
            Les restitutions sont des évocations visuelles produites hors du site, à partir des dossiers historiques. Elles aident à imaginer un lieu ;
            elles ne prouvent rien. Bâtiments, personnages, végétation et cadrages restent hypothétiques, et aucune n’est superposée à une photographie
            actuelle tant que le point de vue n’est pas établi.
          </p>
          <p>Elles portent partout la mention « Restitution IA » et leurs hypothèses sont détaillées dans chaque dossier. {CERTAINTY_HELP.hypothetique}</p>
        </div>
      </section>
      <section aria-labelledby="h-present">
        <h2 id="h-present">Du présent vers le passé</h2>
        <div className="read prose">
          <p>
            Chaque dossier commence par le lieu tel qu’on peut le voir aujourd’hui : repères, photographies datées, carte actuelle. Le passé est restitué
            ensuite. Lorsqu’un emplacement est incertain, la carte montre une zone plutôt qu’un point, et les sites archéologiques sensibles ne sont pas localisés finement.
          </p>
        </div>
      </section>
      {rejected.length > 0 && (
        <section aria-labelledby="h-rej">
          <h2 id="h-rej">Dates écartées</h2>
          <p className="read">La critique des sources fait aussi tomber des dates souvent citées. Elles restent visibles, barrées, pour éviter qu’elles ne reviennent.</p>
          <ul className="plain-list">
            {rejected.map((e) => <li key={e.id}><s>{e.date.label}</s> {e.title}</li>)}
          </ul>
        </section>
      )}
    </div>
  );
}
