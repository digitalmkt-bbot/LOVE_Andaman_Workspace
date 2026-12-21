import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

test('web transfer shows charter vehicles only while the server reports coverage', () => {
  const src = readFileSync(new URL('../../allotment_v2/js/08-app.js', import.meta.url), 'utf8');
  const start = src.indexOf('function _btOtherSection(');
  const vans = [{ id: 'v', name: 'Van & Co' }];
  const render = vm.runInNewContext(`(${src.slice(start, src.indexOf('\n}', start) + 2)})`, {
    window: {}, ROUTES: [{ id: 'pier' }], SB_VEHICLES: vans, vanVehiclesForRoute: () => vans,
    laAgencyTabStyle: () => '', laAgencyTabInner: () => '', laT: s => s,
  });
  const bk = { id: 'b2c_local', opsId: 'server', pickupZone: 'PK' };
  const row = ids => render('2026-12-21', [{ routeId: 'pier', bk }], ['pier'],
    { routes: [{ rows: [{ booking_id: 'server', charter_van_ids: ids }] }] });
  assert.match(row(['v']), /จัดรถไปในใบเรือแล้ว · Van &amp; Co/);
  assert.doesNotMatch(row(['v']), /t2-unassigned|bookingV2BtoAssignOut|จัดรถก่อน/);
  assert.match(row(['v']), /ขากลับ/);
  assert.match(row(), /t2-unassigned/);
  assert.match(row(), /bookingV2BtoAssignOut/);
});
