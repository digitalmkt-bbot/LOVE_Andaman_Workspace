import test from 'node:test';
import assert from 'node:assert/strict';
import { runtime, plain } from './fe-harness.mjs';

// §pierNotice (2026-12-02): a login tied to one pier (Ranong) saw every pier in By trip's Notice, Van / Re-confirm counters
// and day header, because GET /operations/by-trip answers for the whole day. The browser cuts the answer to its own routes.
const ANSWER = {
  date: '2026-12-05', land: false,
  day: { bookings: 101, pax: { ad: 200, chd: 50, inf: 10, foc: 10, total: 270 }, pending_approval: { bookings: 1, pax: 2 } },
  routes: [
    { route_id: 'rn1', pax: { total: 32 }, unassigned: { boat: { bookings: 0, pax: 0 }, van: { bookings: 2, pax: 5 } }, cancelled_trip: { bookings: 0, pax: { total: 0 }, pending: 0 } },
    { route_id: 'sim', pax: { total: 150 }, unassigned: { boat: { bookings: 3, pax: 9 }, van: { bookings: 40, pax: 99 } }, cancelled_trip: { bookings: 1, pax: { total: 4 }, pending: 1 } },
  ],
  warnings: {
    boat: { bookings: 3, pax: 9, by_route: [{ route_id: 'sim', pax: 9 }] },
    van: { bookings: 42, pax: 104, by_route: [{ route_id: 'sim', pax: 99 }, { route_id: 'rn1', pax: 5 }] },
    reconfirm: { bookings: 101, pax: 270, by_route: [{ route_id: 'sim', pax: 150 }, { route_id: 'rn1', pax: 32 }] },
  },
  ovn_holds: [{ route_id: 'sim', booking_id: 'x' }],
  cancelled_trip: { bookings: 1, pax: 4, pending: 1, by_route: [{ route_id: 'sim', pax: 4 }] },
};

async function answer(myPier) {
  const r = runtime({
    files: ['72-ops-by-trip.js'],
    handlers: { 'GET /operations/by-trip': { body: ANSWER } },
    globals: {
      laMyPier: () => myPier,
      laRouteIdOk: (rid) => !myPier || rid === 'rn1',
    },
  });
  r.ctx.laOpsByTripFor('2026-12-05', false);
  await r.settle();
  return r.ctx.laOpsByTripFor('2026-12-05', false);
}

test('By trip: a pier login gets the answer cut to its own routes', async () => {
  const a = plain(await answer('ranong'));
  assert.equal(a.__pier, 'ranong');
  assert.deepEqual(a.routes.map((x) => x.route_id), ['rn1']);
  assert.deepEqual(a.warnings.boat, { bookings: 0, pax: 0, by_route: [] });
  assert.deepEqual(a.warnings.van, { bookings: 2, pax: 5, by_route: [{ route_id: 'rn1', pax: 5 }] });
  assert.equal(a.warnings.reconfirm, undefined, 'whole-day only: the page keeps its own pier-filtered count');
  assert.deepEqual(a.ovn_holds, []);
  assert.deepEqual(a.cancelled_trip, { bookings: 0, pax: 0, pending: 0, by_route: [] });
});

test('By trip: a login with no pier gets the server answer as it is', async () => {
  const a = plain(await answer(''));
  assert.equal(a.__pier, undefined);
  assert.equal(a.routes.length, 2);
  assert.equal(a.warnings.van.bookings, 42);
  assert.equal(a.warnings.reconfirm.bookings, 101);
});
