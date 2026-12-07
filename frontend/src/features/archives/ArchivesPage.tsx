import { useMemo, useState } from 'react';
import { CertitudeBadge } from '../../components/Photo';
import { useContent } from '../../data/store';

const REPO = 'https://github.com/neosoda/ChronoSentinel/blob/main/docs';

const DOSSIERS: { placeId: string; titre: string; doc: string }[] = [
  { placeId: 'champigneulles', titre: 'Chronologie générale de Champigneulles', doc: 'histoire/CHAMPIGNEULLES.md' },
  { placeId: 'saint-barthelemy', titre: 'Dossier Saint-Barthélemy (vallon de Bellefontaine)', doc: 'histoire/SAINT_BARTHELEMY.md' },
  { placeId: 'saint-barthelemy', titre: 'Actes médiévaux (1130 / faux de 1156)', doc: 'histoire/ACTES_MEDIEVAUX.md' },
  { placeId: 'fourasse', titre: 'Dossier de la Fourasse', doc: 'histoire/FOURASSE.md' },
  { placeId: 'pestiferes', titre: 'Dossier des Pestiférés (Talinthe)', doc: 'histoire/PESTIFERES.md' },
  { placeId: 'au-sarrazin', titre: 'Dossier Au Sarrazin (gallo-romain)', doc: 'histoire/AU_SARRAZIN.md' },
  { placeId: 'noirval-bonnefontaine', titre: 'Dossier Noirval-Bonnefontaine (fer)', doc: 'histoire/NOIRVAL_BONNEFONTAINE.md' },
  { placeId: 'champigneulles', titre: 'Registre des sources', doc: 'histoire/SOURCES.md' },
  { placeId: 'champigneulles', titre: 'Cartographie et limites du MNT', doc: 'CARTOGRAPHIE.md' },
  { placeId: 'champigneulles', titre: 'Bible de restitution de Saint-Barthélemy', doc: 'illustrations/BIBLE_SAINT_BARTHELEMY.md' },
];

/** Archives et sources : affirmations graduées, registre des sources, dossiers de recherche. */
export default function ArchivesPage() {
  const { claims, sources } = useContent();
  const [filtre, setFiltre] = useState('');

  const q = filtre.trim().toLowerCase();
  const claimsFiltres = useMemo(
    () => (q ? claims.filter((c) => `${c.id} ${c.site} ${c.statement} ${c.limits}`.toLowerCase().includes(q)) : claims),
    [claims, q],
  );
  const sourcesFiltres = useMemo(
    () => (q ? sources.filter((s) => `${s.id} ${s.title} ${s.access}`.toLowerCase().includes(q)) : sources),
    [sources, q],
  );

  return (
    <>
      <section className="section" aria-labelledby="titre-archives" style={{ paddingBottom: 24 }}>
        <p className="eyebrow">Archives & sources</p>
        <h1 id="titre-archives">Ce que nous savons — et ses limites</h1>
        <p className="subtle" style={{ maxWidth: 760 }}>
          Échelle de certitude du projet : <strong>A</strong> attestation directe ou édition documentée ·{' '}
          <strong>B</strong> probable · <strong>C</strong> hypothèse plausible ou tradition à vérifier ·{' '}
          <strong>E</strong> inconnu · <strong>X</strong> affirmation rejetée. Les images générées par IA ne sont
          jamais des preuves.
        </p>
        <div className="search-form">
          <label htmlFor="filtre-archives" className="sr">Filtrer les archives</label>
          <input
            id="filtre-archives"
            type="search"
            placeholder="Filtrer affirmations et sources (ex. 1130, TELMA, Fourasse)…"
            value={filtre}
            onChange={(e) => setFiltre(e.target.value)}
          />
        </div>
      </section>

      <section className="section" style={{ paddingTop: 0 }} aria-labelledby="titre-affirmations">
        <h2 id="titre-affirmations">Affirmations et limites ({claimsFiltres.length})</h2>
        <div className="archive-list">
          {claimsFiltres.map((c) => (
            <article key={c.id}>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                <span className="id-tag">[{c.id}]</span>
                <CertitudeBadge level={c.confidence} />
                <span className="fine">{c.site}</span>
              </div>
              <p>{c.statement}</p>
              <p className="fine">Limites : {c.limits}</p>
              <p className="fine">Sources : {c.sourceIds.join(', ')}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="section" aria-labelledby="titre-sources" style={{ paddingTop: 0 }}>
        <h2 id="titre-sources">Registre des sources ({sourcesFiltres.length})</h2>
        <div className="archive-list">
          {sourcesFiltres.map((s) => (
            <article key={s.id} id={s.id}>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                <span className="id-tag">[{s.id}]</span>
                {s.status && <span className="badge badge-X">{s.status}</span>}
              </div>
              <h3>{s.title}</h3>
              <p className="access">{s.access}</p>
              {s.url && (
                <p><a href={s.url} target="_blank" rel="noopener">Consulter ↗</a></p>
              )}
            </article>
          ))}
        </div>
      </section>

      <section className="section" aria-labelledby="titre-dossiers" style={{ paddingTop: 0 }}>
        <h2 id="titre-dossiers">Dossiers de recherche</h2>
        <div className="archive-list">
          {DOSSIERS.map((d) => (
            <article key={d.doc}>
              <h3>{d.titre}</h3>
              <p>
                <a href={`${REPO}/${d.doc}`} target="_blank" rel="noopener">
                  Ouvrir le dossier ↗ <span className="fine">({d.doc})</span>
                </a>
              </p>
            </article>
          ))}
        </div>
      </section>
    </>
  );
}
