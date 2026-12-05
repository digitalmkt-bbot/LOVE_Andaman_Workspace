// §chB2cPick · By trip boat cell: a charter with no boat yet (B2C) opens the boat picker; a charter with its boat stays locked
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const src = fs.readFileSync(new URL('../../allotment_v2/js/booking/bookingV2BoatPickWrap.js', import.meta.url), 'utf8');
function load(){
  const ctx = { laT: (s) => s, bookingV2BoatPicker: () => {}, acctCanEditBookings: () => true };
  vm.createContext(ctx); vm.runInContext(src, ctx); return ctx;
}
const bk = { id: 'b2c_LOV-9911319_1' };

test('boatless charter row gets the + button', () => {
  const c = load();
  const h = c.bookingV2BoatPickWrap(bk, 'r6', {}, { charter: true, charterBoatId: null }, false, '<span>—</span>');
  assert.match(h, /t2-bpk add/);
});
test('charter with its boat stays as it is', () => {
  const c = load();
  assert.equal(c.bookingV2BoatPickWrap(bk, 'r6', {}, { charter: true, charterBoatId: 'b7' }, true, 'X'), 'X');
  assert.equal(c.bookingV2BoatPickWrap(bk, 'r6', {}, { charter: true, charterBoatId: null }, true, 'Y'), 'Y');
});
test('overnight hold and cancelled rows stay locked', () => {
  const c = load();
  assert.equal(c.bookingV2BoatPickWrap(bk, 'r6', {}, { charter: true, ovnHoldRow: {} }, false, 'Z'), 'Z');
  assert.equal(c.bookingV2BoatPickWrap(bk, 'r6', {}, { cxl: true }, false, 'Z'), 'Z');
});
test('seat row still opens the picker', () => {
  const c = load();
  assert.match(c.bookingV2BoatPickWrap(bk, 'r6', {}, { charter: false }, true, 'N'), /t2-bpk"/);
});
