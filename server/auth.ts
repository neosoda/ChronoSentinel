import { randomBytes, scrypt as scryptCb, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const scrypt = promisify(scryptCb) as (pw: string, salt: Buffer, len: number, opts: object) => Promise<Buffer>;
const PARAMS = { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };

/** Format : scrypt$<sel base64>$<empreinte base64> */
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const hash = await scrypt(password, salt, 64, PARAMS);
  return `scrypt$${salt.toString('base64')}$${hash.toString('base64')}`;
}

export async function verifyPassword(password: string, stored: string | undefined): Promise<boolean> {
  if (!stored || password.length === 0 || password.length > 1024) return false;
  const parts = stored.split('
}

/** Sessions en mémoire (un seul conteneur) : un redémarrage déconnecte l'administrateur. */
export class Sessions {
  private map = new Map<string, number>();
  constructor(private ttlMs = 8 * 3600 * 1000) {}
  create(): string {
    this.prune();
    const token = randomBytes(32).toString('base64url');
    this.map.set(token, Date.now() + this.ttlMs);
    return token;
  }
  valid(token: string | undefined): boolean {
    if (!token) return false;
    const exp = this.map.get(token);
    if (!exp) return false;
    if (exp < Date.now()) {
      this.map.delete(token);
      return false;
    }
    return true;
  }
  /** Purge des sessions expirées (évite une croissance illimitée de la table). */
  prune(now = Date.now()) {
    for (const [t, exp] of this.map) if (exp < now) this.map.delete(t);
  }
  get size() {
    return this.map.size;
  }
  destroy(token: string | undefined) {
    if (token) this.map.delete(token);
  }
}
);
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const [, saltB64, hashB64] = parts;
  // Le décodeur Base64 de Node est permissif : exiger le format exact produit
  // par hashPassword, notamment une empreinte de 64 octets non vide.
  if (saltB64.length !== 24 || hashB64.length !== 88) return false;
  const salt = Buffer.from(saltB64, 'base64');
  const expected = Buffer.from(hashB64, 'base64');
  if (salt.length !== 16 || expected.length !== 64 ||
      salt.toString('base64') !== saltB64 || expected.toString('base64') !== hashB64) return false;
  const actual = await scrypt(password, salt, 64, PARAMS);
  return timingSafeEqual(expected, actual);
}

/** Sessions en mémoire (un seul conteneur) : un redémarrage déconnecte l'administrateur. */
export class Sessions {
  private map = new Map<string, number>();
  constructor(private ttlMs = 8 * 3600 * 1000) {}
  create(): string {
    this.prune();
    const token = randomBytes(32).toString('base64url');
    this.map.set(token, Date.now() + this.ttlMs);
    return token;
  }
  valid(token: string | undefined): boolean {
    if (!token) return false;
    const exp = this.map.get(token);
    if (!exp) return false;
    if (exp < Date.now()) {
      this.map.delete(token);
      return false;
    }
    return true;
  }
  /** Purge des sessions expirées (évite une croissance illimitée de la table). */
  prune(now = Date.now()) {
    for (const [t, exp] of this.map) if (exp < now) this.map.delete(t);
  }
  get size() {
    return this.map.size;
  }
  destroy(token: string | undefined) {
    if (token) this.map.delete(token);
  }
}
