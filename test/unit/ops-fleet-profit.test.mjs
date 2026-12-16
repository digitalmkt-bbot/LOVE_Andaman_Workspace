import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { setImmediate } from 'node:timers/promises';
import test from 'node:test';
import vm from 'node:vm';

const deck = readFileSync('allotment_v2/js/ops/68d-ops-fleet-dash-deck.js', 'utf8');
const today = '2026-12-16';
const company = { id: 'company', name: 'Company boat', contract: null };

function dashboard(storage = new Map()) {
  let active = true, redraw;
  const requests = [];
  const body = { innerHTML: '', querySelector: () => null };
  const date = { value: today };
  const elements = {
    'fl-dash-date': date, 'fl-dash-body': body,
    'view-fl-dashboard': { classList: { contains: () => active } },
  };
  const window = {
    drDeck: { css: () => '' },
    addEventListener() {},
    flRenderDashboard() {},
    laOps: {
      enabled: () => true, today: () => today,
      get: (path, params) => new Promise((resolve) => requests.push({ path, ...params, resolve })),
    },
    laOpsFleetViews: {
      read(path) {
        if (path === '/v1/fleet/dashboard') return { pending_work: { clear: [{ boat_id: company.id, pier: 'tublamu' }] } };
        if (path === '/v1/fleet/reports/cost') return { rows: [] };
        return null;
      },
    },
  };
  vm.runInNewContext(deck, {
    window,
    document: { getElementById: (id) => elements[id] },
    localStorage: { getItem: (key) => storage.get(key), setItem: (key, value) => storage.set(key, value) },
    setTimeout(fn, ms) { if (ms === 200) redraw = fn; },
    clearTimeout() {},
  });
  return {
    window, body, requests, storage,
    active(value) { active = value; },
    async flush() { await setImmediate(); redraw?.(); redraw = undefined; },
  };
}

test('fleet profit makes one batch for the fleet and refreshes only the shown month from a warm cache', async () => {
  const app = dashboard();
  app.window.flRenderDashboard();
  assert.equal(app.requests.length, 0, 'opening Overview does not read profit');
  app.window.flDeckGo('pb');
  app.window.flRenderDashboard();
  assert.equal(app.requests.length, 1);
  const [request] = app.requests;
  assert.equal(request.path, '/v1/reports/trip-pl/boat-months');
  assert.deepEqual([request.from, request.to, request.boats], ['2026-01-01', today, company.id]);
  request.resolve({ boats: [{ ...company, months: { '2026-11': { rev: 5000, tc: 3000, dep: 200, trips: 1, rent: 0 } } }] });
  await app.flush();
  assert.match(app.body.innerHTML, /1 trips/);
  app.window.flPfMonth('2026-11');
  const profitReads = () => app.requests.filter((r) => r.path === '/v1/reports/trip-pl/boat-months').length;
  assert.equal(profitReads(), 1, 'changing the chart month does not fetch again');
  /* §flPfPier: one light read of the deployments tells which pier each boat sailed from in a month */
  const piers = app.requests.filter((r) => r.path === '/operations/deployments');
  assert.equal(piers.length, 1, 'the piers are read once, not per month');
  assert.deepEqual([piers[0].from, piers[0].to], ['2026-11-01', today]);

  const warm = dashboard(app.storage);
  warm.window.flDeckGo('pb');
  assert.match(warm.body.innerHTML, /1 trips.*updating/);
  assert.deepEqual([warm.requests[0].from, warm.requests[0].to], ['2026-12-01', today]);
  warm.requests[0].resolve({ boats: [{ ...company, months: { '2026-12': { rev: 3000, tc: 1000, dep: 200, trips: 1, rent: 0 } } }] });
  await warm.flush();
  assert.match(warm.body.innerHTML, /2 trips/);
});

test('leaving the dashboard does not start a queued profit request for the next date', async () => {
  const app = dashboard();
  app.window.flDeckGo('pb');
  app.window.flDeckDate('2026-12-15');
  app.window.flDeckDate('2026-12-14');
  assert.equal(app.requests.length, 1, 'one range in flight, even during date changes');
  app.active(false);
  app.requests[0].resolve({ boats: [{ ...company, months: {} }] });
  await app.flush();
  assert.equal(app.requests.length, 1);
  app.active(true);
  app.window.flRenderDashboard();
  assert.deepEqual(app.requests.map((r) => r.to), [today, '2026-12-14']);
});
