// §avDays (2026-12-31) · 50-ops-availability.js: another desk's change re-reads only the days it names, not the whole 62-day window.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runtime } from './fe-harness.mjs';

const legacyShape = (routeId, dateStr) => ({ routeId, dateStr, hasAllotment: false, seatsConsumed: 0, seatsAvailable: 0, availableCapacity: 0, fillPct: 0, state: 'no-allotment' });
const day = (date, booked, avail) => ({ route_id: 'rB', service_date: date, booked_pax: booked, locked_pax: 0, available_seats: avail, deployments: [{ boat_id: 'b1', capacity: 40 }] });
const qs = (r) => Object.fromEntries(new URLSearchParams(r.path.split('?')[1] || ''));

async function open(answer) {
  const rt = runtime({
    files: ['50-ops-availability.js'],
    globals: { getAllotment: legacyShape },
    handlers: { 'GET /v1/availability': (b, path) => ({ body: { days: answer(Object.fromEntries(new URLSearchParams(path.split('?')[1]))) } }) },
  });
  rt.O.state.loaded = true;
  rt.ctx.getAllotment('rB', '2026-12-10');
  await rt.settle();
  rt.requests.length = 0;
  return rt;
}
const whole = [day('2026-12-10', 30, 10), day('2026-12-12', 5, 35), day('2026-12-20', 1, 39)];

test('a change that names its days asks only from the first to the last of them', async () => {
  let n = 0;
  const { ctx, O, requests, settle } = await open((q) => (n++ === 0 ? whole : [day('2026-12-10', 34, 6), day('2026-12-12', 7, 33)]));
  O.changed({ kind: 'booking', action: 'updated', route_days: [{ route_id: 'rB', service_date: '2026-12-12' }, { route_id: 'rB', service_date: '2026-12-10' }] });
  await settle();
  assert.equal(requests.length, 1);
  assert.deepEqual(qs(requests[0]), { from: '2026-12-10', to: '2026-12-12' });
  assert.equal(ctx.getAllotment('rB', '2026-12-10').seatsAvailable, 6);      // the new numbers of the named days
  assert.equal(ctx.getAllotment('rB', '2026-12-12').seatsAvailable, 33);
  assert.equal(ctx.getAllotment('rB', '2026-12-20').seatsAvailable, 39);     // the other days are kept, not asked for again
  assert.equal(requests.length, 1);
});

test('a change that names no days still asks for the whole window', async () => {
  const { O, requests, settle } = await open(() => whole);
  O.changed({ kind: 'route', action: 'updated' });
  await settle();
  assert.equal(requests.length, 1);
  assert.deepEqual(qs(requests[0]), { from: '2026-12-01', to: '2027-01-31' });
});

test('a day outside every loaded window asks for nothing; another kind asks for nothing', async () => {
  const { O, requests, settle } = await open(() => whole);
  O.changed({ kind: 'booking', action: 'updated', route_days: [{ route_id: 'rB', service_date: '2027-03-05' }] });
  O.changed({ kind: 'van_group', action: 'updated', route_days: [{ route_id: 'rB', service_date: '2026-12-10' }] });
  await settle();
  assert.equal(requests.length, 0);
});

test('a burst: a named change and a nameless one in the same moment ask for the whole window once', async () => {
  const { O, requests, settle } = await open(() => whole);
  O.changed({ kind: 'booking', action: 'updated', route_days: [{ route_id: 'rB', service_date: '2026-12-10' }] });
  O.changed({ kind: 'boat', action: 'updated' });
  O.changed({ kind: 'booking', action: 'updated', route_days: [{ route_id: 'rB', service_date: '2026-12-20' }] });
  await settle();
  assert.equal(requests.length, 1);
  assert.deepEqual(qs(requests[0]), { from: '2026-12-01', to: '2027-01-31' });
});

test('a day the feed spells badly falls back to the whole window', async () => {
  const { O, requests, settle } = await open(() => whole);
  O.changed({ kind: 'booking', action: 'updated', route_days: [{ route_id: 'rB', service_date: '2026-12-10' }, { route_id: 'rB' }] });
  await settle();
  assert.equal(requests.length, 1);
  assert.deepEqual(qs(requests[0]), { from: '2026-12-01', to: '2027-01-31' });
});
