/**
 * Génère l'empreinte scrypt du mot de passe administrateur.
 * Usage : npm run hash-password -- 'mot de passe'   (ou saisie via stdin)
 * Placer la valeur dans ADMIN_PASSWORD_HASH (jamais le mot de passe en clair).
 */
import { hashPassword } from '../server/auth';

let pw = process.argv[2];
if (!pw) {
  const chunks: Buffer[] = [];
  for await (const c of process.stdin) chunks.push(c as Buffer);
  pw = Buffer.concat(chunks).toString('utf8').trim();
}
if (!pw || pw.length < 12 || pw.length > 1024) {
  console.error('Mot de passe requis (12 à 1024 caractères).');
  process.exit(1);
}
console.log(await hashPassword(pw));
