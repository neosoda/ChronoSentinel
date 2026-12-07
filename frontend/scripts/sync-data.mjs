// Copie les contenus versionnés (racine data/ + données documentaires du dépôt)
// vers frontend/public/data afin qu'ils soient servis statiquement et validés.
// Aucune donnée historique n'est modifiée ici : copie fidèle.
import { cpSync, mkdirSync, readdirSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const frontend = join(here, '..');
const repo = join(frontend, '..');
const out = join(frontend, 'public', 'data');

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

// Contenus applicatifs (racine data/)
for (const f of readdirSync(join(repo, 'data'))) {
  if (f.endsWith('.json')) cpSync(join(repo, 'data', f), join(out, f));
}

// Données documentaires existantes (source de vérité, copiées telles quelles)
const docCopies = [
  ['docs/histoire/donnees/chronologie.json', 'chronologie.json'],
  ['docs/histoire/donnees/affirmations.json', 'affirmations.json'],
  ['docs/histoire/donnees/sources.json', 'sources.json'],
  ['docs/histoire/donnees/sites.geojson', 'sites.geojson'],
  ['docs/cartographie/reperes.geojson', 'reperes.geojson'],
];
for (const [src, name] of docCopies) {
  cpSync(join(repo, src), join(out, name));
}

console.log(`sync-data: ${readdirSync(out).length} fichiers dans public/data`);
