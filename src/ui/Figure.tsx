import { useState } from 'react';
import type { Corpus, Media } from '../../shared/schema';
import { depictedLabel, srcSet, thumbOf, urlOf } from '../app/content';

/** Mention obligatoire de toute image générée : jamais présentée comme un document. */
export function AiNotice({ compact = false }: { compact?: boolean }) {
  return <span className="ai-notice">{compact ? 'Restitution IA' : 'Restitution IA · générée par intelligence artificielle'}</span>;
}

export function Picture({ m, sizes = '100vw', eager = false, thumb = false, className }: {
  m: Media; sizes?: string; eager?: boolean; thumb?: boolean; className?: string;
}) {
  const set = srcSet(m);
  // Recadrage calé à droite : le filigrane incrusté en bas à droite reste entier dans les vignettes.
  const cls = [m.aiGenerated && 'has-watermark', className].filter(Boolean).join(' ') || undefined;
  const [failed, setFailed] = useState(false);
  // Réseau lent, hors ligne ou hébergeur injoignable : un cadre neutre plutôt qu'une icône cassée.
  if (failed) return <span className={`img-fallback ${className ?? ''}`} role="img" aria-label={m.alt} data-msg="Image momentanément indisponible" />;
  return (
    <img
      onError={() => setFailed(true)}
      className={cls}
      src={thumb ? thumbOf(m) : urlOf(m)}
      srcSet={set}
      sizes={set ? sizes : undefined}
      alt={m.alt}
      loading={eager ? 'eager' : 'lazy'}
      fetchPriority={eager ? 'high' : undefined}
      decoding="async"
      referrerPolicy="no-referrer"
    />
  );
}

export function Credit({ m }: { m: Media }) {
  if (m.id === 'media-charte-gauzelin-938') return <span className="credit">{m.credit}{m.pageUrl && <> · <a href={m.pageUrl} target="_blank" rel="noreferrer">Source</a></>}</span>;
  return (
    <span className="credit">
      {m.author && <>{m.author} · </>}
      {m.licenceUrl ? <a href={m.licenceUrl} target="_blank" rel="noreferrer">{m.licence}</a> : m.licence}
      {m.credit && !m.aiGenerated && <> · {m.credit}</>}
      {m.pageUrl && <> · <a href={m.pageUrl} target="_blank" rel="noreferrer">source</a></>}
    </span>
  );
}

/** Figure éditoriale : image, nature du document, date représentée, légende et crédit. */
export function Figure({ m, corpus, sizes, onOpen, eager, className = '' }: {
  m: Media; corpus: Corpus; sizes?: string; onOpen?: () => void; eager?: boolean; className?: string;
}) {
  const date = depictedLabel(corpus, m);
  // Photo sans date de prise de vue : ne pas la présenter comme un état actuel.
  const undatedPhoto = !date && m.kind === 'photo_contemporaine';
  const kind = m.aiGenerated ? null : undatedPhoto ? 'Photographie, date inconnue' : KIND_LABELS[m.kind] ?? 'Document';
  return (
    <figure className={`figure ${m.aiGenerated ? 'is-ai' : ''} ${className}`}>
      <div className="figure-media">
        {onOpen ? (
          <button className="figure-open" onClick={onOpen} aria-label={`Agrandir : ${m.title}`}>
            <Picture m={m} sizes={sizes} eager={eager} />
            <span className="figure-zoom" aria-hidden="true">Agrandir</span>
          </button>
        ) : <Picture m={m} sizes={sizes} eager={eager} />}
        {m.aiGenerated && <AiNotice compact />}
      </div>
      <figcaption>
        <span className="figure-kind">{m.aiGenerated ? 'Reconstitution historique' : kind}{date && <> · {date}</>}</span>
        <strong>{m.title}</strong>
        {m.caption && <span className="figure-caption">{m.caption}</span>}
        <Credit m={m} />
      </figcaption>
    </figure>
  );
}

export const KIND_LABELS: Record<string, string> = {
  photo_contemporaine: 'Photographie actuelle',
  photo_ancienne: 'Photographie ancienne',
  carte_postale: 'Carte postale ancienne',
  illustration: 'Illustration',
  reconstitution_ia: 'Restitution IA',
  carte: 'Carte',
  document: 'Document',
};
