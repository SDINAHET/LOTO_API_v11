import { test, expect } from '@playwright/test';
import { BASE_URL, skipOnboarding, acceptCookies, expectSeededDraw } from './helpers.js';

test('Les tirages sont affichés', async ({ page }) => {
  await skipOnboarding(page);
  await page.goto(BASE_URL);
  await acceptCookies(page);
  await expect(page.locator('#last6')).toBeVisible();
  await expectSeededDraw(page.locator('#last6'));
});
