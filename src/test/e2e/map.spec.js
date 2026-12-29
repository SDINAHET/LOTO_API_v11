import { test, expect } from '@playwright/test';
import { BASE_URL, skipOnboarding, acceptCookies, openMap } from './helpers.js';

test('La carte est affichée', async ({ page }) => {
  await skipOnboarding(page);
  await page.goto(BASE_URL);
  await acceptCookies(page);
  await openMap(page);
  await expect(page.locator('#locateBtn')).toBeVisible();
});
