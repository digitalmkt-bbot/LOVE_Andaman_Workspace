// Controlled slow/failing API promises against the real Vue Dashboard.
// External traffic is blocked. No production login, data, or writes.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { serve } from './_harness.mjs';

const { srv, port } = await serve();
const browser = await chromium.launch({ channel: 'chrome', headless: true });
try {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.route('**/*', (route) => new URL(route.request().url()).hostname === '127.0.0.1' ? route.continue() : route.abort());
  await page.goto(`http://127.0.0.1:${port}/allotment_v2.html#/dashboard`);
  await page.waitForFunction(() => !!window.laVue);
  await page.evaluate(() => {
    document.getElementById('la-login')?.remove();
    window.laVue.route('__loading-fixture');
    window.__requests = [];
    window.__writes = [];
    // The default route may already have subscribed to the real change bus.
    window.__notifyOriginal = window.laOps.wrote.bind(window.laOps);
    window.__today = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
    window.laOps = {
      enabled: () => true,
      get: (path, q) => new Promise((resolve, reject) => window.__requests.push({ path, q, resolve, reject })),
      fail() {},
      onWrite: (fn) => window.__writes.push(fn),
    };
    window.laVue.route('dashboard');
  });
  await page.waitForSelector('#dashvue-host .dv-hd');
  assert.doesNotMatch(await page.locator('#dashvue-host .dv-hd').innerText(), /fill 0%|วันนี้เคลียร์/);
  assert.equal(await page.locator('#dashvue-host .dv-cell').count(), 0, 'pending month must not claim every day is Closed');
  assert.equal(await page.locator('#dashvue-host .dv-lvhd').count(), 0, 'pending live totals must not claim zero');
  assert.equal(await page.evaluate(() => window.__requests.filter((r) => r.q?.include || r.q?.window).length), 0);
  await page.evaluate(() => {
    window.__requests.find((r) => r.path === '/v1/dashboard' && r.q.date === window.__today && r.q.mode === 'day').resolve({
      version: 1, date: window.__today, mode: 'day', summary: { total_capacity: 100, booked_pax: 37, seats_left: 63, fill_percent: 37 },
      routes: [], boats: [], series: [], needs_action: {},
    });
  });
  await page.waitForFunction(() => document.querySelector('#dashvue-host .dv-hd')?.innerText.includes('37%'));
  assert.match(await page.locator('#dashvue-host').innerText(), /Loading seat calendar/);
  assert.match(await page.locator('#dashvue-host').innerText(), /Loading live totals/);

  await page.locator('#dashvue-host .dv-ovseg button').nth(1).click();
  await page.waitForSelector('[data-dashboard-widget="overview"]');
  assert.match(await page.locator('#dashvue-host .dv-hd').innerText(), /37%/);
  assert.equal(await page.evaluate(() => window.__requests.filter((r) => r.q?.window === 'rolling').length), 1);
  await page.evaluate(() => window.__requests.find((r) => r.q?.window === 'rolling').reject(new Error('fixture offline')));
  await page.waitForFunction(() => document.querySelector('#dashvue-host .dv-ov')?.innerText.includes('could not load'));
  await page.locator('#dashvue-host .dv-ov button').filter({ hasText: 'Retry' }).click();
  await page.evaluate(() => {
    window.__requests.filter((r) => r.q?.window === 'rolling').at(-1).resolve({
      series: [{ bucket: window.__today, booked: 81, charter_pax: 0, capacity: 100, route_booked: {}, charter_boats: [], weather_routes: 0 }],
      series_stats: { total_pax: 81, total_capacity: 100, fill_percent: 81, average_per_bucket: 81, charter_pax: 0, weather_routes: 0, best: null, slowest: null },
      top_routes: [], window: {},
    });
  });
  await page.waitForFunction(() => document.querySelector('#dashvue-host .dv-ovsub')?.innerText.includes('81%'));
  await page.evaluate(() => window.__requests.find((r) => r.q?.mode === 'month' && !r.q.window).reject(new Error('calendar offline')));
  await page.waitForFunction(() => document.querySelector('#dashvue-host .dv-cal')?.innerText.includes('could not load'));
  assert.equal(await page.locator('#dashvue-host .dv-cell').count(), 0);
  await page.locator('#dashvue-host .dv-cal button').filter({ hasText: 'Retry' }).click();
  await page.evaluate(() => {
    window.__requests.filter((r) => r.q?.mode === 'month' && !r.q.window).at(-1).resolve({
      days: [{ date: window.__today, cap: 100, free: 63, booked: 37, state: 't2' }],
    });
    window.__requests.find((r) => r.path === '/v1/bookings/recent' && r.q.source === 'b2c').resolve({
      bookings: [], summary: { bookings: 4, pax: 9, value: 1200, average: 300, agents: 1, internal_free: 0 },
    });
  });
  await page.waitForFunction(() => document.querySelectorAll('#dashvue-host .dv-cell').length > 0);
  await page.waitForSelector('#dashvue-host .dv-lvhd');
  assert.match(await page.locator('#dashvue-host .dv-lvhd').innerText(), /4/);
  assert.equal(await page.locator('[data-dashboard-widget="feed-b2b"]').count(), 1, 'B2C settles independently of B2B');
  assert.equal(await page.evaluate(() => window.__requests.filter((r) => r.q?.include || r.q?.mode === 'year').length), 0);
  await page.setViewportSize({ width: 390, height: 844 });
  assert.match(await page.locator('#dashvue-host .dv-hd').innerText(), /37%/);
  const dayReads = () => page.evaluate(() => window.__requests.filter(r => r.path === '/v1/dashboard' && r.q.mode === 'day' && r.q.date === window.__today).length);
  const before = await dayReads();
  await page.evaluate(() => { window.__notifyOriginal('remote:booking'); window.__writes.forEach(fn => fn('remote:booking')); });
  await page.waitForFunction(n => window.__requests.filter(r => r.path === '/v1/dashboard' && r.q.mode === 'day' && r.q.date === window.__today).length > n, before);
  assert.equal(await page.evaluate(() => window.__requests.some(r => /^\/v1\/seat-lock/.test(r.path))), false, 'remote saves refresh Dashboard summaries without downloading lock records');
  await page.evaluate(() => window.laVue.route('calendar'));
  const afterLeave = await dayReads();
  await page.evaluate(() => { window.__notifyOriginal('remote:booking'); window.__writes.forEach(fn => fn('remote:booking')); });
  await page.waitForTimeout(500);
  assert.equal(await dayReads(), afterLeave, 'leaving Dashboard removes its refresh subscription');
  assert.deepEqual(errors, []);
  console.log('PASS: day ready before slow widgets; no eager rolling periods; chart/calendar retry; no false Closed/zero; narrow viewport.');
} finally {
  await browser.close();
  await new Promise((resolve) => srv.close(resolve));
}
