import test from 'node:test';
import assert from 'node:assert/strict';
import { runtime } from './fe-harness.mjs';

// §vjOneDay (2026-12-27): the month table asks each day it draws for its rounds; a save of ONE day made it ask all of them again.
const DAYS = Array.from({ length: 28 }, (_, i) => '2026-12-' + String(i + 1).padStart(2, '0'));
async function rig() {
  const asked = []; const hold = { on: false, go: [] };
  const answer = (path) => { const d = /date=([\d-]+)/.exec(path)[1]; asked.push(d); return { body: { date: d, jobs: [{ group_id: 'g', group_number: 1, van_id: 'v1', route_id: 'r5', round: { no: 1, of: 1, time: '07:00' } }] } }; };
  const r = runtime({
    globals: { vjRoundAll: () => ({}) }, files: ['82-ops-w5c-vans.js'],
    handlers: {
      'GET /operations/van-jobs': (b, path) => { const a = answer(path); return hold.on ? new Promise((ok) => hold.go.push(() => ok(a))) : a; },
      'PUT /operations/van-days/2026-12-28/v1': { body: { ok: true } }, 'PATCH /operations/vans/v1': { body: { ok: true } },
    },
  });
  const draw = () => DAYS.map((d) => r.ctx.vjRoundAll(d));
  const take = () => asked.splice(0).sort();
  draw(); await r.settle(); assert.equal(take().length, 28, 'first draw asks every day once');
  draw(); await r.settle(); assert.equal(take().length, 0, 'held');
  return { r, draw, take, hold };
}
const feed = (r, change) => { r.O.changed(change); r.O.wrote('remote:' + change.kind); };

test("this window's save of one van's day asks that day only", async () => {
  const { r, draw, take } = await rig();
  await r.O.call('PUT', '/operations/van-days/2026-12-28/v1', { route_ids: ['r5'] });
  draw(); await r.settle();
  assert.deepEqual(take(), ['2026-12-28']);
  feed(r, { version: 2, kind: 'van_day', route_days: [{ route_id: 'r5', service_date: '2026-12-28' }] });   // its echo on the change feed
  draw(); await r.settle();
  assert.deepEqual(take(), ['2026-12-28']);
});

test("another desk's change asks the days it names; one that names none asks every day", async () => {
  const { r, draw, take } = await rig();
  feed(r, { version: 2, kind: 'booking', route_days: [{ route_id: 'r5', service_date: '2026-12-03' }, { route_id: 'r5', service_date: '2026-12-09' }] });
  draw(); await r.settle();
  assert.deepEqual(take(), ['2026-12-03', '2026-12-09'], 'a moved booking: both days');
  feed(r, { version: 3, kind: 'van', route_days: null });
  draw(); await r.settle();
  assert.equal(take().length, 28);
});

test('a save that is not one day (the van itself, any other own write) still asks every day', async () => {
  const { r, draw, take } = await rig();
  await r.O.call('PATCH', '/operations/vans/v1', { color: null });
  draw(); await r.settle(); assert.equal(take().length, 28);
  r.O.wrote('van-group');
  draw(); await r.settle(); assert.equal(take().length, 28);
});

test('a save while the days are still being read: the saved day is asked again, the others are not', async () => {
  const { r, draw, take, hold } = await rig();
  r.O.wrote('van-group'); hold.on = true;
  draw(); await r.settle(); assert.equal(take().length, 28);
  await r.O.call('PUT', '/operations/van-days/2026-12-28/v1', { route_ids: [] });
  hold.on = false; hold.go.splice(0).forEach((f) => f()); await r.settle();
  draw(); await r.settle();
  assert.deepEqual(take(), ['2026-12-28']);
});
