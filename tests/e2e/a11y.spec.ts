import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

/**
 * Contrôle automatique WCAG 2.x A/AA (axe-core). Ne remplace pas un audit manuel :
 * il détecte les erreurs mécaniques (noms accessibles, contrastes calculables, ARIA).
 * Le canvas MapLibre est exclu : son contenu est restitué par la liste accessible des lieux.
 */
const PAGES = ['/', '/explorer?lieu=chateau-de-bas', '/epoques', '/epoques/xixe', '/lieux', '/lieux/chateau-de-bas', '/archives/cartes', '/archives/sources', '/archives/methode'];

for (const url of PAGES) {
  test(`axe sans violation grave ni critique : ${url}`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(url);
    await page.waitForLoadState('networkidle', { timeout: 5000 }).catch(() => undefined);
    await page.waitForTimeout(600);
    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .exclude('.maplibregl-canvas')
      .analyze();
    const blocking = results.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious');
    expect(blocking.map((v) => `${v.id} (${v.impact}) : ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' | ')}`)).toEqual([]);
  });
}

