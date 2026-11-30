// §tsUpItems · section 03 lists each upgrade by name and puts its seller in the seller column ("หางยาวอัปเกรด มันไม่มีชื่อคนขาย").
//   node --test test/unit/ops-travelsum-upgrade-seller.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { load, bk, SUMMARY, section } from './travelsum-harness.mjs';

const b1 = { ...bk('b1', 'r_pw'), upgrades: [{ id: 'u1', label: 'Longtail Charter', sell_price: 2000, to_company: 1400, commission: 600, seller: 'BEST', collected: true, method: 'cash' }] };
const b2 = { ...bk('b2', 'r_pw'), upgrades: [{ id: 'u2', label: 'Longtail Charter', sell_price: 2000, collected: true, method: 'cash' }] };
const summary = { ...SUMMARY, collect_rows: [
  { booking_id: 'b1', target: 0, paid: 0, due: 0, cot: 0, upgrades_due: 0, received: { cash: 2000 }, sales: { count: 1, total: 2000, got: 2000, due: 0 } },
  { booking_id: 'b2', target: 0, paid: 0, due: 0, cot: 0, upgrades_due: 0, received: { cash: 2000 }, sales: { count: 1, total: 2000, got: 2000, due: 0 } },
] };
const ROWS = {
  b1: { booking_id: 'b1', payments: [], tour_sales: [], covered_upgrade_ids: [] },
  b2: { booking_id: 'b2', payments: [], tour_sales: [], covered_upgrade_ids: [] },
};
const rowOf = (html, id) => section(html, '03').split('data-ops-ts-collect="' + id + '"')[1].split('</tr>')[0];

test('an upgrade shows its name, price, commission and seller; the money is counted once', async () => {
  const h = load({}, { bookings: [b1, b2], summary });
  h.ctx.laOpsPierMoney = { rowById: (id) => ROWS[id] || null, sigOf: () => 's', loadDay: () => Promise.resolve({}) };
  await h.ctx.window.renderTravelSum();
  const html = h.host.innerHTML;
  const r1 = rowOf(html, 'b1');
  assert.match(r1, /ao-up[^>]*>Longtail Charter <b>฿2,000<\/b>/);
  assert.match(r1, /คอม ฿600/);
  assert.match(r1, /<td class="ts-mono"[^>]*>BEST<\/td>/);
  assert.doesNotMatch(r1, /ขายเพิ่ม 1 รายการ/);
  assert.equal((r1.match(/เงินสด ฿2,000/g) || []).length, 1, 'one money chip, not two');
  const r2 = rowOf(html, 'b2');
  assert.match(r2, /Longtail Charter <b>฿2,000<\/b>/, 'no seller saved: the item still shows');
});
