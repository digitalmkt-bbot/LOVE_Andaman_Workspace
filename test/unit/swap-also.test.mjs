// §swAlso · one breakdown, guests back on several boats: swap.also = [{to, moved, pax}] beside the main rescue boat.
//   node --test test/unit/swap-also.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const APP = fs.readFileSync('allotment_v2/js/08-app.js', 'utf8');
const cut = APP.slice(APP.indexOf('function btSwE(x)'), APP.indexOf('function baDayBoats(date)'));
const D = '2026-12-23';
function ctxOf(swap) {
  const ctx = { TRIPS: { [D]: { b6: { route: 'r5', swap }, b9: { route: 'r5', type: 'rescue', rescueFor: 'b6' }, b1: { route: 'r4' } } },
    BOATS: [{ id: 'b6', name: 'Zeus' }, { id: 'b9', name: 'Romeo' }, { id: 'b1', name: 'Aluminous1' }] };
  vm.createContext(ctx); vm.runInContext(cut, ctx); return ctx;
}
const text = (h) => h.replace(/<[^>]+>/g, '').replace(/&rarr;/g, '→').trim();

test('a booking shows the boat it really came back on, split bookings show both', () => {
  const c = ctxOf({ to: 'b9', pax: 7, moved: { A: 3, B: 4 }, also: [{ to: 'b1', moved: { B: 1, C: 6 }, pax: 7 }], stay: { E: 2 } });
  assert.equal(text(c.bkSwTag({ id: 'A' }, D)), '→ Romeo');
  assert.equal(text(c.bkSwTag({ id: 'B' }, D)), '→ Romeo 4 · Aluminous1 1');
  assert.equal(text(c.bkSwTag({ id: 'C' }, D)), '→ Aluminous1');
  assert.equal(text(c.bkSwTag({ id: 'E' }, D)), 'อยู่ลำที่เสีย');
  assert.equal(text(c.btSwBoatTag({ id: 'b1', pax: 66 }, D)), '+7 จาก Zeus · ขากลับ');
});
test('a record without also reads as before', () => {
  const c = ctxOf({ to: 'b9', pax: 3, moved: { A: 3 }, stay: { A: 1 } });
  assert.equal(text(c.bkSwTag({ id: 'A' }, D)), '→ Romeo 3 · Zeus 1');
  assert.equal(c.btSwBoatTag({ id: 'b1', pax: 66 }, D), '');
});
