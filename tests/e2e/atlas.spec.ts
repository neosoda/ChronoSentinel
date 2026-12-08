import { expect, test, type Page } from '@playwright/test';

const shot = (page: Page, name: string) =>
  page.screenshot({ path: `docs/captures/v1/${test.info().project.name}-${name}.png` });

async function openAtlas(page: Page, url = '/') {
  await page.goto(url);
  await expect(page.getByTestId('map').locator('canvas')).toBeVisible();
  await page.waitForFunction(() => {
    const a = (window as unknown as { __atlas?: { map: { loaded(): boolean } } }).__atlas;
    return a?.map.loaded();
  });
  await page.waitForTimeout(1500);
}

test('atlas : carte de la commune, frise et panneau', async ({ page, isMobile }) => {
  await openAtlas(page);
  if (isMobile) await expect(page.getByRole('button', { name: 'Couches et lieux' })).toBeVisible();
  else await expect(page.getByRole('heading', { name: 'Carte actuelle (référence)' })).toBeVisible();
  await expect(page.getByLabel('Frise chronologique')).toBeVisible();
  await expect(page.getByText('Toutes les époques')).toBeVisible();
  const periods = page.locator('.tl-periods li');
  await expect(periods).toHaveCount(11);
  await shot(page, '01-atlas');
});

test('recherche et fiche historique avec sources et ancrage actuel', async ({ page }) => {
  await openAtlas(page);
  await page.getByPlaceholder('Rechercher un lieu, une date, un nom…').fill('Fourasse');
  await page.getByRole('option').filter({ hasText: 'Site archéologique' }).first().getByRole('button').click();
  const sheet = page.getByTestId('place-sheet');
  await expect(sheet.getByRole('heading', { level: 1 })).toContainText('Fourasse');
  await expect(sheet.getByRole('heading', { name: 'Aujourd’hui' })).toBeVisible();
  await expect(sheet.getByRole('heading', { name: 'Ce que disent les sources' })).toBeVisible();
  await expect(sheet.getByRole('heading', { name: 'Sources', exact: true })).toBeVisible();
  await expect(sheet.getByText(/Historicité/)).toBeVisible();
  await expect(sheet.getByRole('link', { name: /Géoportail/ })).toHaveAttribute('href', /geoportail\.gouv\.fr/);
  await page.waitForTimeout(1500);
  await shot(page, '02-fiche-fourasse');
});

test('la charte de 1156 est affichée comme rejetée', async ({ page }) => {
  await openAtlas(page, '/?lieu=champigneulles');
  const sheet = page.getByTestId('place-sheet');
  await expect(sheet.getByRole('heading', { level: 1 })).toContainText('Champigneulles');
  await expect(sheet.locator('.events li.rejected').first()).toContainText('1156');
});

test('frise : période, suggestions de cartes et année', async ({ page, isMobile }) => {
  await openAtlas(page);
  await page.getByRole('button', { name: /XIXe siècle/ }).click();
  await expect(page.locator('.tl-head strong')).toHaveText('XIXe siècle');
  if (isMobile) await page.getByRole('button', { name: 'Couches et lieux' }).click();
  const suggest = page.locator('.suggest');
  await expect(suggest).toContainText('état-major');
  await suggest.getByRole('button', { name: /état-major/ }).click();
  await expect(page.getByLabel(/Opacité de Carte de l'état-major/)).toBeVisible();
  await expect(page).toHaveURL(/couches=etat-major-40/);
  await shot(page, '03-xixe-etat-major');
  if (isMobile) await page.getByRole('button', { name: 'Fermer le panneau' }).click();

  await page.getByRole('button', { name: /Moyen Âge central/ }).click();
  if (isMobile) await page.getByRole('button', { name: 'Couches et lieux' }).click();
  await expect(page.locator('.suggest')).toContainText('Aucune carte d’époque');
  if (isMobile) await page.getByRole('button', { name: 'Fermer le panneau' }).click();

  await page.getByRole('button', { name: 'Année', exact: true }).click();
  await page.getByRole('spinbutton').fill('1850');
  await page.getByRole('button', { name: /Afficher 1850/ }).click();
  await expect(page.locator('.tl-head strong')).toHaveText('Année 1850');
  await page.getByRole('button', { name: 'Aujourd’hui' }).click();
  await expect(page.locator('.tl-head strong')).toHaveText('Année 2026');
});

test('liste accessible des lieux : aucun lieu masqué', async ({ page, isMobile }) => {
  await openAtlas(page);
  if (isMobile) await page.getByRole('button', { name: 'Couches et lieux' }).click();
  await page.getByRole('tab', { name: /Lieux/ }).click();
  const list = page.locator('.place-list');
  await expect(list).toContainText('Saint-Barthélemy');
  await expect(list).not.toContainText('rempart');
  await list.getByRole('button', { name: /Église Saint-Epvre/ }).click();
  await expect(page.getByTestId('place-sheet').getByRole('heading', { level: 1 })).toContainText('Saint-Epvre');
  await expect(page.getByTestId('place-sheet').locator('figure img').first()).toHaveAttribute('src', /wikimedia/);
  await page.waitForTimeout(1000);
  await shot(page, '04-fiche-eglise');
});

test('comparaison avant/après depuis une fiche', async ({ page }) => {
  await openAtlas(page, '/?lieu=centre-ancien');
  const sheet = page.getByTestId('place-sheet');
  await sheet.getByRole('button', { name: /Comparer Carte d'état-major/ }).click();
  const cmp = page.getByTestId('compare');
  await expect(cmp).toBeVisible();
  await expect(cmp).toContainText('Avant : Carte de l\'état-major');
  await cmp.getByLabel('Position de la comparaison').fill('0.3');
  await cmp.getByRole('button', { name: 'Fondu' }).click();
  await shot(page, '05-comparaison');
  await cmp.getByRole('button', { name: 'Fermer' }).click();
  await expect(cmp).toBeHidden();
});

test('catalogue ChronoMap', async ({ page }) => {
  await page.goto('/cartes');
  await expect(page.getByRole('heading', { name: /ChronoMap/ })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Carte de Cassini (exemplaire BnF)' })).toBeVisible();
  await expect(page.getByText('IGN — Remonter le temps')).toBeVisible();
  await shot(page, '06-catalogue');
  await page.getByRole('article').filter({ hasText: 'Photographies aériennes 1950–1965' }).getByRole('button', { name: 'Ouvrir sur l’atlas' }).click();
  await expect(page).toHaveURL(/couches=ortho-1950-1965/);
});

test('l’API publique ne divulgue rien de privé', async ({ request }) => {
  const body = await (await request.get('/api/atlas')).text();
  expect(body).not.toContain('privateNotes');
  expect(body).not.toContain('fourasse-rempart-hypothese');
  expect((await request.get('/api/admin/corpus')).status()).toBe(401);
});

test('largeur intermédiaire : la carte reste lisible avec une fiche ouverte', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Spécifique aux écrans de 861 à 1280 px');
  await page.setViewportSize({ width: 1000, height: 700 });
  await openAtlas(page, '/?lieu=centre-ancien');
  await expect(page.getByTestId('place-sheet')).toBeVisible();
  const map = (await page.getByTestId('map').boundingBox())!;
  expect(map.width).toBeGreaterThan(600);
  await shot(page, '10-largeur-intermediaire');
});
