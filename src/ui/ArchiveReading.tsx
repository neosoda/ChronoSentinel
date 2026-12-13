import { useEffect, useRef, useState } from 'react';
import type { Corpus, DocumentItem } from '../../shared/schema';
import { Icon } from './Icon';
import './archive-reading.css';

const TABS = ['Explorer', 'Transcription', 'Traduction', 'Contexte'] as const;
type Tab = (typeof TABS)[number];

/** La photographie authentique est chargée depuis le corpus publié. */
export function ArchiveReading({ document: item, corpus }: { document: DocumentItem; corpus: Corpus }) {
  const reading = item.reading;
  const media = reading?.imageMediaId ? corpus.media.find(m => m.id === reading.imageMediaId && !m.aiGenerated && m.status === 'publie') : undefined;
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const [failed, setFailed] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [tab, setTab] = useState<Tab>('Explorer');
  const [highlight, setHighlight] = useState(true);
  const [focusRequest, setFocusRequest] = useState(0);
  const [fit, setFit] = useState(0);
  const stage = useRef<HTMLDivElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const image = useRef<HTMLImageElement>(null);
  const drag = useRef<{ x: number; y: number; left: number; top: number } | null>(null);
  const url = media?.url;
  const calibrated = !!reading && !!size && size.w === reading.imageWidth && size.h === reading.imageHeight &&
    !!media;
  const region = reading?.region;
  useEffect(() => {
    const node = stage.current;
    if (!node) return;
    const measure = () => setFit(Math.max(0, Math.min(node.clientWidth * .92, node.clientHeight * .92 * (reading?.imageWidth ?? 773) / (reading?.imageHeight ?? 2020))));
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, [reading]);
  useEffect(() => {
    if (!focusRequest || !calibrated || !region || !sheet.current || !stage.current) return;
    const s = stage.current, p = sheet.current;
    s.scrollTo({ left: Math.max(0, p.offsetLeft + p.offsetWidth * (region.x + region.width / 2) - s.clientWidth / 2),
      top: Math.max(0, p.offsetTop + p.offsetHeight * (region.y + region.height / 2) - s.clientHeight / 2) });
  }, [focusRequest, calibrated, region]);
  if (!reading) return null;
  const sources = item.sourceIds.map(id => corpus.sources.find(s => s.id === id)).filter(s => s !== undefined);
  const changeZoom = (value: number) => {
    setZoom(Math.max(1, Math.min(5, value)));
    if (value <= 1) stage.current?.scrollTo({ left: 0, top: 0 });
  };
  const focus = () => { setTab('Explorer'); setHighlight(true); setZoom(3); setFocusRequest(n => n + 1); };
  return <section className="archive-reading" aria-labelledby="archive-reading-title">
    <div className="archive-reading-visual">
      <div className="archive-reading-toolbar" role="group" aria-label="Commandes de la photographie">
        <button className="btn-icon" aria-label="Dézoomer" disabled={!url || failed || zoom <= 1} onClick={() => changeZoom(zoom - .5)}><Icon name="minus" /></button>
        <button className="btn-icon" aria-label="Zoomer" disabled={!url || failed || zoom >= 5} onClick={() => changeZoom(zoom + .5)}><Icon name="plus" /></button>
        <button className="btn btn-quiet" disabled={!url || failed} onClick={() => changeZoom(1)}>Vue entière</button>
        <button className="btn btn-quiet" disabled={!calibrated || failed} onClick={focus}>Voir le passage</button>
        <button className="btn btn-quiet" disabled={!calibrated || failed} aria-pressed={highlight} onClick={() => setHighlight(v => !v)}>Repère</button>
        <output className="small" aria-live="polite">{Math.round(zoom * 100)} % de la vue entière</output>
      </div>
      <div className="archive-reading-stage" ref={stage} tabIndex={0} aria-label="Photographie du document. Flèches pour défiler, plus et moins pour zoomer."
        onKeyDown={e => { if (['+', '=', '-', '0'].includes(e.key)) { e.preventDefault(); changeZoom(e.key === '0' ? 1 : zoom + (e.key === '-' ? -.5 : .5)); } }}
        onPointerDown={e => { if (e.pointerType === 'mouse' && e.button === 0 && zoom > 1 && e.target === image.current) { const s = e.currentTarget; drag.current = { x: e.clientX, y: e.clientY, left: s.scrollLeft, top: s.scrollTop }; s.setPointerCapture(e.pointerId); } }}
        onPointerMove={e => { const d = drag.current; if (d) { e.currentTarget.scrollLeft = d.left + d.x - e.clientX; e.currentTarget.scrollTop = d.top + d.y - e.clientY; } }}
        onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }} onLostPointerCapture={() => { drag.current = null; }}>
        {url && !failed ? <div className="archive-reading-sheet" ref={sheet} style={{ width: fit ? fit * zoom : 'auto' }}>
          <img ref={image} src={url} alt={media?.alt ?? 'Photographie du parchemin'} draggable={false}
            onLoad={e => { setSize({ w: e.currentTarget.naturalWidth, h: e.currentTarget.naturalHeight }); }}
            onError={() => { setFailed(true); setSize(null); }} />
          {calibrated && highlight && region && <button className="archive-reading-region" style={{ left: region.x * 100 + '%', top: region.y * 100 + '%', width: region.width * 100 + '%', height: region.height * 100 + '%' }}
            aria-label="Passage mentionnant Campiniola" onClick={focus} />}
        </div> : <div className="archive-reading-empty">
          <Icon name="archive" size={32} />
          <h2>{failed ? 'Photographie indisponible' : 'Consulter le parchemin'}</h2>
          <p>La photographie ne peut pas être affichée pour le moment. Consultez la source ci-contre.</p>
        </div>}
      </div>
      <div className="archive-reading-credit">
        <p className="small">{reading.imageCredit}</p>
      </div>
    </div>
    <div className="archive-reading-panel">
      <div className="seg" role="group" aria-label="Modes de lecture">{TABS.map(t => <button key={t} aria-pressed={tab === t} onClick={() => setTab(t)}>{t}</button>)}</div>
      <header><p className="eyebrow">Patrimoine écrit · Première mention connue</p><h1 id="archive-reading-title">{item.title}</h1><p className="archive-reading-date">{item.date?.label}</p></header>
      {(tab === 'Explorer' || tab === 'Transcription') && <section>
        <h2>Passage original</h2><p className="archive-reading-excerpt" lang="la">{reading.transcription}</p>
        {calibrated && !failed && <button className="btn btn-quiet" onClick={focus}>Localiser sur le parchemin</button>}
      </section>}
      {(tab === 'Explorer' || tab === 'Traduction') && <section><h2>Traduction française</h2><p className="archive-reading-excerpt">{reading.translation}</p>{item.id === 'doc-charte-gauzelin-938' && <p className="small">Un alleu est un bien foncier possédé en propre.</p>}</section>}
      {(tab === 'Explorer' || tab === 'Contexte') && <section>
        <h2>Ce que nous apprend ce document</h2><ul className="plain-list">{reading.notes.map(note => <li key={note}>{note}</li>)}</ul>
        <p className="archive-reading-date-note">{reading.dateNote}</p>
      </section>}
      <footer className="archive-reading-sources"><h2>Où est conservé le document ?</h2><p>{item.holder} · {item.reference}</p>
                <h3>Pour aller plus loin</h3>
        <ul className="plain-list">{sources.map(s => <li key={s.id}>{s.url ? <a href={s.url} target="_blank" rel="noreferrer">{s.title}</a> : s.title}</li>)}</ul>
      </footer>
    </div>
  </section>;
}
