import { expect, test, type Page } from '@playwright/test';

const shot = (page: Page, name: string) =>
  page.screenshot({ path: `docs/captures/v1/${test.info().project.name}-${name}.png` });

async function openAtlas(page: Page, url = '/explorer') {
  await page.goto(url);
  await expect(page.getByTestId('map').locator('canvas')).toBeVisible();
  await page.waitForFunction(() => {
    const a = (window as unknown as { __atlas?: { map: { loaded(): boolean } } }).__atlas;
    return a?.map.loaded();
  });
  await page.waitForTimeout(1500);
}

test('accueil : portes d’entrée vers la carte et les époques', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Champigneulles');
  await expect(page.getByRole('navigation', { name: 'Choisir une époque' })).toBeVisible();
  await expect(page.locator('.ages li')).toHaveCount(11);
  await shot(page, '00-accueil');
  await page.getByRole('link', { name: /XIXe siècle/ }).click();
  await expect(page).toHaveURL(/\/explorer\?periode=xixe/);
  await expect(page.locator('.tl-head strong')).toHaveText('XIXe siècle');
});

test('anciens liens partagés « /?… » redirigés vers l’explorateur', async ({ page }) => {
  await page.goto('/?lieu=champigneulles&periode=xixe');
  await expect(page).toHaveURL(/\/explorer\?lieu=champigneulles&periode=xixe/);
  await expect(page.getByTestId('place-sheet').getByRole('heading', { level: 1 })).toContainText('Champigneulles');
});

test('atlas : carte de la commune, frise et panneau', async ({ page }) => {
  await openAtlas(page);
  // Carte d'abord : panneau fermé, ouvert à la demande.
  await expect(page.locator('#atlas-panel')).toHaveCount(0);
  await page.getByRole('button', { name: 'Cartes', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Fond de carte actuel' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('#atlas-panel')).toHaveCount(0);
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
  await openAtlas(page, '/explorer?lieu=champigneulles');
  const sheet = page.getByTestId('place-sheet');
  await expect(sheet.getByRole('heading', { level: 1 })).toContainText('Champigneulles');
  await expect(sheet.locator('.events li.rejected').filter({ hasText: '1156' })).toHaveCount(1);
});

test('frise : période, suggestions de cartes et année', async ({ page }) => {
  await openAtlas(page);
  await page.getByRole('button', { name: /XIXe siècle/ }).click();
  await expect(page.locator('.tl-head strong')).toHaveText('XIXe siècle');
  await page.getByRole('button', { name: 'Cartes', exact: true }).click();
  const suggest = page.locator('.suggest');
  await expect(suggest).toContainText('état-major');
  await suggest.getByRole('button', { name: /état-major/ }).click();
  await expect(page.getByLabel(/Opacité de Carte de l'état-major/)).toBeVisible();
  await expect(page).toHaveURL(/couches=etat-major-40/);
  await shot(page, '03-xixe-etat-major');
  await page.getByRole('button', { name: 'Fermer le panneau' }).click();

  await page.getByRole('button', { name: /Moyen Âge central/ }).click();
  await page.getByRole('button', { name: 'Cartes', exact: true }).click();
  await expect(page.locator('.suggest')).toContainText('Aucune carte d’époque');
  await page.getByRole('button', { name: 'Fermer le panneau' }).click();

  await page.getByRole('button', { name: 'Date précise' }).click();
  await page.getByRole('spinbutton').fill('1850');
  await page.getByRole('button', { name: 'Afficher', exact: true }).click();
  await expect(page.locator('.tl-head strong')).toHaveText('Année 1850');
  await page.getByRole('button', { name: 'Aujourd’hui', exact: true }).click();
  await expect(page.locator('.tl-head strong')).toHaveText('Année 2026');
});

test('liste accessible des lieux : aucun lieu masqué', async ({ page }) => {
  await openAtlas(page);
  await page.getByRole('button', { name: /^Lieux/ }).click();
  const list = page.locator('.place-list');
  await expect(list).toContainText('Saint-Barthélemy');
  await expect(list).not.toContainText('ligne de rempart présumée');
  await list.getByRole('button', { name: /Église Saint-Epvre/ }).click();
  await expect(page.getByTestId('place-sheet').getByRole('heading', { level: 1 })).toContainText('Saint-Epvre');
  await expect(page.getByTestId('place-sheet').locator('figure img').first()).toHaveAttribute('src', /wikimedia/);
  await page.waitForTimeout(1000);
  await shot(page, '04-fiche-eglise');
});

test('comparaison avant/après depuis une fiche', async ({ page }) => {
  await openAtlas(page, '/explorer?lieu=centre-ancien');
  const sheet = page.getByTestId('place-sheet');
  await sheet.getByRole('button', { name: /Comparer Carte d'état-major/ }).click();
  const cmp = page.getByTestId('compare');
  await expect(cmp).toBeVisible();
  await expect(cmp.getByLabel('Avant')).toHaveValue('etat-major-40');
  await cmp.getByLabel('Après').selectOption('ortho-1950-1965');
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
  await openAtlas(page, '/explorer?lieu=centre-ancien');
  await expect(page.getByTestId('place-sheet')).toBeVisible();
  const map = (await page.getByTestId('map').boundingBox())!;
  expect(map.width).toBeGreaterThan(600);
  await shot(page, '10-largeur-intermediaire');
});
