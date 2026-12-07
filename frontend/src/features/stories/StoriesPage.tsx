import { Link } from 'react-router-dom';
import { CertitudeBadge, SourceChips } from '../../components/Photo';
import { useContent, useSourcesMap } from '../../data/store';

const TYPE_LABEL: Record<string, string> = {
  evenement: 'Événement documenté',
  tradition: 'Tradition à vérifier',
  document: 'Document d’archive',
  faux: 'Faux — affirmation rejetée',
  recit: 'Récit à documenter',
};

/** Histoires, anecdotes et événements de Champigneulles, gradués A–X. */
export default function StoriesPage() {
  const { stories, places } = useContent();
  const sources = useSourcesMap();

  return (
    <>
      <section className="section" aria-labelledby="titre-histoires" style={{ paddingBottom: 20 }}>
        <p className="eyebrow">Histoires & événements</p>
        <h1 id="titre-histoires">La mémoire de Champigneulles, datée et graduée</h1>
        <p className="subtle" style={{ maxWidth: 760 }}>
          Chaque récit est relié à ses affirmations (niveau A–X) et à ses sources. Le faux de 1580 y figure comme
          document falsifié, jamais comme fait de 1156.
        </p>
      </section>
      <section className="section" style={{ paddingTop: 0 }} aria-label="Liste des histoires">
        <ol className="story-list" style={{ listStyle: 'none', padding: 0, margin: 0 }}>
          {stories.map((s) => (
            <li key={s.id} id={s.id} className={`story${s.type === 'faux' ? ' faux' : ''}`}>
              <span className="date">{s.dateLabel}</span>
              <div>
                <div className="meta">
                  <span className={`badge ${s.type === 'faux' ? 'badge-X' : 'badge-statut-dossier'}`}>{TYPE_LABEL[s.type]}</span>
                  <CertitudeBadge level={s.confidence} />
                  <Link className="badge badge-statut-ancrage" to={`/lieu/${s.placeId}`}>
                    {places.find((p) => p.id === s.placeId)?.titre ?? s.placeId}
                  </Link>
                </div>
                <h3>{s.titre}</h3>
                <p>{s.texte}</p>
                <SourceChips ids={s.sourceIds} sources={sources} />
              </div>
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}
