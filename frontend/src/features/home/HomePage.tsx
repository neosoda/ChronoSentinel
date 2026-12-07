import { Link, useNavigate } from 'react-router-dom';
import Photo from '../../components/Photo';
import TimelineBand from '../../components/TimelineBand';
import { useContent } from '../../data/store';

export default function HomePage() {
  const { places, visits } = useContent();
  const navigate = useNavigate();
  const visite = visits.find((v) => v.statut === 'disponible');
  const featured = places.filter((p) => p.statut !== 'portail');

  return (
    <>
      <section className="hero" aria-labelledby="titre-accueil">
        <Photo
          src="/media/sb-01-hameau.webp"
          alt="Illustration conceptuelle du hameau de Saint-Barthélemy dans le vallon boisé de Bellefontaine"
          crop={{ x: 0, y: 295, w: 1448, h: 680 }}
          statut="reconstitution-hypothétique"
          legende="Vue candidate · secteur attesté, implantation hypothétique"

        />
        <div className="hero-copy">
          <p className="eyebrow">Musée numérique · Meurthe-et-Moselle · Lorraine</p>
          <h1 id="titre-accueil">
            Champigneulles
            <br />
            <em>à travers les siècles.</em>
          </h1>
          <p className="hero-sign">Explorez les lieux. Traversez les siècles.</p>
          <p>
            De la Préhistoire à nos jours, redécouvrez les paysages, les lieux disparus et les histoires de
            Champigneulles : un documentaire historique interactif, du présent vers le passé.
          </p>
          <div className="actions">
            <Link className="primary" to="/atlas">
              Explorer Champigneulles <span aria-hidden="true">→</span>
            </Link>
            {visite && (
              <Link className="secondary" to={`/visite/${visite.id}`}>
                Premier voyage : {visite.titre} <span aria-hidden="true">↗</span>
              </Link>
            )}
          </div>
        </div>
        <div className="hero-meta">
          <strong>Saint-Barthélemy · vers 1350</strong>
          Illustration conceptuelle · reconstitution hypothétique · non géoréférencée
        </div>
      </section>

      <TimelineBand
        onSelect={(id) => navigate(`/atlas?periode=${id}`)}
      />

      <section className="section" style={{ gridTemplateColumns: '1.2fr 1fr', display: 'grid', gap: '5vw', alignItems: 'center' }} aria-labelledby="titre-voyage">
        <Photo
          src="/media/sb-04-vue-immersive.webp"
          alt="Chemin rural du hameau de Saint-Barthélemy, illustration hypothétique à hauteur humaine"
          statut="reconstitution-hypothétique"
          legende="Vue au sol · cadre de restitution vers 1350"
        />
        <article style={{ display: 'grid', gap: 18 }}>
          <p className="eyebrow">01 / Le premier voyage</p>
          <h2 id="titre-voyage">
            Un village disparu.
            <br />
            Une histoire à retrouver.
          </h2>
          <p>
            Au cœur du vallon de Bellefontaine, découvrez une évocation du hameau médiéval de Saint-Barthélemy,
            entre histoire documentée — l'église attestée vers 1130 — et hypothèses de restitution. 1350 est un
            cadre narratif, pas une date de relevé.
          </p>
          <div className="actions">
            {visite && (
              <Link className="primary" to={`/visite/${visite.id}`}>
                Entrer dans le village <span aria-hidden="true">→</span>
              </Link>
            )}
            <Link className="secondary" to="/lieu/saint-barthelemy">Lire la fiche du lieu</Link>
          </div>
        </article>
      </section>

      <section className="section" aria-labelledby="titre-lieux" style={{ paddingTop: 0 }}>
        <p className="eyebrow">L'atlas du musée</p>
        <h2 id="titre-lieux">Les lieux de mémoire</h2>
        <p className="subtle" style={{ maxWidth: 640 }}>
          Chaque lieu de Champigneulles a son dossier, ses preuves et ses incertitudes. Seule la visite de
          Saint-Barthélemy est disponible à ce stade ; les autres périodes se consultent comme dossiers de
          recherche, sans visite fictive.
        </p>
        <div className="card-grid">
          {featured.map((p) => (
            <Link key={p.id} className="card" to={`/lieu/${p.id}`}>
              <span className={`badge ${p.statut === 'visite' ? 'badge-statut-visite' : 'badge-statut-dossier'}`}>
                {p.statut === 'visite' ? 'Visite disponible' : 'Dossier de recherche'}
              </span>
              <h3>{p.titre}</h3>
              <span className="sous">{p.sousTitre}</span>
              <p>{p.description.slice(0, 180)}…</p>
            </Link>
          ))}
        </div>
      </section>

      <div className="method">
        <div className="section" style={{ gap: 16 }}>
          <p className="eyebrow">Notre démarche</p>
          <h2>Le passé n'est pas une fiction.</h2>
          <p style={{ maxWidth: 720 }}>
            Le présent est notre point d'ancrage : carte contemporaine, repères vérifiés, photographies datées.
            Les restitutions sont des propositions visuelles sourcées — jamais des preuves — et chaque fait est
            gradué de « attesté » à « inconnu ». Les sources, les droits et les limites accompagnent chaque image.
          </p>
          <Link to="/a-propos">Comprendre la méthode et les limites →</Link>
        </div>
      </div>
    </>
  );
}
