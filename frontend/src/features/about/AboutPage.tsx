import { Link } from 'react-router-dom';

const REPO = 'https://github.com/neosoda/ChronoSentinel/blob/main';

/** À propos : méthode, crédits, limites et architecture d'intégration. */
export default function AboutPage() {
  return (
    <>
      <section className="section" aria-labelledby="titre-apropos" style={{ paddingBottom: 20 }}>
        <p className="eyebrow">À propos</p>
        <h1 id="titre-apropos">À propos de ChronoSentinel</h1>
      </section>

      <section className="section" style={{ paddingTop: 0 }} aria-labelledby="methode">
        <h2 id="methode">Du présent vers le passé</h2>
        <p style={{ maxWidth: 820 }}>
          ChronoSentinel est consacré exclusivement à Champigneulles (Meurthe-et-Moselle), de la Préhistoire à nos
          jours. Principe fondateur : le visiteur reconnaît d'abord le territoire actuel — carte aérienne,
          repères publics vérifiés, photographies réelles datées — avant de remonter le temps. Une restitution du
          même point de vue n'est produite que lorsqu'elle est défendable ; sinon, la comparaison reste
          documentaire, sans curseur trompeur.
        </p>
        <p style={{ maxWidth: 820 }}>
          Chaque affirmation est graduée (A attesté, B probable, C hypothèse, E inconnu, X rejeté) et reliée à ses
          sources. Les illustrations générées par IA sont des reconstitutions hypothétiques : elles ne sont jamais
          présentées comme des preuves, et une validation humaine est requise avant publication. Aucune localisation
          archéologique fine n'est publiée.
        </p>
        <p><a href={`${REPO}/docs/PRESENT_PASSE.md`} target="_blank" rel="noopener">Lire le principe « du présent vers le passé » ↗</a></p>
      </section>

      <section className="section" style={{ paddingTop: 0 }} aria-labelledby="archi">
        <h2 id="archi">Architecture et intégration cartographique</h2>
        <p style={{ maxWidth: 820 }}>
          Application statique React + TypeScript + Vite, servie par nginx (Docker multi-stage, compatible
          Coolify). Les contenus historiques (JSON/GeoJSON versionnés) sont séparés du rendu. La carte passe par
          une interface unique (<code>src/features/map/MapViewport.tsx</code>) : le moteur cartographique MapLibre,
          développé en parallèle, s'y enregistre dans <code>engines/registry.ts</code> sans aucune modification des
          pages. Un moteur statique hors ligne assure l'intérim. Les futures expériences 3D (V5, facultatives) ont
          leur emplacement réservé (<code>src/features/scene3d/</code>).
        </p>
        <p><a href={`${REPO}/docs/APPLICATION.md`} target="_blank" rel="noopener">Documentation de l'application ↗</a></p>
      </section>

      <section className="section" style={{ paddingTop: 0 }} aria-labelledby="credits">
        <h2 id="credits">Crédits et attributions</h2>
        <p style={{ maxWidth: 820 }}>
          Projet personnel. <a href={REPO} target="_blank" rel="noopener">Code source ↗</a>. <a href="https://techsentinel.fr/mentions-legales">Coordonnées légales de l’éditeur</a>.
          Recherche historique selon le skill <code>recherche-historique</code> du projet. Fonds aérien et relief :
          © IGN (géoservices, MNT LiDAR HD, licence ouverte). Repères : corpus projet et © OpenStreetMap. Les
          illustrations sont des images générées par IA (concepts du projet) dont les droits restent à valider.
          Typographies système uniquement ; aucun traceur, aucun compte, aucun service IA au runtime.
        </p>
      </section>

      <section className="section" style={{ paddingTop: 0 }} aria-labelledby="limites">
        <h2 id="limites">Limites affichées</h2>
        <p style={{ maxWidth: 820 }}>
          1350 est un cadre de restitution, pas une date de relevé. L'emplacement précis de Saint-Barthélemy, son
          plan et son architecture restent à établir (H204 non visualisé ; MNT de Bellefontaine absent — la dalle
          disponible couvre la Fourasse). Le faux de 1156 (fabriqué en 1580) est exclu des preuves. La carte ne
          doit pas servir à la prospection intrusive.
        </p>
        <div className="actions">
          <Link className="primary" to="/atlas">Explorer l'atlas</Link>
          <Link className="secondary" to="/archives">Voir les sources</Link>
        </div>
      </section>
    </>
  );
}
