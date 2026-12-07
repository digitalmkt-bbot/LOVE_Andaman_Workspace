// §upPierPaid (2026-12-07, EXA-32528) · an upgrade still "to collect" that the pier's เก็บเงิน already paid (the server lists it in
// covered_upgrade_ids) reads "เก็บที่ท่า", not "รอเก็บ" beside "เก็บครบ".
//   node --test test/unit/ops-travelsum-up-pier-paid.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { load, bk, SUMMARY, section } from './travelsum-harness.mjs';

const up = { id: 'u1', label: 'Upgrade > Whale Shark', sell_price: 2800, to_company: 2800, commission: 0, collected: false, settle: 'pending', method: 'card', fee: 140, slips: [{ id: 's1' }] };
const b1 = { ...bk('b1', 'r_pw'), upgrades: [up] };
const pay = { id: 'p1', method: 'card', amount: 2800, fee: 140, service_date: null, slips: [{ id: 's1' }] };
const rowOf = (html, id) => section(html, '03').split('data-ops-ts-collect="' + id + '"')[1].split('</tr>')[0];
const run = async (covered, sales) => {
  const summary = { ...SUMMARY, collect_rows: [{ booking_id: 'b1', target: 2800, paid: 2800, due: 0, cot: 0, upgrades_due: 2800, received: { card: 2800 }, sales }] };
  const h = load({}, { bookings: [b1], summary });
  h.ctx.laOpsPierMoney = { rowById: () => ({ booking_id: 'b1', payments: [pay], tour_sales: [], covered_upgrade_ids: covered }), sigOf: () => 's', loadDay: () => Promise.resolve({}) };
  await h.ctx.window.renderTravelSum();
  return rowOf(h.host.innerHTML, 'b1');
};

test('pier-paid pending upgrade: one "เก็บครบ", no "รอเก็บ", money chip once', async () => {
  const r = await run(['u1'], { count: 1, total: 0, got: 0, due: 0 });
  assert.match(r, /เก็บครบ ฿2,800/);
  assert.doesNotMatch(r, /รอเก็บ/);
  assert.match(r, /เก็บที่ท่า/);
  assert.equal((r.match(/บัตร(?:เครดิต)? ฿2,800/g) || []).length, 1, 'one card chip, not two');
});

test('not covered by the server: still reads รอเก็บ as before', async () => {
  const r = await run([], { count: 1, total: 2800, got: 0, due: 2800 });
  assert.match(r, /รอเก็บ/);
});
