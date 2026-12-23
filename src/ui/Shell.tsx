import { useEffect, useState, type ReactNode } from 'react';
import type { Corpus } from '../../shared/schema';
import { linkProps, paths } from '../app/router';
import { Icon, type IconName } from './Icon';
import { SearchDialog } from './SearchDialog';

export type Section = 'home' | 'map' | 'periods' | 'places' | 'archives';

const NAV: { id: Section; label: string; short: string; href: string; icon: IconName }[] = [
  { id: 'map', label: 'La carte', short: 'Carte', href: paths.map(), icon: 'map' },
  { id: 'periods', label: 'Les époques', short: 'Époques', href: paths.periods, icon: 'clock' },
  { id: 'places', label: 'Les lieux', short: 'Lieux', href: paths.places, icon: 'places' },
  { id: 'archives', label: 'Archives et méthode', short: 'Archives', href: paths.archives(), icon: 'archive' },
];

/**
 * Cadre commun : en-tête (marque, quatre perspectives, recherche), barre
 * d'onglets au pouce sur mobile, pied de page éditorial.
 */
export function Shell({ section, corpus, tone = 'light', overlay = false, footer = true, children }: {
  section: Section | null; corpus: Corpus | null; tone?: 'light' | 'dark'; overlay?: boolean; footer?: boolean; children: ReactNode;
}) {
  const [search, setSearch] = useState(false);
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      const typing = t.closest('input, textarea, select, [contenteditable]');
      if ((e.key === '/' && !typing) || (e.key.toLowerCase() === 'k' && (e.ctrlKey || e.metaKey))) {
        e.preventDefault();
        setSearch(true);
      }
    };
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  }, []);

  return (
    <div className={`shell theme-${tone} section-${section ?? 'none'}`}>
      <a className="skip-link" href="#contenu">Aller au contenu</a>
      <header className={`site-header ${overlay ? 'is-overlay' : ''}`}>
        <a className="brand" {...linkProps(paths.home)}>
          <svg className="brand-mark" viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="13" /><path d="M16 8v8l5 3" /></svg>
          <span className="brand-name">ChronoSentinel</span>
          <span className="brand-place">Champigneulles</span>
          <span className="sr-only">, retour à l’accueil</span>
        </a>
        <nav className="site-nav" aria-label="Navigation principale">
          {NAV.map((n) => (
            <a key={n.id} {...linkProps(n.href)} aria-current={section === n.id ? 'page' : undefined}>{n.label}</a>
          ))}
        </nav>
        <button className="search-trigger" onClick={() => setSearch(true)} aria-label="Rechercher" aria-haspopup="dialog" aria-keyshortcuts="/ Control+K">
          <Icon name="search" size={18} />
          <span className="search-trigger-label">Rechercher</span>
          <kbd aria-hidden="true">/</kbd>
        </button>
      </header>

      <div id="contenu" className="page" tabIndex={-1}>{children}</div>

      {footer && corpus && (
        <footer className="site-footer theme-dark">
          <div className="wrap footer-grid">
            <div>
              <p className="footer-brand">ChronoSentinel</p>
              <p className="footer-sign">Explorez les lieux. Traversez les siècles.</p>
            </div>
            <p className="footer-note">
              Projet patrimonial indépendant et amateur consacré à Champigneulles. Malgré le soin apporté aux recherches, des erreurs peuvent subsister. Les restitutions générées par IA ne sont pas des documents d’époque.
            </p>
            <ul className="footer-links">
              <li><a {...linkProps(paths.archives('methode'))}>Notre démarche et nos limites</a></li>
              <li><a href="https://github.com/neosoda/ChronoSentinel/issues/new">Signaler une erreur ou contribuer</a></li>
              <li><a {...linkProps(paths.archives('sources'))}>Sources</a></li>
              <li><a {...linkProps(paths.archives('cartes'))}>Cartes anciennes</a></li>
              <li><a href="https://techsentinel.fr/mentions-legales">Coordonnées légales de l’éditeur</a></li>
            </ul>
            <p className="footer-credits">Fonds cartographiques : IGN Géoplateforme, OpenStreetMap, OpenHistoricalMap. Photographies : Wikimedia Commons, crédits sur chaque image.</p>
          </div>
        </footer>
      )}

      <nav className="tabbar theme-dark" aria-label="Navigation principale (mobile)">
        <a {...linkProps(paths.home)} aria-current={section === 'home' ? 'page' : undefined}><Icon name="home" /><span>Accueil</span></a>
        {NAV.map((n) => (
          <a key={n.id} {...linkProps(n.href)} aria-current={section === n.id ? 'page' : undefined}><Icon name={n.icon} /><span>{n.short}</span></a>
        ))}
      </nav>

      <SearchDialog corpus={corpus} open={search} onClose={() => setSearch(false)} />
    </div>
  );
}

export function Loading({ label = 'Chargement du musée…' }: { label?: string }) {
  return <p className="state-loading" role="status"><span className="spinner" aria-hidden="true" />{label}</p>;
}

export function Failure({ error }: { error: string }) {
  if (!error) return null;
  return (
    <div className="state-error wrap" role="alert">
      <h1>Le musée n’a pas pu être chargé</h1>
      <p>Vérifiez votre connexion ou réessayez dans quelques instants.</p>
      <button className="btn" onClick={() => window.location.reload()}>Réessayer</button>
    </div>
  );
}
