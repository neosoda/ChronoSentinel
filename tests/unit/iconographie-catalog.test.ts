import { readdirSync, readFileSync, existsSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const IMG = /\.(png|jpe?g|webp|gif|svg|tiff?)$/i;
const SKIP = new Set(['.git', 'node_modules', 'dist', '.vibe', 'test-results', 'playwright-report', 'var', 'qa']);

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    if (SKIP.has(name)) continue;
    const p = join(dir, name).replaceAll('\\', '/');
    if (p === 'resources/raw') continue;
    if (statSync(p).isDirectory()) walk(p, out);
    else if (IMG.test(name)) out.push(p);
  }
  return out;
}

type CatalogEntry = { path: string; status: string; reference: string };
const catalog = JSON.parse(readFileSync('resources/catalogue-iconographique.json', 'utf8')) as {
  counts: Record<string, number>;
  items: CatalogEntry[];
};
const byPath = new Map(catalog.items.map((i) => [i.path, i]));

describe('catalogue iconographique centralisé', () => {
  it('couvre exactement tous les fichiers image du dépôt, sans orphelin', () => {
    const onDisk = walk('.').map((p) => p.replace(/^\.\//, ''));
    const onDiskSet = new Set(onDisk);
    for (const p of onDisk) expect(byPath.has(p), `non catalogué: ${p}`).toBe(true);
    for (const entry of catalog.items) expect(onDiskSet.has(entry.path), `catalogué mais absent: ${entry.path}`).toBe(true);
    expect(catalog.items.filter((i) => i.status === 'orphelin')).toEqual([]);
    const sum = Object.values(catalog.counts).reduce((a, b) => a + b, 0);
    expect(sum).toBe(catalog.items.length);
    expect(sum).toBe(onDisk.length);
  });

  it('le lot Paléolithique supérieur validé par Neo est publié et servi, avec variantes WebP', () => {
    const manifest = JSON.parse(
      readFileSync('resources/reconstitutions/paleolithique-superieur/manifest.json', 'utf8'),
    ) as { items: { file: string; webStem: string }[] };
    expect(manifest.items).toHaveLength(29);
    for (const item of manifest.items) {
      const rel = `resources/reconstitutions/paleolithique-superieur/${item.file}`;
      expect(byPath.get(rel)?.status).toBe('archive_documentaire');
      const web = `public/media/reconstitutions/paleolithique-superieur/${item.webStem}.webp`;
      expect(byPath.get(web)?.status).toBe('publie');
      expect(existsSync(web)).toBe(true);
      expect(existsSync(web.replace(/\.webp$/, '-640.webp'))).toBe(true);
      expect(existsSync(web.replace(/\.webp$/, '-1280.webp'))).toBe(true);
    }
  });

  it('tout média publié du corpus a son fichier public présent et catalogué « publie »', () => {
    const corpus = JSON.parse(readFileSync('data/seed/corpus.json', 'utf8'));
    const published = corpus.media.filter((m: { status?: string }) => m.status === 'publie');
    expect(published.length).toBeGreaterThan(0);
    for (const m of published as { url: string }[]) {
      if (!m.url.startsWith('/media/')) continue;
      const rel = 'public' + m.url;
      expect(existsSync(rel), `fichier manquant: ${rel}`).toBe(true);
      expect(byPath.get(rel)?.status).toBe('publie');
    }
  });
});
