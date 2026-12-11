import { expect, test, type Page } from '@playwright/test';

const sizes = [[390, 844], [768, 1024], [1366, 768], [1920, 1080], [2560, 1440], [3840, 2160]] as const;
const mode = (page: Page) => page.getByLabel('Disposition', { exact: true });
const pane = (page: Page, id: string) => page.locator('[data-pane="' + id + '"]');

async function open(page: Page) {
  await page.goto('/explorer?lieu=champigneulles');
  await expect(page.getByTestId('map').locator('canvas')).toBeVisible();
  await expect(page.getByTestId('place-sheet')).toBeVisible();
}

for (const [width, height] of sizes) {
  test('workspace responsive ' + width + '×' + height, async ({ page, isMobile }) => {
    test.skip(isMobile, 'Matrice de dimensions dédiée ; tests tactiles ci-dessous');
    await page.setViewportSize({ width, height });
    await open(page);
    const dimensions = () => page.evaluate(() => ({
      width: document.documentElement.scrollWidth,
      viewport: window.innerWidth,
      height: document.documentElement.scrollHeight,
      viewportHeight: window.innerHeight,
    }));
    const first = await dimensions();
    expect(first.width).toBeLessThanOrEqual(first.viewport);
    expect(first.height).toBeLessThanOrEqual(first.viewportHeight + 1);
    await mode(page).selectOption('lecture');
    await expect(pane(page, 'fiche')).toBeVisible();
    if (width > 1280) {
      const map = (await pane(page, 'carte').boundingBox())!;
      const sheet = (await pane(page, 'fiche').boundingBox())!;
      expect(sheet.width).toBeGreaterThan(map.width);
    }
    await page.screenshot({ path: 'docs/captures/v1/workspace-' + width + 'x' + height + '-lecture.png' });
    await mode(page).selectOption('cartographie');
    await expect(pane(page, 'carte')).toBeVisible();
    await mode(page).selectOption('immersion');
    await expect(pane(page, 'images')).toBeVisible();
    await mode(page).selectOption('recherche');
    await expect(pane(page, 'archives')).toBeVisible();
    await mode(page).selectOption('libre');
    await expect(pane(page, 'fiche')).toBeVisible();
    await mode(page).selectOption('personnalise');
    await expect(mode(page)).toHaveValue('personnalise');
    await page.getByRole('button', { name: 'Réinitialiser' }).click();
    await expect(mode(page)).toHaveValue('libre');
    await page.screenshot({ path: 'docs/captures/v1/workspace-' + width + 'x' + height + '-libre.png' });
    const final = await dimensions();
    expect(final.width).toBeLessThanOrEqual(final.viewport);
  });
}

test('redimensionnement, ancrage et masquage conservent la carte et la lecture', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Docking desktop');
  await page.setViewportSize({ width: 1920, height: 1080 });
  await open(page);
  await page.waitForFunction(() => {
    const a = (window as unknown as { __atlas?: { map: { loaded(): boolean; isMoving(): boolean } } }).__atlas;
    return a?.map.loaded() && !a.map.isMoving();
  });
  await page.waitForTimeout(1200);
  const map = page.getByTestId('map');
  const before = await map.boundingBox();
  const sheet = page.getByTestId('place-sheet');
  await sheet.evaluate(el => { el.scrollTop = 300; });
  const scroll = await sheet.evaluate(el => el.scrollTop);
  const camera = await page.evaluate(() => {
    const a = (window as unknown as { __atlas: { map: { getCenter(): { lng: number; lat: number }; getZoom(): number } } }).__atlas;
    return { center: a.map.getCenter(), zoom: a.map.getZoom() };
  });
  const separator = page.locator('[role="separator"][aria-orientation="vertical"]').first();
  await separator.focus();
  await page.keyboard.press('ArrowLeft');
  await expect.poll(async () => (await map.boundingBox())!.width).not.toBe(before!.width);
  const horizontal = page.locator('[role="separator"][aria-orientation="horizontal"]').first();
  const r = (await horizontal.boundingBox())!;
  await page.mouse.move(r.x + r.width / 2, r.y + r.height / 2);
  await page.mouse.down(); await page.mouse.move(r.x + r.width / 2, r.y + r.height / 2 - 60, { steps: 6 }); await page.mouse.up();
  await expect.poll(() => sheet.evaluate(el => el.scrollTop)).toBe(scroll);
  await page.getByLabel('Ancrer Récit et lieu', { exact: true }).selectOption('carte:left');
  const l = (await pane(page, 'fiche').boundingBox())!, m = (await pane(page, 'carte').boundingBox())!;
  expect(l.x).toBeLessThan(m.x);
  const after = await page.evaluate(() => {
    const a = (window as unknown as { __atlas: { map: { getCenter(): { lng: number; lat: number }; getZoom(): number } } }).__atlas;
    return { center: a.map.getCenter(), zoom: a.map.getZoom() };
  });
  expect(after.center.lng).toBeCloseTo(camera.center.lng, 4);
  expect(after.center.lat).toBeCloseTo(camera.center.lat, 4);
  expect(after.zoom).toBeCloseTo(camera.zoom, 4);
  await page.getByRole('button', { name: 'Agrandir Récit et lieu', exact: true }).click();
  await expect(pane(page, 'carte')).toBeHidden();
  await page.getByRole('button', { name: 'Restaurer Récit et lieu', exact: true }).click();
  await expect(pane(page, 'carte')).toBeVisible();
  await page.getByRole('button', { name: 'Réduire Récit et lieu', exact: true }).click();
  await expect(pane(page, 'fiche')).toBeHidden();
  await page.getByRole('button', { name: 'Récit et lieu · réduit', exact: true }).click();
  await expect(pane(page, 'fiche')).toBeVisible();
  await page.getByRole('button', { name: 'Masquer Frise', exact: true }).click();
  await expect(pane(page, 'frise')).toBeHidden();
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('chronosentinel.workspace.v1') ?? '{}').hidden ?? [])).toContain('frise');
  await page.reload();
  await expect(pane(page, 'frise')).toBeHidden();
  await expect(pane(page, 'fiche')).toBeVisible();
  expect((await pane(page, 'fiche').boundingBox())!.x).toBeLessThan((await pane(page, 'carte').boundingBox())!.x);
});

test('glisser-déposer un panneau vers le bord d’un autre', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Docking desktop');
  await page.setViewportSize({ width: 1920, height: 1080 });
  await open(page);
  const target = pane(page, 'carte');
  const box = (await target.boundingBox())!;
  await pane(page, 'fiche').locator('.dock-title').dragTo(target, { targetPosition: { x: 8, y: box.height / 2 } });
  await expect.poll(async () => (await pane(page, 'fiche').boundingBox())!.x).toBeLessThan((await target.boundingBox())!.x);
});

test('tactile : lecture, restauration de la carte et images', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'Projet tactile Pixel 7');
  await open(page);
  await page.getByRole('group', { name: 'Panneaux' }).getByRole('button', { name: 'Carte', exact: true }).tap();
  await expect(pane(page, 'fiche')).toBeHidden();
  await expect(pane(page, 'carte')).toBeVisible();
  await page.getByRole('group', { name: 'Panneaux' }).getByRole('button', { name: 'Images', exact: true }).tap();
  await expect(pane(page, 'images')).toBeVisible();
  await page.getByRole('button', { name: 'Agrandir Images', exact: true }).tap();
  await expect(pane(page, 'carte')).toBeHidden();
});

test('le panneau Carte reste affiché après rechargement du même lieu', async ({page, isMobile}) => {
  test.skip(!isMobile, 'Test tactile');
  await page.setViewportSize({width:390,height:844});
  const sheet = page.locator('[data-pane="fiche"]');
  const mode = page.getByLabel('Disposition', {exact:true});
  await page.goto('/explorer?lieu=saint-barthelemy');
  await expect(sheet).toBeVisible();
  await expect(mode).toHaveValue('libre');
  await page.getByRole('group',{name:'Panneaux'}).getByRole('button',{name:'Carte',exact:true}).tap();
  await expect(sheet).toBeHidden();
  await expect(mode).toHaveValue('libre');
  await expect.poll(() => page.evaluate(() => localStorage.getItem('chronosentinel.workspace.v1.drawer'))).toBe('carte');
  await page.reload();
  await expect(mode).toHaveValue('libre');
  await expect(sheet).toBeHidden({timeout:2500});
  await expect(page.locator('[data-pane="carte"]')).toBeVisible();
  await page.goto('/explorer?lieu=champigneulles');
  await expect(sheet).toBeVisible();
});
