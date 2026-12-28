import { expect, test } from '@playwright/test';

// Navigateur sans WebGL : la carte se replie sur un carte 2D, jamais sur une page vide.
test.use({ launchOptions: { executablePath: process.env.PW_CHROMIUM_PATH || undefined, args: ['--disable-gpu', '--disable-software-rasterizer', '--disable-webgl'] } });

test('carte sans WebGL : carte 2D, liste des lieux et dossier accessibles', async ({ page }) => {
  await page.goto('/explorer?lieu=chateau-de-bas');
  await expect(page.getByText(/La carte interactive demande WebGL/)).toBeVisible();
  await expect(page.getByTestId('raster-fallback').locator('svg')).toBeVisible();
  await expect(page.getByTestId('raster-fallback').locator('[data-place]').first()).toBeAttached();
  await page.getByRole('button', { name: 'Zoom avant' }).click();
  await page.getByRole('button', { name: 'Recentrer la carte 2D' }).click();
  await page.screenshot({ path: `docs/captures/v1/${test.info().project.name}-05-carte-sans-webgl.png` });
  await page.getByRole('toolbar', { name: 'Outils de la carte' }).getByRole('button', { name: /Lieux/ }).click();
  await page.locator('.place-list').getByRole('button', { name: /Gare de Champigneulles/ }).click();
  await page.getByTestId('place-card').getByRole('link', { name: /Ouvrir le dossier/ }).click();
  await expect(page).toHaveURL(/\/lieux\/gare$/);
});

test('sans WebGL : les fonds IGN sont demandés et les couches raster restent sélectionnables', async ({ page }) => {
  const tile = page.waitForRequest((r) => r.url().includes('data.geopf.fr/wmts') && r.url().includes('PLANIGNV2'));
  await page.goto('/explorer');
  await expect(page.getByTestId('raster-fallback')).toBeVisible();
  await tile;
  await page.getByRole('toolbar', { name: 'Outils de la carte' }).getByRole('button', { name: /Cartes/ }).click();
  await expect(page.getByRole('radio', { name: 'Plan IGN' })).toBeChecked();
  await expect(page.getByRole('checkbox', { name: /Relief 3D/ })).toHaveCount(0);
});

test('accueil sans WebGL : image du livre et liens, sans commande inutile', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('img', { name: /Un grand livre relié de cuir vert/ })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Ouvrir le livre' })).toHaveCount(0);
  await page.getByRole('link', { name: 'Parcourir les époques' }).click();
  await expect(page).toHaveURL(/\/epoques$/);
});
