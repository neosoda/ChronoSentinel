import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import MapViewport, { type CameraState, type MapMarker, type MapZone } from '../map/MapViewport';
import TimelineBand from '../../components/TimelineBand';
import Photo from '../../components/Photo';
import { useContent } from '../../data/store';

const DEFAULT_CAMERA: CameraState = { center: [6.1445, 48.721], zoom: 13.6, bearing: 0, pitch: 0 };

/** Atlas : la carte au cœur de l'expérience, avec frise, filtres et fiches. */
export default function AtlasPage() {
  const { places, periods, gallery, comparisons } = useContent();
  const [params, setParams] = useSearchParams();
  const periodeId = params.get('periode') ?? undefined;
  const [selectedId, setSelectedId] = useState<string | undefined>(undefined);
  const [showOrtho, setShowOrtho] = useState(false);
  const [showRelief, setShowRelief] = useState(true);
  const [statut, setStatut] = useState<'tous' | 'visite' | 'dossier'>('tous');
  const [camera, setCamera] = useState<CameraState>(DEFAULT_CAMERA);

  const periode = periods.find((p) => p.id === periodeId);

  const visiblePlaces = useMemo(() => {
    return places.filter((p) => {
      if (p.statut === 'portail') return false;
      if (periodeId && !periode?.placeIds.includes(p.id) && p.periodeId !== periodeId) return false;
      if (statut !== 'tous' && p.statut !== statut) return false;
      return true;
    });
  }, [places, periodeId, periode, statut]);

  const selected =
    places.find((p) => p.id === selectedId) ??
    visiblePlaces.find((p) => p.statut === 'visite') ??
    visiblePlaces[0];

  const markers: MapMarker[] = useMemo(() => {
    const all = periodeId ? visiblePlaces : places.filter((p) => p.statut !== 'portail');
    return all.flatMap((p) =>
      p.reperes.map((r) => ({
        id: r.id,
        position: r.coords,
        kind: r.kind,
        label: r.label.split(' (')[0],
        status: `${r.label} — ${r.statut} · ${p.titre}`,
        selected: p.id === selected?.id,
      })),
    );
  }, [places, periodeId, visiblePlaces, selected]);

  const zones: MapZone[] = useMemo(() => {
    const all = periodeId ? visiblePlaces : places;
    return all.flatMap((p) => (p.zones ?? []).map((z) => ({ id: z.id, polygon: z.polygon, kind: z.kind, label: z.label })));
  }, [places, periodeId, visiblePlaces]);

  function selectPlace(id: string) {
    const p = places.find((pl) => pl.id === id || pl.reperes.some((r) => r.id === id));
    if (!p) return;
    setSelectedId(p.id);
    if (p.cadrageCarte) setCamera({ ...camera, center: p.cadrageCarte.center, zoom: p.cadrageCarte.zoom });
  }

  const galerieFor = (placeId: string) => gallery.find((g) => g.placeId === placeId && g.statut !== 'mesure');
  const comparisonFor = (placeId: string) => comparisons.find((c) => c.placeId === placeId);

  return (
    <>
      <div className="map-layout">
        <MapViewport
          ariaLabel="Carte de Champigneulles : repères modernes, repères approximatifs et secteurs de travail. Aucune localisation archéologique fine n'y figure."
          camera={camera}
          onCameraChange={setCamera}
          markers={markers}
          zones={zones}
          showOrtho={showOrtho}
          showRelief={showRelief}
          onMarkerSelect={selectPlace}
          className="atlas"
        />
        <aside className="atlas-side" aria-label="Fiche du lieu sélectionné">
          {selected ? (
            <>
              <p className="eyebrow">{selected.statut === 'visite' ? 'Parcours disponible' : 'Dossier de recherche'}</p>
              {galerieFor(selected.id) && (
                <Photo
                  src={galerieFor(selected.id)!.file}
                  alt={galerieFor(selected.id)!.alt}
                  crop={galerieFor(selected.id)!.crop}
                  statut={galerieFor(selected.id)!.statut}
                  legende={galerieFor(selected.id)!.titre}
                />
              )}
              <h2>{selected.titre}</h2>
              <span className="subtle">{selected.sousTitre}</span>
              <p>{selected.description.slice(0, 260)}{selected.description.length > 260 ? '…' : ''}</p>
              <p className="fine">◌ {selected.locationStatus}</p>
              <div className="actions" style={{ display: 'grid', gap: 8 }}>
                {selected.visitIds.length > 0 ? (
                  <Link className="primary" to={`/visite/${selected.visitIds[0]}`}>
                    Visiter ce lieu <span aria-hidden="true">→</span>
                  </Link>
                ) : (
                  <button type="button" disabled>Visite non disponible à ce stade</button>
                )}
                <Link className="secondary" to={`/lieu/${selected.id}`}>Ouvrir la fiche</Link>
                {comparisonFor(selected.id) && (
                  <Link className="secondary" to={`/lieu/${selected.id}#comparaison`}>Comparer passé / présent</Link>
                )}
                <Link className="subtle" to="/archives">Sources et méthode →</Link>
              </div>
              <div className="legend">
                <span className="eyebrow">Couches & légende</span>
                <label>
                  <input type="checkbox" checked={showRelief} onChange={(e) => setShowRelief(e.target.checked)} />
                  ◆ Relief MNT IGN (dalle mesurée, Fourasse)
                </label>
                <label>
                  <input type="checkbox" checked={showOrtho} onChange={(e) => setShowOrtho(e.target.checked)} aria-label="Fond aérien IGN" />
                  ▧ Fond aérien contemporain (WMS IGN, externe)
                </label>
                <p className="fine">
                  ◆ repère moderne · ◇ repère approximatif · ◌ hypothèse non validée. Aucun bâtiment médiéval
                  n'est positionné ; les secteurs de travail ne sont pas des emprises archéologiques.
                </p>
              </div>
            </>
          ) : (
            <p className="fine">Sélectionnez un repère sur la carte.</p>
          )}
        </aside>
      </div>

      <div style={{ padding: '26px 6vw', display: 'grid', gap: 14, background: '#1a2821', borderBottom: '1px solid var(--line)' }}>
        <div className="filter-chips" role="group" aria-label="Filtrer par époque">
          <button type="button" aria-pressed={!periodeId} onClick={() => setParams({})}>Toutes les époques</button>
          {periods.map((p) => (
            <button
              key={p.id}
              type="button"
              aria-pressed={p.id === periodeId}
              onClick={() => setParams({ periode: p.id })}
            >
              {p.label}
            </button>
          ))}
        </div>
        <div className="filter-chips" role="group" aria-label="Filtrer par statut">
          {[['tous', 'Tous'], ['visite', 'Visites disponibles'], ['dossier', 'Dossiers de recherche']].map(([v, l]) => (
            <button key={v} type="button" aria-pressed={statut === v} onClick={() => setStatut(v as typeof statut)}>{l}</button>
          ))}
        </div>
      </div>

      <TimelineBand selectedId={periodeId} onSelect={(id) => setParams({ periode: id })} />

      <section className="section" aria-label="Liste des lieux (alternative textuelle à la carte)">
        <p className="eyebrow">Alternative à la carte</p>
        <h2>Les lieux de Champigneulles</h2>
        <div className="card-grid">
          {visiblePlaces.map((p) => (
            <article key={p.id} className="card" aria-label={p.titre}>
              <span className={`badge ${p.statut === 'visite' ? 'badge-statut-visite' : 'badge-statut-dossier'}`}>
                {p.statut === 'visite' ? 'Visite disponible' : 'Dossier de recherche'}
              </span>
              <h3>{p.titre}</h3>
              <span className="sous">{p.sousTitre}</span>
              <p>{p.description.slice(0, 200)}…</p>
              <p className="fine">◌ {p.locationStatus}</p>
              <div className="actions">
                <Link className="secondary" to={`/lieu/${p.id}`}>Fiche</Link>
                {p.visitIds.length > 0 && <Link className="primary" to={`/visite/${p.visitIds[0]}`}>Visiter</Link>}
              </div>
            </article>
          ))}
          {visiblePlaces.length === 0 && <p className="fine">Aucun lieu pour ce filtre.</p>}
        </div>
      </section>
    </>
  );
}
