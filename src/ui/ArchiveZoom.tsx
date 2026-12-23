import { useEffect, useRef, useState } from 'react';
import type OpenSeadragon from 'openseadragon';
import type { Media } from '../../shared/schema';
import { Icon } from './Icon';

/** Chargement différé : aucun moteur de zoom supplémentaire sur les pages ordinaires. */
export function ArchiveZoom({ media }: { media: Media }) {
  const host = useRef<HTMLDivElement>(null);
  const viewer = useRef<OpenSeadragon.Viewer | null>(null);
  const point = useRef<typeof OpenSeadragon.Point | null>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const element = host.current;
    if (!element) return;
    let active = true;
    const controller = new AbortController();
    setReady(false);
    setFailed(false);
    void import('openseadragon').then(async ({ default: OSD }) => {
      if (!active) return;
      const v = OSD({ element, showNavigationControl: false, showNavigator: false,
        constrainDuringPan: true, visibilityRatio: 1, maxZoomPixelRatio: 2,
        drawer: 'canvas', animationTime: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 0.6 });
      viewer.current = v;
      point.current = OSD.Point;
      v.addHandler('open', () => { if (active) setReady(true); });
      v.setKeyboardNavEnabled(false);
      let usingIIIF = false;
      const openImage = () => { usingIIIF = false; v.open({ tileSource: { type: 'image', url: media.url } }); };
      v.addHandler('open-failed', () => {
        if (!active) return;
        if (usingIIIF) openImage();
        else setFailed(true);
      });
      if (media.iiifInfoUrl) {
        try {
          const response = await fetch(media.iiifInfoUrl, { signal: controller.signal, credentials: 'same-origin' });
          if (!response.ok) throw new Error('IIIF indisponible');
          const info = await response.json();
          if (!active) return;
          const base = new URL(media.iiifInfoUrl, window.location.origin).href.replace(/\/info\.json$/, '');
          // Les pyramides locales restent utilisables sur l'hôte de recette.
          if (!Number.isInteger(info.width) || !Number.isInteger(info.height) || !Array.isArray(info.tiles)) throw new Error('Métadonnées IIIF invalides');
          usingIIIF = true;
          v.open({ tileSource: { ...info, '@id': base, id: base } });
        } catch {
          if (active) openImage();
        }
      } else {
        openImage();
      }
    }).catch(() => { if (active) setFailed(true); });
    return () => {
      active = false;
      controller.abort();
      viewer.current?.destroy();
      viewer.current = null;
      point.current = null;
    };
  }, [media.url, media.iiifInfoUrl]);

  const zoom = (factor: number) => viewer.current?.viewport?.zoomBy(factor).applyConstraints();
  const home = () => viewer.current?.viewport?.goHome();
  const pan = (x: number, y: number) => {
    const v = viewer.current?.viewport;
    const Point = point.current;
    if (v && Point) v.panBy(new Point(x / v.getZoom(), y / v.getZoom())).applyConstraints();
  };
  return <div className="archive-deepzoom" role="group" aria-label="Zoom détaillé de l’archive"
    onKeyDown={e => {
      if (!ready || e.target instanceof HTMLButtonElement) return;
      if (['+', '=', '-', '0', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
        e.preventDefault(); e.stopPropagation();
        if (e.key === '+' || e.key === '=') zoom(1.5);
        else if (e.key === '-') zoom(1 / 1.5);
        else if (e.key === '0') home();
        else pan(e.key === 'ArrowLeft' ? -.15 : e.key === 'ArrowRight' ? .15 : 0,
          e.key === 'ArrowUp' ? -.15 : e.key === 'ArrowDown' ? .15 : 0);
      }
    }}>
    <div ref={host} className="archive-deepzoom-canvas" tabIndex={0} role="img"
      aria-label={media.alt + '. Utilisez les flèches pour vous déplacer, plus et moins pour zoomer.'} />
    {!ready && !failed && <p className="archive-deepzoom-state" role="status">Chargement du zoom détaillé…</p>}
    {failed && <p className="archive-deepzoom-state" role="status">Zoom détaillé indisponible. Désactivez-le pour revenir à l’image.</p>}
    <div className="archive-deepzoom-tools" role="group" aria-label="Commandes du zoom détaillé">
      <button className="btn-icon" disabled={!ready || failed} onClick={() => zoom(1 / 1.5)} aria-label="Dézoomer en détail"><Icon name="minus" /></button>
      <button className="btn-icon" disabled={!ready || failed} onClick={() => zoom(1.5)} aria-label="Zoomer en détail"><Icon name="plus" /></button>
      <button className="btn-icon" disabled={!ready || failed} onClick={home} aria-label="Revenir à la vue entière"><Icon name="home" /></button>
    </div>
  </div>;
}
