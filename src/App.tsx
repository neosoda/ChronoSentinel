import { lazy, Suspense, useEffect, useState } from 'react';
import { AtlasPage } from './atlas/AtlasPage';
import { MapCatalogue } from './atlas/MapCatalogue';

const AdminApp = lazy(() => import('./admin/AdminApp'));

export function navigate(path: string) {
  window.history.pushState(null, '', path);
  window.dispatchEvent(new PopStateEvent('popstate'));
}

export function App() {
  const [path, setPath] = useState(window.location.pathname);
  useEffect(() => {
    const on = () => setPath(window.location.pathname);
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
  return <AtlasPage />;
}
