// §cotNow · a COT button shows as picked at once ("กำลังบันทึก…"), before the save and the redraw answer;
// a failed save puts the row back.
//   node --test test/unit/ops-travelsum-cotnow.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { load, bk, SUMMARY, DATE } from './travelsum-harness.mjs';

const bookings = [bk('b1', 'r_pw')];
const summary = { ...SUMMARY, collect_rows: [{ booking_id: 'b1', voucher_ref: 'V-b1', route_id: 'r_pw', target: 800, paid: 0, due: 800, cot: 800 }] };
const AFTER = { rows: [{ booking_id: 'b1', version: 7, cot: { amount: 800, suggested_mode: 'full', decision: null } }] };

function fakeRow() {
  const cls = (init) => { const s = new Set(init); return { contains: (c) => s.has(c), toggle: (c, on) => (on ? s.add(c) : s.delete(c)), has: s }; };
  const btns = ['full', 'part', 'none'].map((m) => ({ mode: m, classList: cls([]), getAttribute: (a) => (a === 'data-ops-ts-cotmode' ? m : null) }));
  const sum = { innerHTML: 'ยังไม่ตัดสิน' };
  const tr = { isConnected: true, querySelectorAll: () => btns, querySelector: (q) => (q === '.ts-cotsum' ? sum : null) };
  return { tr, btns, sum };
}

async function setup(writeResult) {
  const h = load({}, { bookings, summary, after: AFTER });
  const row = fakeRow();
  const doc = h.ctx.document;
  h.ctx.document = { ...doc, querySelector: (q) => (q === '[data-ops-ts-collect="b1"]' ? row.tr : null) };
  await h.ctx.window.renderTravelSum();
  let seenAtWrite = null;
  h.ctx.laOps.bookingWrite = () => {
    seenAtWrite = { picked: row.btns.filter((b) => b.classList.contains('pick')).map((b) => b.mode), sum: row.sum.innerHTML };
    return writeResult();
  };
  return { h, row, seen: () => seenAtWrite };
}

test('the clicked button is picked before the server answers', async () => {
  const { h, seen } = await setup(() => Promise.resolve({}));
  await h.ctx.laOps.travelRows.cotPick('b1', 'full');
  assert.deepEqual(seen().picked, ['full']);
  assert.match(seen().sum, /กำลังบันทึก/);
});

test('a failed save puts the row back', async () => {
  const { h, row } = await setup(() => Promise.reject(Object.assign(new Error('nope'), { code: 'x' })));
  await h.ctx.laOps.travelRows.cotPick('b1', 'full');
  assert.deepEqual(row.btns.filter((b) => b.classList.contains('pick')).map((b) => b.mode), []);
  assert.equal(row.sum.innerHTML, 'ยังไม่ตัดสิน');
});
