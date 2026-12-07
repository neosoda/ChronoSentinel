import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import Photo, { CertitudeBadge, SourceChips } from '../../components/Photo';
import Dialog from '../../components/Dialog';
import { useContent, useClaimsMap, useSourcesMap, useScenesOfVisit, useVisit } from '../../data/store';
import type { Poi } from '../../types/content';

/**
 * Visite immersive illustrée (V2) : scènes enchaînées, hotspots narratifs,
 * plan du parcours accessible, retour navigateur et liens partageables.
 * Les hotspots sont des positions dans l'image, jamais des coordonnées.
 */
export default function VisitPage() {
  const { visitId = '', sceneId } = useParams();
  const navigate = useNavigate();
  const visit = useVisit(visitId);
  const scenes = useScenesOfVisit(visitId);
  const { pois } = useContent();
  const claims = useClaimsMap();
  const sources = useSourcesMap();
  const mainRef = useRef<HTMLElement>(null);
  const [poiId, setPoiId] = useState<string | null>(null);
  const [planOpen, setPlanOpen] = useState(false);
  const [announce, setAnnounce] = useState('');

  const index = Math.max(0, scenes.findIndex((s) => s.id === sceneId));
  const scene = scenes[index];

  useEffect(() => {
    mainRef.current?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, [sceneId]);

  useEffect(() => {
    if (scene) setAnnounce(`Vue ${index + 1} sur ${scenes.length} : ${scene.titre}`);
  }, [scene, index, scenes.length]);

  if (!visit || !scene) {
    return (
      <main className="state-page">
        <p className="eyebrow">Visite indisponible</p>
        <h1>Cette visite n'est pas encore disponible.</h1>
        <p>Seul le parcours « Saint-Barthélemy, vers 1350 » est ouvert à ce stade.</p>
        <p><Link to="/atlas">Retour à l'atlas →</Link></p>
      </main>
    );
  }

  const go = (i: number) => {
    if (i < 0 || i >= scenes.length) return;
    navigate(`/visite/${visit.id}/${scenes[i].id}`);
  };

  const poi = poiId ? pois.find((p) => p.id === poiId) : null;

  function toggleFullscreen() {
    if (document.fullscreenElement) document.exitFullscreen();
    else mainRef.current?.requestFullscreen?.().catch(() => {});
  }

  return (
    <main ref={mainRef} tabIndex={-1} aria-label={`Visite : ${visit.titre}`}>
      <p className="sr" aria-live="polite">{announce}</p>
      <section className="scene">
        <Photo
          src={scene.image}
          alt={`${scene.alt} — ${scene.legende}`}
          crop={scene.crop}

        />
        <div className="scene-top">
          <div>
            <p className="eyebrow">Parcours 01 · Champigneulles / {visit.titre}</p>
            <h2>{visit.titre}</h2>
            <p className="subtle">{visit.sousTitre} · {scene.periode}</p>
          </div>
          <div className="tools">
            <Link className="secondary" to="/atlas">← Atlas</Link>
            <button type="button" onClick={() => setPlanOpen(true)}>☰ Plan du parcours</button>
            <button type="button" onClick={toggleFullscreen} aria-label="Basculer le plein écran">⛶</button>
          </div>
        </div>

        <p className="scene-legend">◌ {scene.statut === 'reconstitution-hypothétique' ? 'Reconstitution hypothétique' : scene.statut} · {scene.legende}</p>

        {scene.hotspots.map((h) => {
          const p = pois.find((x) => x.id === h.poiId);
          if (!p) return null;
          return (
            <button
              key={h.poiId}
              type="button"
              className="hotspot"
              style={{ left: `${h.x}%`, top: `${h.y}%` }}
              onClick={() => setPoiId(h.poiId)}
              aria-haspopup="dialog"
            >
              <b aria-hidden="true">+</b>
              {p.titre}
            </button>
          );
        })}

        <div className="scene-bottom">
          <div>
            <p className="eyebrow">Étape {index + 1} / {scenes.length}</p>
            <h3>{scene.titre}</h3>
            <span className="fine">Séquence illustrative · les repères dans l'image ne sont pas des coordonnées</span>
          </div>
          <div className="stepper">
            <button type="button" onClick={() => go(index - 1)} disabled={index === 0} aria-label="Vue précédente">←</button>
            <button type="button" onClick={() => go(index === 0 ? 1 : 0)}>
              {index === 0 ? 'Vue suivante' : 'Vue précédente'}
            </button>
            <button type="button" onClick={() => go(index + 1)} disabled={index === scenes.length - 1} aria-label="Vue suivante">→</button>
          </div>
          <div className="mini">
            <div className="mini-dots">
              {scenes.map((s, i) => (
                <button key={s.id} type="button" aria-label={`Vue ${i + 1} : ${s.titre}`} aria-pressed={i === index} onClick={() => go(i)}>
                  {i + 1}
                </button>
              ))}
            </div>
            <button type="button" onClick={() => setPlanOpen(true)}>Plan du parcours / notices</button>
            <p className="fine">Schéma narratif · non géoréférencé</p>
          </div>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 40 }}>
        <p className="eyebrow">Avertissement de méthode</p>
        <p style={{ maxWidth: 760 }}>{visit.avertissement}</p>
        <div className="actions">
          <Link className="secondary" to={`/lieu/${visit.placeId}`}>Fiche du lieu</Link>
          <Link className="secondary" to="/archives">Sources et méthode</Link>
          <Link className="primary" to="/atlas">Retour à l'atlas</Link>
        </div>
      </section>

      <Dialog open={poi !== null} onClose={() => setPoiId(null)} title={poi?.titre ?? 'Notice'}>
        {poi && (
          <>
            <p className="eyebrow">{poi.statut}</p>
            <p>{poi.texte}</p>
            {poi.claimIds.length > 0 && (
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', margin: '10px 0' }}>
                {poi.claimIds.map((id) => {
                  const c = claims.get(id);
                  return c ? <CertitudeBadge key={id} level={c.confidence} title={c.statement} /> : null;
                })}
              </div>
            )}
            <SourceChips ids={poi.sourceIds} sources={sources} />
            <p className="fine">Cette notice est narrative : sa position dans l'image n'est pas une coordonnée géographique.</p>
          </>
        )}
      </Dialog>

      <Dialog open={planOpen} onClose={() => setPlanOpen(false)} title="Plan du parcours et notices">
        <p className="eyebrow">{visit.titre}</p>
        <div className="poi-list">
          {scenes.map((s, i) => (
            <button key={s.id} type="button" onClick={() => { setPlanOpen(false); go(i); }}>
              {i + 1} · {s.titre} — {s.legende}
            </button>
          ))}
        </div>
        <p className="eyebrow">Notices (points d'intérêt)</p>
        <div className="poi-list">
          {pois.map((p: Poi) => (
            <button key={p.id} type="button" onClick={() => { setPlanOpen(false); setPoiId(p.id); }}>
              {p.titre} — {p.statut}
            </button>
          ))}
        </div>
        <p><Link to={`/lieu/${visit.placeId}`} onClick={() => setPlanOpen(false)}>Lire la fiche du lieu →</Link></p>
      </Dialog>
    </main>
  );
}
