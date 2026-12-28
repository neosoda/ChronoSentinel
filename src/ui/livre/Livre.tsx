import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Corpus } from '../../../shared/schema';
import { linkProps, navigate, paths } from '../../app/router';
import { AiNotice } from '../Figure';
import { Icon } from '../Icon';
import { planches, type Planche } from './planches';
import type { LivreScene, Reactions } from './scene';
import portraitUrl from './assets/portrait.webp';
import portraitMobileUrl from './assets/portrait-mobile.webp';
import './livre.css';

type Etat = Parameters<Reactions['etat']>[0];
const FERME: Etat = { phase: 'ferme', planche: 0, cote: 'd' };

function webgl2() {
  try {
    const c = document.createElement('canvas').getContext('webgl2');
    c?.getExtension('WEBGL_lose_context')?.loseContext();
    return Boolean(c);
  } catch { return false; }
}

/**
 * Ouverture de l'accueil : un registre relié que l'on ouvre et feuillette, une double page par époque.
 * L'image fixe s'affiche d'abord ; la scène 3D la remplace dès qu'elle est prête. Sans WebGL 2, l'image
 * reste et les liens suffisent. Le contenu des pages est doublé en HTML pour le clavier et les lecteurs d'écran.
 */
export function Livre({ corpus }: { corpus: Corpus }) {
  const pages = useMemo(() => planches(corpus), [corpus]);
  const [possible] = useState(webgl2);
  const [panne, setPanne] = useState(false);
  const [prete, setPrete] = useState(false);
  const [attente, setAttente] = useState(false);
  const [etat, setEtat] = useState<Etat>(FERME);
  const racine = useRef<HTMLElement>(null);
  const hote = useRef<HTMLDivElement>(null);
  const scene = useRef<LivreScene | null>(null);
  const chargement = useRef<Promise<LivreScene | null> | null>(null);
  const vivant = useRef(false);
  const actif = possible && !panne;

  const charger = useCallback(() => {
    if (chargement.current) return chargement.current;
    // Un chargement abandonné (page quittée, puis revenue) ne doit pas poser une seconde scène.
    const courant = () => vivant.current && chargement.current === promesse;
    const promesse: Promise<LivreScene | null> = import('./scene')
      .then((m) => m.creerScene(hote.current!, pages, {
        etat: setEtat,
        suivre: navigate,
        panne: () => { setPanne(true); setEtat(FERME); },
      }, {
        leger: matchMedia('(max-width: 60rem), (pointer: coarse)').matches,
        fixe: matchMedia('(prefers-reduced-motion: reduce)').matches,
      }))
      .then((s) => {
        if (!courant()) { s.detruire(); return null; }
        scene.current = s; setPrete(true);
        return s;
      })
      .catch((e: unknown) => { if (courant()) { console.warn('Livre 3D indisponible', e); setPanne(true); } return null; });
    chargement.current = promesse;
    return promesse;
  }, [pages]);

  useEffect(() => {
    vivant.current = true;
    if (!actif) return;
    // Après l'affichage de la page : la scène ne retarde ni l'image d'ouverture ni la lecture.
    let minuterie = 0;
    const lancer = () => { minuterie = window.setTimeout(charger, 600); };
    // Réseau lent ou économie de données : la scène (environ 1,2 Mo) attend que l'on demande à ouvrir le livre.
    const reseau = (navigator as { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
    if (!reseau?.saveData && !/[23]g/.test(reseau?.effectiveType ?? '')) { if (document.readyState === 'complete') lancer(); else window.addEventListener('load', lancer, { once: true }); }
    return () => {
      vivant.current = false;
      window.clearTimeout(minuterie); window.removeEventListener('load', lancer);
      scene.current?.detruire(); scene.current = null; chargement.current = null;
    };
  }, [actif, charger]);

  const ouvrir = () => {
    setAttente(true);
    void charger().then((s) => { setAttente(false); s?.ouvrir(); });
  };

  const agir = useCallback((f: (s: LivreScene) => void) => { if (scene.current) f(scene.current); }, []);

  const { phase, planche } = etat;
  const ouvert = phase === 'ouvert';
  // Le clavier suit le livre : la commande qui disparaît cède la place à la suivante.
  const avant = useRef(phase);
  useEffect(() => {
    const de = avant.current;
    avant.current = phase;
    if (de === phase || phase === 'mouvement') return;
    const f = document.activeElement;
    if (f && f !== document.body && !racine.current?.contains(f)) return;
    // Un bouton qui réapparaît n'accepte le focus qu'une fois sa transition de visibilité commencée.
    const t = window.setTimeout(() => racine.current?.querySelector<HTMLElement>(ouvert ? '[data-suivante]' : '[data-ouvrir]')?.focus({ preventScroll: true }), 60);
    return () => window.clearTimeout(t);
  }, [phase, ouvert]);

  useEffect(() => {
    if (!ouvert) return;
    const f = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest('input, textarea, select, dialog, [role="dialog"]') || window.scrollY > window.innerHeight * 0.5) return;
      if (e.key === 'ArrowRight') scene.current?.pas(1);
      else if (e.key === 'ArrowLeft') scene.current?.pas(-1);
      else if (e.key === 'Escape') scene.current?.fermer();
    };
    window.addEventListener('keydown', f);
    return () => window.removeEventListener('keydown', f);
  }, [ouvert]);

  return (
    <section ref={racine} className="livre" data-phase={phase} data-scene={prete && !panne ? 'prete' : 'image'} aria-labelledby="livre-titre">
      <picture className="livre-image">
        <source media="(max-aspect-ratio: 95/100)" srcSet={portraitMobileUrl} />
        <img src={portraitUrl} width={2520} height={1417} fetchPriority="high" alt="Un grand livre relié de cuir vert, orné du contour doré de Champigneulles, posé sur un plan de la commune." />
      </picture>
      <div ref={hote} className="livre-scene" />
      <div className="livre-voile" aria-hidden="true" />

      <div className="livre-titre wrap-wide">
        <h1 id="livre-titre">Champigneulles</h1>
        <p>Explorez les lieux. Traversez les siècles.</p>
        <div className="livre-actions">
          {actif && (
            <button className="btn btn-primary btn-lg" data-ouvrir onClick={ouvrir} aria-busy={attente}>
              {attente ? 'Ouverture du livre…' : 'Ouvrir le livre'}
            </button>
          )}
          <a className={`btn btn-lg ${actif ? 'btn-ghost' : 'btn-primary'}`} {...linkProps(paths.map())}>Explorer la carte</a>
          <a className="btn btn-ghost btn-lg" {...linkProps(paths.periods)}>Parcourir les époques</a>
        </div>
      </div>

      {ouvert && <Pupitre pages={pages} planche={planche} cote={etat.cote} agir={agir} />}
    </section>
  );
}

function Pupitre({ pages, planche, cote, agir }: { pages: Planche[]; planche: number; cote: Etat['cote']; agir: (f: (s: LivreScene) => void) => void }) {
  const p = pages[planche - 1];
  const regle = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const r = regle.current, b = r?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (r && b) r.scrollTo({ left: b.offsetLeft - (r.clientWidth - b.offsetWidth) / 2, behavior: 'smooth' });
  }, [planche]);
  // Écran étroit : une seule page est visible à la fois (même seuil que la scène).
  const etroit = window.innerWidth / window.innerHeight < 0.95;
  return (
    <div className="pupitre">
      <div className="pupitre-haut">
        {p?.image?.ia && (!etroit || cote === 'g') && <AiNotice compact />}
        <button className="btn btn-sm btn-ghost" onClick={() => agir((s) => s.fermer())}>Refermer le livre</button>
      </div>
      <nav className="pupitre-barre" aria-label="Pages du livre">
        <button className="btn-icon" onClick={() => agir((s) => s.pas(-1))} disabled={planche === 0 && (!etroit || cote === 'g')} aria-label="Page précédente"><Icon name="left" /></button>
        <div className="pupitre-regle" ref={regle}>
          <button aria-pressed={planche === 0} onClick={() => agir((s) => s.aller(0, 'd'))}>Les époques</button>
          {pages.map((x, i) => <button key={x.id} aria-pressed={planche === i + 1} onClick={() => agir((s) => s.aller(i + 1))}>{x.nom}</button>)}
        </div>
        <button className="btn-icon" data-suivante onClick={() => agir((s) => s.pas(1))} disabled={planche === pages.length && (!etroit || cote === 'd')} aria-label="Page suivante"><Icon name="right" /></button>
      </nav>
      {/* Double HTML des pages dessinées : lu par les lecteurs d'écran, visible au clavier quand un lien prend le focus. */}
      <div className="livre-texte">
        <p aria-live="polite">{p ? `${p.nom}, ${p.dates}` : 'Table des époques'}</p>
        {p && (
          <>
            <p>{p.texte}</p>
            {p.image && <p>{p.image.legende}. {p.image.mention}.</p>}
            <ul aria-label={`Lieux et événements : ${p.nom}`}>
              {[...p.lieux, ...p.evenements].map((e, i) => <li key={i}><a {...linkProps(e.href)}>{e.titre}, {e.detail}</a></li>)}
            </ul>
            <a {...linkProps(p.href)}>Lire toute l’époque : {p.nom}</a>
          </>
        )}
      </div>
    </div>
  );
}
