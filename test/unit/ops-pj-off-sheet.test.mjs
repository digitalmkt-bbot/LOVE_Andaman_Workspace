// §pjOffSheet · the boat job sheet leaves out service boats (dinghy) and retired boats, on screen and on the printed sheet
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const APP = fs.readFileSync('allotment_v2/js/08-app.js', 'utf8');
const FN = APP.slice(APP.indexOf('function pjOffSheet('), APP.indexOf('/* ทุกลำของท่านี้ ·'));
const W5 = fs.readFileSync('allotment_v2/js/ops/85-ops-pier-w5.js', 'utf8');
const BOATS = {
  irena: { id: 'irena' }, dinghy: { id: 'dinghy', serviceBoat: true },
  juliet: { id: 'juliet', retired: true, retiredOn: '2026-12-11' },
};

function runtime(trips = {}) {
  const ctx = { console, Object, Array, String, JSON, Math, encodeURIComponent, setTimeout: () => 0, clearTimeout() {},
    document: { getElementById: () => null }, TRIPS: trips,
    boatIsService: (b) => !!(b && b.serviceBoat), getBoat: (id) => BOATS[id], getRoute: (id) => ({ id }),
    pjDayOp: (d, id) => ((trips[d] || {})[id] ? { rid: 'r1' } : null), pjBoatSt: () => ({ k: 'idle' }), pjAllBoats: () => [] };
  ctx.window = ctx;
  const order = Object.keys(BOATS);
  ctx.laOps = new Proxy({ enabled: () => true, pierJob: { state: { views: {} } },
    pier: new Proxy({ enabled: () => true, loaded: true, dayBoats: { entry: () => ({ order, fleet: Object.fromEntries(order.map((id) => [id, { boat_id: id, state: 'idle' }])) }) } },
      { get: (t, k) => (k in t ? t[k] : () => null) }) },
  { get: (t, k) => (k in t ? t[k] : () => null) });
  vm.createContext(ctx);
  vm.runInContext(FN, ctx);
  vm.runInContext(W5, ctx);
  return ctx;
}
const ids = (ctx, d) => [...ctx.pjAllBoats(d, 'panwa').map((B) => B.bid)];

test('the server\'s list: no card for the dinghy or for a boat retired by that day', () => {
  assert.deepEqual(ids(runtime(), '2026-12-24'), ['irena']);
  assert.deepEqual(ids(runtime(), '2026-12-11'), ['irena'], 'the retire day itself');
});

test('a day before the boat was retired still shows it', () => {
  assert.deepEqual(ids(runtime(), '2026-12-10'), ['irena', 'juliet']);
});

test('a boat with a programme or a booking that day is never hidden', () => {
  assert.deepEqual(ids(runtime({ '2026-12-24': { juliet: { route: 'r1' } } }), '2026-12-24'), ['irena', 'juliet']);
  assert.equal(runtime().pjOffSheet({ bid: 'juliet', boat: BOATS.juliet, bks: [{}] }, '2026-12-24'), false);
});

test('the catalogue read on page load carries the retired flag', () => {
  const SRC = fs.readFileSync('allotment_v2/js/ops/10-ops-catalogue.js', 'utf8');
  const body = SRC.slice(SRC.indexOf('function mapBoat('), SRC.indexOf('function mapMarket('));
  const mapBoat = new Function('put', 'O', body + '; return mapBoat;')(() => {}, { today: () => '2026-12-24' });
  const b = mapBoat({ id: 'b14', name: 'Juliet', capacity: 34, retired: true, retired_on: '2026-12-11' }, null);
  assert.equal(b.retired, true);
  assert.equal(b.retiredOn, '2026-12-11');
});
