// §partOwn (2026-12-01) · BK-26114616-EL00: four guests on two alternate pickups (parts idx 1 and 2, no main part), part 1 back on
// veh44 to Seabed Grand, part 2 back on veh49 to Phuket Airport. Each row shows its own part's drop-off and return van; the guide
// sheet prints a line per part; the van job sheet prints the server's merged[] parts. An older server (no merged[]) changes nothing.
//   node --test test/unit/ops-split-part-own.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const APP = fs.readFileSync('allotment_v2/js/08-app.js', 'utf8');
const fnText = (name) => { const m = new RegExp(`\\nfunction ${name}\\(([\\s\\S]*?)\\n}\\n`).exec(APP); assert.ok(m, name); return `function ${name}(${m[1]}\n}\n`; };

const VANS = { veh44: { name: 'บังรอม1' }, veh49: { name: 'ลุงอ้วน1' } };
function appCtx(base) {
  const ctx = { String, Array, Object, Number, Math, JSON,
    vehGet: (id) => VANS[id] || null, bookingV2GetArea: (id) => ({ 'pk-town': { name: 'Phuket Town' } }[id] || null),
    pckJobDrop: () => base };
  vm.createContext(ctx);
  vm.runInContext(fnText('pckPartDrop') + fnText('pckPartLines') + fnText('ckRetVanTxt'), ctx);
  return ctx;
}
const KIM = { opsIdx: 1, fromAlt: true, pax: 2, altWho: 'KIM YEOGYEONG', dropHotel: 'Seabed Grand Hotel Phuket', dropAreaId: 'pk-town', vanReturnId: 'veh44' };
const LEE = { opsIdx: 2, fromAlt: true, pax: 2, altWho: 'LEE SANGA', dropHotel: 'Phuket Airport', dropAreaId: 'pk-naiyang', vanReturnId: 'veh49' };
// what the whole booking answered before (its first part's van, no drop-off)
const WHOLE = { t: '', self: false, van: { t: 'บังรอม1', kind: 'van' } };

test('pckPartDrop: each part its own drop-off and return van, not the first part\'s', () => {
  const c = appCtx(WHOLE);
  assert.deepEqual(JSON.parse(JSON.stringify(c.pckPartDrop({}, '2026-12-01', KIM))), { t: 'Seabed Grand Hotel Phuket', self: false, van: { t: 'บังรอม1', kind: 'van' } });
  assert.deepEqual(JSON.parse(JSON.stringify(c.pckPartDrop({}, '2026-12-01', LEE))), { t: 'Phuket Airport', self: false, van: { t: 'ลุงอ้วน1', kind: 'van' } });
});

test('pckPartDrop: no part, the main part, or a part with nothing of its own keeps the booking\'s answer; overnight and self stay the booking\'s', () => {
  const c = appCtx(WHOLE);
  assert.equal(c.pckPartDrop({}, 'd', null), WHOLE);
  assert.equal(c.pckPartDrop({}, 'd', { main: true, vanReturnId: 'veh49' }), WHOLE);
  assert.equal(c.pckPartDrop({}, 'd', { fromAlt: true, altWho: 'X' }), WHOLE);
  const ovn = { t: '', self: false, van: { t: 'ค้างเกาะ', kind: 'ovn' }, ovn: true };
  assert.equal(appCtx(ovn).pckPartDrop({}, 'd', LEE), ovn);
  const self = { t: 'กลับเอง', self: true, van: null };
  assert.equal(appCtx(self).pckPartDrop({}, 'd', LEE), self);
  const area = appCtx(null).pckPartDrop({}, 'd', { fromAlt: true, dropAreaId: 'pk-town' });
  assert.deepEqual(JSON.parse(JSON.stringify(area)), { t: 'Phuket Town', self: false, van: { t: 'ยังไม่จัดรถกลับ', kind: 'pending' } }, 'an own drop-off with no van back yet');
});

test('pckPartLines: the guide sheet gets one line per part when the parts differ, none when they agree or the trip is not split', () => {
  const c = appCtx(WHOLE);
  const lines = JSON.parse(JSON.stringify(c.pckPartLines({}, 'd', { O: { vanSplits: [KIM, LEE] } })));
  assert.deepEqual(lines.map((L) => [L.who, L.n, L.d.t, L.d.van.t]), [['KIM YEOGYEONG', 2, 'Seabed Grand Hotel Phuket', 'บังรอม1'], ['LEE SANGA', 2, 'Phuket Airport', 'ลุงอ้วน1']]);
  assert.equal(c.pckPartLines({}, 'd', { O: { vanSplits: [KIM] } }), null, 'one part');
  assert.equal(c.pckPartLines({}, 'd', { O: {} }), null, 'not split');
  assert.equal(c.pckPartLines({}, 'd', { O: { vanSplits: [KIM, { ...KIM, opsIdx: 2, altWho: 'B' }] } }), null, 'same drop-off and van: the booking line is enough');
});

// The van job sheet (ops/35-ops-van-job-sheet.js): bookingRowHtml, with the sheet's helpers stubbed.
const SHEET = fs.readFileSync('allotment_v2/js/ops/35-ops-van-job-sheet.js', 'utf8');
function rowHtml(r) {
  const body = /\n  function bookingRowHtml\(r, ctx\)\{([\s\S]*?)\n  \}\n/.exec(SHEET);
  assert.ok(body, 'bookingRowHtml');
  const ctx = { String, Array, Object, Number, Math, JSON };
  vm.createContext(ctx);
  vm.runInContext(`
    function e(s){ return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
    var VANS = ${JSON.stringify(VANS)};
    function vanName(id){ return (VANS[id] || {}).name || id; }
    function clientId(id){ return id; } function localBooking(){ return null; } function checkinTag(){ return ''; }
    function voucherOf(r){ return r.voucher; }
    function vjHlKey(){ return 'k'; } function vjHlColor(){ return ''; } function vjHlOf(){ return ''; }
    var _VJ_HL_ON = false, PX_C = '', PX_SPLIT = '';
    function bookingRowHtml(r, ctx){${body[1]}
    }`, ctx);
  return ctx.bookingRowHtml(r, { isRet: false, date: '2026-12-01', vanId: 'veh49', routeId: 'r4' });
}
const ROW = { no: 1, kind: 'booking', booking_id: 'lg_BK-26114616-EL00', parts: [1, 2], merged_parts: 2, voucher: 'lg_BK-26114616-EL00', lead_pax: 'KIM YEOGYEONG',
  other_names: [], ad: 4, chd: 0, inf: 0, foc: 0, pax: 4, split: { kind: 'pickup', who: 'KIM YEOGYEONG' }, pickup_time: '06:00-06:15', pickup: 'Mandarava Hotel',
  zone: 'Karon', drop_off: 'Seabed Grand Hotel Phuket', drop_own: true, return_van_id: 'veh44', from_van_id: null, extra: true, struck: null, ovn: null };

test('van job sheet: a merged row prints one line per part from the server\'s merged[]', () => {
  const html = rowHtml({ ...ROW, merged: [
    { idx: 1, who: 'KIM YEOGYEONG', ad: 2, chd: 0, inf: 0, foc: 0, pax: 2, drop_off: 'Seabed Grand Hotel Phuket', return_van_id: 'veh44' },
    { idx: 2, who: 'LEE SANGA', ad: 2, chd: 0, inf: 0, foc: 0, pax: 2, drop_off: 'Phuket Airport', return_van_id: 'veh49' }] });
  assert.match(html, /<b>KIM YEOGYEONG<\/b> \(2\) · &#8627; ส่ง Seabed Grand Hotel Phuket · &#8617; กลับ บังรอม1/);
  assert.match(html, /<b>LEE SANGA<\/b> \(2\) · &#8627; ส่ง Phuket Airport · &#8617; กลับ ลุงอ้วน1/);
});

test('van job sheet: an older server (no merged[]) draws the row exactly as before', () => {
  const before = rowHtml(ROW);
  assert.doesNotMatch(before, /LEE SANGA/);
  assert.match(before, /รับจุดเดียวกัน 2 กลุ่ม/);
  assert.equal(rowHtml({ ...ROW, merged: undefined }), before);
});

// §vjVoucher: the sheet never prints the server's raw booking id as the voucher
test('van job sheet: voucher column shows the booking number, not booking_<uuid>', () => {
  const body = /\n  function voucherOf\(r\)\{([\s\S]*?)\n  \}\n/.exec(SHEET);
  assert.ok(body, 'voucherOf');
  const ctx = { String };
  vm.createContext(ctx);
  vm.runInContext(`var LOC = { 'booking_412e7240-fb5e-430e-9611-7aa8570465ad': { code: 'LOV-2903311' } };
    function localBooking(id){ return LOC[id] || null; }
    function voucherOf(r){${body[1]}
    }`, ctx);
  const raw = 'booking_412e7240-fb5e-430e-9611-7aa8570465ad';
  assert.equal(ctx.voucherOf({ voucher: raw, booking_id: raw }), 'LOV-2903311');
  assert.equal(ctx.voucherOf({ voucher: 'booking_99999999-aaaa-bbbb-cccc-dddddddddddd', booking_id: 'booking_99999999-aaaa-bbbb-cccc-dddddddddddd' }), '#99999999');
  assert.equal(ctx.voucherOf({ voucher: 'lg_BK-26114616-EL00', booking_id: 'lg_BK-26114616-EL00' }), 'lg_BK-26114616-EL00');
  assert.equal(ctx.voucherOf({ voucher: 'AQ-1', booking_id: 'x' }), 'AQ-1');
});

// §ctSheet: a city tour (server `tour`) goes to the programme, never to a pier or an area
test('van job sheet: a city tour row prints the programme as its drop-off, with a separate way back under it', () => {
  const T = { ...ROW, parts: [0], merged_parts: 1, split: null, drop_own: false, return_van_id: null, extra: false, web_transfer: true, tour: 'City Tour 8 hrs' };
  const html = rowHtml({ ...T, pickup: 'Thavorn Palm Beach Resort', drop_off: 'City Tour 8 hrs' });
  assert.match(html, /&#8594; City Tour 8 hrs/);
  assert.doesNotMatch(html, /ท่าเรือ|กลับ:/);
  assert.match(rowHtml({ ...T, drop_off: 'Old Town Hostel' }), /&#8594; City Tour 8 hrs[\s\S]*กลับ:<\/b> Old Town Hostel/);
});
