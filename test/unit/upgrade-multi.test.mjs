/* §upgMulti · several ticked bookings upgraded from one dialog: one /upgrade call each, in order; a refused one stays */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const D = '2026-12-24';
const src = (n) => fs.readFileSync('allotment_v2/js/booking/' + n + '.js', 'utf8');
const bk = (id, ad, trip = {}, more = {}) => ({ id, opsId: 'lg_' + id, status: 'confirmed', leadPax: id.toUpperCase(),
  trips: [{ routeId: 'sp', date: D, opsTripId: 't_' + id, pax: { ad }, ...trip }], ops: { boatId: 'zeus' }, ...more });

function runtime({ bks, refuse = [], free = 20 }) {
  const calls = [], alerts = [];
  const el = () => ({ style: {}, setAttribute() {}, appendChild() {}, remove() {}, textContent: '' });
  const ctx = {
    console, Promise, Object, Array, Number, String, Math, Date, parseFloat,
    SB_BOOKINGS: bks, _bkUpg: null, _bkV2: {}, _bkV2BoatSel: Object.fromEntries(bks.map((b) => [b.id, true])),
    document: { createElement: el, getElementById: () => null, body: { appendChild() {} } },
    alert: (m) => alerts.push(m), laT: (x) => x, laBy: () => 'Tester',
    bookingV2PaxAllTot: (p) => p.ad || 0, bookingV2UpgTargets: () => [], getAllotment: () => ({ hasAllotment: true, seatsAvailable: free }),
    bkUpgActive: (t) => !!(t.upg && t.routeId === t.upg.toRouteId),
    bkUpgTripOn: (b, d, r) => b.trips.find((t) => t.date === d && (!r || t.routeId === r) && t.bookingMode !== 'charter') || null,
    bkOpsFor: (b) => b.ops, bkUpgRouteName: (r) => r, bkUpgPierOf: () => 'tublamu', bkUpgBoatNm: (x) => x,
    baBoatsForRoute: () => [{ boatId: 'cat1', boat: {} }], boatCapFor: () => 60, baAssignedPax: () => 0,
    _bkUpgRoomBoats: () => [{ boatId: 'cat1' }],
    bookingV2UpgModal() { ctx.opened = true; }, bookingV2UpgModalClose() { ctx._bkUpg = null; }, bookingV2RenderKeep() {}, renderBoatAssign() {},
    laOps: { enabled: () => true, toast() {} },
    laOpsBookingAction: async (id, kind, body, apply) => {
      calls.push([id, kind, JSON.parse(JSON.stringify(body))]);
      await null;
      if (refuse.includes(id)) return null;
      apply(); return { id };
    },
  };
  ctx.window = ctx; vm.createContext(ctx);
  ['bookingV2UpgMulti', 'bookingV2UpgApply'].forEach((n) => vm.runInContext(src(n), ctx));
  return { ctx, calls, alerts };
}
const answer = (ctx, o) => Object.assign(ctx._bkUpg, { to: 'cat', kind: 'fill', reason: 'full boat' }, o);

test('every ticked booking moves, one call each, and is unticked', async () => {
  const { ctx, calls, alerts } = runtime({ bks: [bk('a', 6), bk('b', 2), bk('c', 3)] });
  ctx.bookingV2BoatUpgradeSelected(D, 'sp');
  assert.equal(ctx.bkUpgPax(ctx._bkUpg), 11);
  answer(ctx, { chargeOn: true, charge: '500' });
  const r = await ctx.bookingV2UpgApply(true);
  assert.equal(r.done, 3);
  assert.deepEqual(calls.map((c) => c[0]), ['a', 'b', 'c']);
  assert.deepEqual(calls[1][2], { trip_id: 't_b', to_route_id: 'cat', reason: 'full boat', charge: 500 });
  assert.deepEqual(Object.keys(ctx._bkV2BoatSel), []);
  assert.ok(ctx.SB_BOOKINGS.every((b) => b.trips[0].routeId === 'cat' && b.ops.boatId === null));
  assert.deepEqual(alerts, []);
});

test('a promise sends the promised boat for every booking', async () => {
  const { ctx, calls } = runtime({ bks: [bk('a', 6), bk('b', 2)] });
  ctx.bookingV2BoatUpgradeSelected(D, 'sp'); answer(ctx, { kind: 'promise', boat: 'cat1' });
  await ctx.bookingV2UpgApply(true);
  assert.ok(calls.length === 2 && calls.every((c) => c[2].kind === 'promise' && c[2].boat_id === 'cat1'));
});

test('a refused booking stays where it was and stays ticked; the rest still move', async () => {
  const { ctx, calls, alerts } = runtime({ bks: [bk('a', 6), bk('b', 2), bk('c', 3)], refuse: ['b'] });
  ctx.bookingV2BoatUpgradeSelected(D, 'sp'); answer(ctx);
  const r = await ctx.bookingV2UpgApply(true);
  assert.equal(calls.length, 3); assert.equal(r.done, 2);
  assert.deepEqual(Object.keys(ctx._bkV2BoatSel), ['b']);
  assert.equal(ctx.SB_BOOKINGS[1].trips[0].routeId, 'sp'); assert.equal(ctx.SB_BOOKINGS[1].ops.boatId, 'zeus');
  assert.match(alerts[0], /Upgraded 2 of 3[\s\S]*B/);
});

test('not enough seats for all of them: nothing is sent', async () => {
  const { ctx, calls, alerts } = runtime({ bks: [bk('a', 6), bk('b', 5)], free: 10 });
  ctx.bookingV2BoatUpgradeSelected(D, 'sp'); answer(ctx);
  await ctx.bookingV2UpgApply(true);
  assert.equal(calls.length, 0); assert.match(alerts[0], /Needs 11, free 10/);
});

test('rows that cannot be upgraded are listed and skipped; ticks of another programme are ignored', () => {
  const { ctx } = runtime({ bks: [bk('a', 6), bk('lock', 2, { lockUse: 2 }), bk('ovn', 2, { ovn: true }), bk('ch', 2, { bookingMode: 'charter' }),
    bk('up', 2, { upg: { toRouteId: 'sp' } }), bk('other', 2, { routeId: 'x' }), bk('gone', 2, {}, { status: 'cancelled' })] });
  ctx.bookingV2BoatUpgradeSelected(D, 'sp');
  assert.deepEqual([...ctx._bkUpg.ids], ['a']);
  assert.deepEqual([...ctx._bkUpg.skip.map((x) => x.id)], ['lock', 'ovn', 'ch', 'up']);
});
