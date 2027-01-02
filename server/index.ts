import './sentry';
import { resolve } from 'node:path';
import { buildApp, DEFAULT_TRUSTED_PROXIES } from './app';

const env = process.env;

/**
 * Mandataires de confiance. Fastify 5 ignore désormais un nombre de sauts (« 1 » ne
 * faisait plus confiance à personne : toutes les connexions semblaient venir de Traefik).
 * Valeurs : liste d'adresses/CIDR/mots-clés proxy-addr, « false » ; un nombre (ancien
 * réglage) ou une valeur vide équivaut aux réseaux privés (défaut, adapté à Coolify).
 */
function parseTrustProxy(v: string | undefined): string | false {
  const t = (v ?? '').trim();
  if (t === 'false' || t === '0') return false;
  if (t === '' || /^\d+$/.test(t) || t === 'true') return DEFAULT_TRUSTED_PROXIES;
  return t;
}
const { app } = await buildApp({
  dataDir: resolve(env.DATA_DIR ?? 'var/data'),
  seedFile: resolve(env.SEED_FILE ?? 'data/seed/corpus.json'),
  webDir: env.WEB_DIR ?? 'dist/web',
  adminPasswordHash: env.ADMIN_PASSWORD_HASH || undefined,
  cookieSecure: env.COOKIE_SECURE ? env.COOKIE_SECURE !== 'false' : env.NODE_ENV === 'production',
  logger: env.LOG !== 'false',
  cartoBasemapKey: env.CARTO_BASEMAP_KEY,
  cartoVerifiedDate: env.CARTO_BASEMAP_VERIFIED_DATE,
  trustProxy: parseTrustProxy(env.TRUST_PROXY),
});

const port = Number(env.PORT ?? 8080);
await app.listen({ port, host: env.HOST ?? '0.0.0.0' });

for (const sig of ['SIGINT', 'SIGTERM'] as const) {
  process.on(sig, () => {
    const force = setTimeout(() => process.exit(1), 10_000);
    force.unref();
    app.close().then(() => process.exit(0));
  });
}
