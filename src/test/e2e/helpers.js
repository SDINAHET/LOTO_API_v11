import { expect } from '@playwright/test';

export const BASE_URL = 'http://127.0.0.1:5500';

// The onboarding overlay is not under test in these scenarios. Keep cookie
// consent interactive, and exercise the real backend and rendered interface.
export async function skipOnboarding(page) {
  await page.addInitScript(() => sessionStorage.setItem('demo_seen', '1'));
}

export async function acceptCookies(page) {
  const popup = page.locator('#cookie-popup');
  if (await popup.isVisible()) {
    await page.locator('#accept-cookies').click();
    await expect(popup).toBeHidden();
  }
}

export async function openMap(page) {
  const panel = page.locator('#dashboardMapPanel');
  if (await panel.count() && !(await panel.evaluate(el => el.open))) {
    await panel.locator('summary').click();
  }
  await expect(page.locator('#map.leaflet-container')).toBeVisible();
}

export async function expectSeededDraw(container) {
  const card = container.locator('.result-card').filter({ hasText: '06/01/2024' });
  await expect(card).toHaveCount(1);
  await expect(card.locator('.ball')).toHaveText(['1', '12', '23', '34', '45', '6']);
  await expect(card.getByRole('link', { name: /Détail du tirage/i }))
    .toHaveAttribute('href', '/tirage/2024-01-06');
}
