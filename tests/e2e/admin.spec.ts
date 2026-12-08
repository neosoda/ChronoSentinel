import { expect, test } from '@playwright/test';

test.describe.configure({ mode: 'serial' });
const PASSWORD = 'e2e-password-chronosentinel';

test('administration : connexion, création dessinée, validation et publication', async ({ page, request, isMobile }) => {
  test.skip(isMobile, 'Parcours d’édition testé sur poste de travail');
  await page.goto('/admin');
  await expect(page.getByRole('heading', { name: 'Administration ChronoSentinel' })).toBeVisible();
  await page.getByLabel('Mot de passe').fill('mauvais');
  await page.getByRole('button', { name: 'Se connecter' }).click();
  await expect(page.getByRole('alert')).toContainText('incorrect');
  await page.getByLabel('Mot de passe').fill(PASSWORD);
  await page.getByRole('button', { name: 'Se connecter' }).click();
  await expect(page.getByRole('heading', { name: 'Lieux', exact: true })).toBeVisible();
  await page.screenshot({ path: 'docs/captures/v1/desktop-07-admin-liste.png' });

  await page.getByRole('button', { name: 'Créer' }).click();
  await page.getByLabel('Identifiant (facultatif, minuscules et tirets)').fill('lavoir-test-e2e');
  await page.getByLabel('Nom').fill('Lavoir (test e2e)');
  await page.getByLabel('Catégorie').selectOption('batiment_ancien');
  await page.getByLabel('Notes privées (jamais publiées)').fill('secret-e2e');
  await page.getByRole('button', { name: 'Point' }).click();
  const geo = page.getByTestId('geo-map');
  await expect(geo.locator('canvas')).toBeVisible();
  await page.waitForTimeout(1500);
  const box = (await geo.boundingBox())!;
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await expect(page.getByLabel('JSON de l’élément')).toHaveValue(/"type": "Point"/);
  await page.screenshot({ path: 'docs/captures/v1/desktop-08-admin-edition.png' });
  await page.getByRole('button', { name: 'Créer', exact: true }).last().click();
  await expect(page.getByRole('status')).toContainText('lavoir-test-e2e');

  // Publication refusée avant validation.
  await page.getByRole('group', { name: 'Statut éditorial' }).getByRole('button', { name: 'Publié' }).click();
  await expect(page.getByRole('alert')).toContainText('validé');
  expect(await (await request.get('/api/atlas')).text()).not.toContain('lavoir-test-e2e');

  await page.getByRole('group', { name: 'Statut éditorial' }).getByRole('button', { name: 'Validé' }).click();
  await expect(page.getByRole('status')).toContainText('Validé');
  await page.getByRole('group', { name: 'Statut éditorial' }).getByRole('button', { name: 'Publié' }).click();
  await expect(page.getByRole('status')).toContainText('Publié');

  const pub = await (await request.get('/api/atlas')).text();
  expect(pub).toContain('lavoir-test-e2e');
  expect(pub).not.toContain('secret-e2e');

  await page.getByRole('button', { name: 'Historique de l’élément' }).click();
  await expect(page.locator('table').last()).toContainText('statut valide → publie');

  await page.getByRole('button', { name: 'Historique des modifications' }).click();
  await expect(page.getByRole('heading', { name: 'Historique des modifications' })).toBeVisible();
  await page.getByRole('button', { name: 'Import et export' }).click();
  await expect(page.getByRole('link', { name: /Lieux complets \(GeoJSON/ })).toBeVisible();
  await page.screenshot({ path: 'docs/captures/v1/desktop-09-admin-import-export.png' });

  // Suppression (requête DELETE sans corps) puis disparition de l'atlas public.
  await page.getByRole('button', { name: /^Lieux/ }).click();
  await page.getByRole('button', { name: 'Lavoir (test e2e)' }).click();
  page.once('dialog', (d) => d.accept());
  await page.getByRole('button', { name: 'Supprimer' }).click();
  await expect(page.getByRole('status')).toContainText('Supprimé : places/lavoir-test-e2e');
  expect(await (await request.get('/api/atlas')).text()).not.toContain('lavoir-test-e2e');
});
