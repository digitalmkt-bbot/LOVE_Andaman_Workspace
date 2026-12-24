// §svcDay (2026-12-24) · a service boat (the Visit Panwa dinghy) the server's day list names is left out of the fleet panel lists,
// so Daily Availability no longer offers it as "เรือว่าง เหมาลำได้" / "Private charter available".
//   node --test test/unit/ops-svc-day.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const SRC = fs.readFileSync('allotment_v2/js/ops/71-ops-boat-operation.js', 'utf8');
const D = '2026-12-25';
const tick = () => new Promise((r) => setImmediate(r));

function harness(day) {
  const O = {
    enabled: () => true, busy: () => false, activeView: () => 'daily', onWrite() {}, onChange() {}, today: () => D,
    shift: (d, n) => { const x = new Date(d + 'T00:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); },
    get: (path) => Promise.resolve(path === '/v1/fleet/boat-operation' ? { days: [day] } : { days: [] }),
  };
  const ctx = {
    console, Promise, Date, JSON, Math, Object, Array, String, Number, Error, RegExp, Set, Map,
    setTimeout: (f) => { setImmediate(f); return 1; }, clearTimeout() {}, laOps: O,
    BOATS: [{ id: 'irena', name: 'Irena', cap: 60 }, { id: 'dinghy', name: 'Dinghy Visit', cap: 4, serviceBoat: true }, { id: 'tadeo', name: 'Tadeo', cap: 36 }],
    ROUTES: [{ id: 'r1', name: 'Phi Phi' }], SB_BOOKINGS: [], _bop2: { pier: 'all' },
    boatIsService: (b) => !!(b && b.serviceBoat),
    bop2FleetStatus: () => ({ assigned: [], available: [{ boat: { id: 'legacy' } }], unavailable: [] }),
    bop2FreeByPier: () => ({ legacy: [] }),
  };
  ctx.window = ctx;
  vm.createContext(ctx);
  vm.runInContext(SRC, ctx);
  return ctx;
}

test('§svcDay · a service boat in the server\'s free / busy / off lists is not shown', async () => {
  const ctx = harness({
    date: D,
    assigned: [{ boat_id: 'irena', route_id: 'r1', pier: 'panwa', type: 'normal', seats: 10, capacity: 60 }, { boat_id: 'dinghy', route_id: 'r1', pier: 'panwa', type: 'normal' }],
    available: [{ boat_id: 'dinghy', pier: 'panwa' }, { boat_id: 'tadeo', pier: 'panwa' }],
    unavailable: [{ boat_id: 'dinghy', pier: 'panwa', reason: 'Fixing' }],
    free_by_pier: { panwa: [{ boat_id: 'dinghy' }, { boat_id: 'tadeo' }] },
  });
  ctx.laOps.boatOperation.ensure([D], 'none');
  await tick(); await tick(); await tick();
  const st = ctx.bop2FleetStatus(D);
  assert.deepEqual(Array.from(st.available.map((x) => x.boat.id)), ['tadeo'], 'the server\'s list is used, without the dinghy');
  assert.deepEqual(Array.from(st.assigned.map((x) => x.boat.id)), ['irena']);
  assert.equal(st.unavailable.length, 0);
  assert.deepEqual(Array.from(Object.keys(ctx.bop2FreeByPier(D))), ['panwa']);
  assert.deepEqual(Array.from(ctx.bop2FreeByPier(D).panwa.map((b) => b.id)), ['tadeo']);
});

test('§svcDay · a pier whose only free boat is a service boat has no free boat', async () => {
  const ctx = harness({ date: D, assigned: [], available: [{ boat_id: 'dinghy', pier: 'panwa' }], unavailable: [], free_by_pier: { panwa: [{ boat_id: 'dinghy' }] } });
  ctx.laOps.boatOperation.ensure([D], 'none');
  await tick(); await tick(); await tick();
  assert.equal(ctx.bop2FleetStatus(D).available.length, 0);
  assert.deepEqual(Array.from(Object.keys(ctx.bop2FreeByPier(D))), []);
});
