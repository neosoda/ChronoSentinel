import { expect, test } from '@playwright/test';

test('Préhistoire : chaque vignette ouvre exactement la restitution choisie', async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto('/epoques/prehistoire');
  const gallery = page.getByRole('region', { name: 'Restitutions de l’époque' });
  const buttons = gallery.getByRole('button', { name: /^Agrandir : / });
  await expect(buttons).toHaveCount(30);
  for (let i = 0; i < 30; i++) {
    const button = buttons.nth(i);
    const title = (await button.getAttribute('aria-label'))!.replace('Agrandir : ', '');
    const expectedSrc = await button.locator('img').getAttribute('src');
    await button.click();
    const viewer = page.getByRole('dialog', { name: `Visionneuse : ${title}`, exact: true });
    await expect(viewer).toBeVisible();
    await expect(viewer.locator('.viewer-stage img')).toHaveAttribute('src', expectedSrc!);
    await expect(viewer.locator('.viewer-count')).toContainText(`${i + 1} / 30`);
    await expect(page).toHaveURL(/\/epoques\/prehistoire$/);
    await viewer.getByRole('button', { name: 'Fermer la visionneuse' }).click();
    await expect(viewer).not.toBeVisible();
  }
  await page.getByRole('button', { name: 'Agrandir l’image de couverture' }).click();
  const viewer = page.getByRole('dialog');
  await expect(viewer.locator('.viewer-count')).toContainText('1 / 30');
  await viewer.getByRole('button', { name: 'Image suivante' }).click();
  await expect(viewer.locator('.viewer-count')).toContainText('2 / 30');
  await page.keyboard.press('Escape');
  await expect(viewer).not.toBeVisible();
});

test('les autres galeries restent dans leur époque et les dossiers sont des liens distincts', async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto('/epoques');
  const chapters = page.locator('.chapter > a');
  await expect(chapters.first()).toBeVisible();
  const hrefs = await chapters.evaluateAll(links => links.map(link => link.getAttribute('href')!));
  for (const href of hrefs.filter(href => href !== '/epoques/prehistoire')) {
    await page.goto(href);
    await expect(page.locator('.chapter-page')).toBeVisible();
    const buttons = page.locator('.chapter-gallery .cg-open');
    const count = await buttons.count();
    if (!count) continue;
    for (const i of [...new Set([0, count - 1])]) {
      const button = buttons.nth(i);
      const title = (await button.getAttribute('aria-label'))!.replace('Agrandir : ', '');
      await button.click();
      const viewer = page.getByRole('dialog', { name: `Visionneuse : ${title}`, exact: true });
      await expect(viewer).toBeVisible();
      expect(new URL(page.url()).pathname).toBe(href);
      await viewer.getByRole('button', { name: 'Fermer la visionneuse' }).click();
      await expect(viewer).not.toBeVisible();
    }
    const links = await page.locator('.chapter-gallery .cg-links a').evaluateAll(nodes => nodes.map(node => node.getAttribute('href')!));
    for (const link of [...new Set(links)]) {
      expect(link).toMatch(/^\/lieux\/[^/]+$/);
      expect(link).not.toBe('/lieux/champigneulles');
    }
  }
});
