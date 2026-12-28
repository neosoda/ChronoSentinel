import { expect, test, type Page } from '@playwright/test';

/** Captures de référence (AGENTS.md : docs/captures/v1/). */
const shot = (page: Page, name: string) =>
  page.screenshot({ path: `docs/captures/v1/${test.info().project.name}-${name}.png` });

async function openMap(page: Page, url = '/explorer') {
  await page.goto(url);
  await expect(page.getByTestId('map').locator('canvas')).toBeVisible();
  await page.waitForFunction(() => {
    const a = (window as unknown as { __atlas?: { map: { getLayer(id: string): unknown } } }).__atlas;
    return Boolean(a?.map.getLayer("place-point"));
  });
  await page.waitForTimeout(1200);
}

const noHorizontalOverflow = async (page: Page) =>
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);

test.describe('accueil', () => {
  test('accueil : titre, liens principaux et mention IA', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Champigneulles');
    await expect(page.getByRole('link', { name: /Explorer la carte/ })).toBeVisible();
    await expect(page.getByRole('link', { name: /Parcourir les époques/ })).toBeVisible();
    await expect(page.locator('.livre')).toHaveAttribute('data-scene', 'prete', { timeout: 40_000 });
    await noHorizontalOverflow(page);
    await shot(page, '00-accueil');
  });

  test('le livre s’ouvre, se feuillette et mène à une époque', async ({ page }, info) => {
    // Mouvement réduit : le livre passe d'un état à l'autre sans animation, le parcours reste le même.
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    await page.getByRole('button', { name: 'Ouvrir le livre' }).click();
    const regle = page.getByRole('navigation', { name: 'Pages du livre' });
    await expect(regle.getByRole('button', { name: 'Page suivante' })).toBeFocused({ timeout: 40_000 });
    await shot(page, '00b-livre-table');
    await regle.getByRole('button', { name: 'XIXe siècle' }).click();
    await expect(regle.getByRole('button', { name: 'XIXe siècle' })).toHaveAttribute('aria-pressed', 'true');
    // Toute restitution IA visible porte sa mention.
    await expect(page.locator('.pupitre .ai-notice')).toContainText('Restitution IA');
    await page.waitForTimeout(1200);
    await shot(page, '00c-livre-xixe');
    // Sur téléphone, une page à la fois : la page de droite d'abord, puis l'époque suivante.
    if (info.project.name === 'mobile') {
      await page.keyboard.press('ArrowRight');
      await expect(page.locator('.pupitre .ai-notice')).toHaveCount(0);
    }
    await page.keyboard.press('ArrowRight');
    await expect(regle.getByRole('button', { name: 'XXe siècle' })).toHaveAttribute('aria-pressed', 'true');
    await page.waitForTimeout(800);
    await page.keyboard.press('Escape');
    await expect(page.getByRole('button', { name: 'Ouvrir le livre' })).toBeFocused();
    await page.keyboard.press('Enter');
    await regle.getByRole('button', { name: 'Antiquité' }).click();
    const lien = page.getByRole('link', { name: 'Lire toute l’époque : Antiquité' });
    await lien.focus();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/epoques\/antiquite$/);
    await noHorizontalOverflow(page);
  });

  test('premier dossier atteint en deux actions au plus', async ({ page }) => {
    await page.goto('/');
    // Action 1 : faire défiler jusqu'à la salle des lieux remarquables ; action 2 : ouvrir un dossier.
    await page.getByRole('region', { name: 'Lieux remarquables' }).getByRole('link', { name: /Saint-Barthélemy/ }).first().click();
    await expect(page).toHaveURL(/\/lieux\/saint-barthelemy$/);
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Saint-Barthélemy');
  });

  test('accueil : chronologie lisible, sans statistiques décoratives', async ({ page }) => {
    await page.goto('/');
    const periods = page.getByRole('list', { name: 'Époques' });
    await expect(periods.getByRole('link', { name: /XIXe siècle/ })).toBeVisible();
    await expect(periods.locator('.ages-range').first()).not.toBeEmpty();
    await expect(periods.locator('.ages-bar, .ages-count, .ages-n')).toHaveCount(0);
    await noHorizontalOverflow(page);
  });

  test('la chronologie mène au dossier de l’époque', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('list', { name: 'Époques' }).getByRole('link', { name: /XIXe siècle/ }).click();
    await expect(page).toHaveURL(/\/epoques\/xixe$/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('XIXe siècle');
  });
});

test.describe('redirections des anciens liens', () => {
  test('« /?lieu= » ouvre la carte sur le lieu', async ({ page }) => {
    await page.goto('/?lieu=champigneulles&periode=xixe');
    await expect(page).toHaveURL(/\/explorer\?lieu=champigneulles&periode=xixe/);
    await expect(page.getByTestId('place-card').getByRole('heading')).toContainText('Champigneulles');
  });
  test('« /cartes » et « /atlas » restent valides', async ({ page }) => {
    await page.goto('/cartes');
    await expect(page).toHaveURL(/\/archives\/cartes$/);
    await page.goto('/atlas');
    await expect(page).toHaveURL(/\/explorer/);
  });
});

test.describe('carte', () => {
  test('les cartes conservent leur surface quand le CSS MapLibre arrive après le CSS du site', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('link', { name: /Explorer la carte/ }).first().click();
    await expect(page).toHaveURL(/\/explorer/);
    const map = page.getByTestId('map');
    await expect(map.locator('canvas')).toBeVisible();

    // Reproduit explicitement l'ordre de chargement CSS de la refonte lazy.
    await page.addStyleTag({ content: '.maplibregl-map { position: relative; overflow: hidden; }' });
    await expect(map).toHaveCSS('position', 'absolute');
    const stage = page.locator('.explorer');
    const checkSurface = async (selector: string) => {
      const expected = await stage.boundingBox();
      const actual = await page.locator(selector).boundingBox();
      expect(expected).not.toBeNull();
      expect(actual).not.toBeNull();
      expect(actual!.width).toBeGreaterThan(200);
      expect(actual!.height).toBeGreaterThan(200);
      expect(Math.abs(actual!.width - expected!.width)).toBeLessThan(2);
      expect(Math.abs(actual!.height - expected!.height)).toBeLessThan(2);
      await expect(page.locator(selector).locator('canvas')).toBeVisible();
    };
    await checkSurface('.explorer-map');
    await page.getByRole('toolbar', { name: 'Outils de la carte' }).getByRole('button', { name: /Comparer/ }).click();
    await expect(page.getByTestId('compare')).toBeVisible();
    await expect(page.locator('.compare-map')).toHaveCSS('position', 'absolute');
    await checkSurface('.compare-map');
  });

  test('carte plein écran, frise et tiroir des cartes anciennes', async ({ page }) => {
    await openMap(page);
    await expect(page.locator('#map-drawer')).toHaveCount(0);
    const timebar = page.getByRole('region', { name: 'Frise chronologique' });
    await expect(timebar.locator('.timebar-periods li')).toHaveCount(11);
    await timebar.getByRole('button', { name: /XIXe siècle/ }).click();
    await expect(timebar.locator('.timebar-label strong')).toHaveText('XIXe siècle');
    await expect(page).toHaveURL(/periode=xixe/);
    await page.getByRole('toolbar', { name: 'Outils de la carte' }).getByRole('button', { name: /Cartes/ }).click();
    const drawer = page.locator('#map-drawer');
    await expect(drawer.getByRole('heading', { name: 'Fond de carte actuel' })).toBeVisible();
    await drawer.locator('.suggest').getByRole('button', { name: /état-major/ }).click();
    await expect(page.getByLabel(/Opacité de Carte de l'état-major/)).toBeVisible();
    await expect(page).toHaveURL(/couches=etat-major-40/);
    await shot(page, '01-carte-xixe');
    await page.keyboard.press('Escape');
    await expect(drawer).toHaveCount(0);
  });

  test('année précise et « Aujourd’hui »', async ({ page }) => {
    await openMap(page);
    const timebar = page.getByRole('region', { name: 'Frise chronologique' });
    await timebar.getByRole('button', { name: 'Année…' }).click();
    await timebar.getByRole('spinbutton').fill('1850');
    await timebar.getByRole('button', { name: 'Afficher', exact: true }).click();
    await expect(timebar.locator('.timebar-label strong')).toHaveText('Année 1850');
    await timebar.getByRole('button', { name: 'Aujourd’hui', exact: true }).click();
    await expect(timebar.locator('.timebar-label strong')).toHaveText(/Année 20\d\d/);
  });

  test('liste accessible des lieux, carte du lieu, puis dossier', async ({ page }) => {
    await openMap(page);
    await page.getByRole('toolbar', { name: 'Outils de la carte' }).getByRole('button', { name: /Lieux/ }).click();
    const list = page.locator('.place-list');
    await expect(list).toContainText('Saint-Barthélemy');
    await expect(list).not.toContainText('ligne de rempart présumée');
    await list.getByRole('button', { name: /Église Saint-Epvre/ }).click();
    const card = page.getByTestId('place-card');
    await expect(card.getByRole('heading')).toContainText('Saint-Epvre');
    await expect(page).toHaveURL(/lieu=eglise-saint-epvre/);
    await shot(page, '02-carte-lieu');
    await card.getByRole('link', { name: /Ouvrir le dossier/ }).click();
    await expect(page).toHaveURL(/\/lieux\/eglise-saint-epvre$/);
    await expect(page.getByRole('link', { name: /Retour à la carte/ })).toBeVisible();
  });

  test('comparaison avant/après depuis la carte du lieu', async ({ page }) => {
    await openMap(page, '/explorer?lieu=centre-ancien');
    await page.getByTestId('place-card').getByRole('button', { name: /Comparer/ }).click();
    const cmp = page.getByTestId('compare');
    await expect(cmp).toBeVisible();
    await cmp.getByLabel('Après').selectOption('ortho-1950-1965');
    await cmp.getByLabel('Position de la comparaison').fill('0.3');
    await cmp.getByRole('button', { name: 'Fondu' }).click();
    await shot(page, '03-comparaison');
    await cmp.getByRole('button', { name: 'Fermer' }).click();
    await expect(cmp).toBeHidden();
  });

  test('lien partagé de comparaison depuis un dossier', async ({ page }) => {
    await page.goto('/lieux/centre-ancien');
    await page.getByRole('link', { name: /Comparer Carte d'état-major/ }).click();
    await expect(page).toHaveURL(/comparer=etat-major-40/);
    await expect(page.getByTestId('compare').getByLabel('Avant')).toHaveValue('etat-major-40');
  });
});

test.describe('dossiers de lieux', () => {
  test('dossier complet : présent, passé, sources, niveaux de preuve', async ({ page }) => {
    await page.goto('/lieux/fourasse');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Fourasse');
    for (const h of ['Aujourd’hui', 'Ce que disent les sources', 'Archives et sources']) {
      await expect(page.getByRole('heading', { name: h, exact: true })).toBeVisible();
    }
    await expect(page.getByRole('link', { name: /Géoportail/ }).first()).toHaveAttribute('href', /geoportail\.gouv\.fr/);
    await expect(page.locator('article.dossier')).not.toContainText('Aucune photographie actuelle datée');
    await expect(page.locator('article.dossier')).not.toContainText('Aucune description actuelle disponible');
    await noHorizontalOverflow(page);
    await shot(page, '04-dossier-fourasse');
  });

  test('la charte de 1156 est affichée comme rejetée', async ({ page }) => {
    await page.goto('/lieux/champigneulles');
    await expect(page.locator('.timeline li.rejected').filter({ hasText: '1156' })).toHaveCount(1);
  });

  test('restitutions : mention IA, visionneuse et notice', async ({ page }) => {
    await page.goto('/lieux/chateau-de-bas');
    await expect(page.locator('.dossier-cover .ai-notice')).toContainText('Restitution IA');
    await page.getByRole('button', { name: /images en plein écran/ }).click();
    const viewer = page.getByRole('dialog', { name: /Visionneuse/ });
    await expect(viewer).toBeVisible();
    await expect(viewer).toContainText('Restitution IA');
    await page.keyboard.press('ArrowRight');
    await expect(viewer.locator('.viewer-count')).toContainText('2 /');
    await page.keyboard.press('Escape');
    await expect(viewer).toBeHidden();
  });

  test('index des lieux filtrable et partageable', async ({ page }) => {
    await page.goto('/lieux');
    await page.getByRole('group', { name: 'Thèmes' }).getByRole('button', { name: /Industrie/ }).click();
    await expect(page).toHaveURL(/theme=industrie/);
    await expect(page.locator('.index li')).not.toHaveCount(0);
    await page.getByRole('searchbox').fill('papeterie');
    await expect(page.locator('.index li')).toHaveCount(1);
  });
});

test.describe('époques, archives, recherche', () => {
  test('dossier d’époque : lien vers la carte', async ({ page }) => {
    await page.goto('/epoques/haut-moyen-age');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Haut Moyen Âge');
    await page.getByRole('link', { name: /La carte à cette époque/ }).first().click();
    await expect(page).toHaveURL(/\/explorer\?periode=haut-moyen-age/);
  });

  test('cartes anciennes : notice et ouverture sur la carte', async ({ page }) => {
    await page.goto('/archives/cartes');
    await expect(page.getByText('Carte de Cassini (exemplaire BnF)').first()).toBeVisible();
    await page.locator('li').filter({ hasText: 'Photographies aériennes 1950–1965' }).first().getByRole('link', { name: /Ouvrir sur la carte/ }).click();
    await expect(page).toHaveURL(/couches=ortho-1950-1965/);
  });

  test('recherche globale au clavier', async ({ page, isMobile }) => {
    await page.goto('/lieux');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    if (isMobile) await page.getByRole('button', { name: 'Rechercher' }).click();
    else await page.keyboard.press('Control+k');
    const dialog = page.getByRole('dialog', { name: 'Rechercher' });
    await dialog.getByRole('combobox').fill('gare');
    await expect(dialog.getByRole('option').first()).toContainText('Gare');
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/lieux\/gare$/);
  });
});

test('l’API publique ne divulgue rien de privé', async ({ request }) => {
  const body = await (await request.get('/api/atlas')).text();
  expect(body).not.toContain('privateNotes');
  expect(body).not.toContain('fourasse-rempart-hypothese');
  expect((await request.get('/api/admin/corpus')).status()).toBe(401);
  const atlas = JSON.parse(body) as { media: { aiGenerated: boolean; status?: string; url: string }[] };
  for (const m of atlas.media.filter((x) => x.aiGenerated && x.url.startsWith('/media/'))) {
    expect((await request.get(m.url)).status(), m.url).toBe(200);
  }
});

test('aucun débordement horizontal aux largeurs courantes', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Balayage de largeurs fait sur le projet bureau');
  for (const width of [360, 768, 1000, 1920]) {
    await page.setViewportSize({ width, height: 800 });
    for (const url of ['/', '/lieux/chateau-de-bas', '/epoques/xixe', '/lieux', '/archives/sources', '/explorer?lieu=gare']) {
      await page.goto(url);
      await page.waitForTimeout(200);
      await noHorizontalOverflow(page);
    }
  }
});



test('la photothèque propose un zoom détaillé sur les cartes postales authentiques', async ({ page }) => {
  await page.goto('/archives/photos');
  await page.getByRole('button', { name: /Cartes postales/ }).click();
  // Le zoom détaillé est réservé aux archives hébergées par le site (les images distantes ne l'ont pas).
  await page.locator('.figure-open:has(img[src^="/media/"])').first().click();
  const viewer = page.getByRole('dialog', { name: /Visionneuse/ });
  await viewer.getByRole('button', { name: 'Zoom détaillé', exact: true }).click();
  const detail = viewer.getByRole('group', { name: 'Zoom détaillé de l’archive' });
  await expect(detail).toBeVisible();
  await expect(detail.getByRole('button', { name: 'Zoomer en détail', exact: true })).toBeEnabled({ timeout: 15000 });
  await detail.getByRole('button', { name: 'Zoomer en détail', exact: true }).click();
  await viewer.getByRole('button', { name: 'Zoom détaillé', exact: true }).click();
  await expect(detail).toHaveCount(0);
  await expect(viewer.getByRole('button', { name: 'Zoomer', exact: true })).toBeVisible();
});


test('les archives distinguent les plans originaux des couches géoréférencées', async ({ page }) => {
  await page.goto('/archives/cartes');
  const plans = page.getByRole('region', { name: 'Plans originaux et cadastre ancien' });
  await expect(plans).toBeVisible();
  await expect(plans.getByText('Cadastre napoléonien de Champigneulles : 10 feuilles inventoriées')).toBeVisible();
  await expect(plans.getByRole('link', { name: 'Inventaire officiel (PDF)' })).toHaveAttribute('href', /Plans_Cadastres_Complet_Site\.pdf#page=9$/);
  await expect(plans.getByRole('link', { name: 'Ouvrir sur la carte' })).toHaveCount(0);
  await noHorizontalOverflow(page);
});


test('la comparaison ne substitue pas silencieusement une carte actuelle', async ({ page }) => {
  // Les deux couches demandées restent distinctes, même lorsque le réseau est indisponible.
  await page.route('https://data.geopf.fr/**', route => route.abort());
  await page.route('https://tile.openstreetmap.org/**', route => route.abort());
  await page.goto('/explorer?comparer=etat-major-40,ortho-ign');
  const cmp = page.getByTestId('compare');
  await expect(cmp).toBeVisible();
  await expect(cmp.getByRole('status')).toContainText('Carte indisponible', { timeout: 25000 });
  await expect(cmp.getByRole('status')).toContainText('Aucun fond de remplacement');
  await expect(cmp.getByLabel('Avant')).toHaveValue('etat-major-40');
  await expect(cmp.getByLabel('Après')).toHaveValue('ortho-ign');
});


test('titre, focus et adresse inconnue suivent la navigation', async ({ page }) => {
  await page.goto('/lieux/chateau-de-bas');
  await expect(page).toHaveTitle(/Château de Bas/);
  await page.getByRole('link', { name: /Tous les lieux/ }).click();
  await expect(page).toHaveTitle('Les lieux — ChronoSentinel');
  await expect(page.locator('#contenu')).toBeFocused();
  await page.getByRole('link', { name: /retour à l’accueil/ }).click();
  await expect(page).toHaveTitle('ChronoSentinel — Champigneulles');
  await page.goto('/page-inconnue');
  await expect(page.getByRole('heading', { level: 1, name: 'Cette page n’existe pas' })).toBeVisible();
});

test('la recherche globale trouve les documents d’archives', async ({ page }) => {
  await page.goto('/lieux');
  await page.getByRole('button', { name: 'Rechercher', exact: true }).click();
  await page.getByRole('dialog', { name: 'Rechercher' }).getByRole('combobox').fill('gauzelin');
  await page.getByRole('option', { name: /Gauzelin/ }).last().click();
  await expect(page).toHaveURL(/\/archives\/charte-gauzelin$/);
});
