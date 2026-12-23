import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { brotliCompressSync, brotliDecompressSync } from 'node:zlib';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { buildApp, canTransition, pickEncoding, sameOrigin } from '../../server/app';
import { hashPassword, Sessions, verifyPassword } from '../../server/auth';

const PASSWORD = 'mot-de-passe-de-test-123';
let app: Awaited<ReturnType<typeof buildApp>>['app'];
let dataDir: string;
let cookie = '';
const H = { 'x-chronosentinel': '1' };

beforeAll(async () => {
  dataDir = mkdtempSync(join(tmpdir(), 'cs-test-'));
  ({ app } = await buildApp({
    dataDir,
    seedFile: 'data/seed/corpus.json',
    adminPasswordHash: await hashPassword(PASSWORD),
    cookieSecure: false,
  }));
  const res = await app.inject({ method: 'POST', url: '/api/admin/login', headers: H, payload: { password: PASSWORD } });
  expect(res.statusCode).toBe(200);
  const set = res.headers['set-cookie'];
  cookie = String(Array.isArray(set) ? set[0] : set).split(';')[0];
});
afterAll(() => app.close());

const admin = (method: 'GET' | 'POST' | 'PUT' | 'DELETE', url: string, payload?: unknown) =>
  app.inject({ method, url, headers: { ...H, cookie }, payload: payload as object });

describe('authentification', () => {
  it('vérifie les empreintes scrypt', async () => {
    const h = await hashPassword('abcdefghijkl');
    expect(await verifyPassword('abcdefghijkl', h)).toBe(true);
    expect(await verifyPassword('mauvais', h)).toBe(false);
    expect(await verifyPassword('x', undefined)).toBe(false);
  });
  it('refuse les empreintes scrypt mal formées et les mots de passe hors limites', async () => {
    const valid = await hashPassword(PASSWORD);
    const [, salt, hash] = valid.split('
    const res = await app.inject({ method: 'POST', url: '/api/admin/login', headers: H, payload: { password: PASSWORD } });
    const c = String(res.headers['set-cookie']);
    expect(c).toContain('HttpOnly');
    expect(c).toContain('SameSite=Strict');
  });
  it('refuse l’administration sans session', async () => {
    for (const url of ['/api/admin/corpus', '/api/admin/history', '/api/admin/export/corpus.json']) {
      expect((await app.inject({ method: 'GET', url })).statusCode).toBe(401);
    }
    const res = await app.inject({ method: 'POST', url: '/api/admin/entities/places', headers: H, payload: { name: 'x' } });
    expect(res.statusCode).toBe(401);
  });
  it('refuse une écriture sans en-tête anti-CSRF ou depuis une autre origine', async () => {
    const r1 = await app.inject({ method: 'POST', url: '/api/admin/entities/places', headers: { cookie }, payload: { name: 'x', category: 'lieu_dit' } });
    expect(r1.statusCode).toBe(403);
    const r2 = await app.inject({ method: 'POST', url: '/api/admin/entities/places', headers: { cookie, ...H, origin: 'https://evil.example', host: 'localhost' }, payload: { name: 'x', category: 'lieu_dit' } });
    expect(r2.statusCode).toBe(403);
  });
  it('rejette un mauvais mot de passe puis limite les tentatives', async () => {
    const codes: number[] = [];
    for (let i = 0; i < 7; i++) {
      const r = await app.inject({ method: 'POST', url: '/api/admin/login', headers: { ...H, 'x-forwarded-for': '203.0.113.9' }, payload: { password: 'faux' } });
      codes.push(r.statusCode);
    }
    expect(codes[0]).toBe(401);
    expect(codes).toContain(429);
  });
});

describe('API publique', () => {
  it('santé et en-têtes de sécurité', async () => {
    const r = await app.inject({ method: 'GET', url: '/api/health' });
    expect(r.statusCode).toBe(200);
    expect(r.headers['content-security-policy']).toContain("default-src 'self'");
    expect(r.headers['x-content-type-options']).toBe('nosniff');
  });
  it('ne publie aucun brouillon, note privée ni localisation masquée', async () => {
    const body = (await app.inject({ method: 'GET', url: '/api/atlas' })).body;
    const c = JSON.parse(body);
    expect(body).not.toContain('privateNotes');
    expect(c.researchNotes).toEqual([]);
    expect(c.places.some((p: { id: string }) => p.id === 'fourasse-rempart-hypothese')).toBe(false);
    // Les restitutions publiées restent toutes marquées comme générées par IA.
    for (const m of c.media as { kind: string; aiGenerated: boolean }[]) {
      if (m.kind === 'reconstitution_ia') expect(m.aiGenerated).toBe(true);
    }
    // 26 restitutions validées le 12/12/2026 (D-24) + 29 du lot Paléolithique supérieur validé par Neo le 13/12/2026.
    expect(c.media.filter((m: { aiGenerated: boolean }) => m.aiGenerated)).toHaveLength(55);
  });
});

describe('administration', () => {
  it('cycle complet : création, validation, publication, historique', async () => {
    const create = await admin('POST', '/api/admin/entities/places', {
      name: 'Lieu de test', category: 'lieu_dit', privateNotes: 'note très privée',
      geometry: { type: 'Point', coordinates: [6.15, 48.72] }, location: { precision: 'approximative', certainty: 'plausible', method: 'test', sourceIds: [] },
    });
    expect(create.statusCode).toBe(201);
    const id = create.json().id;
    expect(id).toBe('lieu-de-test');
    expect(create.json().status).toBe('brouillon');

    let pub = (await app.inject({ method: 'GET', url: '/api/atlas' })).body;
    expect(pub).not.toContain('lieu-de-test');

    const direct = await admin('POST', `/api/admin/entities/places/${id}/status`, { status: 'publie' });
    expect(direct.statusCode).toBe(409);
    expect((await admin('POST', `/api/admin/entities/places/${id}/status`, { status: 'valide' })).statusCode).toBe(200);
    expect((await admin('POST', `/api/admin/entities/places/${id}/status`, { status: 'publie' })).statusCode).toBe(200);

    pub = (await app.inject({ method: 'GET', url: '/api/atlas' })).body;
    expect(pub).toContain('lieu-de-test');
    expect(pub).not.toContain('note très privée');

    const hist = await admin('GET', `/api/admin/history?type=places&id=${id}`);
    expect(hist.json().map((h: { action: string }) => h.action)).toEqual(['status', 'status', 'create']);
    const saved = JSON.parse(readFileSync(join(dataDir, 'corpus.json'), 'utf8'));
    expect(saved.places.some((p: { id: string }) => p.id === id)).toBe(true);
  });
  it('refuse une publication par modification directe', async () => {
    const r = await admin('PUT', '/api/admin/entities/places/anciens-moulins', {
      ...(await admin('GET', '/api/admin/corpus')).json().places.find((p: { id: string }) => p.id === 'anciens-moulins'),
      status: 'publie',
    });
    expect(r.statusCode).toBe(409);
  });
  it('refuse une référence orpheline et une suppression qui casserait des liens', async () => {
    const r = await admin('POST', '/api/admin/entities/claims', { statement: 'Test', confidence: 'E', certainty: 'inconnu', sourceIds: ['src-absente'] });
    expect(r.statusCode).toBe(409);
    const d = await admin('DELETE', '/api/admin/entities/sources/src-r01');
    expect(d.statusCode).toBe(409);
  });
  it('valide les données (schéma Zod)', async () => {
    const r = await admin('POST', '/api/admin/entities/places', { name: 'Bad', category: 'inexistante' });
    expect(r.statusCode).toBe(400);
    const g = await admin('POST', '/api/admin/entities/places', { name: 'Bad geo', category: 'lieu_dit', geometry: { type: 'Point', coordinates: [600, 48] } });
    expect(g.statusCode).toBe(400);
  });
  it('filtre les téléversements par signature binaire', async () => {
    const boundary = '----cs';
    const mk = (name: string, type: string, content: Buffer) =>
      Buffer.concat([
        Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="${name}"\r\nContent-Type: ${type}\r\n\r\n`),
        content,
        Buffer.from(`\r\n--${boundary}--\r\n`),
      ]);
    const headers = { ...H, cookie, 'content-type': `multipart/form-data; boundary=${boundary}` };
    const evil = await app.inject({ method: 'POST', url: '/api/admin/upload', headers, payload: mk('x.png', 'image/png', Buffer.from('<svg onload=alert(1)></svg>   ')) });
    expect(evil.statusCode).toBe(415);
    const png = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(32)]);
    const ok = await app.inject({ method: 'POST', url: '/api/admin/upload', headers, payload: mk('a.png', 'image/png', png) });
    expect(ok.statusCode).toBe(200);
    const url = ok.json().url as string;
    expect(url).toMatch(/^\/media\/uploads\/\d{4}-\d{2}\/[0-9a-f-]+\.png$/);
    const get = await app.inject({ method: 'GET', url });
    expect(get.statusCode).toBe(200);
    expect(get.headers['x-content-type-options']).toBe('nosniff');
  });
  it('import GeoJSON : simulation sans écriture puis création en brouillon', async () => {
    const fc = { type: 'FeatureCollection', features: [{ type: 'Feature', geometry: { type: 'Point', coordinates: [6.16, 48.73] }, properties: { id: 'import-test', name: 'Import test', category: 'lieu_dit' } }] };
    const dry = await admin('POST', '/api/admin/import', { format: 'geojson', dryRun: true, data: fc });
    expect(dry.json()).toMatchObject({ dryRun: true, valid: true, created: ['places/import-test'] });
    let c = (await admin('GET', '/api/admin/corpus')).json();
    expect(c.places.some((p: { id: string }) => p.id === 'import-test')).toBe(false);
    const real = await admin('POST', '/api/admin/import', { format: 'geojson', dryRun: false, data: fc });
    expect(real.statusCode).toBe(200);
    c = (await admin('GET', '/api/admin/corpus')).json();
    expect(c.places.find((p: { id: string }) => p.id === 'import-test').status).toBe('brouillon');
  });
  it('import de corpus invalide refusé', async () => {
    const r = await admin('POST', '/api/admin/import', { format: 'corpus', mode: 'replace', dryRun: false, data: { format: 'autre' } });
    expect(r.statusCode).toBe(400);
  });
  it('règle de transition éditoriale', () => {
    expect(canTransition('brouillon', 'publie')).toBe(false);
    expect(canTransition('a_verifier', 'publie')).toBe(false);
    expect(canTransition('valide', 'publie')).toBe(true);
    expect(canTransition('publie', 'brouillon')).toBe(true);
  });
});

describe('durcissement HTTP', () => {
  it('accepte un DELETE sans corps envoyé avec Content-Type JSON (client d’administration)', async () => {
    const r = await app.inject({
      method: 'DELETE',
      url: '/api/admin/entities/sources/nexiste-pas',
      headers: { ...H, cookie, 'content-type': 'application/json' },
    });
    expect(r.statusCode).toBe(404);
  });
  it('refuse une origine « null » ou invalide sans erreur interne', async () => {
    for (const origin of ['null', 'pas une url']) {
      const r = await app.inject({ method: 'POST', url: '/api/admin/entities/sources', headers: { ...H, cookie, origin }, payload: {} });
      expect(r.statusCode).toBe(403);
    }
    const login = await app.inject({ method: 'POST', url: '/api/admin/login', headers: { ...H, origin: 'https://evil.example', 'x-forwarded-for': '203.0.113.10' }, payload: { password: PASSWORD } });
    expect(login.statusCode, login.body).toBe(403);
  });
  it('limite les tentatives par adresse client (X-Forwarded-For de Traefik), pas globalement', async () => {
    const r = await app.inject({ method: 'POST', url: '/api/admin/login', headers: { ...H, 'x-forwarded-for': '198.51.100.20' }, payload: { password: 'faux' } });
    expect(r.statusCode).toBe(401);
  });
  it('protège la déconnexion par l’en-tête anti-CSRF', async () => {
    const r = await app.inject({ method: 'POST', url: '/api/admin/logout', headers: { cookie } });
    expect(r.statusCode).toBe(403);
  });
  it('rejette un JSON empoisonné (__proto__)', async () => {
    const r = await app.inject({
      method: 'POST', url: '/api/admin/import',
      headers: { ...H, cookie, 'content-type': 'application/json' },
      payload: '{"format":"corpus","dryRun":true,"data":{},"__proto__":{"x":1}}',
    });
    expect(r.statusCode).toBe(400);
  });
  it('sert le corpus public compressé avec ETag et 304', async () => {
    const plain = await app.inject({ method: 'GET', url: '/api/atlas' });
    const etag = plain.headers.etag as string;
    expect(etag).toMatch(/^"atlas-/);
    const br = await app.inject({ method: 'GET', url: '/api/atlas', headers: { 'accept-encoding': 'gzip, br' } });
    expect(br.headers['content-encoding']).toBe('br');
    expect(brotliDecompressSync(br.rawPayload).toString()).toBe(plain.body);
    const gz = await app.inject({ method: 'GET', url: '/api/atlas', headers: { 'accept-encoding': 'gzip, br;q=0' } });
    expect(gz.headers['content-encoding']).toBe('gzip');
    const nm = await app.inject({ method: 'GET', url: '/api/atlas', headers: { 'if-none-match': etag } });
    expect(nm.statusCode).toBe(304);
  });
  it('choix de l’encodage', () => {
    expect(pickEncoding('gzip, deflate, br')).toBe('br');
    expect(pickEncoding('br;q=0, gzip')).toBe('gzip');
    expect(pickEncoding('identity')).toBe(null);
    expect(pickEncoding(undefined)).toBe(null);
  });
  it('contrôle d’origine', () => {
    expect(sameOrigin(undefined, 'a.fr')).toBe(true);
    expect(sameOrigin('https://a.fr', 'a.fr')).toBe(true);
    expect(sameOrigin('https://b.fr', 'a.fr')).toBe(false);
    expect(sameOrigin('null', 'a.fr')).toBe(false);
  });
  it('purge les sessions expirées', () => {
    const s = new Sessions(-1);
    s.create();
    s.create();
    expect(s.size).toBe(1);
    expect(s.valid('inconnu')).toBe(false);
  });
});

describe('fichiers statiques du client', () => {
  it('cache long sur les fichiers fingerprintés, revalidation sur index.html, précompression', async () => {
    const web = mkdtempSync(join(tmpdir(), 'cs-web-'));
    mkdirSync(join(web, 'assets'));
    writeFileSync(join(web, 'index.html'), '<!doctype html><title>t</title>');
    const js = 'console.log(1);'.repeat(200);
    writeFileSync(join(web, 'assets', 'app-abc123.js'), js);
    writeFileSync(join(web, 'assets', 'app-abc123.js.br'), brotliCompressSync(js));
    const { app: a } = await buildApp({ dataDir: mkdtempSync(join(tmpdir(), 'cs-d-')), seedFile: 'data/seed/corpus.json', webDir: web });
    try {
      const asset = await a.inject({ method: 'GET', url: '/assets/app-abc123.js', headers: { 'accept-encoding': 'br' } });
      expect(asset.statusCode).toBe(200);
      expect(asset.headers['cache-control']).toContain('immutable');
      expect(asset.headers['content-encoding']).toBe('br');
      const spa = await a.inject({ method: 'GET', url: '/lieu/quelque-chose' });
      expect(spa.statusCode).toBe(200);
      expect(spa.headers['cache-control']).toBe('no-cache');
      const idx = await a.inject({ method: 'GET', url: '/' });
      expect(idx.headers['cache-control']).toBe('no-cache');
      expect((await a.inject({ method: 'GET', url: '/api/inexistant' })).statusCode).toBe(404);
    } finally {
      await a.close();
    }
  });
});
);
    for (const invalid of [
      'scrypt$!!!$!!!',
      `scrypt${salt}$!!!!`,
      `scrypt$!!!!${hash}`,
      `scrypt${salt}${hash}$extra`,
      `scrypt${salt}${hash.slice(0, -1)}!`,
      `scrypt${salt}${Buffer.alloc(1).toString('base64')}`,
    ]) {
      expect(await verifyPassword(PASSWORD, invalid)).toBe(false);
    }
    const long = 'a'.repeat(1024);
    const longHash = await hashPassword(long);
    expect(await verifyPassword(long, longHash)).toBe(true);
    expect(await verifyPassword(long + 'b', longHash)).toBe(false);
    expect(await verifyPassword('', valid)).toBe(false);
  });
  it('cookie de session HttpOnly et SameSite=Strict', async () => {
    const res = await app.inject({ method: 'POST', url: '/api/admin/login', headers: H, payload: { password: PASSWORD } });
    const c = String(res.headers['set-cookie']);
    expect(c).toContain('HttpOnly');
    expect(c).toContain('SameSite=Strict');
  });
  it('refuse l’administration sans session', async () => {
    for (const url of ['/api/admin/corpus', '/api/admin/history', '/api/admin/export/corpus.json']) {
      expect((await app.inject({ method: 'GET', url })).statusCode).toBe(401);
    }
    const res = await app.inject({ method: 'POST', url: '/api/admin/entities/places', headers: H, payload: { name: 'x' } });
    expect(res.statusCode).toBe(401);
  });
  it('refuse une écriture sans en-tête anti-CSRF ou depuis une autre origine', async () => {
    const r1 = await app.inject({ method: 'POST', url: '/api/admin/entities/places', headers: { cookie }, payload: { name: 'x', category: 'lieu_dit' } });
    expect(r1.statusCode).toBe(403);
    const r2 = await app.inject({ method: 'POST', url: '/api/admin/entities/places', headers: { cookie, ...H, origin: 'https://evil.example', host: 'localhost' }, payload: { name: 'x', category: 'lieu_dit' } });
    expect(r2.statusCode).toBe(403);
  });
  it('rejette un mauvais mot de passe puis limite les tentatives', async () => {
    const codes: number[] = [];
    for (let i = 0; i < 7; i++) {
      const r = await app.inject({ method: 'POST', url: '/api/admin/login', headers: { ...H, 'x-forwarded-for': '203.0.113.9' }, payload: { password: 'faux' } });
      codes.push(r.statusCode);
    }
    expect(codes[0]).toBe(401);
    expect(codes).toContain(429);
  });
});

describe('API publique', () => {
  it('santé et en-têtes de sécurité', async () => {
    const r = await app.inject({ method: 'GET', url: '/api/health' });
    expect(r.statusCode).toBe(200);
    expect(r.headers['content-security-policy']).toContain("default-src 'self'");
    expect(r.headers['x-content-type-options']).toBe('nosniff');
  });
  it('ne publie aucun brouillon, note privée ni localisation masquée', async () => {
    const body = (await app.inject({ method: 'GET', url: '/api/atlas' })).body;
    const c = JSON.parse(body);
    expect(body).not.toContain('privateNotes');
    expect(c.researchNotes).toEqual([]);
    expect(c.places.some((p: { id: string }) => p.id === 'fourasse-rempart-hypothese')).toBe(false);
    // Les restitutions publiées restent toutes marquées comme générées par IA.
    for (const m of c.media as { kind: string; aiGenerated: boolean }[]) {
      if (m.kind === 'reconstitution_ia') expect(m.aiGenerated).toBe(true);
    }
    // 26 restitutions validées le 12/12/2026 (D-24) + 29 du lot Paléolithique supérieur validé par Neo le 13/12/2026.
    expect(c.media.filter((m: { aiGenerated: boolean }) => m.aiGenerated)).toHaveLength(55);
  });
});

describe('administration', () => {
  it('cycle complet : création, validation, publication, historique', async () => {
    const create = await admin('POST', '/api/admin/entities/places', {
      name: 'Lieu de test', category: 'lieu_dit', privateNotes: 'note très privée',
      geometry: { type: 'Point', coordinates: [6.15, 48.72] }, location: { precision: 'approximative', certainty: 'plausible', method: 'test', sourceIds: [] },
    });
    expect(create.statusCode).toBe(201);
    const id = create.json().id;
    expect(id).toBe('lieu-de-test');
    expect(create.json().status).toBe('brouillon');

    let pub = (await app.inject({ method: 'GET', url: '/api/atlas' })).body;
    expect(pub).not.toContain('lieu-de-test');

    const direct = await admin('POST', `/api/admin/entities/places/${id}/status`, { status: 'publie' });
    expect(direct.statusCode).toBe(409);
    expect((await admin('POST', `/api/admin/entities/places/${id}/status`, { status: 'valide' })).statusCode).toBe(200);
    expect((await admin('POST', `/api/admin/entities/places/${id}/status`, { status: 'publie' })).statusCode).toBe(200);

    pub = (await app.inject({ method: 'GET', url: '/api/atlas' })).body;
    expect(pub).toContain('lieu-de-test');
    expect(pub).not.toContain('note très privée');

    const hist = await admin('GET', `/api/admin/history?type=places&id=${id}`);
    expect(hist.json().map((h: { action: string }) => h.action)).toEqual(['status', 'status', 'create']);
    const saved = JSON.parse(readFileSync(join(dataDir, 'corpus.json'), 'utf8'));
    expect(saved.places.some((p: { id: string }) => p.id === id)).toBe(true);
  });
  it('refuse une publication par modification directe', async () => {
    const r = await admin('PUT', '/api/admin/entities/places/anciens-moulins', {
      ...(await admin('GET', '/api/admin/corpus')).json().places.find((p: { id: string }) => p.id === 'anciens-moulins'),
      status: 'publie',
    });
    expect(r.statusCode).toBe(409);
  });
  it('refuse une référence orpheline et une suppression qui casserait des liens', async () => {
    const r = await admin('POST', '/api/admin/entities/claims', { statement: 'Test', confidence: 'E', certainty: 'inconnu', sourceIds: ['src-absente'] });
    expect(r.statusCode).toBe(409);
    const d = await admin('DELETE', '/api/admin/entities/sources/src-r01');
    expect(d.statusCode).toBe(409);
  });
  it('valide les données (schéma Zod)', async () => {
    const r = await admin('POST', '/api/admin/entities/places', { name: 'Bad', category: 'inexistante' });
    expect(r.statusCode).toBe(400);
    const g = await admin('POST', '/api/admin/entities/places', { name: 'Bad geo', category: 'lieu_dit', geometry: { type: 'Point', coordinates: [600, 48] } });
    expect(g.statusCode).toBe(400);
  });
  it('filtre les téléversements par signature binaire', async () => {
    const boundary = '----cs';
    const mk = (name: string, type: string, content: Buffer) =>
      Buffer.concat([
        Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="${name}"\r\nContent-Type: ${type}\r\n\r\n`),
        content,
        Buffer.from(`\r\n--${boundary}--\r\n`),
      ]);
    const headers = { ...H, cookie, 'content-type': `multipart/form-data; boundary=${boundary}` };
    const evil = await app.inject({ method: 'POST', url: '/api/admin/upload', headers, payload: mk('x.png', 'image/png', Buffer.from('<svg onload=alert(1)></svg>   ')) });
    expect(evil.statusCode).toBe(415);
    const png = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(32)]);
    const ok = await app.inject({ method: 'POST', url: '/api/admin/upload', headers, payload: mk('a.png', 'image/png', png) });
    expect(ok.statusCode).toBe(200);
    const url = ok.json().url as string;
    expect(url).toMatch(/^\/media\/uploads\/\d{4}-\d{2}\/[0-9a-f-]+\.png$/);
    const get = await app.inject({ method: 'GET', url });
    expect(get.statusCode).toBe(200);
    expect(get.headers['x-content-type-options']).toBe('nosniff');
  });
  it('import GeoJSON : simulation sans écriture puis création en brouillon', async () => {
    const fc = { type: 'FeatureCollection', features: [{ type: 'Feature', geometry: { type: 'Point', coordinates: [6.16, 48.73] }, properties: { id: 'import-test', name: 'Import test', category: 'lieu_dit' } }] };
    const dry = await admin('POST', '/api/admin/import', { format: 'geojson', dryRun: true, data: fc });
    expect(dry.json()).toMatchObject({ dryRun: true, valid: true, created: ['places/import-test'] });
    let c = (await admin('GET', '/api/admin/corpus')).json();
    expect(c.places.some((p: { id: string }) => p.id === 'import-test')).toBe(false);
    const real = await admin('POST', '/api/admin/import', { format: 'geojson', dryRun: false, data: fc });
    expect(real.statusCode).toBe(200);
    c = (await admin('GET', '/api/admin/corpus')).json();
    expect(c.places.find((p: { id: string }) => p.id === 'import-test').status).toBe('brouillon');
  });
  it('import de corpus invalide refusé', async () => {
    const r = await admin('POST', '/api/admin/import', { format: 'corpus', mode: 'replace', dryRun: false, data: { format: 'autre' } });
    expect(r.statusCode).toBe(400);
  });
  it('règle de transition éditoriale', () => {
    expect(canTransition('brouillon', 'publie')).toBe(false);
    expect(canTransition('a_verifier', 'publie')).toBe(false);
    expect(canTransition('valide', 'publie')).toBe(true);
    expect(canTransition('publie', 'brouillon')).toBe(true);
  });
});

describe('durcissement HTTP', () => {
  it('accepte un DELETE sans corps envoyé avec Content-Type JSON (client d’administration)', async () => {
    const r = await app.inject({
      method: 'DELETE',
      url: '/api/admin/entities/sources/nexiste-pas',
      headers: { ...H, cookie, 'content-type': 'application/json' },
    });
    expect(r.statusCode).toBe(404);
  });
  it('refuse une origine « null » ou invalide sans erreur interne', async () => {
    for (const origin of ['null', 'pas une url']) {
      const r = await app.inject({ method: 'POST', url: '/api/admin/entities/sources', headers: { ...H, cookie, origin }, payload: {} });
      expect(r.statusCode).toBe(403);
    }
    const login = await app.inject({ method: 'POST', url: '/api/admin/login', headers: { ...H, origin: 'https://evil.example', 'x-forwarded-for': '203.0.113.10' }, payload: { password: PASSWORD } });
    expect(login.statusCode, login.body).toBe(403);
  });
  it('limite les tentatives par adresse client (X-Forwarded-For de Traefik), pas globalement', async () => {
    const r = await app.inject({ method: 'POST', url: '/api/admin/login', headers: { ...H, 'x-forwarded-for': '198.51.100.20' }, payload: { password: 'faux' } });
    expect(r.statusCode).toBe(401);
  });
  it('protège la déconnexion par l’en-tête anti-CSRF', async () => {
    const r = await app.inject({ method: 'POST', url: '/api/admin/logout', headers: { cookie } });
    expect(r.statusCode).toBe(403);
  });
  it('rejette un JSON empoisonné (__proto__)', async () => {
    const r = await app.inject({
      method: 'POST', url: '/api/admin/import',
      headers: { ...H, cookie, 'content-type': 'application/json' },
      payload: '{"format":"corpus","dryRun":true,"data":{},"__proto__":{"x":1}}',
    });
    expect(r.statusCode).toBe(400);
  });
  it('sert le corpus public compressé avec ETag et 304', async () => {
    const plain = await app.inject({ method: 'GET', url: '/api/atlas' });
    const etag = plain.headers.etag as string;
    expect(etag).toMatch(/^"atlas-/);
    const br = await app.inject({ method: 'GET', url: '/api/atlas', headers: { 'accept-encoding': 'gzip, br' } });
    expect(br.headers['content-encoding']).toBe('br');
    expect(brotliDecompressSync(br.rawPayload).toString()).toBe(plain.body);
    const gz = await app.inject({ method: 'GET', url: '/api/atlas', headers: { 'accept-encoding': 'gzip, br;q=0' } });
    expect(gz.headers['content-encoding']).toBe('gzip');
    const nm = await app.inject({ method: 'GET', url: '/api/atlas', headers: { 'if-none-match': etag } });
    expect(nm.statusCode).toBe(304);
  });
  it('choix de l’encodage', () => {
    expect(pickEncoding('gzip, deflate, br')).toBe('br');
    expect(pickEncoding('br;q=0, gzip')).toBe('gzip');
    expect(pickEncoding('identity')).toBe(null);
    expect(pickEncoding(undefined)).toBe(null);
  });
  it('contrôle d’origine', () => {
    expect(sameOrigin(undefined, 'a.fr')).toBe(true);
    expect(sameOrigin('https://a.fr', 'a.fr')).toBe(true);
    expect(sameOrigin('https://b.fr', 'a.fr')).toBe(false);
    expect(sameOrigin('null', 'a.fr')).toBe(false);
  });
  it('purge les sessions expirées', () => {
    const s = new Sessions(-1);
    s.create();
    s.create();
    expect(s.size).toBe(1);
    expect(s.valid('inconnu')).toBe(false);
  });
});

describe('fichiers statiques du client', () => {
  it('cache long sur les fichiers fingerprintés, revalidation sur index.html, précompression', async () => {
    const web = mkdtempSync(join(tmpdir(), 'cs-web-'));
    mkdirSync(join(web, 'assets'));
    writeFileSync(join(web, 'index.html'), '<!doctype html><title>t</title>');
    const js = 'console.log(1);'.repeat(200);
    writeFileSync(join(web, 'assets', 'app-abc123.js'), js);
    writeFileSync(join(web, 'assets', 'app-abc123.js.br'), brotliCompressSync(js));
    const { app: a } = await buildApp({ dataDir: mkdtempSync(join(tmpdir(), 'cs-d-')), seedFile: 'data/seed/corpus.json', webDir: web });
    try {
      const asset = await a.inject({ method: 'GET', url: '/assets/app-abc123.js', headers: { 'accept-encoding': 'br' } });
      expect(asset.statusCode).toBe(200);
      expect(asset.headers['cache-control']).toContain('immutable');
      expect(asset.headers['content-encoding']).toBe('br');
      const spa = await a.inject({ method: 'GET', url: '/lieu/quelque-chose' });
      expect(spa.statusCode).toBe(200);
      expect(spa.headers['cache-control']).toBe('no-cache');
      const idx = await a.inject({ method: 'GET', url: '/' });
      expect(idx.headers['cache-control']).toBe('no-cache');
      expect((await a.inject({ method: 'GET', url: '/api/inexistant' })).statusCode).toBe(404);
    } finally {
      await a.close();
    }
  });
});
