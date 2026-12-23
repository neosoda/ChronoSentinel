import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const input = resolve(root, 'resources/archives/cartographie/naudin');
const destination = join(root, 'public/media/cartes/naudin');
const entries = [
  ['c-05_z-03-03', 'c05-z03-03', '180abd697ce40593de00d56bcb7a69e0fba2e84422d60ccefd4a49c4b260193d', 'Bois de Haye, vallées et chemins entre Toul et Nancy.'],
  ['c-06_z-03-01', 'c06-z03-01', 'ad4376bb79c1af9912727dadd006b7ce409d2c5c1ed0447343085bb9570163dd', 'Le bourg de Champigneulles, le vallon boisé et les mentions de Notre-Dame-de-Pitié et du moulin à papier.'],
  ['c-42_z-01-01', 'c42-z01-01', 'f65ae3c5ceace6faa204d6bad01950f572ca0d1064e7b1840eea9d2c7f02b6f7', 'Champigneule, les chemins, la vallée de la Meurthe et le moulin à papier.'],
];
const hash = data => createHash('sha256').update(data).digest('hex');
const read = path => JSON.parse(readFileSync(path, 'utf8'));
const curationFile = join(root, 'data/seed/curation.json');
const corpusFile = join(root, 'data/seed/corpus.json');

if (!process.argv.includes('--publish')) {
  throw new Error('Import public volontaire : relancer avec --publish après avoir pris connaissance des conditions CHR.');
}
const curation = read(curationFile);
const corpus = read(corpusFile);
const prepared = [];
for (const [file, key, digest, caption] of entries) {
  const name = file + '.jpg';
  const candidates = [join(input, 'originaux', name), join(input, name), join(input, 'naudin-travail-prive', 'originaux', name)];
  const original = candidates.find(existsSync);
  if (!original) throw new Error('Original introuvable : ' + candidates.join(' | '));
  const bytes = readFileSync(original);
  if (hash(bytes) !== digest) throw new Error('Empreinte inattendue : ' + original);
  const target = join(destination, name);
  if (existsSync(target) && hash(readFileSync(target)) !== digest) throw new Error('Refus d’écraser : ' + target);
  const sourceId = 'src-naudin-' + key;
  const doc = curation.documents.find(d => d.id === 'doc-naudin-' + key && d.status === 'publie');
  const source = curation.extraSources.find(s => s.id === sourceId && s.status === 'publie');
  if (!doc || !source || !corpus.documents.some(d => d.id === doc.id) || !corpus.sources.some(s => s.id === sourceId)) throw new Error('Notice absente : ' + key);
  const record = {
    id: 'media-naudin-' + key, status: 'publie', kind: 'carte', title: doc.title,
    url: '/media/cartes/naudin/' + name, pageUrl: doc.url,
    alt: caption, caption, dateLabel: 'Campagne de levés 1728–1739 ; date individuelle inconnue',
    year: null, author: 'Atelier des Naudin',
    licence: 'Carte historique du domaine public ; conditions de la numérisation CHR à vérifier',
    credit: doc.holder + ' — Comité d’Histoire Régionale, ' + doc.reference.split(' · ')[0],
    aiGenerated: false, viewpoint: null, placeIds: [...doc.placeIds], sourceIds: [sourceId],
  };
  for (const data of [curation, corpus]) {
    const current = data.media.find(m => m.id === record.id);
    if (current && Object.entries(record).some(([k, v]) => JSON.stringify(current[k]) !== JSON.stringify(v))) throw new Error('Média déjà modifié : ' + record.id);
    if (record.placeIds.some(id => !data.places.some(p => p.id === id && p.status === 'publie'))) throw new Error('Lieu absent ou retiré : ' + key);
  }
  prepared.push({ target, bytes, record });
}
// Tous les contrôles précèdent les écritures. Les originaux ne sont jamais modifiés.
mkdirSync(destination, { recursive: true });
for (const { target, bytes, record } of prepared) {
  if (!existsSync(target)) writeFileSync(target, bytes, { flag: 'wx' });
  if (!curation.media.some(m => m.id === record.id)) curation.media.push(record);
  if (!corpus.media.some(m => m.id === record.id)) corpus.media.push({ createdAt: '2026-12-23', updatedAt: '2026-12-23', ...record });
  for (const data of [curation, corpus]) {
    for (const place of data.places.filter(p => record.placeIds.includes(p.id))) {
      place.mediaIds ??= [];
      if (!place.mediaIds.includes(record.id)) place.mediaIds.push(record.id);
    }
  }
}
writeFileSync(curationFile, JSON.stringify(curation, null, 2) + '\n');
writeFileSync(corpusFile, JSON.stringify(corpus, null, 1) + '\n');
console.log('3 cartes Naudin importées, SHA-256 conformes. Exécuter npm run validate:data avant commit.');
