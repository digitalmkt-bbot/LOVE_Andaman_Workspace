// §vue1open2 (2026-11-30) · 50-ops-availability.js: bookingV2IsRouteOpenOn answers with the server's `open` for a route-day
// GET /v1/availability returned, so a day another desk closed or opened after this page loaded counts; a day not in hand keeps
// the browser's rule and asks for nothing (callers loop over many days).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runtime } from './fe-harness.mjs';

const days = [
  { route_id: 'r1', service_date: '2026-12-03', open: false, booked_pax: 0, locked_pax: 0, available_seats: 0, deployments: [] },
  { route_id: 'r1', service_date: '2026-12-04', open: true, booked_pax: 0, locked_pax: 0, available_seats: 20, deployments: [{ boat_id: 'b1', capacity: 20 }] },
];
const legacyAllot = (routeId, dateStr) => ({ routeId, dateStr, hasAllotment: false, seatsConsumed: 0, seatsAvailable: 0, availableCapacity: 0, fillPct: 0, state: 'no-allotment' });

function load(){
  let legacyCalls = 0;
  const legacyOpen = () => { legacyCalls++; return true; };     // the browser's own rule says open
  const r = runtime({
    files: ['50-ops-availability.js'],
    globals: { getAllotment: legacyAllot, bookingV2IsRouteOpenOn: legacyOpen },
    handlers: { 'GET /v1/availability': { body: { days } } },
  });
  return { ...r, legacyCalls: () => legacyCalls };
}

test('a route-day the server answered: the server says closed, legacy said open → closed', async () => {
  const { ctx, O, settle } = load();
  O.state.loaded = true;
  O.availability.ensure('2026-12-03');
  await settle();
  assert.equal(ctx.bookingV2IsRouteOpenOn('r1', '2026-12-03'), false);
  assert.equal(ctx.bookingV2IsRouteOpenOn('r1', '2026-12-04'), true);
});

test('a day not in hand: the browser rule answers and nothing is fetched', async () => {
  const { ctx, O, settle, requests, legacyCalls } = load();
  O.state.loaded = true;
  const before = requests.length;
  assert.equal(ctx.bookingV2IsRouteOpenOn('r1', '2027-06-01'), true);
  await settle();
  assert.equal(legacyCalls(), 1);
  assert.equal(requests.length, before, 'no request from the open check');
});

test('wrapped once, original kept for comparison', () => {
  const { ctx } = load();
  assert.equal(ctx.bookingV2IsRouteOpenOn.__ops, true);
  assert.equal(typeof ctx.bookingV2IsRouteOpenOn.__orig, 'function');
});
