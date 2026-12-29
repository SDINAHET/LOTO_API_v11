import { test, expect } from '@playwright/test';
import { BASE_URL, skipOnboarding, acceptCookies, expectSeededDraw } from './helpers.js';

for (const viewport of [{ width: 1600, height: 900 }, { width: 390, height: 844 }]) {
  test(`Dashboard sans carte de démonstration — ${viewport.width}px`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await skipOnboarding(page);
    const mapRequests = [];
    page.on('request', request => {
      if (/overpass-api\.de|\/assets\/vendors\/leaflet\//i.test(request.url()) &&
          request.frame() === page.mainFrame()) mapRequests.push(request.url());
    });
    await page.goto(BASE_URL);
    await acceptCookies(page);
    await expectSeededDraw(page.locator('#last6'));
    await expect(page.locator('.rightbar, #mapModal, #map, #mapMobile, #locateBtn')).toHaveCount(0);
    await expect(page.locator('iframe.meteo-frame-left')).toHaveCount(1);
    expect(mapRequests).toEqual([]);
  });
}

test('Accueil serveur sans carte de démonstration', async ({ request }) => {
  const response = await request.get('http://127.0.0.1:8082/');
  expect(response.status()).toBe(200);
  const html = await response.text();
  expect(html).not.toContain('class="rightbar"');
  expect(html).not.toContain('id="mapModal"');
  expect(html).not.toContain('/assets/vendors/leaflet/');
  expect(html).toContain('id="last6"');
});
