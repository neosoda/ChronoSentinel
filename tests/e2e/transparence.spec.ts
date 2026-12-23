import { expect, test } from '@playwright/test';

test('démarche, limites et contribution accessibles depuis l’accueil', async ({ page }) => {
  await page.goto('/');
  const footer = page.locator('footer.site-footer');
  await expect(footer).toContainText('indépendant et amateur');
  await footer.getByRole('link', { name: 'Notre démarche et nos limites' }).click();
  await expect(page).toHaveURL(/\/archives\/methode$/);
  await expect(page.getByRole('heading', { name: 'Notre démarche et nos limites' })).toBeVisible();
  await expect(page.getByText('des erreurs, omissions ou approximations peuvent subsister', { exact: false })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Signaler une erreur ou contribuer sur GitHub' })).toHaveAttribute('href', 'https://github.com/neosoda/ChronoSentinel/issues/new');
  await expect(page.getByRole('heading', { name: 'Niveaux de preuve' })).toBeVisible();
});
