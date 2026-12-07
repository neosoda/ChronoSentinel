import { NavLink, Link } from 'react-router-dom';

export function BrandMark({ size = 42 }: { size?: number }) {
  return (
    <svg viewBox="0 0 60 60" width={size} height={size} aria-hidden="true">
      <circle cx="30" cy="30" r="24" />
      <circle cx="30" cy="30" r="18" strokeDasharray="1 4" />
      <path d="M30 2v8m0 40v8M2 30h8m40 0h8M19 39l11-25 11 25-11-7z" />
    </svg>
  );
}

export function Header() {
  return (
    <header className="site-header">
      <Link className="brand" to="/" aria-label="ChronoSentinel — accueil">
        <BrandMark />
        <span>
          ChronoSentinel
          <small>CHAMPIGNEULLES · LORRAINE</small>
        </span>
      </Link>
      <nav className="site-nav" aria-label="Navigation principale">
        <NavLink to="/" end>Accueil</NavLink>
        <NavLink to="/atlas">Atlas</NavLink>
        <NavLink to="/chronologie">Chronologie</NavLink>
        <NavLink to="/galerie">Galerie</NavLink>
        <NavLink to="/histoires">Histoires</NavLink>
        <NavLink to="/archives">Archives</NavLink>
        <NavLink to="/recherche">Recherche</NavLink>
      </nav>
      <span className="edition">
        MUSÉE NUMÉRIQUE <i>01</i>
      </span>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="site-footer">
      <span className="sig">Explorez les lieux. Traversez les siècles.</span>
      <nav aria-label="Pied de page">
        <Link to="/atlas">Atlas</Link>
        <Link to="/lieu/saint-barthelemy">Saint-Barthélemy, vers 1350</Link>
        <Link to="/archives">Sources et méthode</Link>
        <Link to="/a-propos">À propos</Link>
        <a href="https://github.com/neosoda/ChronoSentinel" target="_blank" rel="noopener">Dépôt du projet ↗</a>
      </nav>
      <span>
        ChronoSentinel — musée numérique de Champigneulles (Meurthe-et-Moselle), de la Préhistoire à nos jours.
        Aucune localisation archéologique fine n'est publiée. Repères cartographiques : corpus projet / OSM
        (© OpenStreetMap) · fond aérien © IGN · relief MNT LiDAR HD © IGN. Les illustrations générées par IA sont
        des reconstitutions hypothétiques, jamais des preuves.
      </span>
    </footer>
  );
}

export function SkipLink() {
  return (
    <a className="skip" href="#main">
      Aller au contenu
    </a>
  );
}
