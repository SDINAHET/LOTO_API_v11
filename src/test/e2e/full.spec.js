import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import fs from 'fs';

import { BASE_URL, skipOnboarding, acceptCookies, expectSeededDraw } from './helpers.js';

// 🧠 Mapping RGAA simplifié
function mapRGAA(tags) {
  if (tags.includes('RGAA-9.2.1')) return 'RGAA 9.2.1 - Structuration des régions';
  if (tags.includes('cat.keyboard')) return 'RGAA Clavier';
  if (tags.includes('cat.semantics')) return 'RGAA Sémantique';
  return 'RGAA non précisé';
}

test.describe('Loto Tracker - Tests complets', () => {
  test.beforeEach(async ({ page }) => { await skipOnboarding(page); });

  test('Page se charge correctement (SEO + structure)', async ({ page }) => {
    await page.goto(BASE_URL);
    await acceptCookies(page);

    await expect(page).toHaveTitle(/Loto Tracker/);

    const description = await page.locator('meta[name="description"]').getAttribute('content');
    expect(description).toContain('Loto');

    await expect(page.locator('h1')).toBeVisible();
    await expect(page.locator('main')).toBeVisible();
  });

  test('Aucun crash JS', async ({ page }) => {
    const errors = [];
    page.on('pageerror', err => errors.push(err.message));

    await page.goto(BASE_URL);
    await acceptCookies(page);

    expect(errors).toEqual([]);
  });

  // test('Countdown fonctionne', async ({ page }) => {
  //   await page.goto(BASE_URL);
  //   await acceptCookies(page);

  //   await page.waitForFunction(() => {
  //     const el = document.querySelector('#countdown');
  //     return el && !el.textContent.includes('--');
  //   }, { timeout: 10000 });

  //   const text = await page.locator('#countdown').textContent();
  //   expect(text).not.toContain('--');
  // });

  test('Countdown fonctionne', async ({ page }) => {

      await page.goto(BASE_URL);

      await acceptCookies(page);

      await expect(page.locator('#daysBox')).toBeVisible();
      await expect(page.locator('#hoursBox')).toBeVisible();
      await expect(page.locator('#minutesBox')).toBeVisible();
      await expect(page.locator('#secondsBox')).toBeVisible();

  });

  test('Les tirages sont affichés (#last6)', async ({ page }) => {
    await page.goto(BASE_URL);
    await acceptCookies(page);

    await expectSeededDraw(page.locator('#last6'));
  });

  test('Recherche de tirage fonctionne', async ({ page }) => {
    await page.goto(BASE_URL);
    await acceptCookies(page);

    await page.fill('#startDate', '2024-01-01');
    await page.fill('#endDate', '2024-12-31');

    await page.locator('#searchDrawsBtnSeo').click();
    await expect(page.locator('#endDate')).toHaveValue('2024-02-01');
    await expectSeededDraw(page.locator('#searchResults'));
  });

  test('Bouton stats ouvre le modal', async ({ page }) => {
    await page.goto(BASE_URL);
    await acceptCookies(page);

    await page.locator('#predictionBtnSeo').click();

    await expect(page.locator('#predictionModal')).toBeVisible();
    await expect(page.locator('#predictedNumbers .ball')).toHaveText(['1', '12', '23', '34', '45']);
  });

  test('Accueil sans carte de démonstration', async ({ page }) => {
    await page.goto(BASE_URL);
    await acceptCookies(page);
    await expect(page.locator('.rightbar, #mapModal, #locateBtn')).toHaveCount(0);
    await expectSeededDraw(page.locator('#last6'));
  });

  test('La carte météo de Bretagne est conservée', async ({ page }) => {
    await page.goto(BASE_URL);
    await acceptCookies(page);
    await expect(page.locator('iframe.meteo-frame-left')).toHaveAttribute('title', 'Carte météo Bretagne');
  });

  test('Popup cookies fonctionne', async ({ page }) => {
    await page.goto(BASE_URL);

    const popup = page.locator('#cookie-popup');

    await expect(popup).toBeVisible();
    await page.locator('#reject-cookies').click();
    await expect(popup).toBeHidden();
    await page.reload();
    await expect(popup).toBeHidden();
  });

  // 🔥 TEST ACCESSIBILITÉ ULTRA COMPLET
  test('Audit accessibilité détaillé (RGAA/WCAG)', async ({ page }) => {
    await page.goto(BASE_URL);
    await acceptCookies(page);

    const results = await new AxeBuilder({ page }).analyze();

    console.log('\n📊 ===== RAPPORT ACCESSIBILITÉ =====');

    if (results.violations.length === 0) {
      console.log('✅ Aucune violation détectée');
    } else {
      results.violations.forEach((violation, index) => {
        console.log(`\n❌ [${index + 1}] ${violation.id}`);
        console.log(`📌 Règle : ${violation.help}`);
        console.log(`📉 Impact : ${violation.impact}`);
        console.log(`🇫🇷 RGAA : ${mapRGAA(violation.tags)}`);
        console.log(`🔗 Doc : ${violation.helpUrl}`);
        console.log(`🏷 Tags : ${violation.tags.join(', ')}`);

        violation.nodes.forEach((node, i) => {
          console.log(`   🔹 Élément ${i + 1}: ${node.html}`);
          console.log(`   🎯 Target : ${node.target.join(', ')}`);
          console.log(`   💡 Correction : ${node.failureSummary}`);
        });
      });
    }

    // 🎯 Score accessibilité
    const total = results.passes.length + results.violations.length;
    const score = Math.round((results.passes.length / total) * 100);

    console.log(`\n🏆 Score accessibilité : ${score}%`);

    // 💾 Export JSON (pour RNCP / audit)
    fs.writeFileSync(
      'accessibility-report.json',
      JSON.stringify(results, null, 2)
    );

    // ❗ Bloquer uniquement les erreurs critiques
    const critical = results.violations.filter(v => v.impact === 'critical');
    expect(critical).toEqual([]);
  });

  test('Performance (chargement < 6s)', async ({ page }) => {
    const start = Date.now();

    await page.goto(BASE_URL);
    await acceptCookies(page);

    const duration = Date.now() - start;

    expect(duration).toBeLessThan(6000);
  });

  test('API backend répond', async ({ request }) => {
    const response = await request.get('http://127.0.0.1:8082/api/historique/last6');
    expect(response.status()).toBe(200);
    const data = await response.json();
    expect(data).toEqual(expect.arrayContaining([expect.objectContaining({
      dateDeTirage: '06/01/2024', boule1: 1, boule5: 45, numeroChance: 6
    })]));
    const detail = await request.get('http://127.0.0.1:8082/tirage/2024-01-06');
    expect(detail.status()).toBe(200);
    expect(await detail.text()).toContain('https://loto-tracker.fr/tirage/2024-01-06');
  });

  test('Résilience : API down', async ({ page }) => {
    await page.route('**/api/**', route => route.abort());

    await page.goto(BASE_URL);
    await acceptCookies(page);

    await expect(page.locator('body')).toBeVisible();
  });

  test('Responsive mobile', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });

    await page.goto(BASE_URL);
    await acceptCookies(page);

    await expect(page.locator('main')).toBeVisible();
  });

});
