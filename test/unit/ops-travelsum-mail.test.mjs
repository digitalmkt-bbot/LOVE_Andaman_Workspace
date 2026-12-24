// §cashMail · the pier cash e-mail of Travel Summary section 03: grouping, totals and warnings.
//   node --test test/unit/ops-travelsum-mail.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const SRC = fs.readFileSync('allotment_v2/js/ops/59d-ops-travelsum-mail.js', 'utf8');
function boot(){
  const ctx = { Object, Array, String, Number, Date, Promise, RegExp, _tsPier: '', _tsRoute: 'x',
    laOps: { enabled: () => true }, tsRouteName: (r) => 'Route ' + r, tsPierOf: (r) => (r === 'r5' ? 'tublamu' : 'panwa'),
    sbGetAgent: (id) => ({ a1: { name: 'Agent <One>' }, a2: { name: 'Two' } })[id] || null, bookingV2AgentColor: () => '#2e86de', bookingV2ContrastInk: () => '#fff',
    tsStopPays: () => (ctx._tsPier === 'panwa' && ctx._tsRoute === '' ? [{ who: 'pier', got: true, method: 'cash', amt: 300, s: { label: 'Stop A' } }, { who: 'driver', got: true, method: 'cash', amt: 999, s: {} }] : []) };
  ctx.window = ctx; vm.createContext(ctx); vm.runInContext(SRC, ctx); return ctx.laOps.cashMail;
}
const row = (id, route, cash, transfer, extra = {}) => ({ booking_id: id, voucher_ref: 'V' + id, route_id: route, received: { cash, transfer, card: 0 }, due: 0, ...extra });
const S = { money: { cash: 1500, transfer: 200, card: 0 }, management: { payout: 100, undecided_bookings: 1 },
  rows: [{ booking_id: '1', agent_id: 'a1', lead_pax: 'Ann' }, { booking_id: '2', agent_id: 'a2', lead_pax: 'Bob' }, { booking_id: '3', agent_id: 'a1', lead_pax: 'Cat' }],
  collect_rows: [row('1', 'r10', 1000, 0), row('2', 'r10', 0, 200), row('3', 'r10', 500, 0), row('4', 'r10', 0, 0, { due: 700 }), row('5', 'r10', 50, 0, { management_closed: true })] };
const mailOf = (m, s = S, stops = []) => { const o = { date: '2026-12-20', pier: 'panwa', stops, groups: [{ ...m.groupOf(s), label: 'มี VAT', acc: 'ACC' }, { ...m.groupOf({}), label: 'ไม่มี VAT', acc: '' }] }; return { mail: m.build(o), warn: m.warnings(o) }; };

test('one agent is one card with its sum; a line is voucher and name; closed and unpaid rows stay out', () => {
  const { mail } = mailOf(boot());
  assert.equal(mail.html.split('Agent &lt;One&gt;').length - 1, 1);
  assert.match(mail.html, /V1<\/b> &nbsp;Ann/); assert.match(mail.html, /V3<\/b> &nbsp;Cat/);
  assert.doesNotMatch(mail.html, /V4|V5/);
  assert.doesNotMatch(mail.html, /ไม่มี VAT/, 'an empty group is not written');
});
test('the total is the server\'s received less the payout', () => {
  const { mail, warn } = mailOf(boot());
  assert.equal(mail.net, 1600);
  assert.equal(mail.subject, 'สรุปเงินหน้าท่า พันวา 20/12/26 ยอดรวม 1,600 บาท');
  assert.match(mail.html, /วันอาทิตย์ที่ 20 ธันวาคม 2569/);
  assert.equal(warn.length, 2); assert.match(warn[0], /700/);
});
test('lines that do not add up to the server total are said', () => {
  const { warn } = mailOf(boot(), { ...S, money: { cash: 2000, transfer: 200, card: 0 } });
  assert.ok(warn.some((w) => /ต่างกัน 500/.test(w)));
});
test('collected stop money is its own group in the total', () => {
  const { mail } = mailOf(boot(), S, [{ who: 'pier', got: true, method: 'cash', amt: 300, s: { label: 'Stop A' } }]);
  assert.equal(mail.net, 1900); assert.match(mail.html, /เงินจากจุดแวะ/);
});
test('no money: the mail says so and has no table', () => {
  const { mail } = mailOf(boot(), {}); assert.ok(mail.empty); assert.doesNotMatch(mail.html, /<table/);
});
