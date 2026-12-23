import { randomBytes, randomUUID } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { brotliCompressSync, gzipSync, constants as zlibConstants } from 'node:zlib';
import Fastify, { type FastifyReply, type FastifyRequest } from 'fastify';
import cookie from '@fastify/cookie';
import helmet from '@fastify/helmet';
import multipart from '@fastify/multipart';
import rateLimit from '@fastify/rate-limit';
import fastifyStatic from '@fastify/static';
import { z, ZodError } from 'zod';
import {
  Corpus,
  ENTITY_TYPES,
  EditorialStatus,
  Place,
  entitySchemas,
} from '../shared/schema';
import { checkIntegrity, placesToGeoJSON, toPublicCorpus } from '../shared/logic';
import { Sessions, verifyPassword } from './auth';
import { cartoBasemap } from './carto';
import { IntegrityError, Store } from './store';

export interface AppOptions {
  dataDir: string;
  seedFile: string;
  webDir?: string;
  adminPasswordHash?: string;
  cookieSecure?: boolean;
  logger?: boolean;
  cartoBasemapKey?: string;
  cartoVerifiedDate?: string;
  /**
   * Mandataires inverses de confiance (adresses, CIDR ou mots-clés proxy-addr séparés
   * par des virgules), ou false. Fastify 5 refuse désormais le comptage de sauts.
   */
  trustProxy?: string | false;
}

/** Traefik (Coolify) joint le conteneur depuis le réseau Docker privé. */
export const DEFAULT_TRUSTED_PROXIES = 'loopback,linklocal,uniquelocal';

const COOKIE = 'cs_session';
const CSRF_HEADER = 'x-chronosentinel';
const MAX_UPLOAD = 20 * 1024 * 1024;

/** Transitions éditoriales : la publication exige une validation préalable. */
export function canTransition(from: string, to: string): boolean {
  if (to === 'publie') return from === 'valide' || from === 'publie';
  return true;
}

class HttpError extends Error {
  constructor(readonly statusCode: number, message: string, readonly details?: unknown) {
    super(message);
  }
}

/** Vrai si l'en-tête Origin est absent ou désigne exactement l'hôte servi (« null » ou URL invalide : refus). */
export function sameOrigin(origin: string | undefined, host: string | undefined): boolean {
  if (origin === undefined) return true;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

/** Choisit l'encodage de compression accepté par le client (br, puis gzip). */
export function pickEncoding(accept: string | undefined): 'br' | 'gzip' | null {
  const accepted = new Set<string>();
  for (const part of (accept ?? '').toLowerCase().split(',')) {
    const [name, ...params] = part.split(';').map((x) => x.trim());
    const q = params.find((x) => x.startsWith('q='));
    if (name && !(q && Number(q.slice(2)) === 0)) accepted.add(name);
  }
  if (accepted.has('br')) return 'br';
  if (accepted.has('gzip')) return 'gzip';
  return null;
}

const slug = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60) || 'element';

function sniff(buf: Buffer): { ext: string; mime: string } | null {
  if (buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return { ext: 'jpg', mime: 'image/jpeg' };
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])))
    return { ext: 'png', mime: 'image/png' };
  if (buf.subarray(0, 4).toString('latin1') === 'RIFF' && buf.subarray(8, 12).toString('latin1') === 'WEBP')
    return { ext: 'webp', mime: 'image/webp' };
  if (buf.subarray(0, 5).toString('latin1') === '%PDF-') return { ext: 'pdf', mime: 'application/pdf' };
  return null;
}

export async function buildApp(opts: AppOptions) {
  const app = Fastify({
    logger: opts.logger ? { level: 'info', redact: ['req.headers.cookie', 'body.password'] } : false,
    bodyLimit: 15 * 1024 * 1024,
    trustProxy: opts.trustProxy ?? DEFAULT_TRUSTED_PROXIES,
  });
  // Corps JSON vide accepté (DELETE/POST sans contenu) ; protection __proto__ conservée.
  const defaultJson = app.getDefaultJsonParser('error', 'error');
  app.removeContentTypeParser('application/json');
  app.addContentTypeParser('application/json', { parseAs: 'string' }, (req, body, done) => {
    const text = String(body);
    if (text.trim() === '') return done(null, undefined);
    return defaultJson(req, text, done);
  });

  const store = new Store(opts.dataDir, opts.seedFile);
  const carto = cartoBasemap(opts.cartoBasemapKey, opts.cartoVerifiedDate);
  await store.init();
  const sessions = new Sessions();
  const cookieSecure = opts.cookieSecure ?? true;

  await app.register(cookie);
  await app.register(rateLimit, { global: false });
  await app.register(multipart, { limits: { fileSize: MAX_UPLOAD, files: 1, fields: 10 } });
  await app.register(helmet, {
    contentSecurityPolicy: {
      useDefaults: false,
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: [
          "'self'", 'data:', 'blob:',
          'https://data.geopf.fr',
          'https://upload.wikimedia.org', 'https://s3.amazonaws.com', 'https://allmaps.xyz',
          ...(carto ? ['https://basemaps.cartocdn.com'] : []),
        ],
        connectSrc: [
          "'self'", 'https://data.geopf.fr',
          'https://vtiles.openhistoricalmap.org', 'https://www.openhistoricalmap.org',
          'https://s3.amazonaws.com', 'https://cadastre.data.gouv.fr', 'https://allmaps.xyz',
          ...(carto ? ['https://basemaps.cartocdn.com'] : []),
        ],
        fontSrc: ["'self'", 'data:'],
        workerSrc: ["'self'", 'blob:'],
        childSrc: ["'self'", 'blob:'],
        frameSrc: ["'none'"],
        objectSrc: ["'none'"],
        baseUri: ["'self'"],
        formAction: ["'self'"],
        frameAncestors: ["'none'"],
      },
    },
    crossOriginEmbedderPolicy: false,
    crossOriginResourcePolicy: { policy: 'same-origin' },
  });

  app.setErrorHandler((err: Error & { statusCode?: number; validation?: unknown }, _req, reply) => {
    if (err instanceof ZodError) {
      return reply.code(400).send({ error: 'Données invalides', issues: err.issues.slice(0, 30) });
    }
    if (err instanceof IntegrityError) {
      return reply.code(409).send({ error: 'Intégrité du corpus', issues: err.issues.slice(0, 30) });
    }
    if (err instanceof HttpError) return reply.code(err.statusCode).send({ error: err.message, details: err.details });
    const code = err.statusCode && err.statusCode >= 400 && err.statusCode < 600 ? err.statusCode : 500;
    if (code >= 500) app.log.error(err);
    return reply.code(code).send({ error: code >= 500 ? 'Erreur interne' : err.message });
  });

  // ------------------------------------------------------------------ public
  app.get('/api/health', async () => ({ ok: true, version: store.version, places: store.corpus.places.length }));

  // Corpus public : calculé et compressé une fois par version, revalidé par ETag.
  const bootId = randomBytes(4).toString('hex');
  let packed: { version: number; etag: string; raw: Buffer; br: Buffer; gzip: Buffer } | null = null;
  const publicPack = () => {
    if (!packed || packed.version !== store.version) {
      const raw = Buffer.from(store.cachedPublic(() => {
        const corpus = toPublicCorpus(store.publicInput());
        if (carto) corpus.mapLayers = [...corpus.mapLayers.filter(l => l.id !== carto.id), carto];
        return JSON.stringify(corpus);
      }));
      packed = {
        version: store.version,
        etag: `"atlas-${bootId}-${store.version}"`,
        raw,
        br: brotliCompressSync(raw, { params: { [zlibConstants.BROTLI_PARAM_QUALITY]: 9 } }),
        gzip: gzipSync(raw, { level: 9 }),
      };
    }
    return packed;
  };
  app.get('/api/atlas', async (req, reply) => {
    const p = publicPack();
    reply
      .header('cache-control', 'no-cache')
      .header('etag', p.etag)
      .header('vary', 'accept-encoding')
      .type('application/json; charset=utf-8');
    if (req.headers['if-none-match'] === p.etag) return reply.code(304).send();
    const enc = pickEncoding(req.headers['accept-encoding']);
    if (enc) return reply.header('content-encoding', enc).send(p[enc]);
    return reply.send(p.raw);
  });

  app.get('/api/atlas/places.geojson', async (_req, reply) => {
    reply
      .type('application/geo+json; charset=utf-8')
      .header('content-disposition', 'attachment; filename="chronosentinel-lieux.geojson"');
    return placesToGeoJSON(toPublicCorpus(store.publicInput()));
  });

  // ------------------------------------------------------------------- admin
  const isAuthed = (req: FastifyRequest) => sessions.valid(req.cookies[COOKIE]);

  async function requireAdmin(req: FastifyRequest, reply: FastifyReply) {
    if (!isAuthed(req)) return reply.code(401).send({ error: 'Authentification requise' });
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      // Protection CSRF : en-tête personnalisé (impossible en formulaire inter-sites) + origine identique.
      if (req.headers[CSRF_HEADER] !== '1') return reply.code(403).send({ error: 'En-tête de sécurité manquant' });
      if (!sameOrigin(req.headers.origin, req.headers.host)) {
        return reply.code(403).send({ error: 'Origine refusée' });
      }
    }
  }

  app.post(
    '/api/admin/login',
    { config: { rateLimit: { max: 5, timeWindow: '1 minute' } } },
    async (req, reply) => {
      if (!opts.adminPasswordHash) throw new HttpError(503, 'Administration désactivée (ADMIN_PASSWORD_HASH absent)');
      if (req.headers[CSRF_HEADER] !== '1') throw new HttpError(403, 'En-tête de sécurité manquant');
      if (!sameOrigin(req.headers.origin, req.headers.host)) throw new HttpError(403, 'Origine refusée');
      const { password } = z.object({ password: z.string().min(1).max(1024) }).parse(req.body);
      if (!(await verifyPassword(password, opts.adminPasswordHash))) {
        await store.log({ action: 'status', summary: 'échec de connexion administrateur' });
        throw new HttpError(401, 'Mot de passe incorrect');
      }
      const token = sessions.create();
      reply.setCookie(COOKIE, token, {
        httpOnly: true, sameSite: 'strict', secure: cookieSecure, path: '/', maxAge: 8 * 3600,
      });
      await store.log({ action: 'status', summary: 'connexion administrateur' });
      return { ok: true };
    },
  );

  app.post('/api/admin/logout', async (req, reply) => {
    if (req.headers[CSRF_HEADER] !== '1') throw new HttpError(403, 'En-tête de sécurité manquant');
    sessions.destroy(req.cookies[COOKIE]);
    reply.clearCookie(COOKIE, { path: '/' });
    return { ok: true };
  });

  app.get('/api/admin/session', async (req) => ({
    authenticated: isAuthed(req),
    enabled: Boolean(opts.adminPasswordHash),
  }));

  await app.register(async (admin) => {
    admin.addHook('preHandler', requireAdmin);

    admin.get('/api/admin/corpus', async () => store.corpus);
    admin.get('/api/admin/integrity', async () => [...checkIntegrity(store.corpus), ...store.publicationIssues(store.corpus)]);

    admin.get('/api/admin/history', async (req) => {
      const q = z
        .object({ type: z.string().max(40).optional(), id: z.string().max(80).optional(), limit: z.coerce.number().int().min(1).max(1000).optional() })
        .parse(req.query);
      return store.history(q);
    });

    const typeParam = z.object({ type: z.enum(ENTITY_TYPES) });
    const idParam = typeParam.extend({ id: z.string().min(1).max(80) });

    admin.post('/api/admin/entities/:type', async (req, reply) => {
      const { type } = typeParam.parse(req.params);
      if (type === 'periods') throw new HttpError(400, 'Les périodes se modifient par import');
      const body = z.record(z.string(), z.unknown()).parse(req.body);
      const now = new Date().toISOString();
      const label = String(body.name ?? body.title ?? 'element');
      const candidate = { status: 'brouillon', ...body, id: body.id ?? slug(label), createdAt: now, updatedAt: now };
      if (candidate.status === 'publie') throw new HttpError(409, 'Un nouvel élément doit être validé avant publication');
      const entity = entitySchemas[type].parse(candidate);
      const created = await store.mutate((c) => {
        const list = c[type] as { id: string }[];
        if (list.some((e) => e.id === entity.id)) throw new HttpError(409, `Identifiant déjà utilisé : ${entity.id}`);
        list.push(entity as { id: string });
        return { result: entity, history: { action: 'create', type, id: entity.id, summary: `création ${type}/${entity.id}`, after: entity } };
      });
      return reply.code(201).send(created);
    });

    admin.put('/api/admin/entities/:type/:id', async (req) => {
      const { type, id } = idParam.parse(req.params);
      const body = z.record(z.string(), z.unknown()).parse(req.body);
      return store.mutate((c) => {
        const list = c[type] as { id: string; status?: string; createdAt?: string }[];
        const idx = list.findIndex((e) => e.id === id);
        if (idx < 0) throw new HttpError(404, 'Élément introuvable');
        const before = list[idx];
        const next = entitySchemas[type].parse({
          ...body, id, createdAt: before.createdAt, updatedAt: new Date().toISOString(),
        }) as { id: string; status?: string };
        if (type !== 'periods' && next.status && before.status && !canTransition(before.status, next.status)) {
          throw new HttpError(409, 'Publication refusée : l’élément doit d’abord être validé');
        }
        list[idx] = next;
        return { result: next, history: { action: 'update', type, id, summary: `modification ${type}/${id}`, before, after: next } };
      });
    });

    admin.post('/api/admin/entities/:type/:id/status', async (req) => {
      const { type, id } = idParam.parse(req.params);
      const { status } = z.object({ status: EditorialStatus }).parse(req.body);
      if (type === 'periods') throw new HttpError(400, 'Les périodes n’ont pas de statut');
      return store.mutate((c) => {
        const list = c[type] as { id: string; status: string; updatedAt?: string }[];
        const e = list.find((x) => x.id === id);
        if (!e) throw new HttpError(404, 'Élément introuvable');
        if (!canTransition(e.status, status)) throw new HttpError(409, 'Publication refusée : l’élément doit d’abord être validé');
        const from = e.status;
        e.status = status;
        e.updatedAt = new Date().toISOString();
        return { result: e, history: { action: 'status', type, id, summary: `statut ${from} → ${status}`, before: from, after: status } };
      });
    });

    admin.delete('/api/admin/entities/:type/:id', async (req) => {
      const { type, id } = idParam.parse(req.params);
      return store.mutate((c) => {
        const list = c[type] as { id: string }[];
        const idx = list.findIndex((e) => e.id === id);
        if (idx < 0) throw new HttpError(404, 'Élément introuvable');
        const [before] = list.splice(idx, 1);
        return { result: { ok: true }, history: { action: 'delete', type, id, summary: `suppression ${type}/${id}`, before } };
      });
    });

    admin.post('/api/admin/upload', async (req) => {
      const file = await req.file();
      if (!file) throw new HttpError(400, 'Fichier manquant');
      const buf = await file.toBuffer();
      if (file.file.truncated) throw new HttpError(413, 'Fichier trop volumineux (20 Mo maximum)');
      const kind = sniff(buf);
      if (!kind) throw new HttpError(415, 'Format refusé : JPEG, PNG, WebP ou PDF uniquement');
      const month = new Date().toISOString().slice(0, 7);
      const dir = join(store.uploadDir, month);
      await mkdir(dir, { recursive: true });
      const name = `${randomUUID()}.${kind.ext}`;
      await writeFile(join(dir, name), buf, { flag: 'wx' });
      const url = `/media/uploads/${month}/${name}`;
      await store.log({ action: 'upload', summary: `téléversement ${url} (${buf.length} octets, ${kind.mime})` });
      return { url, mime: kind.mime, bytes: buf.length, originalName: file.filename.slice(0, 200) };
    });

    admin.get('/api/admin/export/corpus.json', async (_req, reply) => {
      reply.header('content-disposition', `attachment; filename="chronosentinel-corpus-${new Date().toISOString().slice(0, 10)}.json"`);
      return store.corpus;
    });
    admin.get('/api/admin/export/places.geojson', async (_req, reply) => {
      reply.type('application/geo+json').header('content-disposition', 'attachment; filename="chronosentinel-lieux-complet.geojson"');
      return placesToGeoJSON(store.corpus);
    });

    const ImportBody = z.object({
      format: z.enum(['corpus', 'geojson']),
      mode: z.enum(['merge', 'replace']).default('merge'),
      dryRun: z.boolean().default(true),
      data: z.unknown(),
    });
    admin.post('/api/admin/import', async (req) => {
      const body = ImportBody.parse(req.body);
      const report = { created: [] as string[], updated: [] as string[], errors: [] as string[] };
      const apply = (c: Corpus) => {
        if (body.format === 'corpus') {
          const incoming = Corpus.parse(body.data);
          if (body.mode === 'replace') {
            Object.assign(c, incoming);
            report.updated.push('corpus complet remplacé');
            return;
          }
          for (const t of ENTITY_TYPES) {
            const list = c[t] as { id: string }[];
            for (const e of incoming[t] as { id: string }[]) {
              const i = list.findIndex((x) => x.id === e.id);
              if (i >= 0) { list[i] = e; report.updated.push(`${t}/${e.id}`); }
              else { list.push(e); report.created.push(`${t}/${e.id}`); }
            }
          }
          return;
        }
        const fc = z
          .object({
            type: z.literal('FeatureCollection'),
            features: z.array(z.object({ type: z.literal('Feature'), id: z.union([z.string(), z.number()]).optional(), geometry: z.unknown(), properties: z.record(z.string(), z.unknown()).nullable() })),
          })
          .parse(body.data);
        fc.features.forEach((f, n) => {
          const props = f.properties ?? {};
          const name = typeof props.name === 'string' ? props.name : typeof props.nom === 'string' ? props.nom : '';
          const id = typeof props.id === 'string' ? props.id : name ? slug(name) : '';
          if (!id) { report.errors.push(`entité ${n} : propriété id ou name requise`); return; }
          const existing = c.places.find((p) => p.id === id);
          try {
            const geometry = Place.shape.geometry.parse(f.geometry);
            if (existing) {
              existing.geometry = geometry;
              existing.updatedAt = new Date().toISOString();
              report.updated.push(`places/${id}`);
            } else {
              c.places.push(Place.parse({
                id, name: name || id, status: 'brouillon',
                category: props.category ?? 'repere_contemporain',
                summary: typeof props.summary === 'string' ? props.summary : '',
                geometry,
                location: { precision: props.location_precision ?? 'inconnue', certainty: 'inconnu', method: 'Import GeoJSON', sourceIds: [] },
                createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
              }));
              report.created.push(`places/${id}`);
            }
          } catch (e) {
            report.errors.push(`entité ${n} (${id}) : ${e instanceof ZodError ? e.issues.map((i) => `${i.path.join('.')} ${i.message}`).join(' ; ') : String(e)}`);
          }
        });
      };
      if (body.dryRun) {
        const draft = structuredClone(store.corpus);
        apply(draft);
        const parsed = Corpus.safeParse(draft);
        const issues = parsed.success ? [...checkIntegrity(parsed.data), ...store.publicationIssues(parsed.data)] : [];
        return { dryRun: true, ...report, valid: parsed.success && !issues.some((i) => i.level === 'error') && !report.errors.length, issues, schemaIssues: parsed.success ? [] : parsed.error.issues.slice(0, 30) };
      }
      if (body.format === 'geojson') {
        // Pré-contrôle : aucune écriture partielle si une entité est invalide.
        const draft = structuredClone(store.corpus);
        apply(draft);
        if (report.errors.length) throw new HttpError(400, 'Import refusé', report.errors);
        report.created.length = 0; report.updated.length = 0;
      }
      await store.mutate((c) => {
        apply(c);
        return { result: null, history: { action: 'import', summary: `import ${body.format} (${body.mode}) : ${report.created.length} créé(s), ${report.updated.length} modifié(s)` } };
      });
      return { dryRun: false, ...report, valid: true };
    });
  });

  // ----------------------------------------------------------------- statique
  await app.register(fastifyStatic, {
    root: store.uploadDir,
    prefix: '/media/uploads/',
    decorateReply: false,
    index: false,
    // Fichiers téléversés : jamais interprétés comme document actif (PDF, HTML déguisé…).
    setHeaders: (reply) => {
      reply.header('x-content-type-options', 'nosniff');
      reply.header('content-security-policy', "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; sandbox");
      reply.header('cache-control', 'public, max-age=86400');
    },
  });
  const webDir = opts.webDir ? resolve(opts.webDir) : null;
  if (webDir && existsSync(webDir)) {
    await app.register(fastifyStatic, {
      root: webDir,
      prefix: '/',
      wildcard: false,
      // Fichiers .br/.gz produits au build (vite.config.ts) servis selon Accept-Encoding.
      preCompressed: true,
      cacheControl: false,
      setHeaders: (res, path) => {
        // Fichiers fingerprintés par Vite : cache long ; le reste (index.html, géodonnées) revalidé.
        // Restitutions (public/media) : fichiers stables, cache d'une semaine.
        res.header(
          'cache-control',
          /[\\/]assets[\\/]/.test(path) ? 'public, max-age=31536000, immutable' : /[\\/]media[\\/]/.test(path) ? 'public, max-age=604800' : 'no-cache',
        );
      },
    });
    app.setNotFoundHandler((req, reply) => {
      // Seules les pages de l'application reçoivent index.html : un fichier absent (image, script
      // d'un ancien déploiement, robots.txt) doit répondre 404, pas du HTML en 200.
      const path = req.url.split('?')[0];
      const isFile = /^\/(api|assets|media|geo)(\/|$)/.test(path) || /\.[a-z0-9]{2,11}$/i.test(path);
      if ((req.method === 'GET' || req.method === 'HEAD') && !isFile) {
        return reply.type('text/html').header('cache-control', 'no-cache').sendFile('index.html', webDir);
      }
      return reply.code(404).send({ error: 'Introuvable' });
    });
  }

  return { app, store };
}
