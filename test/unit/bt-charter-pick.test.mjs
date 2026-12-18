// §chB2cPick · By trip boat cell: a charter with no boat yet (B2C) opens the boat picker; a charter with its boat opens it too (§chBoatOff: change or take the boat off)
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
test('§chBoatOff: charter with its boat opens the picker to change or take the boat off (LOV-7492784)', () => {
  const c = load();
  assert.match(c.bookingV2BoatPickWrap(bk, 'r6', {}, { charter: true, charterBoatId: 'b7' }, true, 'X'), /t2-bpk".*bookingV2BoatPicker\(this,'b2c_LOV-9911319_1','r6'\).*>X<\/button>/);
  assert.match(c.bookingV2BoatPickWrap(bk, 'r6', {}, { charter: true, charterBoatId: null }, true, 'Y'), /t2-bpk"/);
});
test('§chBoatOff: no edit right, still locked', () => {
  const c = load(); c.acctCanEditBookings = () => false;
  assert.equal(c.bookingV2BoatPickWrap(bk, 'r6', {}, { charter: true, charterBoatId: 'b7' }, true, 'X'), 'X');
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
