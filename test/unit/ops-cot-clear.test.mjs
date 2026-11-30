// §cotClear (2026-11-30) · unticking "Collect cash on tour" and pressing Update Booking must clear COT on the server.
// bk.cashOnTour = null used to send nothing, which the server's PATCH reads as "leave it alone".
//   node --test test/unit/ops-cot-clear.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const PICKUP = fs.readFileSync('allotment_v2/js/ops/00-ops-pickup.js', 'utf8');
const SRC = fs.readFileSync('allotment_v2/js/ops/40-ops-bookings.js', 'utf8');
const plain = (x) => JSON.parse(JSON.stringify(x));

function load() {
  const ctx = { console, Promise, Date, JSON, Math, Object, Array, String, Number, Error, RegExp, Set, Map, parseInt, parseFloat, isNaN, setTimeout, clearTimeout, setInterval: () => 0, clearInterval() {},
    encodeURIComponent, document: { addEventListener() {}, getElementById: () => null, querySelectorAll: () => [] },
    sessionStorage: { getItem: () => null, setItem() {} }, localStorage: { getItem: () => null, setItem() {} }, SB_BOOKINGS: [] };
  ctx.window = ctx;
  ctx.laOps = new Proxy({ enabled: () => true }, { get: (t, k) => (k in t ? t[k] : () => null) });
  vm.createContext(ctx);
  vm.runInContext(PICKUP, ctx);
  vm.runInContext(SRC, ctx);
  return ctx.laOps.bookings;
}
const server = (cot) => Object.assign({
  id: 'ob_1', external_id: 'B1', status: 'confirmed', version: 4, lead_pax: 'Mr. Mohammed', passengers: [],
  trips: [{ id: 't1', route_id: 'r1', service_date: '2026-12-02', pax: { ad: 2 }, zone: 'PK', pickup_time: '07:30', lock_draws: {}, thai_passengers: null }],
  adjustments: [], alt_pickups: [], upgrades: [], allergy_list: [], attachments: [],
}, cot ? { cash_on_tour_amount: 2200, cash_on_tour_currency: 'THB', cash_on_tour_handling: 'deduct', cash_on_tour_note: '' } : {});
const edit = (ob, fn) => { const B = load(); const bk = B.fromServer(ob); fn(bk); return plain(B.planEdit(bk, B.toServer(bk, false))); };

test('COT unticked: the PATCH names all four COT fields with null', () => {
  assert.deepEqual(edit(server(true), (bk) => { bk.cashOnTour = null; }),
    { patch: { cashOnTour: { amount: null, currency: null, handling: null, note: null } } });
});

test('booking without COT, nothing changed: nothing sent', () => {
  assert.deepEqual(edit(server(false), () => {}), { patch: {} });
});

test('booking with COT, nothing changed: nothing sent; amount changed: COT sent', () => {
  assert.deepEqual(edit(server(true), () => {}), { patch: {} });
  assert.equal(edit(server(true), (bk) => { bk.cashOnTour.amount = 1000; }).patch.cashOnTour.amount, 1000);
});

test('COT ticked on a booking that had none: the COT is sent', () => {
  assert.deepEqual(edit(server(false), (bk) => { bk.cashOnTour = { amount: 500, currency: 'THB', handling: 'separate', note: '' }; }).patch.cashOnTour,
    { amount: 500, currency: 'THB', handling: 'separate', note: '' });
});

test('a create never sends a null COT', () => {
  const B = load(); const bk = B.fromServer(server(false)); delete bk.opsId;
  assert.equal('cashOnTour' in plain(B.toServer(bk, true)), false);
});

test('after the server answers without COT, the form shows it unticked', () => {
  const B = load(); assert.equal(B.fromServer(server(false)).cashOnTour, null);
});
