import { resolve } from 'node:path';
import { buildApp } from './app';

const env = process.env;
const { app } = await buildApp({
  dataDir: resolve(env.DATA_DIR ?? 'var/data'),
  seedFile: resolve(env.SEED_FILE ?? 'data/seed/corpus.json'),
  webDir: env.WEB_DIR ?? 'dist/web',
  adminPasswordHash: env.ADMIN_PASSWORD_HASH || undefined,
  cookieSecure: env.COOKIE_SECURE ? env.COOKIE_SECURE !== 'false' : env.NODE_ENV === 'production',
  logger: env.LOG !== 'false',
  trustProxy: env.TRUST_PROXY ? Number(env.TRUST_PROXY) : 1,
});

const port = Number(env.PORT ?? 8080);
await app.listen({ port, host: env.HOST ?? '0.0.0.0' });

for (const sig of ['SIGINT', 'SIGTERM'] as const) {
  process.on(sig, () => {
    app.close().then(() => process.exit(0));
  });
}
