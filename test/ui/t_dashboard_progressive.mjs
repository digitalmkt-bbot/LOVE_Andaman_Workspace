// Full legacy renderer, controlled API promises. All non-local network is blocked;
// no production login, API, or database is used.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { chromium } from 'playwright';
import { serve } from './_harness.mjs';

const { srv, port } = await serve();
const browser = await chromium.launch({ channel: 'chrome', headless: true });
try {
  const page = await browser.newPage();
  await page.route('**/*', (route) => {
    const u = new URL(route.request().url());
    return u.hostname === '127.0.0.1' ? route.continue() : route.abort();
  });
  await page.goto(`http://127.0.0.1:${port}/allotment_v2.html`);
  await page.waitForFunction(() => typeof _renderDashRaw === 'function');
  await page.evaluate(() => {
    // Disable unrelated page loaders; exercise the actual renderer and the two adapters below.
    window.bookingV2OpsEnsureDashboard = () => null;
    window._dashRecentLoadedOnce = true;
    window._dashRecentPending = false;
    window._dashDate = '2026-12-05';
    window._dashBkMode = 'day';
    window._dashCalMonth = '2026-12';
    window._dashCalFam = '';
    window._dashBoardData = () => ({ pend: 0, wx: 0, cxl: 0 });
    window.__requests = [];
    window.laOps = {
      enabled: () => true, busy: () => false, activeView: () => 'dashboard',
      today: () => '2026-12-05', state: { loaded: true },
      onWrite() {}, fail() {},
      get(path, query) {
        return new Promise((resolve, reject) => window.__requests.push({ path, query, resolve, reject }));
      },
    };
    document.querySelectorAll('.view').forEach((el) => el.classList.remove('active'));
    document.getElementById('view-dashboard').classList.add('active');
  });
  for (const file of ['60-ops-dashboard.js', '91-ops-dash-window.js']) {
    await page.addScriptTag({ content: fs.readFileSync('allotment_v2/js/ops/' + file, 'utf8') });
  }
  await page.evaluate(() => window.renderDash());
  assert.match(await page.locator('#dash-wrap').innerText(), /Loading dashboard data/);
  await page.evaluate(() => {
    const req = window.__requests.find((r) => r.query.mode === 'day');
    req.resolve({
      version: 1, summary: { total_capacity: 100, booked_pax: 37, seats_left: 63, fill_percent: 37 },
      routes: [], boats: [], bookings: {}, alerts: [],
      series: [{ bucket: '2026-12-05', capacity: 100, weather_routes: 2, charter_boats: [] }], needs_action: {},
    });
  });
  await page.waitForFunction(() => !window._dashLoaderShown);
  const first = await page.locator('#dash-wrap').innerText();
  assert.doesNotMatch(first, /could not be drawn|Loading dashboard data/);
  assert.match(first, /37%/);
  assert.match(await page.locator('#dash-wrap .dv-ov .dv-cnt').innerText(), /2$/, 'day weather count comes from its own series');
  assert.match(first, /Loading seat calendar/);
  const calls = await page.evaluate(() => window.__requests.map((r) => r.query));
  assert.ok(calls.every((q) => !q.include), 'no combined year/day request');
  assert.ok(!calls.some((q) => q.window === 'rolling'), 'day mode does not preload rolling charts');

  await page.evaluate(() => window.dashBkSetMode('year'));
  assert.match(await page.locator('#dash-wrap').innerText(), /Loading booking chart/);
  assert.match(await page.locator('#dash-wrap').innerText(), /37%/, 'day metrics remain visible');
  await page.evaluate(() => window.__requests.find((r) => r.query.window === 'rolling').reject(new Error('test failure')));
  await page.waitForFunction(() => document.querySelector('#dash-wrap')?.innerText.includes('Booking chart could not load'));
  assert.match(await page.locator('#dash-wrap').innerText(), /37%/, 'failed chart does not replace Dashboard');
  await page.locator('[data-dashboard-widget="overview"] button').evaluate((el) => el.click());
  await page.evaluate(() => {
    const req = window.__requests.filter((r) => r.query.window === 'rolling').at(-1);
    req.resolve({
      series: [{ bucket: '2026-12', booked: 81, capacity: 100, route_booked: {} }],
      series_stats: { total_pax: 81, total_capacity: 100, fill_percent: 81, average_per_bucket: 81 },
      window: { from: '2026-01-01', to: '2026-12-31' }, top_routes: [],
    });
  });
  await page.waitForFunction(() => !document.querySelector('[data-dashboard-widget="overview"]'));
  assert.doesNotMatch(await page.locator('#dash-wrap').innerText(), /could not be drawn|Loading booking chart/);
  assert.match(await page.locator('#dash-wrap').innerText(), /81/);
  await page.evaluate(() => {
    window.__requests.find((r) => r.query.mode === 'month' && !r.query.window).resolve({
      version: 1, summary: {}, days: [{ date: '2026-12-05', cap: 100, free: 63, booked: 37, state: 't2' }],
    });
  });
  await page.waitForFunction(() => !document.querySelector('[data-dashboard-widget="calendar"]'));
  assert.match(await page.locator('.dv-cal').first().innerText(), /63/);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => window.renderDash());
  assert.doesNotMatch(await page.locator('#dash-wrap').innerText(), /could not be drawn|Loading dashboard data/);
  assert.match(await page.locator('#dash-wrap').innerText(), /37%/);
  console.log('PASS: day metrics render before calendar/chart; server chart/calendar arrive independently; retry and mobile render work.');
} finally {
  await browser.close();
  await new Promise((resolve) => srv.close(resolve));
}
