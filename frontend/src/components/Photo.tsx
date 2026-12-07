import type { GalleryStatut } from '../types/content';

interface PhotoProps {
  src: string;
  alt: string;
  /** Cadrage dans l'image source (pixels) — recadrage, pas un déplacement. */
  crop?: { x: number; y: number; w: number; h: number };
  /** Image source 1448×1086 (illustrations du projet). */
  srcWidth?: number;
  srcHeight?: number;
  legende?: string;
  statut?: string;
  badgeClass?: string;
  className?: string;
  style?: React.CSSProperties;
}

const STATUT_LABEL: Record<string, string> = {
  'reconstitution-hypothétique': 'Reconstitution hypothétique',
  concept: 'Concept IA — non validé',
  hypothese: 'Hypothèse — non validée',
  'hypothese-non-validee': 'Hypothèse non validée',
  mesure: 'Donnée mesurée',
};

export function statutLabel(statut: string): string {
  return STATUT_LABEL[statut] ?? statut;
}

export default function Photo({
  src,
  alt,
  crop,
  srcWidth = 1448,
  srcHeight = 1086,
  legende,
  statut,
  badgeClass,
  className,
  style,
}: PhotoProps) {
  const viewBox = crop ? `${crop.x} ${crop.y} ${crop.w} ${crop.h}` : `0 0 ${srcWidth} ${srcHeight}`;
  return (
    <figure className={`photo${className ? ' ' + className : ''}`} style={style}>
      <svg viewBox={viewBox} preserveAspectRatio="xMidYMid slice" role="img" aria-label={alt}>
        <image href={src} width={srcWidth} height={srcHeight} />
      </svg>
      {(legende || statut) && (
        <figcaption>
          {statut && <span className={`badge ${badgeClass ?? 'badge-hypothese'}`}>{statutLabel(statut)}</span>}
          {legende && <span>{legende}</span>}
        </figcaption>
      )}
    </figure>
  );
}

export function CertitudeBadge({ level, className = '', title }: { level: string; className?: string; title?: string }) {
  const labels: Record<string, string> = {
    A: 'Attesté (A)',
    B: 'Probable (B)',
    C: 'Hypothèse (C)',
    D: 'Faiblement étayé (D)',
    E: 'Inconnu (E)',
    X: 'Rejeté (X)',
  };
  return <span className={`badge badge-${level} ${className}`} title={title}>{labels[level] ?? level}</span>;
}

export function SourceChips({ ids, sources }: { ids: string[]; sources: Map<string, { id: string; title: string; url: string | null }> }) {
  if (!ids.length) return null;
  return (
    <span className="src-chips">
      {ids.map((id) => {
        const s = sources.get(id);
        if (!s) return <span key={id} className="fine">[{id}]</span>;
        return s.url ? (
          <a key={id} href={s.url} target="_blank" rel="noopener" title={s.title}>
            {id} ↗
          </a>
        ) : (
          <span key={id} title={s.title}>[{id}]</span>
        );
      })}
    </span>
  );
}

export type { GalleryStatut };
