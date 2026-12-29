import { test, expect } from '@playwright/test';
import { BASE_URL, skipOnboarding, acceptCookies, expectSeededDraw } from './helpers.js';

test('Les tirages sont affichés', async ({ page }) => {
  await skipOnboarding(page);
  await page.goto(BASE_URL);
  await acceptCookies(page);
  await expect(page.locator('#last6')).toBeVisible();
  await expectSeededDraw(page.locator('#last6'));
  const card = page.locator('#last6 .result-card').filter({ hasText: '06/01/2024' });
  await expect(card.locator('a, button')).toHaveCount(1);
  const detail = card.getByRole('link', { name: /Détail du tirage/i });
  await expect(detail).toHaveAttribute('href', '/tirage/2024-01-06');
  await expect(page.locator('#seoLastDraw')).toHaveCount(0);
  await expect(page.locator('footer a[href="/dernier-tirage"]')).toHaveCount(1);
  await detail.click();
  const modal = page.locator('#detailModal');
  await expect(modal).toBeVisible();
  await expect(modal.locator('#detailModalLabel')).toContainText('06/01/2024');
  await expect(modal.locator('.balls').first().locator('.ball')).toHaveText(['1', '12', '23', '34', '45', '6']);
  await modal.getByRole('button', { name: 'Fermer', exact: true }).last().click();
  await expect(modal).toBeHidden();
  await expect(detail).toBeFocused();
});
