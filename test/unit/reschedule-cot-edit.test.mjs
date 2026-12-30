// §rsCotTake (2026-12-30, BK-26127305-7XLJ) · a reschedule fee becomes Cash on tour on the server; an edit saved right after must keep it.
//   node --test test/unit/reschedule-cot-edit.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const read = (f) => fs.readFileSync(`allotment_v2/js/${f}`, 'utf8');
const plain = (x) => JSON.parse(JSON.stringify(x));
const base = (over = {}) => ({
  id: 'ob_1', external_id: 'B1', status: 'confirmed', version: 2, lead_pax: 'Mariia', total: 3300, passengers: [], adjustments: [], alt_pickups: [], upgrades: [],
  allergy_list: [], attachments: [], reschedules: [], fee_items: [],
  trips: [{ id: 't1', route_id: 'r10', service_date: '2026-12-29', pax: { ad_fr: 2 }, zone: 'PK', pickup_time: '07:30', lock_draws: {}, thai_passengers: null }], ...over,
});
const COT = (n) => ({ cash_on_tour_amount: n, cash_on_tour_currency: 'THB', cash_on_tour_handling: 'separate', cash_on_tour_note: 'ค่าเลื่อนวัน 29/12/2026 → 31/12/2026' });
const moved = (n, version) => base({ version, ...COT(n), trips: [{ ...base().trips[0], service_date: '2026-12-31' }],
  reschedules: [{ from_date: '2026-12-29', to_date: '2026-12-31', reason: 'x', charge_type: 'partial', charge_amount: n, collect: 'separate', at: '2026-12-29T02:03:38Z' }] });

function load(els, answer) {
  const forms = [], sent = [];
  const ctx = { console: { log() {}, warn: console.warn }, Promise, Date, JSON, Math, Object, Array, String, Number, Error, RegExp, Set, Map, parseInt, parseFloat, isNaN, setTimeout, clearTimeout, setInterval: () => 0, clearInterval() {},
    encodeURIComponent, alert: (m) => { throw new Error(m); },
    document: { addEventListener() {}, getElementById: (id) => els[id] || null, querySelector: (q) => els[q] || null, querySelectorAll: () => [] },
    sessionStorage: { getItem: () => null, setItem() {} }, localStorage: { getItem: () => null, setItem() {} },
    SB_BOOKINGS: [], TRIPS: {}, _bkV2: {}, laBy: () => 'T', acctModalClose() {}, bookingV2Render() {} };
  ctx.window = ctx;
  ctx.laOps = new Proxy({ enabled: () => true, queue: (f) => Promise.resolve().then(f),
    bookingWrite: async (m, p, bk, body) => { sent.push([m, p, body]); const j = answer(p); if (j instanceof Error) throw j; bk.opsVersion = j.version; return j; } },
  { get: (t, k) => (k in t ? t[k] : () => null) });
  vm.createContext(ctx);
  for (const f of ['ops/00-ops-pickup.js', 'ops/40-ops-bookings.js', 'booking/bookingV2RescheduleBooking.js', 'booking/bookingV2RescheduleConfirm.js', '18-rsfee-edit.js']) vm.runInContext(read(f), ctx);
  ctx.bookingV2EditBooking = (id) => forms.push(plain(ctx.SB_BOOKINGS.find((b) => b.id === id)));   // the form works on a copy taken when it opens
  return { ctx, B: ctx.laOps.bookings, forms, sent };
}
const dialog = (edit) => ({ 'bkr-from': { value: '2026-12-29' }, 'bkr-newdate': { value: '2026-12-31' }, 'bkr-reason': { value: 'x' }, 'bkr-amt': { value: '1000' },
  'bkr-editpickup': { checked: edit }, 'input[name=bkr-charge]:checked': { value: 'partial' }, 'input[name=bkr-collect]:checked': { value: 'separate' } });
const settle = () => new Promise((r) => setTimeout(r, 20));

test('reschedule, then the edit form at once: the form has the cash, and its save does not touch it', async () => {
  const { ctx, B, forms } = load(dialog(true), () => moved(1000, 3));
  const bk = B.fromServer(base()); ctx.SB_BOOKINGS.push(bk);
  ctx.bookingV2RescheduleConfirm(bk.id); await settle();
  assert.equal(forms.length, 1, 'the form opens once');
  assert.equal(forms[0].cashOnTour && forms[0].cashOnTour.amount, 1000);
  assert.equal(forms[0].trips[0].date, '2026-12-31');
  B.fromServer(moved(1000, 3));                                  // the day is read again while the form is open
  forms[0].notes = 'late pickup';
  assert.deepEqual(plain(B.planEdit(forms[0], B.toServer(forms[0], false))), { patch: { notes: 'late pickup' } });
});

test('without the tick the booking on screen has the cash too, and no form opens', async () => {
  const { ctx, B, forms } = load(dialog(false), () => moved(1000, 3));
  const bk = B.fromServer(base()); ctx.SB_BOOKINGS.push(bk);
  ctx.bookingV2RescheduleConfirm(bk.id); await settle();
  assert.equal(forms.length, 0); assert.equal(ctx.SB_BOOKINGS[0].cashOnTour.amount, 1000);
});

test('refused by the server: nothing moves and no form opens', async () => {
  const { ctx, B, forms } = load(dialog(true), () => new Error('full'));
  const bk = B.fromServer(base()); ctx.SB_BOOKINGS.push(bk);
  ctx.bookingV2RescheduleConfirm(bk.id); await settle();
  assert.equal(forms.length, 0); assert.equal(bk.trips[0].date, '2026-12-29'); assert.equal(bk.cashOnTour, null);
});

test('a changed fee: the booking on screen takes the new cash', async () => {
  const els = { 'rsfee-amt': { value: '500', focus() {}, select() {} }, 'rsfee-why': { value: 'medical certificate' }, 'rsfee-ov': { remove() {}, addEventListener() {} } };
  const { ctx, B, sent } = load(els, () => moved(500, 4));
  const bk = B.fromServer(moved(1000, 3)); ctx.SB_BOOKINGS.push(bk);
  ctx.document.head = { appendChild() {} }; ctx.document.body = { appendChild() {} }; ctx.document.createElement = () => els['rsfee-ov'];
  ctx.bkRsFeeOpen(bk.id); ctx.bkRsFeeSave(); await settle();
  assert.match(sent[0][1], /reschedule-fee$/);
  assert.equal(bk.cashOnTour.amount, 500); assert.equal(bk.reschedules[0].chargeAmount, 500);
});
