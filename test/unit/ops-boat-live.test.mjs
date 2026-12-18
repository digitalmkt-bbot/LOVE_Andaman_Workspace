import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

// §bopLive (2026-11-29): another desk's deployment change is read into Boat Operation's board (ops/20-ops-deployments.js).
const CORE = fs.readFileSync('allotment_v2/js/ops/00-ops-core.js', 'utf8');
const DEPLOY = fs.readFileSync('allotment_v2/js/ops/20-ops-deployments.js', 'utf8');
const D = '2099-03-02', D2 = '2099-03-03';
const plain = (x) => JSON.parse(JSON.stringify(x === undefined ? null : x));

function runtime({ view = 'operation' } = {}) {
  const requests = [], draws = [], toasts = [], timers = [];
  let server = [];
  const ctx = {
    console, Promise, Error, JSON, Object, Array, Set, Number, String, Math, Date, RegExp,
    LA_LEGACY_UNAVAILABLE: true, LA_ME: { username: 'me' },
    sessionStorage: { getItem: () => 'tok' },
    SB_BOOKINGS: [], TRIPS: {}, BOAT_CAP_OVR: {},
    BOATS: [{ id: 'A', name: 'Boat A', cap: 30 }, { id: 'B', name: 'Boat B', cap: 30 }],
    getBoat: (id) => ({ id, cap: 30 }),
    alert: () => {}, confirm: () => true, save: () => {},
    laSaveToast: (o) => toasts.push(o.title),
    renderOp: () => draws.push('renderOp'), renderBoatAssign: () => draws.push('renderBoatAssign'),
    document: { getElementById: () => null, querySelector: (sel) => (/nav-item/.test(sel) ? { dataset: { view } } : null), querySelectorAll: () => [], body: { appendChild() {} }, activeElement: null,
      createElement: () => ({ style: {}, classList: { add() {}, remove() {} }, appendChild() {}, setAttribute() {}, remove() {}, addEventListener() {} }) },
    setTimeout: (fn) => { timers.push(fn); return timers.length; }, clearTimeout: () => {},
  };
  ctx.window = ctx;
  ctx.laOpsFetch = async (path, opts) => {
    requests.push(opts.method + ' ' + path);
    if (opts.method !== 'GET' || !path.startsWith('/operations/deployments')) throw new Error('unexpected request ' + opts.method + ' ' + path);
    const q = Object.fromEntries(new URLSearchParams(path.split('?')[1] || ''));
    // the boot load asks for its own window around today: it gets the whole (far-future) test board
    const boot = q.from < '2099';
    const out = { deployments: server.filter((r) => boot || (r.service_date >= q.from && r.service_date <= q.to)) };
    return { status: 200, ok: true, text: async () => JSON.stringify(out) };
  };
  vm.createContext(ctx);
  vm.runInContext(`
    var _bopD = { log: [] }; var _bopDPaxMemo = { x: 1 };
    function bopDPending(){ return _bopD.log.length > 0; }
    function bopDDrop(){} function bopDReset(){ _bopD.log = []; } function bopDSave(){}
  `, ctx);
  vm.runInContext(CORE, ctx);
  vm.runInContext(DEPLOY, ctx);
  const O = ctx.laOps;
  const run = async () => { for (let n = 0; n < 6; n++) { const t = timers.splice(0); t.forEach((fn) => fn()); for (let i = 0; i < 30; i++) await new Promise((r) => setImmediate(r)); } };
  const row = (boat_id, route_id, service_date = D) => ({ boat_id, route_id, service_date, capacity: 30, trip_type: 'normal' });
  return { ctx, O, requests, draws, toasts, timers, run, row, setServer: (r) => { server = r; },
    change: (c) => O.changed({ kind: 'deployment', changed_by: 'other', ...c }) };
}
async function loaded(rt, list) { rt.setServer(list); await rt.O.deployments.load(); rt.requests.length = 0; rt.draws.length = 0; rt.timers.length = 0; }

test('another desk places a boat: the day is read and the open Boat Operation board shows it', async () => {
  const rt = runtime();
  await loaded(rt, [rt.row('A', 'r1')]);
  rt.setServer([rt.row('A', 'r1'), rt.row('B', 'r2')]);
  rt.change({ entity_id: D + ':B', action: 'created', route_days: [{ route_id: 'r2', service_date: D }] });
  await rt.run();
  assert.deepEqual(rt.requests, ['GET /operations/deployments?from=' + D + '&to=' + D], 'one read, of that day only');
  assert.equal(rt.ctx.TRIPS[D].B.route, 'r2');
  assert.deepEqual(plain(rt.O.dnd.seen([D])[D]).map((x) => x.boat_id).sort(), ['A', 'B'], 'the next save is checked against the new board');
  assert.deepEqual(rt.draws, ['renderOp']);
  assert.deepEqual(plain(rt.ctx._bopDPaxMemo), {}, 'the board\'s pax memo is dropped');
});

test('another desk moves one boat and removes another; changes of the same moment share one read', async () => {
  const rt = runtime({ view: 'boatassign' });
  await loaded(rt, [rt.row('A', 'r1'), rt.row('B', 'r2'), rt.row('A', 'r1', D2)]);
  rt.setServer([rt.row('A', 'r3')]);
  rt.change({ entity_id: D + ':A', action: 'updated' });
  rt.change({ entity_id: D + ':B', action: 'deleted' });
  rt.change({ entity_id: D2 + ':A', action: 'deleted', route_days: [{ route_id: 'r1', service_date: D2 }] });
  await rt.run();
  assert.equal(rt.requests.length, 1);
  assert.equal(rt.requests[0], 'GET /operations/deployments?from=' + D + '&to=' + D2);
  assert.deepEqual(plain(rt.ctx.TRIPS), { [D]: { A: { route: 'r3', type: 'normal', booked: 0 } } });
  assert.deepEqual(rt.draws, ['renderBoatAssign']);
});

test('my own change, another kind, and a screen that shows no boats: nothing is read or drawn twice', async () => {
  const rt = runtime({ view: 'piercheckin' });
  await loaded(rt, [rt.row('A', 'r1')]);
  rt.O.changed({ kind: 'deployment', changed_by: 'me', entity_id: D + ':A' });
  rt.O.changed({ kind: 'booking', changed_by: 'other', entity_id: 'bk1' });
  await rt.run();
  assert.deepEqual(rt.requests, []);
  rt.setServer([rt.row('A', 'r2')]);
  rt.change({ entity_id: D + ':A', action: 'updated' });
  await rt.run();
  assert.equal(rt.ctx.TRIPS[D].A.route, 'r2', 'the data is fresh for when the board is opened');
  assert.deepEqual(rt.draws, [], 'but no boat screen is drawn while another screen is open');
});

test('an unsaved drag draft is left alone: a note, and the read happens once the draft is gone', async () => {
  const rt = runtime();
  await loaded(rt, [rt.row('A', 'r1')]);
  rt.ctx._bopD.log.push('A → r2');
  rt.setServer([rt.row('A', 'r1'), rt.row('B', 'r2')]);
  rt.change({ entity_id: D + ':B', action: 'created' });
  rt.change({ entity_id: D + ':B', action: 'updated' });
  await rt.run();
  assert.deepEqual(rt.requests, [], 'no read under the draft');
  assert.equal(rt.ctx.TRIPS[D].B, undefined);
  assert.deepEqual(rt.toasts, ['มีคนแก้การจัดเรือ'], 'said once');
  rt.ctx.bopDReset();
  await rt.run();
  assert.equal(rt.requests.length, 1);
  assert.equal(rt.ctx.TRIPS[D].B.route, 'r2');
  assert.deepEqual(rt.draws, ['renderOp']);
});

test('§chBoatOff3: a charter booking\'s change reads its days again, so its boat loses (or gets) the charter mark without a reload', async () => {
  // Tadeo (LOV-7492784, 23 Dec 2026) kept its ⚓ on Boat Operation after its charter boat was taken off By trip.
  const rt = runtime();
  await loaded(rt, [{ ...rt.row('A', 'r1'), charter_booking_id: 'bk-ch' }]);
  assert.equal(rt.ctx.TRIPS[D].A.type, 'charter');
  rt.ctx.SB_BOOKINGS.push({ id: 'b2c_X', opsId: 'bk-ch', trips: [{ date: D, routeId: 'r1', bookingMode: 'charter', charterBoatId: null }] },
    { id: 'seat1', opsId: 'bk-seat', trips: [{ date: D, routeId: 'r1', bookingMode: 'seat' }] });
  rt.O.changed({ kind: 'booking', changed_by: 'other', entity_id: 'bk-seat', route_days: [{ route_id: 'r1', service_date: D }] });
  await rt.run();
  assert.deepEqual(rt.requests, [], 'a seat booking\'s change reads nothing');
  rt.setServer([rt.row('A', 'r1')]);
  rt.O.changed({ kind: 'booking', changed_by: 'me', entity_id: 'bk-ch', route_days: [{ route_id: 'r1', service_date: D }] });
  await rt.run();
  assert.deepEqual(rt.requests, ['GET /operations/deployments?from=' + D + '&to=' + D]);
  assert.equal(rt.ctx.TRIPS[D].A.type, 'normal');
  assert.equal(rt.ctx.TRIPS[D].A.charterBookingId, undefined);
  assert.deepEqual(rt.draws, ['renderOp']);
});
