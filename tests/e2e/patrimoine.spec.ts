import { expect, test } from '@playwright/test';

test('Bellefontaine conserve ses deux vues documentaires sans curseur', async ({ page }) => {
  await page.goto('/lieux/vallon-de-bellefontaine');
  const pair = page.locator('.comparisons li').filter({ hasText: 'Où la forêt a-t-elle gagné du terrain' });
  await expect(pair.locator('img')).toHaveCount(2);
  await pair.scrollIntoViewIfNeeded();
  for (const [index, name] of ['ign-vue-1950-1965', 'ign-vue2022'].entries()) {
    const photo = pair.locator('img').nth(index);
    await expect(photo).toHaveAttribute('src', '/media/archives/' + name + '.webp');
    await expect.poll(() => photo.evaluate(img => (img as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
  }
  await expect(pair.getByRole('slider')).toHaveCount(0);
  await expect(pair.getByRole('link', { name: /Comparer/ })).toHaveCount(0);
});

test('la recherche mène au collège et à ses vues de cour', async ({ page, isMobile }) => {
  await page.goto('/lieux');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  if (isMobile) await page.getByRole('button', { name: 'Rechercher' }).click();
  else await page.keyboard.press('Control+k');
  const search = page.getByRole('dialog', { name: 'Rechercher' });
  await search.getByRole('combobox').fill('Julien Franck');
  await expect(search.getByRole('option').first()).toContainText('Collège Julien Franck');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/lieux\/college-julien-franck$/);
  for (const id of ['146761798', '146761456']) {
    await expect(page.locator('img[src$="wm-' + id + '.webp"]').first()).toBeVisible();
  }
});
