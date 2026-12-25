import test from 'node:test';
import assert from 'node:assert/strict';
import { runtime, plain } from './fe-harness.mjs';

// §lavoyaPage (2026-12-25): the server's marine day holds the Lavoya (pier Rawai) routes too, so the Programmes and Notice
// figures of the Booking page and of the Lavoya page were both pages' together. Each page gets its own part of the answer.
const ANSWER = {
  date: '2026-12-26', land: false,
  day: { bookings: 12, pax: { ad: 30, chd: 0, inf: 0, foc: 0, total: 30 }, pending_approval: { bookings: 0, pax: 0 } },
  routes: [
    { route_id: 'lv3', pax: { total: 6 }, unassigned: { boat: { bookings: 1, pax: 2 }, van: { bookings: 2, pax: 6 } }, cancelled_trip: { bookings: 0, pax: { total: 0 }, pending: 0 } },
    { route_id: 'pp', pax: { total: 24 }, unassigned: { boat: { bookings: 3, pax: 9 }, van: { bookings: 4, pax: 10 } }, cancelled_trip: { bookings: 0, pax: { total: 0 }, pending: 0 } },
    { route_id: 'rn1', pax: { total: 0 }, unassigned: { boat: { bookings: 0, pax: 0 }, van: { bookings: 1, pax: 1 } }, cancelled_trip: { bookings: 0, pax: { total: 0 }, pending: 0 } },
  ],
  warnings: { boat: { bookings: 4, pax: 11, by_route: [] }, van: { bookings: 7, pax: 17, by_route: [] }, reconfirm: { bookings: 12, pax: 30, by_route: [] } },
  ovn_holds: [],
  cancelled_trip: { bookings: 0, pax: 0, pending: 0, by_route: [] },
};
const PIER = { lv3: 'rawai', pp: 'panwa', rn1: 'ranong' };

async function load() {
  const r = runtime({
    files: ['72-ops-by-trip.js'],
    handlers: { 'GET /operations/by-trip': { body: ANSWER } },
    globals: { laMyPier: () => '', laRouteIdOk: () => true, getRoute: (id) => ({ id, pier: PIER[id] }) },
  });
  r.ctx.laOpsByTripFor('2026-12-26', false);
  await r.settle();
  return { ctx: r.ctx, srv: r.ctx.laOpsByTripFor('2026-12-26', false) };
}

test('Lavoya page: the answer cut to the Rawai routes', async () => {
  const { ctx, srv } = await load();
  const a = plain(ctx.laOpsByTripPage(srv, 'rawai'));
  assert.deepEqual(a.routes.map((x) => x.route_id), ['lv3']);
  assert.equal(a.warnings.boat.bookings, 1);
  assert.equal(a.warnings.van.pax, 6);
  assert.ok(a.__pier, 'marked as cut: the day header is the page\'s own rows');
});

test('Booking page: the answer without the Rawai routes, and still cut to a pier after', async () => {
  const { ctx, srv } = await load();
  const pg = ctx.laOpsByTripPage(srv, 'norawai');
  const a = plain(pg);
  assert.deepEqual(a.routes.map((x) => x.route_id), ['pp', 'rn1']);
  assert.equal(a.warnings.boat.bookings, 3);
  assert.equal(a.warnings.van.bookings, 5);
  const rn = plain(ctx.laOpsByTripCut(pg, 'ranong'));
  assert.deepEqual(rn.routes.map((x) => x.route_id), ['rn1']);
  assert.equal(rn.warnings.van.bookings, 1);
  assert.equal(ctx.laOpsByTripPage(srv, 'norawai'), pg, 'same object back for the same answer');
});
