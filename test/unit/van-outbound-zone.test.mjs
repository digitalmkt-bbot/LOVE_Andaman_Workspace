import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';

const ctx = vm.createContext({ bookingV2TripPrivateVan: b => b.privateVan });
for (const name of ['bookingV2EffZone', 'bookingV2VanGroupPax']) {
  vm.runInContext(readFileSync(new URL(`../../allotment_v2/js/booking/${name}.js`, import.meta.url), 'utf8'), ctx);
}

for (const [pickupZone, zone] of [['PK', 'KL'], ['KL', 'PK']]) {
  test(`pickup ${pickupZone}, separate return ${zone}: group and count on pickup side`, () => {
    const t = { bookingMode: 'seat', zone, date: '2026-12-21', routeId: 'sim', pax: { ad: 1 } };
    const b = { pickupZone, dropoffSame: false, trips: [t] };
    ctx._bkV2GrpApply = (date, route, z, gid, fn) => fn(b);
    ctx.bookingV2PaxAllTot = p => p.ad;
    assert.equal(ctx.bookingV2EffZone(b, t), pickupZone);
    assert.equal(ctx.bookingV2VanGroupPax(t.date, t.routeId, pickupZone, 1), 1);
    assert.equal(ctx.bookingV2VanGroupPax(t.date, t.routeId, zone, 1), 0);
    assert.equal(t.zone, zone);
    assert.equal(ctx.bookingV2EffZone({ ...b, dropoffSame: true }, t), zone);
    assert.equal(ctx.bookingV2EffZone({ ...b, trips: [t, {}] }, t), zone);
    assert.equal(ctx.bookingV2EffZone(b, { ...t, zone: 'NoTransfer' }), 'NoTransfer');
    assert.equal(ctx.bookingV2EffZone({ ...b, privateVan: { zone } }, { ...t, zone: 'NoTransfer' }), zone);
  });
}
