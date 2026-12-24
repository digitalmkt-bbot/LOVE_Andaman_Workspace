// §pgHideOff · Programmes card: a programme that does not run that day is listed only while a live or pending booking sits on it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const src = fs.readFileSync(new URL('../../allotment_v2/js/booking/bookingV2RenderTab2.js', import.meta.url), 'utf8');
const at = src.indexOf('const _btPgShow = '), end = src.indexOf('const _btPgFams', at);
const show = (rid, { open = false, cancelled = false, rows = [], srv = null } = {}) => {
  const ctx = vm.createContext({ date: '2026-12-25', _btWx: () => cancelled, bookingV2IsRouteOpenOn: () => open, rowsPier: rows, _srv: srv });
  vm.runInContext(src.slice(at, end) + '\nthis.show = _btPgShow;', ctx);
  return ctx.show(rid);
};

test('not running and nobody booked: hidden', () => {
  assert.equal(show('r1'), false);
  assert.equal(show('r1', { rows: [{ routeId: 'r1', cxl: true }, { routeId: 'r2' }] }), false);
  assert.equal(show('r1', { srv: { routes: [{ route_id: 'r1', pax: { total: 0 } }] } }), false);
});
test('running, cancelled that day, or guests still on it: listed', () => {
  assert.equal(show('r1', { open: true }), true);
  assert.equal(show('r1', { cancelled: true }), true);
  assert.equal(show('r1', { rows: [{ routeId: 'r1' }] }), true);
  assert.equal(show('r1', { srv: { routes: [{ route_id: 'r1', pax: { total: 2 } }] } }), true);
});
