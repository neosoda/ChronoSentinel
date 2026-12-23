import { useEffect, useMemo, useState } from 'react';
import type { Corpus, MapLayer } from '../../shared/schema';
import { formatYear } from '../../shared/logic';
import { eventTitle } from '../app/content';
import { linkProps, paths } from '../app/router';
import { norm, useCorpus } from '../app/useCorpus';
import { LayerMeta } from '../atlas/LayerPanel';
import { CertaintyMark } from '../ui/Certainty';
import { Icon } from '../ui/Icon';
import { Figure } from '../ui/Figure';
import { ArchiveReading } from '../ui/ArchiveReading';
import { Viewer } from '../ui/Viewer';
import { Failure, Loading, Shell } from '../ui/Shell';

export const EXTERNAL = [
  {
    title: 'IGN — Remonter le temps',
    href: 'https://remonterletemps.ign.fr/',
    note: 'Comparez les cartes anciennes et les photographies aériennes de l’IGN.',
    status: 'Cartes et photos',
  },
  {
    title: 'OpenHistoricalMap',
    href: 'https://www.openhistoricalmap.org/#map=14/48.7330/6.1500',
    note: 'Retrouvez le canal de la Marne au Rhin, les voies ferrées et le village sur une carte historique.',
    status: 'Carte historique',
  },
  {
    title: 'Allmaps',
    href: 'https://allmaps.org/',
    note: 'Un outil pour situer les cartes anciennes sur une carte actuelle.',
    status: 'Géoréférencement de plans',
  },
  {
    title: 'Gallica (BnF) — cartes et plans',
    href: 'https://gallica.bnf.fr/services/engine/search/sru?operation=searchRetrieve&version=1.2&query=%28gallica%20all%20%22Champigneulles%22%29',
    note: 'Découvrez les cartes, plans et cartes postales conservés par la Bibliothèque nationale de France.',
    status: 'Recherche documentaire',
  },
  {
    title: 'Archives départementales de Meurthe-et-Moselle',
    href: 'https://archives.meurthe-et-moselle.fr/',
    note: 'Retrouvez les plans anciens, les registres et le cadastre napoléonien dans les fonds départementaux.',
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
  { id: 'naudin', label: 'Cartes des Naudin' },
  { id: 'photos', label: 'Photothèque' },
  { id: 'documents', label: 'Documents' },
  { id: 'sources', label: 'Sources' },
  { id: 'methode', label: 'Méthode et limites' },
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
  const heading = section === 'charte-gauzelin' ? 'Charte de Gauzelin' : SECTIONS.find((s) => s.id === section)?.label ?? 'Archives et méthode';
  useEffect(() => { document.title = `${heading} — ChronoSentinel`; }, [heading]);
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
            <h1>Archives et sources historiques</h1>
            <p className="page-lede">
              Retrouvez les cartes anciennes, les documents d’archives, la bibliographie et les indications sur leur fiabilité.
              Certains documents sont identifiés mais restent à consulter.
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
            {current === 'naudin' && <NaudinCollection corpus={data.corpus} />}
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
      <h2 id="h-phototheque">Photothèque historique</h2>
      <p className="read">Photographies et cartes postales d’époque ou récentes. Les légendes distinguent les dates connues des estimations. Cette collection ne contient pas de restitution générée par IA.</p>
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

/** Les reproductions autorisées ajoutées au corpus bénéficient de la visionneuse existante. */
function NaudinCollection({ corpus }: { corpus: Corpus }) {
  const docs = corpus.documents.filter(d => d.id.startsWith('doc-naudin-') && d.status === 'publie');
  const images = corpus.media.filter(m => m.status === 'publie' && m.kind === 'carte' && !m.aiGenerated
    && m.url.startsWith('/media/') && docs.some(d => d.sourceIds.some(id => m.sourceIds.includes(id))));
  const [view, setView] = useState<number | null>(null);
  return <section aria-labelledby="naudin-title">
    <h2 id="naudin-title">Champigneulles au temps des Naudin</h2>
    <p className="read">Entre 1728 et 1739, les levés de l’atelier des Naudin ont documenté la Lorraine. Trois extraits nous permettent d’observer le bourg, les vallées et les chemins avant les grandes transformations industrielles.</p>
    <p className="read">Ces cartes se lisent comme des documents anciens, sans superposition exacte sur le plan actuel.</p>
    <ul className="ledger">
      {docs.map(d => {
        const image = images.find(m => m.sourceIds.some(id => d.sourceIds.includes(id)));
        const source = corpus.sources.find(s => d.sourceIds.includes(s.id));
        return <li key={d.id}>
          <div className="ledger-row">
            <span className="ledger-date">1728–1739<small> · campagne de levés</small></span>
            <div className="ledger-main">
              <h3 className="ledger-name">{d.title}</h3>
              <span className="ledger-meta">{d.holder} · {d.reference}</span>
              {source?.access && <p className="read">{source.access.replace(/^.*?date individuelle non établie\. /, '')}</p>}
              {image && <Figure m={image} corpus={corpus} onOpen={() => setView(images.indexOf(image))} sizes="(min-width: 700px) 600px, 100vw" />}
              {d.url && <a className="btn btn-quiet" href={d.url} target="_blank" rel="noreferrer">Ouvrir la carte originale <Icon name="external" size={14} /></a>}
            </div>
          </div>
        </li>;
      })}
    </ul>
    {!docs.length && <p className="empty-note">Collection momentanément indisponible.</p>}
    {images.length < docs.length && <p className="read">Les cartes non affichées ici restent consultables auprès de leur institution de conservation.</p>}
    <p><a className="btn btn-quiet" {...linkProps(paths.map({ fond: 'plan-ign' }))}>Voir Champigneulles aujourd’hui</a></p>
    {view !== null && <Viewer images={images} index={view} corpus={corpus} onChange={setView} onClose={() => setView(null)} />}
  </section>;
}

function Maps({ corpus }: { corpus: Corpus }) {
  const sorted = [...corpus.mapLayers].sort((a, b) => (a.yearStart ?? 9999) - (b.yearStart ?? 9999));
  const [info, setInfo] = useState<string | null>(null);
  return (
    <>
      <h2 className="sr-only">Cartes anciennes</h2>
      <p className="read">
        Cartes disponibles sur la commune, avec leur date, leur source, leur licence et leur précision.
        Leur couverture a été vérifiée sur Champigneulles.
      </p>
      {corpus.documents.some(d => d.id.startsWith('doc-naudin-')) && <section className="ledger-group">
        <h3 className="ledger-title">Les cartes des Naudin</h3>
        <p className="read">Trois extraits du XVIIIe siècle : le bourg, les vallées et les chemins.</p>
        <a className="btn" {...linkProps(paths.archives('naudin'))}>Explorer la collection Naudin</a>
      </section>}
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
                      {l.group === 'historique' && l.kind === 'raster' && corpus.mapLayers.some(layer => layer.id === 'ortho-ign') && <a className="btn btn-quiet" {...linkProps(paths.map({ comparer: `${l.id},ortho-ign` }))}>Comparer avec aujourd’hui</a>}
                    </span>
                  </div>
                  {info === l.id && <LayerMeta l={l} />}
                </li>
              ))}
            </ul>
          </section>
        );
      })}
      {corpus.documents.some(d => d.kind === 'plan') && (
        <section className="ledger-group" aria-labelledby="g-plans">
          <h3 id="g-plans" className="ledger-title">Plans originaux et cadastre ancien</h3>
          <p className="read">Des plans conservés dans les archives permettent de retrouver les anciens chemins, les parcelles et les bâtiments. Leur emplacement sur la carte actuelle reste à établir.</p>
          <ul className="ledger">
            {corpus.documents.filter(d => d.kind === 'plan').map(d => (
              <li key={d.id}>
                <div className="ledger-row">
                  <span className="ledger-date">{d.date?.label ?? 'Date non précisée'}</span>
                  <span className="ledger-main">
                    <span className="ledger-name">{d.title}</span>
                    <span className="ledger-meta">{[d.holder, d.reference].filter(Boolean).join(' · ')}</span>
                    <span className="ledger-meta">{d.rights}</span>
                    <span className="ledger-places">
                      {d.sourceIds.map(id => corpus.sources.find(source => source.id === id)).map(source => source?.url && (
                        <a key={source.id} className="ledger-meta" href={source.url} target="_blank" rel="noreferrer">{source.id === 'src-ad54-cadastre-inventaire' ? 'Inventaire officiel (PDF)' : source.id === 'src-a05' ? 'Catalogue des manuscrits' : source.id === 'src-france-cadastre' ? 'France Cadastre' : source.id.startsWith('src-naudin-') ? 'Consulter la carte originale' : source.title}</a>
                      ))}
                    </span>
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
      <section className="ledger-group" aria-labelledby="g-ext">
        <h3 id="g-ext" className="ledger-title">Autres collections à découvrir</h3>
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
      <details className="ledger-group disclosure">
        <summary>À propos de la précision des cartes</summary>
        <ul className="plain-list">
          <li>Aucune orthophotographie IGN pour 1980–1995, 2000, 2006, 2021 et 2024 sur Champigneulles dans le musée.</li>
          <li>Les relevés du relief de la Fourasse ne couvrent pas le vallon de Bellefontaine.</li>
          <li>Les cartes de Cassini et d’état-major peuvent être décalées par rapport aux cartes actuelles.</li>
          <li>Le cadastre napoléonien reste à situer précisément sur la carte actuelle.</li>
        </ul>
      </details>
    </>
  );
}

const AVAIL: Record<string, string> = { en_ligne: 'En ligne', consulte: 'Consulté', a_obtenir: 'À obtenir', inaccessible: 'Inaccessible' };

function Documents({ corpus }: { corpus: Corpus }) {
  const docs = [...corpus.documents].sort((a, b) => (a.date?.start ?? 9999) - (b.date?.start ?? 9999));
  return (
    <section aria-labelledby="h-docs">
      <h2 id="h-docs" className="sr-only">Documents</h2>
      <p className="read">Pièces d’archives, plans et rapports. La mention « À obtenir » indique un document repéré, mais pas encore consulté.</p>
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
                
                {s.superseded && <strong className="warn">Remise en question par des recherches ultérieures.</strong>}
              </span>
              <span className="ledger-kind">{SOURCE_KINDS[s.kind] ?? s.kind}</span>
            </div>
            {s.access && <details className="disclosure"><summary>Notice de la source</summary><p className="ledger-meta">{s.access}</p></details>}
          </li>
        ))}
      </ol>
    </section>
  );
}

function Method({ corpus }: { corpus: Corpus }) {
  const letters = [
    ['A', 'atteste', 'Attesté', 'Un document ou un vestige permet de l’établir.'],
    ['B', 'plausible', 'Plausible', 'Plusieurs indices vont dans le même sens.'],
    ['C', 'hypothetique', 'Hypothèse', 'Une explication possible, qui reste à vérifier.'],
    ['D', 'hypothetique', 'Indice faible', 'Un indice existe, mais il est encore insuffisant.'],
    ['E', 'inconnu', 'Inconnu', 'Les recherches ne permettent pas encore de répondre.'],
    ['X', 'rejete', 'Rejeté', 'Les recherches ont montré que cette affirmation ne peut pas être retenue.'],
  ] as const;
  const rejected = corpus.events.filter((e) => e.kind === 'jalon_rejete');
  return (
    <div className="method-page">
      <section aria-labelledby="h-project">
        <h2 id="h-project">Notre démarche et nos limites</h2>
        <div className="read prose">
          <p>ChronoSentinel est un projet patrimonial indépendant et amateur, né d’une passion pour l’histoire de Champigneulles. Il a une vocation pédagogique et ne constitue ni une publication scientifique validée ni un inventaire archéologique officiel.</p>
          <p>Nous cherchons à croiser les archives, les cartes, les publications historiques et archéologiques ainsi que les photographies disponibles. Malgré le soin apporté à ces recherches, des erreurs, omissions ou approximations peuvent subsister. Les recherches évoluent et certaines questions restent sans réponse.</p>
          <p>Les <a {...linkProps(paths.archives('sources'))}>sources</a> permettent de retrouver les références utilisées et de poursuivre les recherches.</p>
        </div>
      </section>
      <section aria-labelledby="h-levels">
        <h2 id="h-levels">Niveaux de preuve</h2>
        <p className="read">Comment savons-nous ce qui s’est passé ? Les archives, les vestiges et les recherches permettent de distinguer les faits établis de ce qui reste à découvrir.</p>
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
            Les images de reconstitution nous aident à imaginer le passé. Elles sont réalisées avec l’IA à partir des recherches historiques. Les bâtiments, les personnages et les paysages proposés restent une interprétation, pas des photographies d’époque.
          </p>
          <p>De nombreuses illustrations du musée sont générées par IA. La mention « Restitution historique · Générée par IA » les distingue des photographies, cartes et archives authentiques. Leur réalisme visuel ne constitue pas une preuve archéologique. Les dossiers présentent les hypothèses lorsqu’elles sont documentées.</p>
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
      <section aria-labelledby="h-contribute">
        <h2 id="h-contribute">Signaler une erreur ou contribuer</h2>
        <div className="read prose">
          <p>Vous connaissez un lieu, disposez d’une référence ou avez repéré une erreur ? Vos observations sont les bienvenues. Indiquez la page concernée, la correction proposée et, si possible, la source.</p>
          <p>Les signalements sur GitHub sont publics et nécessitent un compte. N’y publiez pas de données personnelles, de documents privés ou de localisations archéologiques sensibles.</p>
          <p><a className="btn" href="https://github.com/neosoda/ChronoSentinel/issues/new">Signaler une erreur ou contribuer sur GitHub</a></p>
          <p>Pour une contribution privée, utilisez les <a href="https://techsentinel.fr/mentions-legales">coordonnées de l’éditeur</a>.</p>
        </div>
      </section>
      {rejected.length > 0 && (
        <section aria-labelledby="h-rej">
          <h2 id="h-rej">Dates écartées</h2>
          <p className="read">Les dates écartées après examen des sources sont conservées et barrées pour expliquer pourquoi elles ne sont plus retenues.</p>
          <ul className="plain-list">
            {rejected.map((e) => <li key={e.id}><s>{e.date.label}</s> — {eventTitle(e)}</li>)}
          </ul>
        </section>
      )}
    </div>
  );
}
