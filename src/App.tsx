import { lazy, Suspense, useEffect, useRef } from 'react';
import { decodePathSegments, linkProps, paths, useLocation } from './app/router';
import { ArchivesPage } from './pages/ArchivesPage';
import { HomePage } from './pages/HomePage';
import { PeriodPage, PeriodsPage } from './pages/PeriodsPage';
import { PlacePage } from './pages/PlacePage';
import { PlacesPage } from './pages/PlacesPage';
import { Shell } from './ui/Shell';

export { linkProps, navigate } from './app/router';

const AdminApp = lazy(() => import('./admin/AdminApp'));
// MapLibre (≈ 230 ko compressés) n'est chargé que pour la carte.
const MapPage = lazy(() => import('./pages/map/MapPage').then((m) => ({ default: m.MapPage })));

/** Paramètres de la carte : leur présence sur « / » signale un ancien lien partagé. */
const MAP_PARAMS = ['lieu', 'fond', 'couches', 'periode', 'annee', 'de', 'a'];

function resolve(path: string, search: string): string {
  // Compatibilité : les anciens liens « /?lieu=… » et « /atlas » ouvrent la carte au même état.
  if (path === '/' && MAP_PARAMS.some((k) => new URLSearchParams(search).has(k))) {
    window.history.replaceState(null, '', `/explorer${search}`);
    return '/explorer';
  }
  if (path.startsWith('/atlas')) {
    window.history.replaceState(null, '', `/explorer${search}`);
    return '/explorer';
  }
  if (path.startsWith('/cartes')) {
    window.history.replaceState(null, '', '/archives/cartes');
    return '/archives/cartes';
  }
  return path.replace(/\/+$/, '') || '/';
}

function NotFoundPage() {
  useEffect(() => { document.title = 'Page introuvable — ChronoSentinel'; }, []);
  return (
    <Shell section={null} corpus={null}>
      <div className="state-empty wrap">
        <h1>Cette page n’existe pas</h1>
        <p><a className="btn" {...linkProps(paths.home)}>Retour à l’accueil</a></p>
      </div>
    </Shell>
  );
}

export function App() {
  const loc = useLocation();
  const path = resolve(loc.path, loc.search);
  const seg = decodePathSegments(path);

  // Après un changement de page, le lien activé a disparu : replacer le focus au début du
  // contenu pour le clavier et les lecteurs d'écran (sans le voler à un élément déjà actif).
  const shown = useRef(loc.path);
  useEffect(() => {
    if (shown.current === loc.path) return;
    shown.current = loc.path;
    if (document.activeElement && document.activeElement !== document.body) return;
    document.getElementById('contenu')?.focus({ preventScroll: true });
  }, [loc.path]);

  if (!seg) {
    return (
      <div className="state-error wrap" role="alert">
        <h1>Adresse invalide</h1>
        <p>Ce lien est incorrect ou incomplet.</p>
        <p><a className="btn" href="/">Retour à l’accueil</a></p>
      </div>
    );
  }

  if (seg[0] === 'admin') {
    return (
      <Suspense fallback={<p className="state-loading">Chargement de l’administration…</p>}>
        <AdminApp />
      </Suspense>
    );
  }
  if (seg[0] === 'explorer') {
    return (
      <Suspense fallback={<div className="theme-dark map-loading"><p className="state-loading" role="status"><span className="spinner" aria-hidden="true" />Chargement de la carte…</p></div>}>
        <MapPage />
      </Suspense>
    );
  }
  if (seg[0] === 'epoques') return seg[1] ? <PeriodPage id={seg[1]} /> : <PeriodsPage />;
  if (seg[0] === 'lieux') return seg[1] ? <PlacePage id={seg[1]} /> : <PlacesPage />;
  if (seg[0] === 'archives') return <ArchivesPage section={seg[1] ?? null} />;
  return path === '/' ? <HomePage /> : <NotFoundPage />;
}
