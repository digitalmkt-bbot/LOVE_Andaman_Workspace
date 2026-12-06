// §slipMealOut · a normal (not overnight) group set to "ไม่ทาน" must stay 'out' on the lunch slip's lines.
// 6 Dec 2026, Andaman Ryder: the kitchen card counted 47 but the slip listed Andrei (1 pax, ไม่ทาน) and totalled 48.
//   node --test test/unit/ops-slip-meal-out.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const SRC = fs.readFileSync('allotment_v2/js/ops/83-ops-meal-preview.js', 'utf8');
const preview = { requests: [
  { booking_id: 'bk_a', lead: 'Eats', adults: 2, children: 0, infants: 0, foc: 0, request: '', overnight: false, include: null },
  { booking_id: 'bk_b', lead: 'Andrei', adults: 1, children: 0, infants: 0, foc: 1, request: 'Russian Guide', overnight: false, include: 'out' },
  { booking_id: 'bk_c', lead: 'Ovn', adults: 2, children: 0, infants: 0, foc: 0, request: '', overnight: true, include: null },
] };

test('mvLunchRows keeps a normal group set to ไม่ทาน as out', async () => {
  const ctx = { console, Promise, Object, Array, String, JSON, setTimeout, clearTimeout, SB_BOOKINGS: [], _pckDate: '2026-12-06',
    mvLunchRows: () => [] };
  ctx.window = ctx;
  ctx.laOps = { enabled: () => true, onWrite() {}, activeView: () => '', get: () => Promise.resolve({ meal_preview: preview }) };
  vm.createContext(ctx);
  vm.runInContext(SRC, ctx);
  ctx.mvLunchRows('2026-12-06', 'b5');            // first call starts the read
  await new Promise((r) => setTimeout(r, 10));
  const rows = ctx.mvLunchRows('2026-12-06', 'b5');
  assert.deepEqual(rows.map((r) => r.inc), ['in', 'out', '']);
});
