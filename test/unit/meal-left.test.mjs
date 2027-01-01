// §mealLeft · the lunch slip takes the missing guests off by the type recorded at check-in, not always off the adults.
//   node --test test/unit/meal-left.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const SRC = fs.readFileSync('allotment_v2/js/08-app.js', 'utf8');
const fn = (name) => {
  const i = SRC.indexOf('\nfunction ' + name + '(');
  assert.ok(i > 0, name);
  return SRC.slice(i, SRC.indexOf('\n}', i) + 2);
};
function split(pax, lost, tot) {
  const ctx = { Math, bookingV2PaxTot: (p, k) => +p[k] || 0, ckLostByType: () => ({ ad: 0, chd: 0, inf: 0, foc: 0, unalloc: 0, ...lost }) };
  vm.createContext(ctx);
  vm.runInContext(fn('ckPaxLeft') + fn('mvMealSplit'), ctx);
  return { ...ctx.mvMealSplit({}, '2027-01-01', { pax }, tot) };
}

test('2947219: booked 2+2, one adult and one child gone = 1+1', () => {
  assert.deepEqual(split({ ad: 2, chd: 2 }, { ad: 1, chd: 1 }, 2), { ad: 1, chd: 1, inf: 0, foc: 0 });
});
test('nobody gone = as booked, FOC counted with the adults', () => {
  assert.deepEqual(split({ ad: 2, chd: 1, inf: 1, foc: 1 }, {}, 5), { ad: 3, chd: 1, inf: 1, foc: 1 });
});
test('type not recorded = taken off the adults, as before', () => {
  assert.deepEqual(split({ ad: 2, chd: 2 }, { unalloc: 1 }, 3), { ad: 1, chd: 2, inf: 0, foc: 0 });
});
test('the pier counted more heads than the record leaves = booked types, heads kept', () => {
  assert.deepEqual(split({ ad: 2, chd: 2 }, { ad: 1, chd: 1 }, 4), { ad: 2, chd: 2, inf: 0, foc: 0 });
});
