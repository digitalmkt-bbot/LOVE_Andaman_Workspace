// §rawaiPier · bookingV2DepartSlots: a customer-time programme's bookings grouped by departure time, with warnings.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const src = fs.readFileSync(new URL('../../allotment_v2/js/booking/bookingV2RenderTab2.js', import.meta.url), 'utf8');
const at = src.indexOf('function bookingV2DepartSlots(');
const end = src.indexOf("if(typeof window!=='undefined'){ window.bookingV2DepartStrip", at);
const boats = { b1: { id: 'b1', cap: 6 }, b2: { id: 'b2', cap: 6 } };
const ctx = { getBoat: (id) => boats[id], bkOpsRead: (bk) => bk.ops, bookingV2PaxTot: (p, k) => Number((p || {})[k]) || 0 };
vm.createContext(ctx);
vm.runInContext(src.slice(at, end) + '\nthis.slots = bookingV2DepartSlots;', ctx);
const row = (id, ad, time, boatId, extra) => ({ bk: { id, ops: { departTime: time, boatId } }, pax: { ad }, ...extra });

test('one departure time is one longtail: join minimum, over capacity, charter sharing, no time, no boat', () => {
  const out = ctx.slots([
    row('A', 4, '09:00', 'b1'), row('B', 2, '09:00', 'b1'),
    row('C', 3, '13:30', 'b2'),
    row('D', 5, '10:00', 'b1'), row('E', 3, '10:00', 'b1'),
    row('F', 2, '15:00', 'b2', { charter: true }), row('G', 4, '15:00', 'b2'),
    row('H', 2, '', null),
    row('X', 9, '09:00', 'b1', { cxl: true }),
  ], '2071-01-01', { on: true, joinMin: 4 });
  const by = Object.fromEntries(out.map((s) => [s.time, s]));
  assert.deepEqual(Array.from(out, (s) => s.time), ['09:00', '10:00', '13:30', '15:00', ''], 'by time, the untimed last');
  assert.equal(by['09:00'].pax, 6); assert.equal(by['09:00'].bookings, 2); assert.deepEqual([...by['09:00'].warns], [], 'a full boat is ready, the cancelled one is not counted');
  assert.match(by['13:30'].warns.join('|'), /Join 3\/4/);
  assert.match(by['10:00'].warns.join('|'), /8 คน เกินความจุ 6/);
  assert.match(by['15:00'].warns.join('|'), /เหมาลำอยู่เวลาเดียวกับใบอื่น/);
  assert.match(by[''].warns.join('|'), /ยังไม่ระบุเวลาออก 1 booking/);
  assert.equal(ctx.slots([row('C', 3, '13:30', 'b2')], '2071-01-01', { on: true, joinMin: 0 })[0].warns.length, 0, 'no minimum set, no warning');
  assert.match(ctx.slots([row('C', 4, '13:30', null)], '2071-01-01', { on: true, joinMin: 4 })[0].warns.join('|'), /ยังไม่จัดเรือ/);
});
