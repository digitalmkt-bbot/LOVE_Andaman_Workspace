// Route/landing regression. No production credentials or network requests.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { serve } from './_harness.mjs';

const { srv, port } = await serve();
const browser = await chromium.launch({ channel: 'chrome', headless: true });
try {
  const page = await browser.newPage();
  const pageErrors = [];
  page.on('pageerror', (err) => pageErrors.push(String(err)));
  await page.route('**/*', (route) => new URL(route.request().url()).hostname === '127.0.0.1' ? route.continue() : route.abort());
  const base = `http://127.0.0.1:${port}/allotment_v2.html`;

  for (const hash of ['', '#/dashboard', '#/dashboard-vue']) {
    await page.goto('about:blank');
    await page.goto(base + hash);
    await page.waitForFunction(() => window.laVue?.current() === 'dashboard' && location.hash === '#/dashboard', null, { timeout: 10000 });
    const state = await page.evaluate(() => ({
      navs: [...document.querySelectorAll('.nav-item[data-view^="dashboard"]')].map((el) => ({
        view: el.dataset.view, text: el.innerText.trim(), adminOnly: el.hasAttribute('data-adminonly'),
      })),
      active: document.querySelector('.view.active')?.id,
      legacyChars: document.getElementById('dash-wrap').innerHTML.length,
    }));
    assert.deepEqual(state.navs, [{ view: 'dashboard', text: 'Dashboard', adminOnly: false }]);
    assert.equal(state.active, 'view-dashboard-vue');
    assert.equal(state.legacyChars, 0, 'legacy startup renderer remains idle');
    await page.evaluate(() => window.renderDash());
    assert.equal(await page.locator('#dash-wrap').innerHTML(), '', 'background legacy redraw is also idle');
  }

  await page.evaluate(() => window.nav(document.querySelector('[data-view="calendar"]')));
  assert.equal(await page.evaluate(() => window.laVue.current()), null);
  await page.evaluate(() => window.nav(document.querySelector('[data-view="dashboard"]')));
  assert.equal(await page.evaluate(() => window.laVue.current()), 'dashboard');
  await page.goBack();
  await page.waitForFunction(() => location.hash === '#/calendar' && window.laVue.current() === null);
  await page.goForward();
  await page.waitForFunction(() => location.hash === '#/dashboard' && window.laVue.current() === 'dashboard');
  await page.reload();
  await page.waitForFunction(() => window.laVue?.current() === 'dashboard' && document.querySelector('.view.active')?.id === 'view-dashboard-vue');

  // Old programmatic links have the same destination, without reintroducing a sidebar preview.
  await page.evaluate(() => window.nav({ dataset: { view: 'dashboard-vue' } }));
  assert.equal(await page.evaluate(() => location.hash), '#/dashboard');
  assert.equal(await page.evaluate(() => window.laVue.current()), 'dashboard');
  // Preserve production's pier-specific dashboard until server views support it.
  await page.evaluate(() => {
    window.laPierScoped = () => true;
    window.nav(document.querySelector('[data-view="dashboard"]'));
  });
  assert.equal(await page.evaluate(() => window.laVue.current()), null);
  assert.equal(await page.evaluate(() => document.querySelector('.view.active')?.id), 'view-dashboard');
  assert.deepEqual(pageErrors, []);
  console.log('PASS: one Vue Dashboard; default/canonical/old URLs, refresh, history, and inactive legacy renderer.');
} finally {
  await browser.close();
  await new Promise((resolve) => srv.close(resolve));
}
