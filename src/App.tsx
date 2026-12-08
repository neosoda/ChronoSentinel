import { lazy, Suspense, useEffect, useState } from 'react';
import { AtlasPage } from './atlas/AtlasPage';
import { HomePage } from './atlas/HomePage';
import { MapCatalogue } from './atlas/MapCatalogue';

const AdminApp = lazy(() => import('./admin/AdminApp'));

/** Paramètres d'URL de l'atlas : leur présence sur « / » signale un ancien lien partagé. */
const ATLAS_PARAMS = ['lieu', 'fond', 'couches', 'periode', 'annee', 'de', 'a'];

export function navigate(path: string) {
  window.history.pushState(null, '', path);
  window.dispatchEvent(new PopStateEvent('popstate'));
  window.scrollTo?.(0, 0);
}

/** Lien interne sans rechargement (clic molette et Ctrl+clic conservés). */
export function linkProps(path: string) {
  return {
    href: path,
    onClick: (e: React.MouseEvent) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      navigate(path);
    },
  };
}

function currentPath() {
  const { pathname, search } = window.location;
  // Compatibilité : les anciens liens « /?lieu=… » ouvrent l'explorateur au même état.
  if (pathname === '/' && ATLAS_PARAMS.some((k) => new URLSearchParams(search).has(k))) {
    window.history.replaceState(null, '', `/explorer${search}`);
    return '/explorer';
  }
  return pathname;
}

export function App() {
  const [path, setPath] = useState(currentPath);
  useEffect(() => {
    const on = () => setPath(currentPath());
    window.addEventListener('popstate', on);
    return () => window.removeEventListener('popstate', on);
  }, []);
  if (path.startsWith('/admin')) {
    return (
      <Suspense fallback={<p className="loading">Chargement de l’administration…</p>}>
        <AdminApp />
      </Suspense>
    );
  }
  if (path.startsWith('/cartes')) return <MapCatalogue />;
  if (path.startsWith('/explorer') || path.startsWith('/atlas')) return <AtlasPage />;
  return <HomePage />;
}
