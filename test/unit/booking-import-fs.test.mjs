// §bkImpFS · the FS Travel daily list: several programs in one file, each with its own program picker
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import test from 'node:test';
import assert from 'node:assert/strict';

const app = readFileSync(new URL('../../allotment_v2/js/08-app.js', import.meta.url), 'utf8');
const core = app.slice(app.indexOf('var _bkImp=null;'), app.indexOf('function bkImpBar(){'));
const fs = readFileSync(new URL('../../allotment_v2/js/ops/42-ops-booking-import-fs.js', import.meta.url), 'utf8');
const newTrip = readFileSync(new URL('../../allotment_v2/js/booking/bookingV2NewTrip.js', import.meta.url), 'utf8');

const HEAD = ['SUPPLIER', 'TOUR', 'HOTEL GUIDE', 'VOUCHER NO.', 'GUEST NAME', 'AD', 'CH', 'INF', 'HOTEL NAME', 'ROOM NO.', 'DRIVER', 'REMARKS'];
const row = (v, name, ad, ch, extra = {}) => ['LOVE ANDAMAN', 'X', 'GUIDE ONE', v, name, ad, ch, null, 'SOME HOTEL', extra.room ?? null, extra.drv ?? 'FS TRF', extra.rem ?? null];
const total = (ad, ch) => [null, null, null, null, 'TOTAL', ad, ch, 0];
const FILE = [
  [null, null, null, null, ' '], [], ['EXCURSION ON 03.01.2027'], HEAD,
  ['LOVE ANDAMAN'], ['PHI PHI BAMBOO BY LONGTAIL BOAT - INDIVIDUAL '], row(100001, 'ALPHA ONE', 4, 2), total(4, 2), [],
  ['LOVE ANDAMAN'], ['PHI PHI BAMBOO BY LONGTAIL BOAT'],
  row(100002, 'BRAVO TWO', 3, null, { room: 136 }), row(100003, 'CHARLIE THREE', 2, null, { rem: 'PICK UP OTHER HOTEL' }), row(null, 'Khun Delta ', 2, null, { rem: 'INSPECTION' }), total(7, 0),
  ['SIMILAN ISLANDS TAPLAMU'], row(100005, 'ECHO FIVE', 5, 1), row(100006, 'FOXTROT SIX', 1, null, { drv: '' }), total(6, 1),
];

function load({ bookings = [], prefs = {} } = {}) {
  const ctx = vm.createContext({
    localStorage: { getItem: () => JSON.stringify(prefs), setItem() {} },
    XLSX: { utils: { sheet_to_json: (ws) => ws } },
    SB_BOOKINGS: bookings,
    SB_AGENTS: [{ id: 'a21', code: 'FSTRAVEL', name: 'FS TRAVEL' }],
    ROUTES: [{ id: 'r2', name: 'Early Similan Islands Exclusive', pier: 'tublamu' }, { id: 'r7', name: 'Early Phi Phi Bamboo', pier: 'panwa' }, { id: 'r10', name: 'Phi Phi Bamboo by Speedboat', pier: 'panwa' }],
    _bkV2: { newBooking: null, editingId: null },
    sbGetAgent: (id) => ({ id }), bookingV2ApplyAgentRules() {}, bookingV2HotelKey: (s) => String(s).toLowerCase(), bookingV2GuessNationality: () => 'KZ',
    bookingV2GetArea: (id) => ({ id, zone: 'NoTransfer' }), bookingV2SyncPassengers() {}, bookingV2Render() {}, bkImpBar() {}, bookingV2LocalYMD: () => '2027-01-03',
  });
  ctx.window = ctx;
  vm.runInContext(core + '\n' + newTrip + `
    function bookingV2NewBooking(){ _bkV2.newBooking={trips:[bookingV2NewTrip()],passengers:[],guides:{},notes:''}; }
    function bookingV2SetPickupArea(a){ _bkV2.newBooking.pickupAreaId=a; }`, ctx);
  vm.runInContext(fs, ctx);
  const P = ctx.bkImpParse({ SheetNames: ['03'], Sheets: { '03': FILE } });
  ctx._bkImp = Object.assign({ agentId: '', routeId: '', cur: -1, skip: {} }, P);
  ctx.bkImpFsInit(ctx._bkImp);
  return ctx;
}
const plain = (x) => JSON.parse(JSON.stringify(x));
const sys = (o) => ({ id: 'b-' + (o.voucherRef || o.leadPax), agentId: 'a21', status: 'confirmed', trips: [{ routeId: o.r || 'r7', date: '2027-01-03', pax: o.pax }], ...o });

test('reads date, programs, tickets and totals', () => {
  const D = load()._bkImp;
  assert.equal(D.date, '2027-01-03');
  assert.deepEqual(plain(D.groups.map((g) => [g.title, g.charter, g.routeId])), [
    ['PHI PHI BAMBOO BY LONGTAIL BOAT - INDIVIDUAL', true, 'r10'], ['PHI PHI BAMBOO BY LONGTAIL BOAT', false, 'r7'], ['SIMILAN ISLANDS TAPLAMU', false, 'r2']]);
  assert.deepEqual(plain(D.tickets.map((t) => [t.ticket, t.g, t.ad, t.chd, t.room])), [
    ['100001', 0, 4, 2, ''], ['100002', 1, 3, 0, '136'], ['100003', 1, 2, 0, ''], ['no voucher', 1, 2, 0, ''], ['100005', 2, 5, 1, ''], ['100006', 2, 1, 0, '']]);
  assert.deepEqual(plain(D.tot), { ad: 17, chd: 3, inf: 0 });
  assert.equal(D.agentId, 'a21');
});

test('remembers the program picked for a section', () => {
  assert.equal(load({ prefs: { 'fs:similan islands taplamu': { routeId: 'r7' } } })._bkImp.groups[2].routeId, 'r7');
});

test('a booking keyed without its voucher is matched by name, and said so', () => {
  const c = load({ bookings: [
    sys({ voucherRef: '100002', leadPax: 'BRAVO TWO', pax: { ad_fr: 3 } }),
    sys({ leadPax: 'Charlie Three', pax: { ad_fr: 2 } }),
    sys({ leadPax: 'Khun Delta', pax: { foc_fr: 2 } }),
    sys({ voucherRef: '100005', leadPax: 'ECHO FIVE', agentId: 'other', pax: { ad_fr: 5, chd_fr: 1 } }),
    sys({ voucherRef: '999999', leadPax: 'GONE', pax: { ad_fr: 2 } }),
  ] });
  const T = c._bkImp.tickets, f = (i) => c.bkImpExists(T[i].ticket, T[i]);
  assert.deepEqual(plain(c.bkImpDiff(T[1], f(1))), []);
  assert.match(c.bkImpDiff(T[2], f(2)).join(), /voucher → 100003/);
  assert.deepEqual(plain(c.bkImpDiff(T[3], f(3))), []);
  assert.equal(f(4), null, 'same voucher number of another agent is not this ticket');
  assert.deepEqual(plain(c.bkImpPending()), [0, 4, 5]);
  assert.deepEqual(plain(c.bkImpMissing(c._bkImp).map((b) => b.voucherRef)), ['999999']);
});

test('fills the form the way staff key FS Travel', () => {
  const c = load(), open = (i) => { c._bkV2.newBooking = null; c.bkImpOpen(i); return c._bkV2.newBooking; };
  let d = open(1);
  assert.deepEqual([d.voucherRef, d.leadPax, d.leadNationality, d.guides.russian, d.hotelName, d.pickupAreaId, d.trips[0].routeId, d.trips[0].date, d.trips[0].pax.ad_fr, d.notes],
    ['100002', 'BRAVO TWO', 'RU', true, '', 'nt-panwa-pier', 'r7', '2027-01-03', 3, '']);
  d = open(0);
  assert.deepEqual([d.trips[0].bookingMode, d.trips[0].routeId, d.trips[0].pax.ad_fr, d.trips[0].pax.chd_fr], ['charter', 'r10', 4, 2]);
  d = open(3);
  assert.deepEqual([d.voucherRef, d.focType, d.trips[0].pax.foc_fr, d.trips[0].pax.ad_fr], ['', 'insp', 2, 0]);
  d = open(4);
  assert.deepEqual([d.pickupAreaId, d.trips[0].routeId, d.trips[0].pax.chd_fr], ['nt-tublamu-pier', 'r2', 1]);
  d = open(5);   // not the agent's own transfer: the hotel stays, staff pick the area
  assert.equal(d.hotelName, '' + c.bkImpHotel('SOME HOTEL').name);
});

test('the older forms still go to the older readers', () => {
  const c = load();
  assert.match(c.bkImpParse({ SheetNames: ['a'], Sheets: { a: [['x']] } }).err, /Ticket No/);
});
