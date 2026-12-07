import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Photo, { statutLabel } from '../../components/Photo';
import { useContent } from '../../data/store';

const STATUT_LABEL: Record<string, string> = {
  concept: 'Concept IA — non validé',
  hypothese: 'Hypothèse — non validée',
  'hypothese-non-validee': 'Hypothèse non validée',
  mesure: 'Donnée mesurée (MNT IGN)',
};

/** Galerie des reconstitutions photoréalistes et documents visuels du projet. */
export default function GalleryPage() {
  const { gallery, places } = useContent();
  const [placeId, setPlaceId] = useState<string>('tous');

  const items = useMemo(
    () => (placeId === 'tous' ? gallery : gallery.filter((g) => g.placeId === placeId)),
    [gallery, placeId],
  );

  return (
    <>
      <section className="section" aria-labelledby="titre-galerie" style={{ paddingBottom: 24 }}>
        <p className="eyebrow">Galerie</p>
        <h1 id="titre-galerie">Reconstitutions et documents visuels</h1>
        <p className="subtle" style={{ maxWidth: 760 }}>
          Les illustrations générées par IA sont des concepts artistiques : elles ne sont ni validées ni
          géoréférencées, et ne constituent jamais des preuves historiques. Leur revue humaine et la vérification
          des droits restent à faire avant toute publication définitive.
        </p>
        <div className="filter-chips" role="group" aria-label="Filtrer par lieu">
          <button type="button" aria-pressed={placeId === 'tous'} onClick={() => setPlaceId('tous')}>Tous</button>
          {places.filter((p) => p.galerieIds.length > 0).map((p) => (
            <button key={p.id} type="button" aria-pressed={placeId === p.id} onClick={() => setPlaceId(p.id)}>
              {p.titre}
            </button>
          ))}
        </div>
      </section>
      <section className="section" style={{ paddingTop: 0 }} aria-label="Œuvres de la galerie">
        <div className="gallery-grid">
          {items.map((g) => (
            <article className="gallery-item" key={g.id}>
              <Photo src={g.file} alt={g.alt} crop={g.crop} statut={g.statut} legende={statutLabel(g.statut)} />
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                <span className={`badge badge-${g.statut}`}>{STATUT_LABEL[g.statut] ?? g.statut}</span>
                <Link className="badge badge-statut-dossier" to={`/lieu/${g.placeId}`}>{places.find((p) => p.id === g.placeId)?.titre}</Link>
              </div>
              <h3>{g.titre}</h3>
              <p className="legende">{g.legende}</p>
              <p className="fine">{g.credit} · Source : <code>{g.sourceDoc}</code></p>
            </article>
          ))}
        </div>
      </section>
    </>
  );
}
