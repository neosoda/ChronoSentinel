import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Photo from '../../components/Photo';
import { SourceChips, CertitudeBadge } from '../../components/Photo';
import { useContent, useSourcesMap, useClaimsMap } from '../../data/store';
import type { Comparison } from '../../types/content';
import { resolveComparisonMode } from './mode';
import MapViewport from '../map/MapViewport';

interface Props {
  comparison: Comparison;
}

type Vue = 'epoque' | 'aujourdhui' | 'cote-a-cote';

/**
 * Comparateur passé/présent V1 (docs/ARCHITECTURE.md).
 * Mode 'documentary' tant qu'aucun appariement n'est validé : côte à côte
 * explicite, jamais de curseur trompeur. Le curseur 'aligned' n'est rendu que
 * si les données le justifient (resolveComparisonMode).
 */
export default function ComparePanel({ comparison }: Props) {
  const { scenes, places } = useContent();
  const sources = useSourcesMap();
  const claims = useClaimsMap();
  const [vue, setVue] = useState<Vue>('cote-a-cote');
  const [curseur, setCurseur] = useState(50);

  const mode = useMemo(() => resolveComparisonMode(comparison), [comparison]);
  const scene = useMemo(() => scenes.find((s) => s.id === comparison.sceneId), [scenes, comparison.sceneId]);
  const place = useMemo(() => places.find((p) => p.id === comparison.placeId), [places, comparison.placeId]);

  const camera = useMemo(
    () => ({
      center: place?.cadrageCarte?.center ?? ([6.1445, 48.721] as [number, number]),
      zoom: place?.cadrageCarte?.zoom ?? 13.6,
      bearing: 0,
      pitch: 0,
    }),
    [place],
  );

  if (!scene || !place) return null;

  const markers = place.reperes.map((r) => ({
    id: r.id,
    position: r.coords,
    kind: r.kind,
    label: r.label.split(' (')[0],
    status: r.statut,
  }));
  const zones = place.zones?.map((z) => ({ id: z.id, polygon: z.polygon, kind: z.kind, label: z.label })) ?? [];

  return (
    <section aria-labelledby="compare-titre" className="place-section">
      <p className="eyebrow">Passé / présent</p>
      <h2 id="compare-titre">{comparison.titre}</h2>
      <p>{comparison.explication}</p>

      <div className="compare-modes" role="group" aria-label="Mode d'affichage de la comparaison">
        <button type="button" aria-pressed={vue === 'epoque'} onClick={() => setVue('epoque')}>Époque (vers 1350)</button>
        <button type="button" aria-pressed={vue === 'aujourdhui'} onClick={() => setVue('aujourdhui')}>Aujourd'hui</button>
        <button type="button" aria-pressed={vue === 'cote-a-cote'} onClick={() => setVue('cote-a-cote')}>Côte à côte</button>
      </div>

      {mode === 'aligned' && vue === 'epoque' ? (
        <div className="slider-compare">
          <Photo src={scene.image} alt={scene.alt} legende={scene.legende} statut={scene.statut} />
          <label className="sr" htmlFor="cmp-curseur">Curseur de comparaison avant/après</label>
          <input
            id="cmp-curseur"
            type="range"
            min={0}
            max={100}
            value={curseur}
            onChange={(e) => setCurseur(Number(e.target.value))}
          />
        </div>
      ) : vue === 'epoque' ? (
        <Photo src={scene.image} alt={scene.alt} legende={scene.legende} statut={scene.statut} style={{ height: 380 }} />
      ) : vue === 'aujourdhui' ? (
        <div className="compare-panel">
          <p className="eyebrow">Aujourd'hui</p>
          <div className="mini-map">
            <MapViewport camera={camera} markers={markers} zones={zones} ariaLabel={`Carte contemporaine du secteur de ${place.titre}`} />
          </div>
          <p className="fine">{comparison.etatContemporain}</p>
          <p>
            <a href={`https://cartes.gouv.fr/explorer-les-cartes/?c=${camera.center[0]}%2C${camera.center[1]}&z=16`} target="_blank" rel="noopener">
              Ouvrir ce secteur sur cartes.gouv.fr ↗
            </a>
          </p>
        </div>
      ) : (
        <div className="compare">
          <div>
            <p className="eyebrow" style={{ marginBottom: 8 }}>Vers 1350 — reconstitution hypothétique</p>
            <Photo src={scene.image} alt={scene.alt} legende={scene.legende} statut={scene.statut} />
          </div>
          <div className="compare-panel">
            <p className="eyebrow">Aujourd'hui</p>
            <div className="mini-map">
              <MapViewport camera={camera} markers={markers} zones={zones} ariaLabel={`Carte contemporaine du secteur de ${place.titre}`} />
            </div>
            <p className="fine">{comparison.etatContemporain}</p>
            <p className="fine">{place.locationStatus}</p>
            <p>
              <a href={`https://cartes.gouv.fr/explorer-les-cartes/?c=${camera.center[0]}%2C${camera.center[1]}&z=16`} target="_blank" rel="noopener">
                Ouvrir ce secteur sur cartes.gouv.fr ↗
              </a>
            </p>
          </div>
        </div>
      )}

      <p className="fine">
        <strong>Limites :</strong> {comparison.limites} Mode affiché :{' '}
        {mode === 'documentary' ? 'documentaire (aucun appariement de point de vue revendiqué)' : mode}.
      </p>
      <div className="src-chips">
        <SourceChips ids={comparison.sourceIds} sources={sources} />
      </div>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        {comparison.claimIds.map((id) => {
          const c = claims.get(id);
          return c ? <CertitudeBadge key={id} level={c.confidence} title={`${c.statement} — ${c.limits}`} /> : null;
        })}
      </div>
      <p className="fine">
        <Link to={`/lieu/${place.id}`}>Retour à la fiche du lieu →</Link>
      </p>
    </section>
  );
}
