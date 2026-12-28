/**
 * Cinématique du livre. Le plan de travail est la coupe du volume : x vers la gouttière, y vers le haut.
 * Chaque feuille est une courbe de longueur constante, attachée au dos en P(u), qui suit un arc puis une droite.
 * gamma : angle du dos (90° fermé, 180° à plat). alpha : angle de la moitié gauche du bloc (0 fermé, 180° ouvert).
 */
import { BufferAttribute, BufferGeometry, DynamicDrawUsage, Float32BufferAttribute } from 'three';

export const W = 1, H = 1.53, T = 0.24;
const R = T / 2;
export const NS = 34, NZ = 9;

export const gammaDe = (alpha: number) => Math.PI / 2 + alpha / 2;

/** Point de la feuille `u` à l'abscisse curviligne `s`. */
function point(u: number, s: number, gamma: number, alpha: number, out: { x: number; y: number }) {
  const d0 = gamma - Math.PI / 2;
  if (u <= R) {
    const arc = u * d0;
    if (s < arc) { const a = gamma - s / u; out.x = u * Math.cos(a); out.y = u * Math.sin(a); }
    else { out.x = s - arc; out.y = u; }
    return;
  }
  const v = T - u, arc = v * (alpha - d0), lx = T * Math.cos(gamma), ly = T * Math.sin(gamma);
  const a = s < arc ? gamma - Math.PI + s / v : alpha - Math.PI / 2;
  const reste = Math.max(0, s - arc);
  out.x = lx + v * Math.cos(a) + reste * Math.cos(alpha);
  out.y = ly + v * Math.sin(a) + reste * Math.sin(alpha);
}

const alea = (n: number) => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };

/** Demi-bloc de pages : tranche de tête, tranche de queue et gouttière, avec de légers décalages de feuille à feuille. */
export class DemiBloc {
  static NU = 34;
  geometrie = new BufferGeometry();
  /** Face extérieure du demi-bloc gauche : sans elle, on verrait à travers les pages quand la couverture se lève. */
  garde = new BufferGeometry();
  private pos: BufferAttribute;
  private gauche: boolean;
  constructor(gauche: boolean) {
    this.gauche = gauche;
    this.garde.setAttribute('position', new BufferAttribute(new Float32Array(12), 3).setUsage(DynamicDrawUsage));
    this.garde.setAttribute('uv', new Float32BufferAttribute([0, 0, 1, 0, 0, 1, 1, 1], 2));
    this.garde.setIndex([0, 1, 2, 1, 3, 2]);
    const nu = DemiBloc.NU, uv: number[] = [], idx: number[] = [];
    let base = 0;
    const grille = (cols: number, fu: (j: number) => number, envers: boolean) => {
      for (let i = 0; i <= nu; i++) for (let j = 0; j <= cols; j++) uv.push(fu(j), (gauche ? 0.5 : 0) + (i / nu) * 0.5);
      for (let i = 0; i < nu; i++) for (let j = 0; j < cols; j++) {
        const a = base + i * (cols + 1) + j, b = a + 1, c = a + cols + 1, d = c + 1;
        idx.push(...(envers ? [a, c, b, b, c, d] : [a, b, c, b, d, c]));
      }
      base += (nu + 1) * (cols + 1);
    };
    grille(NS, (j) => j / NS, false); // queue, vers le lecteur
    grille(NS, (j) => 0.37 + (j / NS) * 0.6, true); // tête
    grille(6, (j) => 0.1 + (j / 6) * 0.9, true); // gouttière
    this.pos = new BufferAttribute(new Float32Array(base * 3), 3).setUsage(DynamicDrawUsage);
    this.geometrie.setAttribute('position', this.pos);
    this.geometrie.setAttribute('uv', new Float32BufferAttribute(uv, 2));
    this.geometrie.setIndex(idx);
  }
  poser(alpha: number) {
    const nu = DemiBloc.NU, g = gammaDe(alpha), p = { x: 0, y: 0 };
    let k = 0;
    const cahier = (i: number) => Math.floor(i / 3) + (this.gauche ? 100 : 0);
    const u = (i: number) => this.gauche ? R + 1e-5 + (i / nu) * (R - 1e-5) : (i / nu) * R;
    const dz = (i: number) => alea(cahier(i)) * 0.007 + alea(i * 3.3 + 7) * 0.0025;
    const long = (i: number) => W - alea(cahier(i) + 50) * 0.012 - alea(i * 1.7) * 0.004;
    for (const signe of [1, -1]) for (let i = 0; i <= nu; i++) for (let j = 0; j <= NS; j++) {
      point(u(i), (j / NS) * long(i), g, alpha, p);
      this.pos.setXYZ(k++, p.x, p.y, signe * (H / 2 - dz(i)));
    }
    for (let i = 0; i <= nu; i++) { point(u(i), long(i), g, alpha, p); for (let j = 0; j <= 6; j++) this.pos.setXYZ(k++, p.x, p.y, (j / 3 - 1) * (H / 2 - dz(i))); }
    this.pos.needsUpdate = true;
    this.geometrie.computeVertexNormals();
    this.geometrie.computeBoundingSphere();
    if (!this.gauche) return;
    const q = this.garde.getAttribute('position') as BufferAttribute, z = H / 2 - dz(nu);
    for (const [n, s, zz] of [[0, 0, z], [1, long(nu), z], [2, 0, -z], [3, long(nu), -z]]) { point(T, s, g, alpha, p); q.setXYZ(n, p.x, p.y, zz); }
    q.needsUpdate = true;
    this.garde.computeVertexNormals();
    this.garde.computeBoundingSphere();
  }
}

/** Feuille souple. t = 0 : posée à droite ; t = 1 : posée à gauche. Le bord libre suit le pli avec retard. */
export class Feuille {
  recto = new BufferGeometry();
  verso = new BufferGeometry();
  private pos: BufferAttribute;
  private nor: BufferAttribute;
  private rev: BufferAttribute;
  constructor() {
    const n = (NS + 1) * (NZ + 1), uvR: number[] = [], uvV: number[] = [], idx: number[] = [];
    for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NS; i++) { uvR.push(i / NS, 1 - j / NZ); uvV.push(1 - i / NS, 1 - j / NZ); }
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NS; i++) { const a = j * (NS + 1) + i, b = a + 1, c = a + NS + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
    this.pos = new BufferAttribute(new Float32Array(n * 3), 3).setUsage(DynamicDrawUsage);
    this.nor = new BufferAttribute(new Float32Array(n * 3), 3).setUsage(DynamicDrawUsage);
    this.rev = new BufferAttribute(new Float32Array(n * 3), 3).setUsage(DynamicDrawUsage);
    // Le verso a ses propres normales : le biais d'ombre de three.js suit la normale du sommet, pas la face visible.
    const inverse = idx.map((_, i) => idx[i % 3 === 1 ? i + 1 : i % 3 === 2 ? i - 1 : i]);
    for (const [g, uv, normales, faces] of [[this.recto, uvR, this.nor, idx], [this.verso, uvV, this.rev, inverse]] as const) {
      g.setAttribute('position', this.pos); g.setAttribute('normal', normales); g.setAttribute('uv', new Float32BufferAttribute(uv, 2)); g.setIndex([...faces]);
    }
  }
  /** `hd` et `hg` : hauteur au-dessus de la pile de droite et de celle de gauche. Posée, la feuille épouse exactement la page de repos. */
  poser(t: number, alpha: number, hd = 0.0012, hg = hd, graine = 0) {
    const g = gammaDe(alpha), d0 = g - Math.PI / 2, ds = W / NS, retard = 0.42;
    let x = R * Math.cos(g), y = R * Math.sin(g);
    for (let i = 0; i <= NS; i++) {
      const s = i * ds;
      const avance = (q: number) => { const k = Math.min(1, Math.max(0, t * (1 + retard) - retard * q)); return k * k * (3 - 2 * k); };
      const phi = (q: number) => { const droite = Math.max(0, d0 - q / R), gauche = Math.min(alpha, d0 + q / R); return droite + (gauche - droite) * avance(q); };
      if (i) { const m = phi(s - ds / 2); x += ds * Math.cos(m); y += ds * Math.sin(m); }
      const a = phi(s), nx = -Math.sin(a), ny = Math.cos(a), e = avance(s);
      // Le côté visible change peu à peu, et la feuille n'ondule que là où elle a quitté sa pile : elle ne traverse jamais la page posée.
      const cote = 1 - 2 * e, souple = 4 * e * (1 - e), hauteur = hd + (hg - hd) * e;
      for (let j = 0; j <= NZ; j++) {
        const z = (j / NZ - 0.5) * H;
        // Papier chiffon : ondulation lente, coins qui se relèvent un peu.
        const coin = Math.pow(s, 6) * Math.pow(Math.abs(z / (H / 2)), 4) * 0.022;
        const onde = (0.004 + 0.004 * Math.sin(z * 4.1 + s * 5)) * Math.min(1, s * 3) + coin;
        const h = cote * (hauteur + onde) + souple * 0.012 * Math.sin(z * 2.2 + graine) * s;
        const k = j * (NS + 1) + i;
        this.pos.setXYZ(k, x + nx * h, y + ny * h, z * (1 - 0.002));
      }
    }
    this.pos.needsUpdate = true;
    this.recto.computeVertexNormals();
    this.nor.needsUpdate = true;
    for (let i = 0; i < this.nor.array.length; i++) this.rev.array[i] = -this.nor.array[i];
    this.rev.needsUpdate = true;
    this.recto.computeBoundingSphere();
    this.verso.boundingSphere = this.recto.boundingSphere;
  }
}
