import { Link } from 'react-router-dom';
import TimelineBand from '../../components/TimelineBand';
import { CertitudeBadge } from '../../components/Photo';
import { useContent, useClaimsMap } from '../../data/store';
import { useState } from 'react';

/** Frise chronologique interactive de Champigneulles (données docs/histoire/donnees/chronologie.json). */
export default function TimelinePage() {
  const { timeline, periods } = useContent();
  const claims = useClaimsMap();
  const [periodeId, setPeriodeId] = useState<string | undefined>(undefined);

  const events = timeline.filter((t) => {
    if (!periodeId) return true;
    return periods.find((p) => p.id === periodeId)?.timelineIds.includes(t.id);
  });

  return (
    <>
      <section className="section" aria-labelledby="titre-frise" style={{ paddingBottom: 20 }}>
        <p className="eyebrow">Chronologie · Champigneulles</p>
        <h1 id="titre-frise">Quinze repères, de la Préhistoire à 1580</h1>
        <p className="subtle" style={{ maxWidth: 720 }}>
          Chaque entrée est graduée selon l'échelle A–X du projet (A attesté · B probable · C hypothèse · E inconnu ·
          X rejeté). La date de 1156 est un faux fabriqué en 1580 : elle figure ici comme document falsifié, jamais
          comme événement historique.
        </p>
      </section>

      <TimelineBand selectedId={periodeId} onSelect={(id) => setPeriodeId(id === periodeId ? undefined : id)} />

      <section className="section" aria-label="Événements de la frise">
        <ol className="story-list" style={{ listStyle: 'none', padding: 0, margin: 0 }}>
          {events.map((t) => (
            <li key={t.id} className={`story${t.confidence === 'X' ? ' faux' : ''}`} id={t.id}>
              <span className="date">{t.period}</span>
              <div>
                <div className="meta">
                  <CertitudeBadge level={t.confidence} />
                  {t.eventType === 'rejected_claim' || t.showAsHistoricalEvent === false ? (
                    <span className="badge badge-X">Affirmation rejetée — non un événement</span>
                  ) : t.eventType === 'document_forgery' ? (
                    <span className="badge badge-X">Document falsifié (1580)</span>
                  ) : (
                    <span className="badge badge-statut-dossier">{t.site}</span>
                  )}
                </div>
                <h3>{t.site}</h3>
                <div className="src-chips">
                  {t.claimIds.map((id) => {
                    const c = claims.get(id);
                    if (!c) return null;
                    return (
                      <span key={id} className="fine" title={`${c.statement} — Limites : ${c.limits}`}>
                        {c.statement}
                      </span>
                    );
                  })}
                </div>
                <p className="fine">
                  Voir <Link to="/archives">les sources et affirmations</Link> ·{' '}
                  <Link to={`/atlas?periode=${periods.find((p) => p.timelineIds.includes(t.id))?.id ?? ''}`}>voir sur l'atlas</Link>
                </p>
              </div>
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}
