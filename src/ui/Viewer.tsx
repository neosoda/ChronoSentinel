import { useEffect, useRef, useState } from 'react';
import type { Corpus, Media } from '../../shared/schema';
import { depictedLabel, reconstructionOf, srcSet, urlOf } from '../app/content';
import { AiNotice, Credit, KIND_LABELS } from './Figure';
import { Icon } from './Icon';
import { ArchiveZoom } from './ArchiveZoom';

/**
 * Visionneuse plein écran : légende repliable, zoom et déplacement
 * à la souris, au doigt ou au clavier. Échap ferme, ← → naviguent.
 */
export function Viewer({ images, index, corpus, onChange, onClose }: {
  images: Media[]; index: number; corpus: Corpus; onChange: (i: number) => void; onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [zoom, setZoom] = useState(1);
  const [detail, setDetail] = useState(false);
  const [failed, setFailed] = useState(false);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  // Notice ouverte d'emblée sur grand écran ; sur téléphone l'image d'abord, la mention IA reste affichée.
  const [info, setInfo] = useState(() => typeof window === 'undefined' || window.matchMedia('(min-width: 700px)').matches);
  const drag = useRef<{ x: number; y: number; px: number; py: number } | null>(null);
  const m = images[index];
  const rec = m ? reconstructionOf(corpus, m) : undefined;
  const n = images.length;

  useEffect(() => {
    const d = dialog.current;
    d?.showModal();
    document.documentElement.classList.add('no-scroll');
    return () => document.documentElement.classList.remove('no-scroll');
  }, []);
  useEffect(() => { setZoom(1); setPan({ x: 0, y: 0 }); setDetail(false); setFailed(false); drag.current = null; }, [index]);
  if (!m) return null;

  const canDetail = !m.aiGenerated && m.url.startsWith('/media/') && ['photo_ancienne', 'carte_postale', 'carte', 'document'].includes(m.kind);
  const go = (d: number) => onChange((index + d + n) % n);
  const zoomTo = (z: number) => {
    const nz = Math.min(4, Math.max(1, z));
    setZoom(nz);
    if (nz === 1) setPan({ x: 0, y: 0 });
  };

  return (
    <dialog
      ref={dialog}
      className="viewer theme-dark"
      aria-label={`Visionneuse : ${m.title}`}
      onClose={onClose}
      onKeyDown={(e) => {
        if (e.key === 'ArrowLeft' && n > 1) go(-1);
        else if (e.key === 'ArrowRight' && n > 1) go(1);
        else if (!detail && (e.key === '+' || e.key === '=')) zoomTo(zoom + 0.5);
        else if (!detail && e.key === '-') zoomTo(zoom - 0.5);
        else if (!detail && e.key === '0') zoomTo(1);
        else if (e.key.toLowerCase() === 'i') setInfo(!info);
      }}
    >
      {detail && canDetail ? <ArchiveZoom key={m.id} media={m} /> : <div
        className={`viewer-stage ${zoom > 1 ? 'is-zoomed' : ''}`}
        onWheel={(e) => zoomTo(zoom * (e.deltaY < 0 ? 1.15 : 1 / 1.15))}
        onDoubleClick={() => zoomTo(zoom > 1 ? 1 : 2)}
        onPointerDown={(e) => { if (zoom > 1) { drag.current = { x: e.clientX, y: e.clientY, px: pan.x, py: pan.y }; (e.target as Element).setPointerCapture?.(e.pointerId); } }}
        onPointerMove={(e) => { const d = drag.current; if (d) setPan({ x: d.px + (e.clientX - d.x) / zoom, y: d.py + (e.clientY - d.y) / zoom }); }}
        onPointerUp={() => { drag.current = null; }}
        onPointerCancel={() => { drag.current = null; }}
        onLostPointerCapture={() => { drag.current = null; }}
      >
        {failed ? <span className="img-fallback" role="img" aria-label={m.alt} data-msg="Image momentanément indisponible" /> : <img
          key={m.id}
          src={urlOf(m)}
          onError={() => setFailed(true)}
          srcSet={zoom > 1 ? undefined : srcSet(m)}
          sizes="100vw"
          alt={m.alt}
          draggable={false}
          style={{ transform: `scale(${zoom}) translate(${pan.x}px, ${pan.y}px)` }}
        />}
      </div>}

      <div className="viewer-top">
        <span className="viewer-count">
          {n > 1 ? `${index + 1} / ${n}` : ''}
          {m.aiGenerated && !info && <AiNotice compact />}
        </span>
        <div className="viewer-tools">
          {!detail && <><button className="btn-icon" onClick={() => zoomTo(zoom - 0.5)} disabled={zoom <= 1} aria-label="Dézoomer"><Icon name="minus" /></button>
          <button className="btn-icon" onClick={() => zoomTo(zoom + 0.5)} disabled={zoom >= 4} aria-label="Zoomer"><Icon name="plus" /></button></>}
          {canDetail && <button className="btn-icon" aria-label="Zoom détaillé" title="Zoom détaillé" aria-pressed={detail} onClick={() => { setDetail(v => !v); setInfo(false); }}><Icon name="search" /></button>}
          <button className="btn-icon" onClick={() => setInfo(!info)} aria-pressed={info} aria-label="Afficher la notice"><Icon name="info" /></button>
          <button className="btn-icon" onClick={() => dialog.current?.close()} aria-label="Fermer la visionneuse"><Icon name="close" /></button>
        </div>
      </div>

      {n > 1 && (
        <>
          <button className="viewer-nav prev btn-icon" onClick={() => go(-1)} aria-label="Image précédente"><Icon name="left" /></button>
          <button className="viewer-nav next btn-icon" onClick={() => go(1)} aria-label="Image suivante"><Icon name="right" /></button>
        </>
      )}

      {detail && !info && <p className="archive-deepzoom-credit small"><Credit m={m} /></p>}
      {info && (
        <aside className="viewer-info" aria-label="Notice de l’image">
          <p className="eyebrow">
            {m.aiGenerated
              ? 'Restitution IA · générée par intelligence artificielle'
              : !depictedLabel(corpus, m) && m.kind === 'photo_contemporaine'
                ? 'Photographie, date inconnue'
                : KIND_LABELS[m.kind]}
            {depictedLabel(corpus, m) && ` · ${depictedLabel(corpus, m)}`}
          </p>
          <h2>{m.title}</h2>
          {m.caption && <p>{m.caption}</p>}
          {rec && rec.hypotheses.length > 0 && (
            <details className="disclosure"><summary>Comment cette image a-t-elle été réalisée ?</summary><ul className="viewer-hyp">{rec.hypotheses.map((h, i) => <li key={i}>{h}</li>)}</ul></details>
          )}
          <p className="small"><Credit m={m} /></p>
          {m.iiifInfoUrl && !m.aiGenerated && <p className="small"><a href={m.iiifInfoUrl.replace(/info\.json$/, 'manifest.json')} target="_blank" rel="noopener noreferrer">Manifeste IIIF</a></p>}
        </aside>
      )}
    </dialog>
  );
}
