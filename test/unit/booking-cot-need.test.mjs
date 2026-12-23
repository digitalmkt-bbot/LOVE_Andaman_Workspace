// §cotNeed · Cash on tour ticked with no amount cannot be saved
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const ctx = { _bkV2: { newBooking: null }, bookingV2IsB2CBk: d => d.agentId === 'a_b2c', document: { getElementById: () => null } };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(new URL('../../allotment_v2/js/booking/bookingV2RenderCashOnTourSection.js', import.meta.url), 'utf8'), ctx);
const need = (cashOnTour, agentId = 'a1') => ctx.bookingV2CotNeed({ agentId, cashOnTour });

test('ticked with no amount, 0 or null is refused for any agent', () => {
  for (const amount of [0, null, undefined, '']) assert.equal(need({ amount }), true);
  assert.equal(need({ amount: 0 }, 'a_company'), true);
});

test('not ticked, or an amount filled in, may be saved · B2C money is not ours to check', () => {
  assert.equal(need(null), false);
  assert.equal(need({ amount: 9000 }), false);
  assert.equal(need({ amount: 0 }, 'a_b2c'), false);
});

test('the guard stops the save only while the amount is missing', () => {
  ctx._bkV2.newBooking = { agentId: 'a1', cashOnTour: { amount: 0 } }; assert.equal(ctx.bookingV2CotStop(), true);
  ctx._bkV2.newBooking.cashOnTour.amount = 500; assert.equal(ctx.bookingV2CotStop(), false);
});
