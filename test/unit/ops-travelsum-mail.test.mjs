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
test('the cash is the server\'s; the whole is its received less the payout', () => {
  const { mail, warn } = mailOf(boot());
  assert.equal(mail.net, 1600);
  assert.equal(mail.cash, 1400, 'cash 1,500 less the 100 transferred back');
  assert.equal(mail.subject, 'สรุปเงินหน้าท่า พันวา 20/12/26 เงินสด 1,400 บาท');
  assert.match(mail.html, /วันอาทิตย์ที่ 20 ธันวาคม 2569/);
  assert.equal(warn.length, 2); assert.match(warn[0], /700/);
});
test('lines that do not add up to the server total are said', () => {
  const { warn } = mailOf(boot(), { ...S, money: { cash: 2000, transfer: 200, card: 0 } });
  assert.ok(warn.some((w) => /ต่างกัน 500/.test(w)));
});
test('collected stop money is its own group in the total', () => {
  const { mail } = mailOf(boot(), S, [{ who: 'pier', got: true, method: 'cash', amt: 300, s: { label: 'Stop A' } }]);
  assert.equal(mail.net, 1900); assert.equal(mail.cash, 1700); assert.match(mail.html, /เงินสดจากจุดแวะ/);
});
test('no money: the mail says so and has no table', () => {
  const { mail } = mailOf(boot(), {}); assert.ok(mail.empty); assert.doesNotMatch(mail.html, /<table/);
});
test('cash first: money going back stands under its cash voucher and lowers the cash; a transfer is only in the second table', () => {
  const m = boot(), back = m.paybacks({ rows: [{ booking_id: '3', cot: { decision: { mode: 'part', payout: 100 } } }, { booking_id: '1', cot: { decision: { mode: 'nocol', payout: 40 } } }, { booking_id: '2', cot: { decision: null } }] });
  assert.equal(JSON.stringify(back), '{"3":100}');
  const mail = (b) => m.build({ date: '2026-12-20', pier: 'panwa', stops: [], groups: [{ ...m.groupOf(S, b), label: 'มี VAT', acc: '' }] });
  const [first, second] = mail(back).html.split('ไม่ใช่เงินสด');
  assert.doesNotMatch(first, /Bob/); assert.match(first, /Cat.*หัก โอนคืนเอเจนต์.*-100/); assert.match(first, /เงินสดสุทธิ.*1,400 บาท/);
  assert.match(second, /Bob/); assert.doesNotMatch(second, /Cat/); assert.match(second, /รับทั้งหมด 1,700 = เงินสด 1,500 \+ โอน 200/);
  assert.match(first, /Route r10<\/b><\/td><td[^>]*><\/td>/, 'a programme is a heading without a sum');
  assert.match(first, /Agent &lt;One&gt;<\/span><\/td><td[^>]*>1,400<\/td>/, 'the agent sum is what is left after the payout');
  assert.match(first, /รวมเงินสด มี VAT \(ก่อนหักโอนคืน\)<\/td><td[^>]*>1,500<\/td>/);
  const loose = mail({}); assert.match(loose.html, /โอนคืนเอเจนต์ \(COT\)/); assert.equal(loose.net, 1600); assert.equal(loose.cash, 1400);
  const other = mail({ 2: 100 }); assert.equal(other.cash, 1500, 'paid by transfer: the cash is not touched'); assert.match(other.html.split('ไม่ใช่เงินสด')[1], /โอนคืนเอเจนต์/);
});
test('a day with no cash has no cash table', () => {
  const m = boot(), g = m.groupOf({ money: { transfer: 200 }, rows: S.rows, collect_rows: [row('2', 'r10', 0, 200)] });
  const mail = m.build({ date: '2026-12-20', pier: 'panwa', stops: [], groups: [{ ...g, label: 'มี VAT', acc: '' }] });
  assert.match(mail.html, /ไม่มีเงินสด/); assert.doesNotMatch(mail.html, /รวมเงินสดนำส่ง/); assert.equal(mail.empty, false);
});
