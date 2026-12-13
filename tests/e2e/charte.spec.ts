import { test, expect } from '@playwright/test';

test('la charte de 938 est accessible dans les archives et affiche la photographie authentique sans chargement manuel', async ({ page }) => {
  await page.goto('/archives/documents');
  await page.getByRole('link', { name: /Charte de Gauzelin — Explorer/ }).click();
  await expect(page.getByRole('heading', { name: 'Charte de Gauzelin' })).toBeVisible();
  await expect(page.getByText('13 janvier 938', { exact: true })).toBeVisible();
  await expect(page.getByText(/Quemdam etiam alodem/)).toBeVisible();
  await page.getByRole('button', { name: 'Traduction', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Traduction française' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Passage original' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Contexte', exact: true }).click();
  await expect(page.getByText(/date de fondation du village/)).toBeVisible();
  await page.getByRole('button', { name: 'Explorer', exact: true }).click();
  const photo = page.locator('.archive-reading-sheet img');
  await expect(photo).toHaveAttribute('src', '/media/archives/charte-gauzelin-938.webp');
  await expect(page.getByRole('button', { name: 'Voir le passage', exact: true })).toBeEnabled();
  expect(await photo.evaluate((img: HTMLImageElement) => [img.naturalWidth, img.naturalHeight])).toEqual([773, 2020]);
  // Image synthétique de test uniquement : jamais publiée comme document historique.
  const data = await page.evaluate(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 773; canvas.height = 2020;
    return canvas.toDataURL('image/webp').split(',')[1];
  });
  await page.locator('input[type=file]').setInputFiles({ name: 'charte-gauzelin-938.webp', mimeType: 'image/webp', buffer: Buffer.from(data, 'base64') });
  await expect(page.getByRole('button', { name: 'Voir le passage', exact: true })).toBeEnabled();
  await page.getByRole('button', { name: 'Voir le passage', exact: true }).click();
  await expect(page.getByText('300 % de la vue entière')).toBeVisible();
  await page.getByRole('button', { name: 'Repère', exact: true }).click();
  await expect(page.getByRole('button', { name: /Passage mentionnant Campiniola/ })).toHaveCount(0);
  await page.getByRole('button', { name: 'Vue entière' }).click();
  await expect(page.getByText('100 % de la vue entière')).toBeVisible();
  await page.getByRole('button', { name: 'Fermer la copie locale' }).click();
  await expect(photo).toHaveAttribute('src', '/media/archives/charte-gauzelin-938.webp');
  await expect(page.getByRole('button', { name: 'Voir le passage', exact: true })).toBeEnabled();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
});
