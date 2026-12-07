import { useEffect } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import { ContentProvider } from './data/store';
import { Header, Footer, SkipLink } from './components/Chrome';
import HomePage from './features/home/HomePage';
import AtlasPage from './features/atlas/AtlasPage';
import TimelinePage from './features/timeline/TimelinePage';
import PlacePage from './features/place/PlacePage';
import VisitPage from './features/visit/VisitPage';
import GalleryPage from './features/gallery/GalleryPage';
import StoriesPage from './features/stories/StoriesPage';
import ArchivesPage from './features/archives/ArchivesPage';
import SearchPage from './features/search/SearchPage';
import AboutPage from './features/about/AboutPage';

function ScrollManager() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) {
      const el = document.querySelector(hash);
      if (el) {
        el.scrollIntoView();
        return;
      }
    }
    window.scrollTo(0, 0);
  }, [pathname, hash]);
  return null;
}

function NotFound() {
  return (
    <main className="state-page">
      <p className="eyebrow">404</p>
      <h1>Cette page n'existe pas dans le musée.</h1>
      <p><a href="/atlas">Retour à l'atlas →</a></p>
    </main>
  );
}

export default function App() {
  return (
    <ContentProvider>
      <SkipLink />
      <Header />
      <ScrollManager />
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/atlas" element={<AtlasPage />} />
        <Route path="/chronologie" element={<TimelinePage />} />
        <Route path="/lieu/:placeId" element={<PlacePage />} />
        <Route path="/visite/:visitId" element={<VisitPage />} />
        <Route path="/visite/:visitId/:sceneId" element={<VisitPage />} />
        <Route path="/galerie" element={<GalleryPage />} />
        <Route path="/histoires" element={<StoriesPage />} />
        <Route path="/archives" element={<ArchivesPage />} />
        <Route path="/recherche" element={<SearchPage />} />
        <Route path="/a-propos" element={<AboutPage />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
      <Footer />
    </ContentProvider>
  );
}
