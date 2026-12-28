/** Composition des pages du livre : papier, texte et images dessinés dans un canevas, avec leurs zones cliquables. */
import { CanvasTexture, SRGBColorSpace } from 'three';
import type { Entree, Planche } from './planches';
import papierUrl from './assets/papier.webp';

/** Zone cliquable, en fractions de la page : un lien du site ou une double page du livre. */
export interface Zone { x: number; y: number; w: number; h: number; texte: string; href?: string; aller?: number }
export interface Page {
  texture: CanvasTexture;
  zones: Zone[];
  designer(n: number): void;
  /** Résolue quand le papier et l'image sont peints. */
  prete: Promise<unknown>;
}
export type Cote = 'g' | 'd';

const L = 1024, H = 1566;
// Encres du livre : reprises des jetons --c-ink-1, --c-ink-3 et --c-copper-ink, assombris pour le papier éclairé.
const ENCRE = '#1d1f1b', GRIS = '#433e33', CUIVRE = '#74391a';
const SERIF = '"Newsreader Variable"', SANS = '"Instrument Sans Variable"';
type C = CanvasRenderingContext2D;

const images = new Map<string, Promise<ImageBitmap>>();
// Décodées hors du fil principal : dessiner une image ne doit pas retenir l'animation.
const charger = (src: string) => {
  let p = images.get(src);
  if (!p) {
    p = fetch(src).then((r) => { if (!r.ok) throw new Error(src); return r.blob(); }).then((b) => createImageBitmap(b));
    p.catch(() => images.delete(src));
    images.set(src, p);
  }
  return p;
};

export const preparer = () => Promise.all([
  charger(papierUrl),
  ...[`400 60px ${SERIF}`, `italic 500 40px ${SERIF}`, `500 30px ${SANS}`].map((f) => document.fonts.load(f)),
]);

function lignes(c: C, texte: string, l: number): string[] {
  const out: string[] = [];
  let cur = '';
  // Les espaces insécables restent attachées ; on ne coupe que sur les espaces ordinaires.
  for (const mot of texte.replace(/ ([;:!?»])/g, '\u00a0$1').replace(/« /g, '«\u00a0').split(' ')) {
    const e = cur ? `${cur} ${mot}` : mot;
    if (cur && c.measureText(e).width > l) { out.push(cur); cur = mot; } else cur = e;
  }
  return [...out, cur];
}
const rogner = (c: C, t: string, l: number) => {
  if (c.measureText(t).width <= l) return t;
  while (t && c.measureText(`${t}…`).width > l) t = t.slice(0, -1);
  return `${t.trimEnd()}…`;
};

export class Atelier {
  private cache = new Map<string, Page>();
  constructor(private planches: Planche[], private echelle: number, private anisotropie: number) {}
  get nombre() { return this.planches.length + 1; }

  page(k: number, cote: Cote): Page {
    const cle = `${k}${cote}`;
    let p = this.cache.get(cle);
    if (p) this.cache.delete(cle);
    else p = this.composer(k, cote);
    this.cache.set(cle, p);
    while (this.cache.size > 10) {
      const [vieux, q] = this.cache.entries().next().value!;
      q.texture.dispose();
      this.cache.delete(vieux);
    }
    return p;
  }

  liberer() { this.cache.forEach((p) => p.texture.dispose()); this.cache.clear(); }

  private composer(k: number, cote: Cote): Page {
    const e = this.echelle, toile = document.createElement('canvas');
    toile.width = Math.round(L * e); toile.height = Math.round(H * e);
    const c = toile.getContext('2d')!;
    const texture = new CanvasTexture(toile);
    texture.colorSpace = SRGBColorSpace; texture.anisotropy = this.anisotropie;
    const zones: Zone[] = [];
    const planche = this.planches[k - 1];
    let designee = -1, papier: ImageBitmap | undefined, image: ImageBitmap | undefined;
    const peindre = () => {
      zones.length = 0;
      c.setTransform(e, 0, 0, e, 0, 0);
      c.globalCompositeOperation = 'source-over';
      c.fillStyle = '#e4dac4'; c.fillRect(0, 0, L, H);
      if (papier) {
        c.save(); c.globalAlpha = 0.45;
        if (cote === 'g') { c.translate(L, 0); c.scale(-1, 1); }
        c.drawImage(papier, 0, 0, L, H); c.restore();
      }
      c.globalCompositeOperation = 'multiply'; c.textBaseline = 'alphabetic'; c.textAlign = 'left';
      if (!planche) { if (cote === 'g') this.titre(c); else this.table(c, zones, designee); }
      else if (cote === 'g') this.recit(c, planche, image);
      else this.reperes(c, planche, zones, designee, k);
      texture.needsUpdate = true;
    };
    peindre();
    const prete = Promise.allSettled([
      charger(papierUrl).then((i) => { papier = i; }),
      cote === 'g' && planche?.image ? charger(planche.image.src).then((i) => { image = i; }) : null,
    ]).then(peindre);
    return { texture, zones, prete, designer: (n) => { if (n !== designee) { designee = n; peindre(); } } };
  }

  private titre(c: C) {
    const x = 455;
    c.textAlign = 'center'; c.fillStyle = ENCRE;
    c.font = `400 122px ${SERIF}`; c.fillText('Champigneulles', x, 560, 760);
    c.font = `italic 400 50px ${SERIF}`; c.fillStyle = CUIVRE; c.fillText('de la Préhistoire à nos jours', x, 645);
    c.fillStyle = ENCRE; c.fillRect(x - 60, 720, 120, 3);
    c.font = `400 42px ${SERIF}`; c.fillStyle = GRIS;
    lignes(c, 'Une double page par époque : ce que l’on sait, les lieux à voir et les événements datés.', 560).forEach((m, i) => c.fillText(m, x, 806 + i * 56));
    c.font = `500 27px ${SANS}`; c.fillText('ChronoSentinel', x, 1400);
  }

  private table(c: C, zones: Zone[], designee: number) {
    const X = 195, l = 725;
    c.fillStyle = ENCRE; c.font = `400 84px ${SERIF}`; c.fillText('Les époques', X, 240);
    this.planches.forEach((p, i) => {
      const y = 350 + i * 98, actif = i === designee;
      c.fillStyle = 'rgba(29,31,27,.3)'; c.fillRect(X, y - 58, l, 1.5);
      c.fillStyle = actif ? CUIVRE : ENCRE; c.font = `500 44px ${SERIF}`; c.fillText(p.nom, X, y);
      const largeur = c.measureText(p.nom).width;
      if (actif) c.fillRect(X, y + 11, largeur, 3);
      c.font = `500 26px ${SANS}`; c.fillStyle = actif ? CUIVRE : GRIS; c.textAlign = 'right';
      c.fillText(rogner(c, p.dates, l - largeur - 14), X + l, y); c.textAlign = 'left';
      zones.push({ x: X / L, y: (y - 58) / H, w: l / L, h: 98 / H, texte: p.nom, aller: i + 1 });
    });
  }

  private recit(c: C, p: Planche, image?: ImageBitmap) {
    const X = 92, l = 740;
    let y = 150;
    if (p.image) {
      const h = 520;
      if (image) {
        // Recadrage calé en bas à droite : le filigrane des restitutions reste entier.
        const r = Math.max(l / image.width, h / image.height), w = l / r, t = h / r;
        c.drawImage(image, image.width - w, image.height - t, w, t, X, y, l, h);
      } else { c.fillStyle = 'rgba(80,60,40,.14)'; c.fillRect(X, y, l, h); }
      y += h + 44;
      let corps = 37;
      do { c.font = `italic 500 ${--corps}px ${SERIF}`; } while (corps > 28 && c.measureText(p.image.legende).width > l);
      c.fillStyle = ENCRE; c.fillText(rogner(c, p.image.legende, l), X, y);
      c.fillStyle = GRIS; c.font = `500 28px ${SANS}`; c.fillText(rogner(c, p.image.mention, l), X, y + 40);
      y += 150;
    } else y += 90;
    let corps = 88;
    do { c.font = `400 ${corps}px ${SERIF}`; } while (c.measureText(p.nom).width > l && --corps > 50);
    c.fillStyle = ENCRE; c.fillText(p.nom, X, y);
    c.font = `600 32px ${SANS}`; c.fillStyle = CUIVRE; c.fillText(p.dates, X, y + 56);
    y += 128;
    c.fillStyle = ENCRE;
    // Le corps se resserre avant de couper : un récit n'est jamais tronqué.
    let t: string[], taille = 44;
    do { c.font = `500 ${taille}px ${SERIF}`; t = lignes(c, p.texte, l); } while (y + t.length * taille * 1.36 > H - 110 && --taille > 28);
    t.forEach((m, i) => c.fillText(m, X, y + i * taille * 1.36));
  }

  private reperes(c: C, p: Planche, zones: Zone[], designee: number, folio: number) {
    const X = 195, l = 725, bas = H - 220;
    let y = 150;
    const liste = (titre: string, entrees: Entree[], place: number) => {
      if (!entrees.length) return;
      c.fillStyle = ENCRE; c.font = `400 58px ${SERIF}`; c.fillText(titre, X, y + 40);
      y += 78;
      for (const en of entrees) {
        c.font = `500 42px ${SERIF}`;
        const t = lignes(c, en.titre, l).slice(0, 2), h = t.length * 47 + 64;
        if (y + h > place) break;
        const actif = zones.length === designee;
        c.fillStyle = 'rgba(29,31,27,.3)'; c.fillRect(X, y, l, 1.5);
        c.fillStyle = actif ? CUIVRE : ENCRE;
        t.forEach((m, i) => { c.fillText(m, X, y + 47 + i * 47); if (actif) c.fillRect(X, y + 56 + i * 47, c.measureText(m).width, 2.5); });
        c.font = `500 28px ${SANS}`; c.fillStyle = actif ? CUIVRE : GRIS;
        c.fillText(rogner(c, en.detail, l), X, y + 40 + t.length * 47);
        zones.push({ x: X / L, y: y / H, w: l / L, h: h / H, texte: `${en.titre}, ${en.detail}`, href: en.href });
        y += h;
      }
      y += 56;
    };
    // Les lieux d'abord, sans prendre toute la page quand des événements suivent.
    liste('Lieux', p.lieux, p.evenements.length ? 800 : bas);
    liste('Événements', p.evenements, bas);
    const actif = zones.length === designee, lien = 'Lire toute l’époque';
    c.font = `500 46px ${SERIF}`; c.fillStyle = CUIVRE; c.fillText(lien, X, H - 150);
    c.fillRect(X, H - 138, c.measureText(lien).width, actif ? 5 : 2);
    zones.push({ x: X / L, y: (H - 205) / H, w: 460 / L, h: 90 / H, texte: `Lire toute l’époque : ${p.nom}`, href: p.href });
    c.font = `500 25px ${SANS}`; c.fillStyle = GRIS; c.textAlign = 'right'; c.fillText(String(folio), X + l, H - 150); c.textAlign = 'left';
  }
}
