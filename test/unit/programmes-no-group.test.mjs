// §pgNoFam · Programmes card: a boat programme with no programme group is listed as a group of its own.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const src = fs.readFileSync(new URL('../../allotment_v2/js/booking/bookingV2RenderTab2.js', import.meta.url), 'utf8');
const at = src.indexOf('const _btFam = '), end = src.indexOf('/* §btOrder (2026-10-15) · การ์ด Programmes', at);
const ROUTES = [
  { id: 'sela', name: 'Day Trip - Se La Va', pier: 'ranong' },
  { id: 'sali', name: 'Day Trip - SALI', pier: 'ranong', color: '#E24B4A' },
];
const agg = ({ rows = [], trips = {}, land = false, pierF = 'all' } = {}) => {
  const ctx = vm.createContext({
    date: '2026-12-27', pierF, ROUTES, rowsPier: rows, TRIPS: { '2026-12-27': trips }, _bkV2CityTourOnly: land,
    bookingV2RouteFamily: id => (id === 'sela' ? { id: 'selava', name: 'Day Trip - Se La Va' } : null),
    P: (p, k) => +((p || {})[k]) || 0, _btWx: () => false, _btLostOf: () => 0, _btHoldsOf: () => [],
    laIsLandRoute: () => false, laBkPgLand: () => land, bookingV2LockedTotal: () => 0,
  });
  vm.runInContext(src.slice(at, end) + '\nthis.out = _famAgg;', ctx);
  return ctx.out;
};

test('a programme without a group keeps its guests in the card, under its own name', () => {
  const o = agg({ rows: [{ routeId: 'sela', pax: { ad: 3 } }, { routeId: 'sali', pax: { ad: 9, chd: 2 } }] });
  assert.deepEqual(Object.keys(o), ['selava', '_r:sali']);
  assert.equal(o['_r:sali'].pax, 11);
  assert.equal(o['_r:sali'].fam.name, 'Day Trip - SALI');
  assert.equal(o['_r:sali'].fam.solo, 'sali');
  assert.equal(o.selava.pax, 3);
  assert.equal(o.selava.fam.solo, undefined);
});
test('a boat placed on it with no booking also brings it in, on its own pier only', () => {
  assert.ok(agg({ trips: { b: { route: 'sali' } } })['_r:sali']);
  assert.equal(agg({ trips: { b: { route: 'sali' } }, pierF: 'panwa' })['_r:sali'], undefined);
});
test('unknown route, or the City Tour page: left out as before', () => {
  assert.deepEqual(Object.keys(agg({ rows: [{ routeId: 'gone', pax: { ad: 1 } }] })), []);
  assert.deepEqual(Object.keys(agg({ rows: [{ routeId: 'sali', pax: { ad: 1 } }], land: true })), []);
});
