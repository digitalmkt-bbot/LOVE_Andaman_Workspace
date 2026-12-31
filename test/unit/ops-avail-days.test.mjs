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
  assert.deepEqual(qs(requests[0]), { from: '2026-12-10', to: '2026-12-19' });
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

// §avOvn (2026-12-31) · an overnight charter holds its boat after the one day the feed names.
const ch = (d, pax) => ({ ...d, charter_pax: pax });
const named = (kind, date) => ({ kind, action: 'updated', route_days: [{ route_id: 'rB', service_date: date }] });
const WHOLE = { from: '2026-12-01', to: '2027-01-31' }, ONE = { from: '2026-12-10', to: '2026-12-17' };

test('a new overnight charter: the nights after the day it leaves show the new numbers too', async () => {
  let n = 0;
  const after = [ch(day('2026-12-10', 0, 0), 8), day('2026-12-12', 5, 0), day('2026-12-20', 1, 39)];
  const { ctx, O, requests, settle } = await open((q) => (n++ === 0 ? whole : after.filter((d) => d.service_date >= q.from && d.service_date <= q.to)));
  O.changed(named('booking', '2026-12-10'));
  await settle();
  assert.deepEqual(requests.map(qs), [ONE, WHOLE]);
  assert.equal(ctx.getAllotment('rB', '2026-12-12').seatsAvailable, 0);
});

test('a charter cancelled, or only edited (its return day), reads the whole window once', async () => {
  for (const pax of [0, 8]) {
    let n = 0;
    const before = [ch(day('2026-12-10', 0, 0), 8), day('2026-12-12', 5, 0)], after = [ch(day('2026-12-10', 0, 40), pax), day('2026-12-12', 5, 35)];
    const { ctx, O, requests, settle } = await open((q) => (n++ === 0 ? before : after.filter((d) => d.service_date >= q.from && d.service_date <= q.to)));
    O.changed(named('booking', '2026-12-10'));
    await settle();
    assert.deepEqual(requests.map(qs), [ONE, WHOLE]);
    assert.equal(ctx.getAllotment('rB', '2026-12-12').seatsAvailable, 35);
  }
});

test('a charter on another route or a lock beside a charter does not widen the read', async () => {
  const other = { ...ch(day('2026-12-10', 0, 0), 8), route_id: 'rC' };
  const a = await open(() => [day('2026-12-10', 30, 10), other]);
  a.O.changed(named('booking', '2026-12-10'));
  await a.settle();
  assert.deepEqual(a.requests.map(qs), [ONE]);
  const b = await open(() => [ch(day('2026-12-10', 30, 10), 8)]);
  b.O.changed(named('seat_lock', '2026-12-10'));
  await b.settle();
  assert.deepEqual(b.requests.map(qs), [ONE]);
});

test('§avDaysTail: a day named at the window end refreshes the week after it; a charter never loaded there widens nothing', async () => {
  let n = 0;
  const end = day('2027-01-31', 30, 10), next = day('2027-02-03', 0, 0), far = { ...ch(day('2027-02-04', 0, 0), 8), route_id: 'rC' };
  const { ctx, O, requests, settle } = await open(() => (n++ === 0 ? [end] : [end, next, far]));
  O.changed(named('booking', '2027-01-31'));
  await settle();
  assert.deepEqual(requests.map(qs), [{ from: '2027-01-31', to: '2027-02-07' }]);
  assert.equal(ctx.getAllotment('rB', '2027-02-03').seatsAvailable, 0);
});
