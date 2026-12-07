import { useContent } from '../data/store';

interface TimelineBandProps {
  selectedId?: string;
  onSelect?: (periodId: string) => void;
}

const STATUT_LABEL: Record<string, string> = {
  visite: 'Visite disponible',
  dossier: 'Dossier de recherche',
  ancrage: "Point d'ancrage",
};

/** Frise des sept périodes du portail (docs/EXPERIENCE_VISITEUR.md). */
export default function TimelineBand({ selectedId, onSelect }: TimelineBandProps) {
  const { periods } = useContent();
  return (
    <div className="timeband">
      <p className="eyebrow">Traverser les époques</p>
      <div className="timeline" role="group" aria-label="Choisir une époque">
        {periods.map((p) => (
          <button
            key={p.id}
            type="button"
            aria-pressed={p.id === selectedId}
            onClick={() => onSelect?.(p.id)}
            title={`${p.sousTitre} — ${STATUT_LABEL[p.statut] ?? p.statut}`}
          >
            <strong>{p.label}</strong>
            <small>{p.sousTitre}</small>
            <span className="t-status">{STATUT_LABEL[p.statut] ?? p.statut}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
