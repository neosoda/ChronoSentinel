// Validation du contrat de données (docs/ARCHITECTURE.md) :
// schémas légers, unicité des id, références croisées, coordonnées WGS84,
// existence des médias référencés. Exporté pour les tests vitest.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const frontend = join(here, '..');
const repo = join(frontend, '..');

export function validateData(root = frontend) {
  const errors = [];
  const dataDir = join(root, 'public', 'data');
  const mediaDir = join(root, 'public', 'media');
  const load = (name) => JSON.parse(readFileSync(join(dataDir, name), 'utf8'));

  const periods = load('periods.json').periods;
  const places = load('places.json').places;
  const scenes = load('scenes.json').scenes;
  const pois = load('pois.json').pois;
  const visits = load('visits.json').visits;
  const comparisons = load('comparisons.json').comparisons;
  const gallery = load('gallery.json').items;
  const stories = load('stories.json').stories;
  const timeline = load('chronologie.json').timeline;
  const claims = load('affirmations.json').claims;
  const sources = load('sources.json').sources;
  const reperes = JSON.parse(readFileSync(join(dataDir, 'reperes.geojson'), 'utf8'));

  const uniq = (arr, label) => {
    const seen = new Set();
    for (const item of arr) {
      if (!item.id) errors.push(`${label}: entrée sans id`);
      else if (seen.has(item.id)) errors.push(`${label}: id dupliqué ${item.id}`);
      else seen.add(item.id);
    }
  };
  uniq(periods, 'periods'); uniq(places, 'places'); uniq(scenes, 'scenes');
  uniq(pois, 'pois'); uniq(visits, 'visits'); uniq(comparisons, 'comparisons');
  uniq(gallery, 'gallery'); uniq(stories, 'stories'); uniq(timeline, 'timeline');
  uniq(claims, 'claims'); uniq(sources, 'sources');

  const periodIds = new Set(periods.map((p) => p.id));
  const placeIds = new Set(places.map((p) => p.id));
  const sceneIds = new Set(scenes.map((s) => s.id));
  const poiIds = new Set(pois.map((p) => p.id));
  const visitIds = new Set(visits.map((v) => v.id));
  const galleryIds = new Set(gallery.map((g) => g.id));
  const timelineIds = new Set(timeline.map((t) => t.id));
  const claimIds = new Set(claims.map((c) => c.id));
  const sourceIds = new Set(sources.map((s) => s.id));

  const ref = (value, set, label) => {
    if (value == null) return;
    for (const id of Array.isArray(value) ? value : [value]) {
      if (!set.has(id)) errors.push(`${label}: référence inconnue ${id}`);
    }
  };

  for (const p of periods) {
    ref(p.placeIds, placeIds, `period ${p.id}`);
    ref(p.timelineIds, timelineIds, `period ${p.id}`);
  }
  for (const p of places) {
    ref(p.periodeId, periodIds, `place ${p.id}`);
    ref(p.claimIds, claimIds, `place ${p.id}`);
    ref(p.sourceIds, sourceIds, `place ${p.id}`);
    ref(p.visitIds, visitIds, `place ${p.id}`);
    ref(p.galerieIds, galleryIds, `place ${p.id}`);
    for (const r of p.reperes ?? []) {
      if (!Array.isArray(r.coords) || r.coords.length !== 2) errors.push(`place ${p.id}: repère ${r.id} sans coordonnées`);
      checkLonLat(r.coords, `repère ${r.id}`);
    }
    for (const z of p.zones ?? []) {
      for (const c of z.polygon) checkLonLat(c, `zone ${z.id}`);
    }
  }
  for (const s of scenes) {
    ref(s.visitId, visitIds, `scene ${s.id}`);
    for (const h of s.hotspots) ref(h.poiId, poiIds, `scene ${s.id}`);
    ref(s.sourceIds, sourceIds, `scene ${s.id}`);
    if (!existsSync(join(root, 'public', s.image))) errors.push(`scene ${s.id}: média introuvable ${s.image}`);
    if (s.crop && (s.crop.w <= 0 || s.crop.h <= 0)) errors.push(`scene ${s.id}: crop invalide`);
  }
  for (const v of visits) {
    ref(v.placeId, placeIds, `visit ${v.id}`);
    ref(v.periodeId, periodIds, `visit ${v.id}`);
    ref(v.sceneIds, sceneIds, `visit ${v.id}`);
    ref(v.sourceIds, sourceIds, `visit ${v.id}`);
  }
  for (const c of comparisons) {
    ref(c.placeId, placeIds, `comparison ${c.id}`);
    ref(c.sceneId, sceneIds, `comparison ${c.id}`);
    ref(c.sourceIds, sourceIds, `comparison ${c.id}`);
    ref(c.claimIds, claimIds, `comparison ${c.id}`);
    if (!['aligned', 'side-by-side', 'documentary'].includes(c.mode)) errors.push(`comparison ${c.id}: mode inconnu ${c.mode}`);
    if (c.mode === 'aligned' && !c.contemporaryViewId) errors.push(`comparison ${c.id}: mode aligned sans vue contemporaine`);
  }
  for (const g of gallery) {
    ref(g.placeId, placeIds, `gallery ${g.id}`);
    if (!existsSync(join(root, 'public', g.file))) errors.push(`gallery ${g.id}: média introuvable ${g.file}`);
  }
  for (const st of stories) {
    ref(st.placeId, placeIds, `story ${st.id}`);
    ref(st.claimIds, claimIds, `story ${st.id}`);
    ref(st.sourceIds, sourceIds, `story ${st.id}`);
  }
  for (const t of timeline) ref(t.claimIds, claimIds, `timeline ${t.id}`);
  for (const c of claims) ref(c.sourceIds, sourceIds, `claim ${c.id}`);

  for (const f of reperes.features) {
    const g = f.geometry;
    if (!g) continue;
    const coords = g.type === 'Point' ? [g.coordinates] : g.type === 'LineString' ? g.coordinates : g.coordinates.flat();
    for (const c of coords) checkLonLat(c, `reperes ${f.id ?? f.properties?.id}`);
  }

  function checkLonLat(c, label) {
    if (!c || c.length !== 2 || !Number.isFinite(c[0]) || !Number.isFinite(c[1])) {
      errors.push(`${label}: coordonnées invalides`);
      return;
    }
    const [lon, lat] = c;
    if (lon < 5.5 || lon > 7.2 || lat < 48.0 || lat > 49.3) errors.push(`${label}: coordonnées hors WGS84 secteur Champigneulles (${lon}, ${lat})`);
  }

  // Médias présents
  const mediaCount = existsSync(mediaDir) ? readdirSync(mediaDir).length : 0;
  if (mediaCount === 0) errors.push('aucun média dans public/media');

  return { errors, counts: { periods: periods.length, places: places.length, scenes: scenes.length, pois: pois.length, visits: visits.length, comparisons: comparisons.length, gallery: gallery.length, stories: stories.length, timeline: timeline.length, claims: claims.length, sources: sources.length, media: mediaCount } };
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isMain) {
  const { errors, counts } = validateData();
  console.log('validate-data:', JSON.stringify(counts));
  if (errors.length) {
    for (const e of errors) console.error('ERREUR:', e);
    process.exit(1);
  }
  console.log('validate-data: OK, aucune erreur');
}
