/* global document */
/**
 * Fabrique les textures du livre de l'accueil : cuir, dorure de la couverture, plan posé sous le livre.
 * Le contour doré et le plan viennent des géométries du dépôt (IGN Admin Express, OpenStreetMap).
 * Usage : node scripts/livre/textures.mjs (Playwright et son Chromium requis ; PW_CHROMIUM_PATH facultatif).
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const racine = new URL('../../', import.meta.url);
const lire = (p) => readFileSync(new URL(p, racine));
const police = (f) => `data:font/woff2;base64,${lire(`node_modules/@fontsource-variable/newsreader/files/${f}`).toString('base64')}`;
const commune = JSON.parse(lire('data/geo/commune-54115.geojson'));
const reperes = JSON.parse(lire('data/geo/raw/osm-reperes.geojson'));

const browser = await chromium.launch({ executablePath: process.env.PW_CHROMIUM_PATH || undefined });
const page = await browser.newPage();
await page.setContent(`<style>
  @font-face { font-family: N; src: url(${police('newsreader-latin-wght-normal.woff2')}); font-weight: 200 800; }
  @font-face { font-family: N; font-style: italic; src: url(${police('newsreader-latin-wght-italic.woff2')}); font-weight: 200 800; }
</style>`);
page.on('console', (m) => console.log(m.text()));
page.on('pageerror', (e) => { throw e; });

const images = await page.evaluate(async ({ commune, reperes }) => {
  await Promise.all([document.fonts.load('40px N'), document.fonts.load('italic 40px N')]);
  const sorties = {};
  const toile = (l, h) => { const c = document.createElement('canvas'); c.width = l; c.height = h; return [c, c.getContext('2d', { willReadFrequently: true })]; };
  const sauver = (nom, c, q) => { sorties[nom] = c.toDataURL('image/webp', q).split(',')[1]; };
  const reduire = (s, l) => { const [c, g] = toile(l, Math.round((l * s.height) / s.width)); g.imageSmoothingQuality = 'high'; g.drawImage(s, 0, 0, c.width, c.height); return c; };
  let graine = 54115;
  const alea = () => { graine = (graine * 1664525 + 1013904223) >>> 0; return graine / 4294967296; };

  /* ---- Projection locale : la longitude est corrigée par la latitude moyenne. ---- */
  const lignesDe = (g) => ({ Polygon: () => g.coordinates, MultiPolygon: () => g.coordinates.flat(), LineString: () => [g.coordinates], MultiLineString: () => g.coordinates, Point: () => [[g.coordinates]] })[g.type]();
  const contour = lignesDe(commune.features[0].geometry);
  const pts = contour.flat(), k = Math.cos((48.72 * Math.PI) / 180);
  const bx = [Math.min(...pts.map((p) => p[0])), Math.max(...pts.map((p) => p[0]))], by = [Math.min(...pts.map((p) => p[1])), Math.max(...pts.map((p) => p[1]))];
  const projeter = (X, Y, L, H) => {
    const e = Math.min(L / ((bx[1] - bx[0]) * k), H / (by[1] - by[0]));
    const dx = X + (L - (bx[1] - bx[0]) * k * e) / 2, dy = Y + (H - (by[1] - by[0]) * e) / 2;
    return ([lon, lat]) => [dx + (lon - bx[0]) * k * e, dy + (by[1] - lat) * e];
  };
  const tracer = (c, lignes, p, ferme) => { c.beginPath(); for (const l of lignes) { l.forEach((q, i) => c[i ? 'lineTo' : 'moveTo'](...p(q))); if (ferme) c.closePath(); } };
  const repere = (id) => lignesDe(reperes.features.find((f) => f.properties.id === id).geometry);
  const centre = (id) => { const q = repere(id).flat(); return [q.reduce((s, x) => s + x[0], 0) / q.length, q.reduce((s, x) => s + x[1], 0) / q.length]; };

  /* ---- Bruit : grilles aléatoires interpolées, raccordées aux bords. ---- */
  const bruit = (L, H, nx, ny) => {
    const g = Float32Array.from({ length: nx * ny }, alea), o = new Float32Array(L * H), s = (t) => t * t * (3 - 2 * t);
    for (let y = 0; y < H; y++) for (let x = 0; x < L; x++) {
      const u = (x / L) * nx, v = (y / H) * ny, i = u | 0, j = v | 0, a = s(u - i), b = s(v - j), i2 = (i + 1) % nx, j2 = (j + 1) % ny;
      o[y * L + x] = (g[j * nx + i] * (1 - a) + g[j * nx + i2] * a) * (1 - b) + (g[j2 * nx + i] * (1 - a) + g[j2 * nx + i2] * a) * b;
    }
    return o;
  };
  /** Grain du cuir : cellules de Voronoï serrées, creusées à leurs frontières. */
  const grain = (L, H, n) => {
    const nx = n, ny = Math.round((n * H) / L), cx = [], o = new Float32Array(L * H);
    for (let i = 0; i < nx * ny; i++) cx.push([alea(), alea()]);
    for (let y = 0; y < H; y++) for (let x = 0; x < L; x++) {
      const u = (x / L) * nx, v = (y / H) * ny, i = u | 0, j = v | 0; let a = 9, b = 9;
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        const q = cx[((j + dj + ny) % ny) * nx + ((i + di + nx) % nx)], d = Math.hypot(i + di + q[0] - u, j + dj + q[1] - v);
        if (d < a) { b = a; a = d; } else if (d < b) b = d;
      }
      o[y * L + x] = Math.min(1, (b - a) * 2.2);
    }
    return o;
  };
  const relief = (h, L, H, force) => {
    const [c, g] = toile(L, H), im = g.createImageData(L, H);
    for (let y = 0; y < H; y++) for (let x = 0; x < L; x++) {
      const dx = (h[y * L + ((x + 1) % L)] - h[y * L + ((x - 1 + L) % L)]) * force, dy = (h[((y + 1) % H) * L + x] - h[((y - 1 + H) % H) * L + x]) * force;
      const n = 1 / Math.hypot(dx, dy, 1), i = (y * L + x) * 4;
      im.data[i] = (-dx * n * 0.5 + 0.5) * 255; im.data[i + 1] = (dy * n * 0.5 + 0.5) * 255; im.data[i + 2] = (n * 0.5 + 0.5) * 255; im.data[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    return c;
  };

  /* ================================================== Couverture */
  {
    const L = 1024, H = 1600;
    const [, m] = toile(L, H);
    m.strokeStyle = m.fillStyle = '#fff'; m.lineJoin = 'round';
    const cadre = (r, e) => { m.lineWidth = e; m.strokeRect(r + 24, r, L - 2 * r - 24, H - 2 * r); };
    cadre(74, 9); cadre(92, 2.5); cadre(150, 2.5);
    // Coins : un quart de rosace, comme les petits fers des relieurs.
    for (const [x, y, sx, sy] of [[174, 150, 1, 1], [L - 150, 150, -1, 1], [174, H - 150, 1, -1], [L - 150, H - 150, -1, -1]]) {
      m.save(); m.translate(x, y); m.scale(sx, sy); m.lineWidth = 3;
      for (const r of [34, 56]) { m.beginPath(); m.arc(0, 0, r, 0, Math.PI / 2); m.stroke(); }
      for (let a = 0; a <= 4; a++) { m.save(); m.rotate((a * Math.PI) / 8); m.beginPath(); m.ellipse(82, 0, 17, 6, 0, 0, 7); m.fill(); m.restore(); }
      m.restore();
    }
    // Le ban de Champigneulles, son canal et ses ruisseaux.
    const p = projeter(236, 480, 590, 600);
    tracer(m, contour, p, true); m.lineWidth = 8; m.stroke();
    m.save(); m.clip();
    m.lineWidth = 3.4; for (const id of ['osm-ruisseau-bellefontaine', 'osm-ruisseau-saint-barthelemy']) { tracer(m, repere(id), p); m.stroke(); }
    m.lineWidth = 6; tracer(m, repere('osm-canal-marne-rhin'), p); m.stroke();
    m.restore();
    { const [x, y] = p(centre('osm-eglise-saint-epvre')); m.save(); m.translate(x, y); m.beginPath(); for (let i = 0; i < 16; i++) { const r = i % 2 ? 7 : 22, a = (i * Math.PI) / 8; m.lineTo(r * Math.sin(a), -r * Math.cos(a)); } m.fill(); m.restore(); }

    const or = m.getImageData(0, 0, L, H).data;
    const pores = grain(L, H, 150), rides = bruit(L, H, 30, 46), taches = bruit(L, H, 5, 8), fin = bruit(L, H, 256, 400), usure = bruit(L, H, 70, 110);
    const [couleur, c] = toile(L, H), ic = c.createImageData(L, H), [orm, o] = toile(L, H), io = o.createImageData(L, H), h = new Float32Array(L * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < L; x++) {
      const n = y * L + x, i = n * 4, bord = Math.min(x - 24, L - x, y, H - y);
      // Le cuir s'éclaircit sur les bords, là où les mains le prennent.
      const frotte = Math.max(0, 1 - bord / 46) * (0.35 + usure[n]) + Math.max(0, usure[n] - 0.8) * 1.1;
      const dore = (or[i] / 255) * (usure[n] * 0.6 + fin[n] * 0.4 > 0.24 ? 1 : 0.25);
      const t = 0.72 + 0.3 * taches[n] + 0.16 * (pores[n] - 0.6) + 0.1 * (rides[n] - 0.5);
      const f = Math.min(1, frotte * 0.8);
      const cuir = [(29 + 78 * f) * t, (58 + 40 * f) * t, (44 + 6 * f) * t], metal = [226, 172, 98];
      for (let q = 0; q < 3; q++) ic.data[i + q] = cuir[q] * (1 - dore) + metal[q] * dore;
      ic.data[i + 3] = io.data[i + 3] = 255;
      io.data[i] = 255; io.data[i + 1] = (0.5 + 0.2 * (1 - pores[n]) + 0.14 * rides[n]) * 255 * (1 - dore) + 0.34 * 255 * dore; io.data[i + 2] = dore * 235;
      h[n] = pores[n] * 0.34 + rides[n] * 0.9 + fin[n] * 0.1 - (or[i] / 255) * 0.9;
    }
    c.putImageData(ic, 0, 0); o.putImageData(io, 0, 0);
    sauver('couverture', couleur, 0.84); sauver('couverture-orm', reduire(orm, 512), 0.6); sauver('couverture-normale', reduire(relief(h, L, H, 1.5), 768), 0.72);
  }

  /* ================================================== Dos et plat arrière : même cuir, sans dorure sauf les filets du dos */
  {
    const L = 256, H = 1536, [c, g] = toile(L, H), pores = grain(L, H, 38), t = bruit(L, H, 3, 14), im = g.createImageData(L, H);
    for (let n = 0; n < L * H; n++) { const k2 = 0.72 + 0.34 * t[n] + 0.16 * (pores[n] - 0.6); im.data.set([31 * k2, 61 * k2, 46 * k2, 255], n * 4); }
    g.putImageData(im, 0, 0);
    g.fillStyle = '#d6a765'; for (let i = 0; i <= 5; i++) { const y = 120 + i * 258; g.fillRect(0, y, L, 5); g.fillRect(0, y + 13, L, 2); }
    sauver('dos', c, 0.8);
  }

  /* ================================================== Plan posé sur la table */
  {
    const L = 1792, H = 1408, [c, g] = toile(L, H);
    const n1 = bruit(L, H, 6, 5), n2 = bruit(L, H, 300, 240), im = g.createImageData(L, H);
    for (let n = 0; n < L * H; n++) { const v = 0.93 + 0.08 * n1[n] + 0.035 * n2[n]; im.data.set([214 * v, 200 * v, 170 * v, 255], n * 4); }
    g.putImageData(im, 0, 0);
    g.globalCompositeOperation = 'multiply'; g.lineJoin = g.lineCap = 'round';
    const encre = '#3a3327', eau = '#4d7079', p = projeter(120, 190, L - 240, H - 330);
    g.strokeStyle = encre; g.lineWidth = 5; g.strokeRect(40, 40, L - 80, H - 80); g.lineWidth = 1.5; g.strokeRect(54, 54, L - 108, H - 108);
    // Pli de la feuille.
    for (const x of [L / 3, (2 * L) / 3]) { const d = g.createLinearGradient(x - 14, 0, x + 14, 0); d.addColorStop(0, 'rgba(90,75,50,0)'); d.addColorStop(0.5, 'rgba(90,75,50,.32)'); d.addColorStop(1, 'rgba(90,75,50,0)'); g.fillStyle = d; g.fillRect(x - 14, 0, 28, H); }
    tracer(g, contour, p, true); g.fillStyle = 'rgba(120,140,100,.24)'; g.fill();
    g.strokeStyle = 'rgba(150,95,55,.35)'; g.lineWidth = 16; g.stroke(); g.strokeStyle = encre; g.lineWidth = 3.5; g.stroke();
    g.strokeStyle = eau; g.lineWidth = 3; for (const id of ['osm-ruisseau-bellefontaine', 'osm-ruisseau-saint-barthelemy']) { tracer(g, repere(id), p); g.stroke(); }
    g.lineWidth = 9; tracer(g, repere('osm-canal-marne-rhin'), p); g.stroke();
    g.fillStyle = 'rgba(77,112,121,.7)'; for (const id of ['osm-etang-des-brasseries', 'osm-etang-du-moulin', 'osm-bel-etang']) { tracer(g, repere(id), p, true); g.fill(); }
    const nom = (id, texte, dx, dy, taille = 30) => { const [x, y] = p(centre(id)); g.fillStyle = '#7f4525'; g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); g.fillStyle = encre; g.font = `italic ${taille}px N`; g.textAlign = dx < 0 ? 'right' : 'left'; g.fillText(texte, x + dx, y + dy); };
    nom('osm-eglise-saint-epvre', 'Saint-Epvre', -16, 10); nom('osm-maison-forestiere', 'Bellefontaine', -16, -8); nom('osm-fort-de-frouard', 'Fort de Frouard', -16, 8); nom('osm-brasserie', 'Brasserie', -18, -12);
    g.textAlign = 'left'; g.fillStyle = encre; g.font = '500 58px N'; g.fillText('Plan de la commune', 96, 142);
    g.font = '23px N'; g.fillText('Limite communale : IGN', 98, 186); g.fillText('Eaux et repères : © contributeurs OpenStreetMap', 98, 218);
    sauver('plan', c, 0.8);
  }

  /* ================================================== Lumière d'une fenêtre à petits carreaux (gobo du projecteur) */
  {
    const [c, g] = toile(512, 512);
    g.fillStyle = '#1a1712'; g.fillRect(0, 0, 512, 512); g.filter = 'blur(7px)'; g.fillStyle = '#fff';
    for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) g.fillRect(74 + i * 126, 34 + j * 114, 112, 100);
    sauver('fenetre', c, 0.8);
  }
  return sorties;
}, { commune, reperes });

for (const [nom, b64] of Object.entries(images)) {
  const b = Buffer.from(b64, 'base64');
  writeFileSync(new URL(`src/ui/livre/assets/${nom}.webp`, racine), b);
  console.log(nom, `${Math.round(b.length / 1024)} ko`);
}
await browser.close();
