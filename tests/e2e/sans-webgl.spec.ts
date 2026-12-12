import { expect, test } from '@playwright/test';

// Navigateur sans WebGL : la carte se replie sur un plan statique, jamais sur une page vide.
test.use({ launchOptions: { executablePath: process.env.PW_CHROMIUM_PATH || undefined, args: ['--disable-gpu', '--disable-software-rasterizer', '--disable-webgl'] } });

test('carte sans WebGL : plan statique, liste des lieux et dossier accessibles', async ({ page }) => {
  await page.goto('/explorer?lieu=chateau-de-bas');
  await expect(page.getByText(/La carte interactive demande WebGL/)).toBeVisible();
  await expect(page.locator('.map-static svg')).toBeVisible();
  await page.screenshot({ path: `docs/captures/v1/${test.info().project.name}-05-carte-sans-webgl.png` });
  await page.getByRole('toolbar', { name: 'Outils de la carte' }).getByRole('button', { name: /Lieux/ }).click();
  await page.locator('.place-list').getByRole('button', { name: /Gare de Champigneulles/ }).click();
  await page.getByTestId('place-card').getByRole('link', { name: /Ouvrir le dossier/ }).click();
  await expect(page).toHaveURL(/\/lieux\/gare$/);
});
