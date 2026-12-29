// §b2cZoneSave · the pickup zone and time changed on a B2C booking's form are saved; the rest of the trip stays B2C's (LOV-1425815)
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const read = (f) => fs.readFileSync(new URL('../../allotment_v2/js/booking/' + f, import.meta.url), 'utf8');
const ctx = {}; vm.createContext(ctx); vm.runInContext(read('bookingV2B2CTripPickup.js'), ctx);
const trip = (more = {}) => ({ opsTripId: 't1', routeId: 'r5', date: '2026-12-30', zone: 'NoTransfer', pickupTime: 'Before 08:30 at pier', pax: { ad_fr: 2 }, subtotal: 57850, ...more });
const run = (kept, form, opened) => JSON.parse(JSON.stringify(ctx.bookingV2B2CTripPickup(kept, form, opened)));

test('zone and time picked on the form are kept; pax and price stay B2C\'s', () => {
  const [t] = run([trip()], [trip({ zone: 'KL', pickupTime: '07:50-08:00', pax: { ad_fr: 9 }, subtotal: 0 })], [trip()]);
  assert.deepEqual(t, trip({ zone: 'KL', pickupTime: '07:50-08:00' }));
});
test('nothing changed on the form: what the sync brought meanwhile is kept', () => {
  const [t] = run([trip({ zone: 'KL', pickupTime: '07:50-08:00' })], [trip()], [trip()]);
  assert.equal(t.zone, 'KL'); assert.equal(t.pickupTime, '07:50-08:00');
});
test('an overnight return leg and a trip the form does not hold are left alone', () => {
  const leg = trip({ ovnLeg: true });
  assert.deepEqual(run([leg], [{ ...leg, zone: 'KL' }], [leg]), [leg]);
  assert.deepEqual(run([trip()], [trip({ opsTripId: 't2', zone: 'KL' })], [trip()]), [trip()]);
});
test('the save calls it right after putting B2C\'s trips back, and the page loads it before the save', () => {
  const src = read('bookingV2CommitBooking.js');
  assert.match(src, /newBk\.trips = JSON\.parse\(JSON\.stringify\(editing\.trips \|\| \[\]\)\);\n\s*bookingV2B2CTripPickup\(newBk\.trips, d\.trips,/);
  const html = fs.readFileSync(new URL('../../allotment_v2/allotment_v2.html', import.meta.url), 'utf8');
  const a = html.indexOf('js/booking/bookingV2B2CTripPickup.js'), b = html.indexOf('js/booking/bookingV2CommitBooking.js');
  assert.ok(a > 0 && a < b);
});
