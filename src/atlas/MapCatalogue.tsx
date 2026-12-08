import type { MapLayer } from '../../shared/schema';
import { navigate } from '../App';
import { Header } from './Header';
import { LayerMeta } from './LayerPanel';
import { useAtlasData } from './useAtlasData';

const EXTERNAL = [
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

function openOnAtlas(l: MapLayer) {
  const q = new URLSearchParams();
  if (l.basemap) q.set('fond', l.id);
  else q.set('couches', `${l.id}:${Math.round(l.defaultOpacity * 100)}`);
  navigate(`/?${q}`);
}

export function MapCatalogue() {
  const { data, error } = useAtlasData();
  const layers = data?.corpus.mapLayers ?? [];
  const sorted = [...layers].sort((a, b) => (a.yearStart ?? 9999) - (b.yearStart ?? 9999));
  return (
    <div className="page">
      <Header corpus={data?.corpus ?? null} onSelect={(id) => navigate(`/?lieu=${encodeURIComponent(id)}`)} />
      <main className="catalogue">
        <h1>ChronoMap — cartes anciennes de Champigneulles</h1>
        <p className="lead">
          Catalogue des cartes et couches réellement disponibles sur la commune, avec leur date, leur source, leur licence et leur
          précision. Chaque couche a été testée sur Champigneulles ; aucune tuile n’est copiée ni téléchargée en masse.
        </p>
        {error && <p role="alert">Erreur : {error}</p>}
        {Object.keys(GROUP_TITLES).map((g) => {
          const list = sorted.filter((l) => l.group === g);
          if (!list.length) return null;
          return (
            <section key={g}>
              <h2>{GROUP_TITLES[g]}</h2>
              <div className="cards">
                {list.map((l) => (
                  <article key={l.id} className="card">
                    <h3>{l.title}</h3>
                    <p className="kicker">{l.dateLabel || 'Date non précisée'}</p>
                    <LayerMeta l={l} />
                    {l.kind !== 'raster-dem' && (
                      <button className="primary" onClick={() => openOnAtlas(l)}>Ouvrir sur l’atlas</button>
                    )}
                  </article>
                ))}
              </div>
            </section>
          );
        })}
        <section>
          <h2>Autres catalogues et fonds à exploiter</h2>
          <div className="cards">
            {EXTERNAL.map((e) => (
              <article key={e.title} className="card">
                <h3><a href={e.href} target="_blank" rel="noreferrer">{e.title} ↗</a></h3>
                <p className="kicker">{e.status}</p>
                <p>{e.note}</p>
              </article>
            ))}
          </div>
        </section>
        <section>
          <h2>Limites connues</h2>
          <ul>
            <li>Aucune orthophotographie IGN pour 1980–1995, 2000, 2006, 2021 et 2024 sur Champigneulles (tuiles vides au test).</li>
            <li>Le MNT LiDAR de la Fourasse disponible dans le dépôt ne couvre pas Bellefontaine : il n’est jamais utilisé pour représenter Saint-Barthélemy.</li>
            <li>Les cartes de Cassini et d’état-major sont géoréférencées de façon indicative : les décalages sont signalés dans les métadonnées.</li>
            <li>Le cadastre napoléonien n’est pas encore géoréférencé ; ses feuilles et leurs dates restent à établir aux Archives.</li>
          </ul>
        </section>
      </main>
    </div>
  );
}
