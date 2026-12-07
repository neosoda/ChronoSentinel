import { useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import Photo, { CertitudeBadge, SourceChips } from '../../components/Photo';
import MapViewport from '../map/MapViewport';
import ComparePanel from '../compare/ComparePanel';
import Scene3DPlaceholder from '../scene3d/Scene3DPlaceholder';
import { useContent, useClaimsMap, useSourcesMap } from '../../data/store';

/** Fiche d'un lieu historique : ancrage contemporain, preuves, comparaison, reconstitutions. */
export default function PlacePage() {
  const { placeId = '' } = useParams();
  const { places, comparisons, gallery } = useContent();
  const claims = useClaimsMap();
  const sources = useSourcesMap();

  const place = useMemo(() => places.find((p) => p.id === placeId), [places, placeId]);
  const comparison = useMemo(() => comparisons.find((c) => c.placeId === placeId), [comparisons, placeId]);
  const items = useMemo(() => gallery.filter((g) => place?.galerieIds.includes(g.id)), [gallery, place]);
  const visit = place?.visitIds[0];

  if (!place) {
    return (
      <main className="state-page">
        <p className="eyebrow">Lieu inconnu</p>
        <h1>Ce lieu n'existe pas dans le musée.</h1>
        <p>
          <Link to="/atlas">Retour à l'atlas →</Link>
        </p>
      </main>
    );
  }

  const camera = {
    center: place.cadrageCarte?.center ?? ([6.1445, 48.721] as [number, number]),
    zoom: place.cadrageCarte?.zoom ?? 13.6,
    bearing: 0,
    pitch: 0,
  };
  const markers = place.reperes.map((r) => ({
    id: r.id,
    position: r.coords,
    kind: r.kind,
    label: place.titre,
    status: `${r.label} — ${r.statut}`,
  }));
  const zones = (place.zones ?? []).map((z) => ({ id: z.id, polygon: z.polygon, kind: z.kind, label: z.label }));
  const cover = items.find((g) => g.statut === 'concept') ?? items[0];

  return (
    <>
      <section className="place-hero" aria-labelledby="titre-lieu">
        {cover && <Photo src={cover.file} alt={cover.alt} crop={cover.crop} statut={cover.statut} legende={cover.legende} />}
        <div className="place-hero-copy">
          <p className="eyebrow">{place.statut === 'visite' ? 'Visite disponible' : 'Dossier de recherche'}</p>
          <h1 id="titre-lieu">{place.titre}</h1>
          <p className="hero-sign">{place.sousTitre}</p>
          <div className="actions">
            {visit && (
              <Link className="primary" to={`/visite/${visit}`}>
                Entrer dans la visite <span aria-hidden="true">→</span>
              </Link>
            )}
            <Link className="secondary" to="/atlas">Retour à l'atlas</Link>
            <Link className="secondary" to="/archives">Archives et sources</Link>
          </div>
        </div>
      </section>

      <section className="place-section" aria-labelledby="ancrage">
        <p className="eyebrow">Du présent vers le passé</p>
        <h2 id="ancrage">Où se trouve ce lieu aujourd'hui ?</h2>
        <div className="two-col">
          <div className="mini-map">
            <MapViewport
              camera={camera}
              markers={markers}
              zones={zones}
              ariaLabel={`Carte contemporaine du secteur de ${place.titre}`}
            />
          </div>
          <div style={{ display: 'grid', gap: 14, alignContent: 'start' }}>
            <p>{place.locationStatus}</p>
            <p className="fine">
              Le repère moderne (maison forestière de Bellefontaine, OSM way 116579139) oriente le visiteur ; il ne
              localise ni le village médiéval ni sa chapelle. Consultez le secteur sur{' '}
              <a href={`https://cartes.gouv.fr/explorer-les-cartes/?c=${camera.center[0]}%2C${camera.center[1]}&z=16`} target="_blank" rel="noopener">
                cartes.gouv.fr ↗
              </a>{' '}
              ou la{' '}
              <a href="https://visionneuse-lidarhd.ign.fr/" target="_blank" rel="noopener">visionneuse LiDAR IGN ↗</a>.
            </p>
            <p className="fine">
              Aucune photographie contemporaine datée et appariable n'a encore été acquise pour ce secteur : la
              comparaison ci-dessous reste documentaire.
            </p>
          </div>
        </div>
      </section>

      <section className="place-section" aria-labelledby="contexte">
        <p className="eyebrow">Contexte historique</p>
        <h2 id="contexte">Ce que l'on sait, ce que l'on suppose, ce qui manque</h2>
        <p style={{ maxWidth: 860 }}>{place.description}</p>
        <div className="claim-list">
          {place.claimIds.map((id) => {
            const c = claims.get(id);
            if (!c) return null;
            return (
              <article key={id}>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                  <CertitudeBadge level={c.confidence} />
                  <span className="fine">[{id}]</span>
                </div>
                <p>{c.statement}</p>
                <p className="fine">Limites : {c.limits}</p>
                <SourceChips ids={c.sourceIds} sources={sources} />
              </article>
            );
          })}
        </div>
      </section>

      {comparison && <div id="comparaison"><ComparePanel comparison={comparison} /></div>}

      {items.length > 0 && (
        <section className="place-section" aria-labelledby="reconstitutions">
          <p className="eyebrow">Galerie</p>
          <h2 id="reconstitutions">Reconstitutions et illustrations</h2>
          <p className="subtle" style={{ maxWidth: 720 }}>
            Toutes les images générées par IA sont des concepts ou des hypothèses de restitution, non validés et
            non géoréférencés. Elles ne constituent jamais des preuves.
          </p>
          <div className="gallery-grid">
            {items.map((g) => (
              <div className="gallery-item" key={g.id}>
                <Photo src={g.file} alt={g.alt} crop={g.crop} statut={g.statut} legende={g.titre} />
                <h3>{g.titre}</h3>
                <p className="legende">{g.legende}</p>
                <p className="fine">{g.credit}</p>
              </div>
            ))}
          </div>
          <p><Link to="/galerie">Voir toute la galerie →</Link></p>
        </section>
      )}

      <section className="place-section" aria-labelledby="3d">
        <h2 id="3d">Et demain, la 3D ?</h2>
        <Scene3DPlaceholder
          sceneId={place.id}
          fallbackImage={cover?.file ?? '/media/sb-01-hameau.webp'}
          alt={cover?.alt ?? ''}
        />
      </section>
    </>
  );
}
