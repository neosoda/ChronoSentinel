/** Prépare une couche privée à vérifier ; n'écrit ni ne publie le corpus. */
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { z } from 'zod';
import { MapLayer, Id } from '../shared/schema';

const Candidate = z.object({
  id: Id, annotationId: z.string().regex(/^[a-f0-9]{16}$/),
  annotationVersion: z.string().regex(/^[a-f0-9]{16}$/),
  title: z.string().min(1).max(200), institution: z.string().min(1).max(160),
  reference: z.string().min(1).max(300), sourceUrl: z.url().refine(u => u.startsWith('https://')),
  credit: z.string().min(1).max(450).refine(s => !/[<>]/.test(s)),
  licence: z.string().min(1).max(200), licenceUrl: z.url().refine(u => u.startsWith('https://')),
  rightsConfirmed: z.literal(true), dateLabel: z.string().min(1).max(200),
  yearStart: z.number().int(), yearEnd: z.number().int(),
  precision: z.string().min(1).max(400), coverage: z.string().min(1).max(500),
  controlPoints: z.number().int().min(4), independentPoints: z.number().int().min(2),
  residualMetres: z.number().finite().nonnegative(),
  sample: z.object({ lon: z.number().min(6.07361).max(6.1799), lat: z.number().min(48.692567).max(48.747201), zoom: z.number().int().min(10).max(18) }),
}).refine(c => c.yearStart <= c.yearEnd, 'Période incohérente');

export function tileAt(lon: number, lat: number, zoom: number) {
  const n = 2 ** zoom;
  return { x: Math.floor((lon + 180) / 360 * n),
    y: Math.floor((1 - Math.asinh(Math.tan(lat * Math.PI / 180)) / Math.PI) / 2 * n) };
}

export async function prepareAllmaps(input: unknown, request: typeof fetch = fetch) {
  const c = Candidate.parse(input);
  // Les annotations Allmaps sont collaboratives : figer la version effectivement revue.
  const versionedId = `${c.annotationId}@${c.annotationVersion}`;
  const annotation = `https://annotations.allmaps.org/maps/${versionedId}`;
  const template = `https://allmaps.xyz/maps/${versionedId}/{z}/{x}/{y}.png`;
  const a = await request(annotation, { signal: AbortSignal.timeout(10000), redirect: 'error' });
  if (!a.ok) throw new Error('Annotation Allmaps inaccessible');
  const obj = await a.json();
  if (!obj || obj.type !== 'Annotation' || obj.body?._allmaps?.version !== annotation) throw new Error('Annotation Allmaps invalide ou version non confirmée');
  const { x, y } = tileAt(c.sample.lon, c.sample.lat, c.sample.zoom);
  const sampleUrl = template.replace('{z}', String(c.sample.zoom)).replace('{x}', String(x)).replace('{y}', String(y));
  const tile = await request(sampleUrl, { signal: AbortSignal.timeout(15000), redirect: 'error' });
  if (!tile.ok || !tile.headers.get('content-type')?.startsWith('image/png')) throw new Error('Tuile PNG indisponible');
  const bytes = new Uint8Array(await tile.arrayBuffer());
  if (bytes.length < 24 || ![137, 80, 78, 71, 13, 10, 26, 10].every((v, i) => bytes[i] === v)) throw new Error('Réponse non PNG');
  return MapLayer.parse({
    id: c.id, status: 'a_verifier', title: c.title, kind: 'raster', group: 'historique',
    tiles: [template], provider: c.institution + ' / Allmaps', attribution: c.credit,
    licence: c.licence, licenceUrl: c.licenceUrl, dateLabel: c.dateLabel,
    yearStart: c.yearStart, yearEnd: c.yearEnd, precision: c.precision,
    coverage: c.coverage, defaultOpacity: .8, minzoom: 10, maxzoom: c.sample.zoom, format: 'png',
    verification: 'Annotation et réponse PNG contrôlées ; contrôle visuel, emprise et revue humaine requis (un PNG peut être diagnostique ou vide).',
    privateNotes: `Source : ${c.sourceUrl} ; cote : ${c.reference} ; annotation : ${annotation} ; points d’appui : ${c.controlPoints} ; points indépendants : ${c.independentPoints} ; résidu déclaré : ${c.residualMetres} m ; tuile de contrôle : ${sampleUrl}`,
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (!process.argv[2]) throw new Error('Usage : npm run prepare:allmaps -- <notice.json>');
  const layer = await prepareAllmaps(JSON.parse(await readFile(process.argv[2], 'utf8')));
  console.log(JSON.stringify(layer, null, 2));
}
