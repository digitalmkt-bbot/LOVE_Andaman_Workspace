// §ovnMealId · the overnight meal choice ("รวมอาหาร / ไม่รวม") of an imported booking.
// An imported booking is "lg_" + its legacy code on the server; the screen knows it by the legacy code.
// 2 Dec 2026: PUT …/meal-overnight/BK-26114614-EE4Q answered 404 "ไม่พบการจอง", so the kitchen sheet of LKC66
// stayed locked. The server keys meal_overnight by its own id, so a saved choice must read back too.
//   node --test test/unit/ops-ovn-meal-id.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const SRC = fs.readFileSync('allotment_v2/js/ops/65-ops-meals.js', 'utf8');

function load(bookings) {
  const calls = [];
  const ctx = { console, Promise, Object, Array, String, JSON, encodeURIComponent, setTimeout, clearTimeout,
    SB_BOOKINGS: bookings, TRIP_ACT: {} };
  ctx.window = ctx;
  // the legacy functions 08-app.js defines (same bodies, trimmed)
  ctx.taGet = (d, b) => ctx.TRIP_ACT[d + '::' + b] || null;
  ctx.pckMealOvnMap = (d, b) => { const A = ctx.taGet(d, b) || {}; return (A.mealOvn && typeof A.mealOvn === 'object') ? A.mealOvn : {}; };
  ctx.pckMealOvnOf = (d, b, k) => { const v = ctx.pckMealOvnMap(d, b)[k]; return (v === 'in' || v === 'out') ? v : ''; };
  ctx.pckMealOvnSet = () => { throw new Error('legacy write must not run in ops mode'); };
  ctx.pckMealNoteSave = () => {}; ctx.pckMealSend = () => {};
  ctx.laOps = {
    enabled: () => true, today: () => '2026-12-02', shift: (d) => d, wrote() {}, fail(m, e) { throw e; },
    queue: (fn) => fn(),
    call: (method, path, body) => { calls.push({ method, path, body });
      return Promise.resolve({ service_date: '2026-12-02', boat_id: 'b1', meal_overnight: { 'lg_BK-26114614-EE4Q': body.include } }); },
    get: () => Promise.resolve({}), post: () => Promise.resolve({}),
  };
  vm.createContext(ctx);
  vm.runInContext(SRC, ctx);
  return { ctx, calls };
}
const imported = { id: 'BK-26114614-EE4Q', opsId: 'lg_BK-26114614-EE4Q' };
const native = { id: 'bk_new1', opsId: 'bk_new1' };

test('the PUT names the server id of an imported booking, not its legacy code', async () => {
  const { ctx, calls } = load([imported]);
  await ctx.pckMealOvnSet('2026-12-02', 'b1', 'BK-26114614-EE4Q', 'out');
  assert.equal(calls.length, 1);
  assert.equal(calls[0].path, '/v1/trip-actuals/2026-12-02/b1/meal-overnight/lg_BK-26114614-EE4Q');
  assert.equal(JSON.stringify(calls[0].body), '{"include":"out"}');
});

test('the saved choice reads back under the legacy code (server keys by its own id)', async () => {
  const { ctx } = load([imported]);
  assert.equal(ctx.pckMealOvnOf('2026-12-02', 'b1', 'BK-26114614-EE4Q'), '');
  await ctx.pckMealOvnSet('2026-12-02', 'b1', 'BK-26114614-EE4Q', 'out');
  assert.equal(ctx.pckMealOvnOf('2026-12-02', 'b1', 'BK-26114614-EE4Q'), 'out');
});

test('a booking made on the new stack keeps its id', async () => {
  const { ctx, calls } = load([native]);
  await ctx.pckMealOvnSet('2026-12-02', 'b1', 'bk_new1', 'in');
  assert.equal(calls[0].path, '/v1/trip-actuals/2026-12-02/b1/meal-overnight/bk_new1');
});

test('a booking not in the list is sent as given', async () => {
  const { ctx, calls } = load([]);
  await ctx.pckMealOvnSet('2026-12-02', 'b1', 'BK-X', null);
  assert.equal(calls[0].path, '/v1/trip-actuals/2026-12-02/b1/meal-overnight/BK-X');
  assert.equal(JSON.stringify(calls[0].body), '{"include":null}');
});
