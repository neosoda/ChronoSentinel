/**
 * Valide un corpus (schéma + intégrité). Usage : npm run validate:data [-- fichier.json]
 */
import { readFileSync } from 'node:fs';
import { Corpus } from '../shared/schema';
import { checkIntegrity, toPublicCorpus } from '../shared/logic';

const file = process.argv[2] ?? 'data/seed/corpus.json';
const parsed = Corpus.safeParse(JSON.parse(readFileSync(file, 'utf8')));
if (!parsed.success) {
  for (const i of parsed.error.issues.slice(0, 50)) console.error(`[schéma] ${i.path.join('.')} : ${i.message}`);
  process.exit(1);
}
const issues = checkIntegrity(parsed.data);
for (const i of issues) console.log(`[${i.level}] ${i.entity} : ${i.message}`);
const pub = toPublicCorpus(parsed.data);
const leaks = JSON.stringify(pub).includes('privateNotes') || pub.researchNotes.length > 0;
if (leaks) console.error('[sécurité] le corpus public contient des données privées');
console.log(`${file} : ${parsed.data.places.length} lieux (${pub.places.length} publics), ${issues.length} remarque(s).`);
process.exit(issues.some((i) => i.level === 'error') || leaks ? 1 : 0);
