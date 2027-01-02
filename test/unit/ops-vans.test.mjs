import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const PICKUP = fs.readFileSync('allotment_v2/js/ops/00-ops-pickup.js', 'utf8');   // the one pickup reader the core exposes (§pickupOneParser)
const CORE = fs.readFileSync('allotment_v2/js/ops/00-ops-core.js', 'utf8');
const SOURCE = fs.readFileSync('allotment_v2/js/ops/34-ops-vans.js', 'utf8');
const D = '2026-10-02';
const R = 'r1';
const plain = (x) => JSON.parse(JSON.stringify(x === undefined ? null : x));

const LEGACY = [
  'bookingV2VanGroupSetVan', 'bookingV2AssignVan', 'bookingV2VanGroupSetTime', 'bookingV2VanGroupDisband',
  'bookingV2VanGroupSelected', 'bookingV2VanGroupSave', 'bookingV2VanGroupClearSeq', 'bookingV2VanGroupSetReturn',
  'bookingV2AssignVanReturn', 'bookingV2AssignVanReturnSplit', 'bookingV2SetReturnSameVan', 'bookingV2VanSplit',
  'bookingV2VanUnsplit', 'bookingV2VanClearRoute', 'bookingV2VanAutoAssign', 'bookingV2VanGroupHeal',
];

// one booking, one trip on D/r1 in zone PK, with a server trip id
const trip = (n, zone = 'PK', extra = {}) => ({ date: D, routeId: R, zone, opsTripId: 'trip_' + n, pax: { ad_fr: 2 }, ...extra });
function bookings() {
  return [
    { id: 'b1', opsId: 'lg_1', status: 'confirmed', pickupZone: 'PK', trips: [trip(1)], ops: {} },
    { id: 'b2', opsId: 'lg_2', status: 'confirmed', pickupZone: 'PK', trips: [trip(2)], ops: {} },
    { id: 'b3', opsId: 'lg_3', status: 'confirmed', pickupZone: 'PK', trips: [trip(3)], ops: { vanGroup: 5, vanSeq: 1, vanId: 'veh01' } },
    { id: 'b4', opsId: 'lg_4', status: 'confirmed', pickupZone: 'PK', trips: [trip(4)], ops: { vanGroup: 2, vanSeq: 1, vanId: 'veh01', pickupTimeFinal: '07:00' } },
    { id: 'b5', opsId: 'lg_5', status: 'confirmed', pickupZone: 'PK', trips: [trip(5)], ops: {} },
    { id: 'b6', opsId: 'lg_6', status: 'confirmed', pickupZone: 'NoTransfer', pickupSelf: true, trips: [trip(6, 'NoTransfer')], ops: {} },
    { id: 'b7', status: 'confirmed', pickupZone: 'PK', trips: [trip(7)], ops: {} }, // no opsId yet
    { id: 'b8', opsId: 'lg_8', status: 'cancelled', pickupZone: 'PK', trips: [trip(8)], ops: { vanGroup: 3, vanId: 'veh07' } },
    { id: 'b9', opsId: 'lg_9', status: 'confirmed', pickupZone: 'PK', trips: [trip(9, 'PK', { date: '2026-10-03' })], ops: {} },
  ];
}

const group = (over = {}) => ({
  id: 'vgrp_3', service_date: D, route_id: R, zone: 'PK', number: 3, van_id: 'veh07', return_van_id: null,
  pickup_time: '06:40', pax: 2, members: [
    { trip_id: 'trip_1', booking_id: 'lg_1', idx: 0, sequence: 1, return_van_id: null, pickup_time: '06:40' },
    { trip_id: 'trip_2', booking_id: 'lg_2', idx: 0, sequence: 2, return_van_id: 'veh09', pickup_time: '06:40' },
  ], ...over,
});

function runtime({ enabled = true, handlers = {}, bks = bookings(), sel = {} } = {}) {
  const requests = [];
  const toasts = [];
  const legacyCalls = [];
  const alerts = [];
  const renders = { n: 0 };
  const ctx = {
    console, Promise, Error, JSON, Object, Array, Set, Number, String, Math,
    LA_LEGACY_UNAVAILABLE: enabled,
    sessionStorage: { getItem: () => (enabled ? 'tok' : null) },
    SB_BOOKINGS: bks,
    _bkV2VanSel: sel,
    alert: (m) => alerts.push(m),
    laSaveToast: (o) => toasts.push(plain(o)),
    acctPersistBookings: () => { throw new Error('legacy persist in ops mode'); },
    bookingV2RenderKeep: () => { renders.n++; },
  };
  ctx.window = ctx;
  ctx.laOpsFetch = async (path, opts) => {
    const body = opts.body === undefined ? undefined : JSON.parse(opts.body);
    requests.push({ method: opts.method, path, body });
    const key = opts.method + ' ' + path.split('?')[0];
    const h = handlers[key];
    if (h === undefined) throw new Error('unexpected request ' + key);
    const r = typeof h === 'function' ? await h(body, path) : h;
    const status = r && r.status ? r.status : 200;
    const out = r && 'body' in r ? r.body : null;
    return { status, ok: status >= 200 && status < 300, text: async () => (out == null ? '' : JSON.stringify(out)) };
  };
  // legacy functions, captured by the adapter before it wraps them
  LEGACY.forEach((n) => { ctx[n] = (...args) => { legacyCalls.push([n, args]); return 'legacy:' + n; }; });
  // legacy helpers the adapter reads (same semantics as 08-app.js)
  const isFirst = (b, date) => { const ds = [...new Set((b.trips || []).map((t) => t.date))].sort(); return !date || ds.length <= 1 || date === ds[0]; };
  ctx.bkOpsRead = (b, date) => { if (!b) return {}; if (isFirst(b, date)) return b.ops || {}; const t = (b.trips || []).find((x) => x.date === date); return (t && t.ops) || {}; };
  ctx.bkOpsFor = (b, date) => { if (!b) return {}; if (isFirst(b, date)) return (b.ops = b.ops || {}); const t = (b.trips || []).find((x) => x.date === date); if (!t) return (b.ops = b.ops || {}); return (t.ops = t.ops || {}); };
  ctx.bkOpsDate = (b, date) => date || ((b.trips || [])[0] || {}).date || '';
  ctx.bookingV2EffZone = (b, t) => (t && t.zone) || (b && b.pickupZone) || '';
  vm.createContext(ctx);
  vm.runInContext(PICKUP, ctx);
  vm.runInContext(CORE, ctx);
  vm.runInContext(SOURCE, ctx);
  const flush = () => new Promise((r) => setTimeout(r, 0));
  return { ctx, requests, toasts, legacyCalls, alerts, renders, flush, bks, sel, O: ctx.laOps };
}

const byId = (bks, id) => bks.find((b) => b.id === id);
const flat = (rt) => (rt.O.vans ? rt.O.vans : {});

// ── loader ──────────────────────────────────────────────────────────────────

test('loader maps group members onto bookings by opsId and clears what the server does not list', async () => {
  const rt = runtime({ handlers: { ['GET ' + '/operations/van-groups']: { body: { service_date: D, route_id: R, groups: [group()] } } } });
  await rt.O.vans.load(D, R);
  assert.deepEqual(plain(rt.requests), [{ method: 'GET', path: '/operations/van-groups?service_date=2026-10-02&route_id=r1' }]);
  const b1 = byId(rt.bks, 'b1').ops;
  assert.deepEqual(plain({ vanGroup: b1.vanGroup, vanId: b1.vanId, vanSeq: b1.vanSeq, pickupTimeFinal: b1.pickupTimeFinal, vanReturnId: b1.vanReturnId }),
    { vanGroup: 3, vanId: 'veh07', vanSeq: 1, pickupTimeFinal: '06:40', vanReturnId: null });
  const b2 = byId(rt.bks, 'b2').ops;
  assert.equal(b2.vanSeq, 2);
  assert.equal(b2.vanReturnId, 'veh09');
  // not listed on the server: cleared
  const b3 = byId(rt.bks, 'b3').ops;
  assert.deepEqual(plain({ vanGroup: b3.vanGroup, vanId: b3.vanId }), { vanGroup: 0, vanId: null });
  const b4 = byId(rt.bks, 'b4').ops;
  assert.deepEqual(plain({ vanGroup: b4.vanGroup, vanId: b4.vanId, pickupTimeFinal: b4.pickupTimeFinal }), { vanGroup: 0, vanId: null, pickupTimeFinal: '07:00' });   // §vanPickFinal: the final pickup is the booking's, it outlives the group (server disband keeps it)
  // other date untouched
  assert.equal(byId(rt.bks, 'b9').ops.vanGroup, undefined);
  // cancelled booking keeps nothing it was given (not listed)
  assert.equal(byId(rt.bks, 'b8').ops.vanGroup, 0);
});

test('loader does not write when the server fails, and keeps local van fields', async () => {
  const rt = runtime({ handlers: { 'GET /operations/van-groups': { status: 500, body: { message: 'boom' } } } });
  const r = await rt.O.vans.load(D, R);
  assert.equal(r, null);
  assert.equal(byId(rt.bks, 'b3').ops.vanId, 'veh01');
  assert.equal(byId(rt.bks, 'b4').ops.vanGroup, 2);
});

test('loader makes no request in legacy mode', async () => {
  const rt = runtime({ enabled: false });
  const r = await rt.O.vans.load(D, R);
  assert.equal(r, null);
  assert.equal(rt.requests.length, 0);
});

// ── assign ──────────────────────────────────────────────────────────────────

test('assign a van to a group the server has: PATCH van_id, local follows the answer', async () => {
  const rt = runtime({ handlers: {
    'GET /operations/van-groups': { body: { groups: [group()] } },
    'PATCH /operations/van-groups/vgrp_3': (body) => ({ body: group({ van_id: body.van_id }) }),
  } });
  await rt.O.vans.load(D, R);
  rt.requests.length = 0;
  rt.ctx.bookingV2VanGroupSetVan(D, R, 'PK', 3, 'veh10');
  await rt.flush(); await rt.flush();
  assert.deepEqual(plain(rt.requests), [{ method: 'PATCH', path: '/operations/van-groups/vgrp_3', body: { van_id: 'veh10' } }]);
  assert.equal(byId(rt.bks, 'b1').ops.vanId, 'veh10');
  assert.equal(rt.renders.n, 1);
});

test('assign a van to a group the server has not got: POST with zone, members and van_id', async () => {
  const rt = runtime({ handlers: {
    'POST /operations/van-groups': (body) => ({ status: 201, body: group({ id: 'vgrp_9', number: 4, van_id: body.van_id, members: [
      { trip_id: 'trip_3', booking_id: 'lg_3', idx: 0, sequence: 1, return_van_id: null } ] }) }),
  } });
  // local group 5 with booking b3, no server group yet
  rt.ctx.bookingV2VanGroupSetVan(D, R, 'PK', 5, 'veh10');
  await rt.flush(); await rt.flush();
  assert.deepEqual(plain(rt.requests), [{ method: 'POST', path: '/operations/van-groups', body: {
    service_date: D, route_id: R, zone: 'PK', members: [{ trip_id: 'trip_3', idx: 0 }], van_id: 'veh10' } }]);
  assert.equal(byId(rt.bks, 'b3').ops.vanGroup, 4);
  assert.equal(byId(rt.bks, 'b3').ops.vanId, 'veh10');
  assert.equal(rt.O.vans.serverIdOf(D, R, 4), 'vgrp_9');
});

test('assign a van to one booking with no group: POST a group of its own', async () => {
  const rt = runtime({ handlers: {
    'POST /operations/van-groups': (body) => ({ status: 201, body: group({ id: 'vgrp_7', number: 6, van_id: body.van_id, members: [
      { trip_id: 'trip_5', booking_id: 'lg_5', idx: 0, sequence: 1, return_van_id: null } ] }) }),
  } });
  rt.ctx.bookingV2AssignVan('b5', 'veh02', D);
  await rt.flush(); await rt.flush();
  assert.deepEqual(plain(rt.requests), [{ method: 'POST', path: '/operations/van-groups', body: {
    service_date: D, route_id: R, zone: 'PK', members: [{ trip_id: 'trip_5', idx: 0 }], van_id: 'veh02' } }]);
  assert.equal(byId(rt.bks, 'b5').ops.vanId, 'veh02');
});

test('assign shows a 409 van_over_capacity, sends nothing else, and changes nothing locally', async () => {
  const rt = runtime({ handlers: {
    'GET /operations/van-groups': { body: { groups: [group()] } },
    'PATCH /operations/van-groups/vgrp_3': { status: 409, body: { code: 'van_over_capacity', message: 'van holds 1 seat' } },
  } });
  await rt.O.vans.load(D, R);
  rt.requests.length = 0;
  rt.toasts.length = 0;
  rt.ctx.bookingV2VanGroupSetVan(D, R, 'PK', 3, 'veh01');
  await rt.flush(); await rt.flush();
  assert.equal(rt.requests.length, 1);
  assert.equal(byId(rt.bks, 'b1').ops.vanId, 'veh07');
  const err = rt.toasts.find((t) => t.kind === 'error');
  assert.ok(err, 'error toast shown');
  assert.match(err.title, /van_over_capacity/);
  assert.equal(rt.renders.n, 0);
});

test('a 409 van_not_in_pool on a new group also changes nothing', async () => {
  const rt = runtime({ handlers: {
    'POST /operations/van-groups': { status: 409, body: { code: 'van_not_in_pool', message: 'not in pool' } },
  } });
  rt.ctx.bookingV2VanGroupSetVan(D, R, 'PK', 5, 'veh99');
  await rt.flush(); await rt.flush();
  assert.equal(byId(rt.bks, 'b3').ops.vanGroup, 5);
  assert.equal(byId(rt.bks, 'b3').ops.vanId, 'veh01');
  assert.match(rt.toasts.find((t) => t.kind === 'error').title, /van_not_in_pool/);
});

test('no local change before the server answers', async () => {
  let release;
  const gate = new Promise((r) => { release = r; });
  const rt = runtime({ handlers: {
    'GET /operations/van-groups': { body: { groups: [group()] } },
    'PATCH /operations/van-groups/vgrp_3': async (body) => { await gate; return { body: group({ van_id: body.van_id }) }; },
  } });
  await rt.O.vans.load(D, R);
  rt.ctx.bookingV2VanGroupSetVan(D, R, 'PK', 3, 'veh10');
  await rt.flush(); await rt.flush();
  assert.equal(byId(rt.bks, 'b1').ops.vanId, 'veh07', 'still the old van while the request is out');
  release();
  await rt.flush(); await rt.flush(); await rt.flush();
  assert.equal(byId(rt.bks, 'b1').ops.vanId, 'veh10');
});

test('warnings on an answer are an info toast, not an error, and the change lands', async () => {
  const rt = runtime({ handlers: {
    'GET /operations/van-groups': { body: { groups: [group()] } },
    'PATCH /operations/van-groups/vgrp_3': (body) => ({ body: { ...group({ van_id: body.van_id }), warnings: [{ code: 'van_in_other_group', message: 'veh10 is in group 2 at 07:00' }] } }),
  } });
  await rt.O.vans.load(D, R);
  rt.toasts.length = 0;
  rt.ctx.bookingV2VanGroupSetVan(D, R, 'PK', 3, 'veh10');
  await rt.flush(); await rt.flush();
  assert.equal(byId(rt.bks, 'b1').ops.vanId, 'veh10');
  assert.equal(rt.toasts.filter((t) => t.kind === 'error').length, 0);
  assert.equal(rt.toasts.filter((t) => t.kind === 'neutral').length, 1);
});

test('NoTransfer and self-arrive bookings are refused with no request', async () => {
  const bks = bookings();
  byId(bks, 'b5').pickupZone = 'NoTransfer';
  byId(bks, 'b5').trips[0].zone = 'NoTransfer';
  const rt = runtime({ bks });
  rt.ctx.bookingV2AssignVan('b5', 'veh02', D);
  rt.ctx.bookingV2AssignVan('b6', 'veh02', D);
  await rt.flush();
  assert.equal(rt.requests.length, 0);
  assert.equal(byId(rt.bks, 'b5').ops.vanId, undefined);
  assert.equal(rt.toasts.filter((t) => t.kind === 'error').length, 2);
});

test('a booking without an opsId is refused with no request', async () => {
  const rt = runtime();
  rt.ctx.bookingV2AssignVan('b7', 'veh02', D);
  await rt.flush();
  assert.equal(rt.requests.length, 0);
  assert.equal(rt.toasts.length, 1);
});

// ── pickup time, disband, create from ticked rows ───────────────────────────

test('pickup time: PATCH pickup_time, local follows the answer', async () => {
  const rt = runtime({ handlers: {
    'GET /operations/van-groups': { body: { groups: [group()] } },
    // the server writes the group's time as every member's final pickup, and lists it on each member
    'PATCH /operations/van-groups/vgrp_3': (body) => ({ body: group({ pickup_time: body.pickup_time, members: group().members.map((m) => ({ ...m, pickup_time: body.pickup_time })) }) }),
  } });
  await rt.O.vans.load(D, R);
  rt.requests.length = 0;
  rt.ctx.bookingV2VanGroupSetTime(D, R, 'PK', 3, ' 07:15 ');
  await rt.flush(); await rt.flush();
  assert.deepEqual(plain(rt.requests), [{ method: 'PATCH', path: '/operations/van-groups/vgrp_3', body: { pickup_time: '07:15', pickup_time_end: null, pickup_at_pier: false } }]);
  assert.equal(byId(rt.bks, 'b2').ops.pickupTimeFinal, '07:15');
});

test('§vanPickFinal: a group with no time keeps each member\'s own final pickup (not wiped to the area window)', async () => {
  const g = group({ pickup_time: null, members: [
    { trip_id: 'trip_1', booking_id: 'lg_1', idx: 0, sequence: 1, return_van_id: null, pickup_time: '05:00' },
    { trip_id: 'trip_2', booking_id: 'lg_2', idx: 0, sequence: 2, return_van_id: null, pickup_time: null },
  ] });
  const bks = bookings();
  byId(bks, 'b1').ops = { pickupTimeFinal: '05:00-05:10' };
  byId(bks, 'b2').ops = { pickupTimeFinal: '06:00' };
  const rt = runtime({ bks, handlers: { 'GET /operations/van-groups': { body: { groups: [g] } } } });
  await rt.O.vans.load(D, R);
  assert.equal(byId(rt.bks, 'b1').ops.pickupTimeFinal, '05:00-05:10');
  assert.equal(byId(rt.bks, 'b2').ops.pickupTimeFinal, '06:00');
  byId(rt.bks, 'b1').ops.pickupTimeFinal = '';
  await rt.O.vans.load(D, R);
  assert.equal(byId(rt.bks, 'b1').ops.pickupTimeFinal, '', 'no final on the booking: the trip window shows, as legacy');
});

test('disband: DELETE, then the members lose the group and their van, keep their pickup time', async () => {
  const rt = runtime({ handlers: {
    'GET /operations/van-groups': { body: { groups: [group()] } },
    'DELETE /operations/van-groups/vgrp_3': { status: 204 },
  } });
  await rt.O.vans.load(D, R);
  rt.requests.length = 0;
  rt.ctx.bookingV2VanGroupDisband(D, R, 'PK', 3);
  await rt.flush(); await rt.flush();
  assert.deepEqual(plain(rt.requests), [{ method: 'DELETE', path: '/operations/van-groups/vgrp_3' }]);
  const o = byId(rt.bks, 'b1').ops;
  assert.deepEqual(plain({ vanGroup: o.vanGroup, vanId: o.vanId, vanReturnId: o.vanReturnId, pickupTimeFinal: o.pickupTimeFinal }),
    { vanGroup: 0, vanId: null, vanReturnId: null, pickupTimeFinal: '06:40' });
  assert.equal(rt.O.vans.serverIdOf(D, R, 3), null);
});

test('disband with the answer still pending changes nothing locally', async () => {
  let release;
  const gate = new Promise((r) => { release = r; });
  const rt = runtime({ handlers: {
    'GET /operations/van-groups': { body: { groups: [group()] } },
    'DELETE /operations/van-groups/vgrp_3': async () => { await gate; return { status: 204 }; },
  } });
  await rt.O.vans.load(D, R);
  rt.ctx.bookingV2VanGroupDisband(D, R, 'PK', 3);
  await rt.flush(); await rt.flush();
  assert.equal(byId(rt.bks, 'b1').ops.vanGroup, 3);
  release();
  await rt.flush(); await rt.flush(); await rt.flush();
  assert.equal(byId(rt.bks, 'b1').ops.vanGroup, 0);
});

test('create a group from ticked rows: POST members only, in tick order, then re-read the day', async () => {
  const sel = { b2: 2, b1: 1 };
  const rt = runtime({ sel, handlers: {
    'POST /operations/van-groups': { status: 201, body: group({ id: 'vgrp_12', number: 7, van_id: null, members: [
      { trip_id: 'trip_1', booking_id: 'lg_1', idx: 0, sequence: 1, return_van_id: null },
      { trip_id: 'trip_2', booking_id: 'lg_2', idx: 0, sequence: 2, return_van_id: null } ] }) },
    'GET /operations/van-groups': { body: { groups: [] } },
  } });
  rt.ctx.bookingV2VanGroupSelected(D, R, 'PK', 'new');
  await rt.flush(); await rt.flush(); await rt.flush();
  assert.deepEqual(plain(rt.requests.filter((r) => r.method === 'POST')), [{ method: 'POST', path: '/operations/van-groups', body: {
    service_date: D, route_id: R, zone: 'PK', members: [{ trip_id: 'trip_1', idx: 0 }, { trip_id: 'trip_2', idx: 0 }] } }]);
  assert.equal(rt.requests[rt.requests.length - 1].method, 'GET');
  assert.deepEqual(plain(rt.sel), {});
});

test('create from ticked rows refuses rows from two zones, with no request', async () => {
  const sel = { b1: 1, b5: 2 };
  const bks = bookings();
  byId(bks, 'b5').trips[0].zone = 'KL';
  byId(bks, 'b5').pickupZone = 'KL';
  const rt = runtime({ bks, sel });
  rt.ctx.bookingV2VanGroupSelected(D, R, 'PK', 'new');
  await rt.flush();
  assert.equal(rt.requests.length, 0);
  assert.equal(Object.keys(rt.sel).length, 2);
});

// ── out of scope in ops mode ────────────────────────────────────────────────

test('actions the server cannot do yet or cannot do on this data: a toast, no request, no legacy write', async () => {
  // Return van, clear order and pickup-order save are wired, but here no van group exists on the server, so each is refused
  // locally with no request. Clear route has nothing assigned: silent. Split opens legacy's dialog (one legacy call, no request);
  // Unsplit of a booking with no parts does nothing.
  const rt = runtime({ sel: { b1: 1 } });
  rt.ctx.bookingV2VanGroupSetReturn(D, R, 'PK', 3, 'veh02');
  rt.ctx.bookingV2VanSplit('b1', D);
  rt.ctx.bookingV2VanUnsplit('b1', D);
  rt.ctx.bookingV2VanGroupClearSeq(D, R, 'PK', 3);
  rt.ctx.bookingV2VanGroupSave(D);
  rt.ctx.bookingV2VanClearRoute(D, R);
  await rt.flush();
  assert.equal(rt.requests.length, 0);
  assert.deepEqual(plain(rt.legacyCalls.map((c) => c[0])), ['bookingV2VanSplit']);
  assert.equal(rt.bks.find((b) => b.id === 'b1').ops.vanId, undefined);
  assert.equal(rt.toasts.filter((t) => t.kind === 'pending').length, 0);
  const refused = rt.toasts.filter((t) => t.kind === 'error');
  assert.deepEqual(refused.map((t) => t.title), ['Return van not set', 'Pickup order not cleared', 'Pickup order not saved']);
  assert.ok(refused.every((t) => t.status === 'REFUSED'));
  assert.equal(rt.toasts.length, 3);
  assert.equal(rt.alerts.length, 0);
});

test('auto-assign toast tells what the server did: assigned, over capacity, second round, groups left without a van', async () => {
  const mk = async (assigned, groups) => {
    const rt = runtime({ handlers: { ['POST /operations/van-days/' + D + '/auto-assign']: { body: { service_date: D, route_id: R, assigned, groups } }, 'GET /operations/van-groups': { body: { service_date: D, route_id: R, groups: [] } } } });
    rt.ctx.bookingV2VanAutoAssign(D, R);
    await rt.flush(); await rt.flush();
    return rt.toasts.filter((t) => /^Auto-assign/.test(t.title))[0];
  };
  const ok = await mk([{ group_id: 'g1', number: 1, van_id: 'veh01', pax: 4, second_round: false, over_capacity: false }], [{ id: 'g1', zone: 'PK', van_id: 'veh01', pax: 4 }, { id: 'g2', zone: 'NoTransfer', van_id: null, pax: 3 }, { id: 'g3', zone: '__CHARTER__', van_id: null, pax: 5 }]);
  assert.equal(ok.title, 'Auto-assign: 1 group(s) got a van');
  assert.equal(ok.status, 'DONE');
  assert.equal(ok.sub, '');
  const bad = await mk([{ group_id: 'g1', number: 1, van_id: 'veh01', pax: 9, second_round: true, over_capacity: true }], [{ id: 'g1', zone: 'PK', van_id: 'veh01', pax: 9 }, { id: 'g4', zone: 'KL', van_id: null, pax: 2 }]);
  assert.equal(bad.status, 'PARTIAL');
  assert.equal(bad.kind, 'error');
  assert.match(bad.sub, /1 still without a van/);
  assert.match(bad.sub, /1 over the seats of the van/);
  assert.match(bad.sub, /1 on a van that runs another group/);
});

test('ticks on a pickup-order save are refused, but a save with nothing ticked is silent', async () => {
  const rt = runtime({ sel: {} });
  rt.ctx.bookingV2VanGroupSave(D);
  assert.equal(rt.toasts.length, 0);
  rt.ctx._bkV2VanSel = { b1: 1 };
  rt.ctx.bookingV2VanGroupSave(D);
  assert.equal(rt.toasts.length, 1);
  assert.equal(rt.requests.length, 0);
});

// ── legacy mode ─────────────────────────────────────────────────────────────

test('legacy mode: every wrapped function delegates to the original and makes no API call', async () => {
  const rt = runtime({ enabled: false });
  const calls = [
    ['bookingV2VanGroupSetVan', [D, R, 'PK', 3, 'veh01']],
    ['bookingV2AssignVan', ['b1', 'veh01', D]],
    ['bookingV2VanGroupSetTime', [D, R, 'PK', 3, '07:00']],
    ['bookingV2VanGroupDisband', [D, R, 'PK', 3]],
    ['bookingV2VanGroupSelected', [D, R, 'PK', 'new']],
    ['bookingV2AssignVanReturn', ['b1', 'veh01', D]],
    ['bookingV2VanSplit', ['b1', D]],
    ['bookingV2VanAutoAssign', [D, R]],
    ['bookingV2VanGroupHeal', [D]],
  ];
  calls.forEach(([n, args]) => rt.ctx[n](...args));
  await rt.flush();
  assert.equal(rt.requests.length, 0);
  assert.deepEqual(plain(rt.legacyCalls.map((c) => c[0])), calls.map((c) => c[0]));
  assert.equal(rt.toasts.length, 0);
});

// ── return vans (per booking, legacy design): PATCH /operations/trip-ops/{trip_id} ──

const partOf = (over = {}) => ({ idx: 0, source: 'main', ad: 2, chd: 0, inf: 0, foc: 0,
  group: { id: 'vgrp_3', number: 3, van_id: 'veh07', return_van_id: null, pickup_time: '06:40' },
  sequence: 1, return_van_id: null, alt: null, ...over });
const bookingRead = (parts) => ({ id: 'lg_1', trips: [{ id: 'trip_1', operations: { van_parts: parts } }] });

test('return van: reads the trip part, PATCHes only its return_van_id, local follows the answer', async () => {
  const rt = runtime({ handlers: {
    'GET /v1/bookings/lg_1': { body: bookingRead([partOf()]) },
    'PATCH /operations/trip-ops/trip_1': (body) => ({ body: { trip: { operations: { van_parts: [partOf({ return_van_id: body.van_parts[0].return_van_id })] } }, warnings: [] } }),
  } });
  rt.ctx.bookingV2AssignVanReturn('b1', 'veh09', D);
  await rt.flush(); await rt.flush();
  assert.deepEqual(plain(rt.requests), [
    { method: 'GET', path: '/v1/bookings/lg_1' },
    { method: 'PATCH', path: '/operations/trip-ops/trip_1', body: { van_parts: [
      { idx: 0, ad: 2, chd: 0, inf: 0, foc: 0, group_id: 'vgrp_3', sequence: 1, return_van_id: 'veh09' }], return_same_van: false } },
  ]);
  assert.equal(byId(rt.bks, 'b1').ops.vanReturnId, 'veh09');
  assert.equal(byId(rt.bks, 'b1').ops.returnSameVan, false);
});

test('return van on a split trip PATCHes every server part and changes only the selected split locally', async () => {
  const before = [partOf({ idx: 0, ad: 1, return_van_id: 'veh08' }), partOf({ idx: 1, ad: 1, sequence: 2 })];
  const after = [partOf({ idx: 0, ad: 1, return_van_id: 'veh08' }), partOf({ idx: 1, ad: 1, sequence: 2, return_van_id: 'veh09' })];
  const rt = runtime({ bks: bookings().map((b) => (b.id === 'b1' ? { ...b, ops: { vanSplits: [{ vanReturnId: 'veh08' }, { vanReturnId: null }] } } : b)), handlers: {
    'GET /v1/bookings/lg_1': { body: bookingRead(before) },
    'PATCH /operations/trip-ops/trip_1': { body: { trip: { operations: { van_parts: after } }, warnings: [] } },
  } });
  rt.ctx.bookingV2AssignVanReturnSplit('b1', 1, 'veh09', D);
  await rt.flush(); await rt.flush();
  assert.deepEqual(plain(rt.requests), [
    { method: 'GET', path: '/v1/bookings/lg_1' },
    { method: 'PATCH', path: '/operations/trip-ops/trip_1', body: { van_parts: [
      { idx: 0, ad: 1, chd: 0, inf: 0, foc: 0, group_id: 'vgrp_3', sequence: 1, return_van_id: 'veh08' },
      { idx: 1, ad: 1, chd: 0, inf: 0, foc: 0, group_id: 'vgrp_3', sequence: 2, return_van_id: 'veh09' },
    ], return_same_van: false } },
  ]);
  assert.equal(byId(rt.bks, 'b1').ops.vanSplits[0].vanReturnId, 'veh08');
  assert.equal(byId(rt.bks, 'b1').ops.vanSplits[1].vanReturnId, 'veh09');
});

// §retSepVan (2026-11-30): a trip marked "กลับคันเดิม" was refused 400 "Send return_same_van or a return_van_id, not both"
test('return van on a trip marked same-van turns the flag off in the same write; clearing the van leaves the flag alone', async () => {
  const rt = runtime({ bks: bookings().map((b) => (b.id === 'b1' ? { ...b, ops: { returnSameVan: true } } : b)), handlers: {
    'GET /v1/bookings/lg_1': { body: bookingRead([partOf()]) },
    'PATCH /operations/trip-ops/trip_1': (body) => ({ body: { trip: { operations: { return_same_van: false, van_parts: [partOf({ return_van_id: body.van_parts[0].return_van_id })] } }, warnings: [] } }),
  } });
  rt.ctx.bookingV2AssignVanReturn('b1', 'veh09', D);
  await rt.flush(); await rt.flush();
  const first = rt.requests.find((r) => r.method === 'PATCH');
  assert.equal(first.body.return_same_van, false);
  assert.equal(byId(rt.bks, 'b1').ops.vanReturnId, 'veh09');
  assert.equal(byId(rt.bks, 'b1').ops.returnSameVan, false);
  rt.ctx.bookingV2AssignVanReturn('b1', '', D);
  await rt.flush(); await rt.flush();
  const second = rt.requests.filter((r) => r.method === 'PATCH').at(-1);
  assert.equal(Object.prototype.hasOwnProperty.call(second.body, 'return_same_van'), false);
});

test('return van refused by the server (409): nothing changes locally, the code is shown', async () => {
  const rt = runtime({ handlers: {
    'GET /v1/bookings/lg_1': { body: bookingRead([partOf()]) },
    'PATCH /operations/trip-ops/trip_1': { status: 409, body: { code: 'van_not_in_pool', message: 'veh09 is not in the return pool' } },
  } });
  rt.ctx.bookingV2AssignVanReturn('b1', 'veh09', D);
  await rt.flush(); await rt.flush();
  assert.equal(byId(rt.bks, 'b1').ops.vanReturnId, undefined);
  assert.match(rt.toasts.at(-1).title, /van_not_in_pool/);
});

test('same van: PATCHes return_same_van, and turning it on clears the return van locally', async () => {
  const rt = runtime({ bks: bookings().map((b) => (b.id === 'b1' ? { ...b, ops: { vanReturnId: 'veh09' } } : b)), handlers: {
    'PATCH /operations/trip-ops/trip_1': (body) => ({ body: { trip: { operations: { return_same_van: body.return_same_van } }, warnings: [] } }),
  } });
  rt.ctx.bookingV2SetReturnSameVan('b1', true, D);
  await rt.flush(); await rt.flush();
  assert.deepEqual(plain(rt.requests), [{ method: 'PATCH', path: '/operations/trip-ops/trip_1', body: { return_same_van: true } }]);
  assert.equal(byId(rt.bks, 'b1').ops.returnSameVan, true);
  assert.equal(byId(rt.bks, 'b1').ops.vanReturnId, null);
});

// ── §vanKeep: a booking refresh keeps the van fields the groups put on ────────

test('take/put carry van fields across a booking refresh that rebuilds ops and trips', async () => {
  const rt = runtime({ handlers: { 'GET /operations/van-groups': { body: { groups: [group()] } } } });
  await rt.O.vans.load(D, R);
  const b1 = byId(rt.bks, 'b1');
  const kept = rt.O.vans.take(b1);
  // what the booking API answers: fresh ops and trips with no van fields
  b1.ops = { boatId: 'boat1', pickupTimeFinal: '06:40' };
  b1.trips = [trip(1)];
  rt.O.vans.put(b1, kept);
  assert.deepEqual(plain({ vanGroup: b1.ops.vanGroup, vanId: b1.ops.vanId, vanSeq: b1.ops.vanSeq, vanReturnId: b1.ops.vanReturnId, boatId: b1.ops.boatId }),
    { vanGroup: 3, vanId: 'veh07', vanSeq: 1, vanReturnId: null, boatId: 'boat1' });
});

test('take/put never moves vans to another day, and never overwrites a value the fresh copy has', async () => {
  const rt = runtime();
  const b = { id: 'm', opsId: 'lg_m', trips: [trip('m1'), trip('m2', 'PK', { date: '2026-10-03', ops: { vanGroup: 4, vanId: 'veh04' } })],
    ops: { vanGroup: 2, vanId: 'veh02', vanSeq: 3 } };
  const kept = rt.O.vans.take(b);
  // rescheduled: the first day moved to 10-05, the second day stays
  b.ops = {}; b.trips = [trip('m1', 'PK', { date: '2026-10-05' }), trip('m2', 'PK', { date: '2026-10-03', ops: {} })];
  rt.O.vans.put(b, kept);
  assert.equal(b.ops.vanGroup, undefined, 'a moved first day gets no van');
  assert.deepEqual(plain({ g: b.trips[1].ops.vanGroup, v: b.trips[1].ops.vanId }), { g: 4, v: 'veh04' }, 'the unchanged day keeps its van');
  // a fresh copy that carries its own van wins
  const c = { id: 'n', trips: [trip('n1')], ops: { vanGroup: 1, vanId: 'veh01' } };
  const k2 = rt.O.vans.take(c);
  c.ops = { vanGroup: 6, vanId: 'veh06' };
  rt.O.vans.put(c, k2);
  assert.deepEqual(plain({ g: c.ops.vanGroup, v: c.ops.vanId }), { g: 6, v: 'veh06' });
  assert.equal(rt.O.vans.take({ id: 'x', trips: [trip('x')], ops: { vanGroup: 0, vanId: null } }), null, 'nothing to keep');
});

// ── split van rows (Q40): parts are the server's; a part joins a group by its idx ──

const split2 = () => [
  { opsIdx: 0, pax: 1, ad: 1, vanGroup: 0, vanId: null, vanSeq: 0, vanReturnId: null, main: true },
  { opsIdx: 4, pax: 1, ad: 1, vanGroup: 0, vanId: null, vanSeq: 0, vanReturnId: null },
];
const withSplit = () => bookings().map((b) => (b.id === 'b1' ? { ...b, ops: { vanSplits: split2() } } : b));
const groupWithPart = (over = {}) => group({ members: [
  { trip_id: 'trip_1', booking_id: 'lg_1', idx: 4, sequence: 1, return_van_id: null },
  { trip_id: 'trip_2', booking_id: 'lg_2', idx: 0, sequence: 2, return_van_id: null }], ...over });

test('split rows: a ticked bkId@i row joins a group as {trip_id, idx: opsIdx}, not the array position', async () => {
  const rt = runtime({ bks: withSplit(), sel: { 'b1@1': 1, b2: 2 }, handlers: {
    'POST /operations/van-groups': { body: groupWithPart() },
    'GET /operations/van-groups': { body: { service_date: D, route_id: R, groups: [groupWithPart()] } },
  } });
  rt.ctx.bookingV2VanGroupSelected(D, R, 'PK', 'new');
  await rt.flush(); await rt.flush();
  assert.deepEqual(plain(rt.requests[0].body.members), [{ trip_id: 'trip_1', idx: 4 }, { trip_id: 'trip_2', idx: 0 }]);
  const sp = byId(rt.bks, 'b1').ops.vanSplits;
  assert.equal(sp[1].vanGroup, 3);
  assert.equal(sp[1].vanId, 'veh07');
  assert.equal(sp[0].vanGroup, 0);
  assert.ok(!byId(rt.bks, 'b1').ops.vanGroup);
});

test('split rows: set time and disband of a group with a split part are sent, not refused', async () => {
  const bks = bookings().map((b) => (b.id === 'b1' ? { ...b, ops: { vanSplits: [split2()[0], { ...split2()[1], vanGroup: 3 }] } } : b));
  const rt = runtime({ bks, handlers: {
    'PATCH /operations/van-groups/vgrp_3': { body: groupWithPart({ pickup_time: '07:10' }) },
    'DELETE /operations/van-groups/vgrp_3': { status: 204 },
    'GET /operations/van-groups': { body: { service_date: D, route_id: R, groups: [groupWithPart()] } },
  } });
  await rt.O.vans.load(D, R);
  rt.requests.length = 0;
  rt.ctx.bookingV2VanGroupSetTime(D, R, 'PK', 3, '07:10');
  await rt.flush();
  assert.equal(rt.requests[0].method, 'PATCH');
  rt.ctx.bookingV2VanGroupDisband(D, R, 'PK', 3);
  await rt.flush();
  assert.equal(rt.requests[1].method, 'DELETE');
  assert.equal(rt.toasts.filter((t) => t.status === 'REFUSED').length, 0);
  assert.equal(byId(rt.bks, 'b1').ops.vanSplits[1].vanGroup, 0);
});

test('split: Apply POSTs van-split with the heads, re-reads the booking and the groups, closes the dialog', async () => {
  const rt = runtime({ handlers: {
    'POST /operations/trip-ops/trip_1/van-split': { body: { trip: { id: 'trip_1' }, warnings: ['child_without_adult'], new_idx: 1 } },
    'GET /operations/van-groups': { body: { service_date: D, route_id: R, groups: [] } },
  } });
  const closed = [];
  rt.ctx.bookingV2SplitClose = () => closed.push(1);
  rt.ctx.laOps.bookings = { reload: async () => null };
  rt.ctx._bkSplitM = { bkId: 'b1', date: D, pool: { ad: 2, chd: 1, inf: 0, foc: 0 }, ad: 0, chd: 1, inf: 0, foc: 0 };
  rt.ctx.bookingV2SplitApply();
  await rt.flush(); await rt.flush(); await rt.flush();
  assert.deepEqual(plain(rt.requests[0]), { method: 'POST', path: '/operations/trip-ops/trip_1/van-split', body: { ad: 0, chd: 1, inf: 0, foc: 0 } });
  assert.equal(rt.requests[1].path.startsWith('/operations/van-groups'), true);
  assert.equal(closed.length, 1);
  assert.equal(rt.toasts.filter((t) => t.kind === 'neutral').length, 0);
});

test('split: a refusal shows the server text and keeps the dialog open', async () => {
  const rt = runtime({ handlers: {
    'POST /operations/trip-ops/trip_1/van-split': { status: 400, body: { code: 'part_too_small', message: 'part too small' } },
  } });
  const closed = [];
  rt.ctx.bookingV2SplitClose = () => closed.push(1);
  rt.ctx._bkSplitM = { bkId: 'b1', date: D, pool: { ad: 2, chd: 0, inf: 0, foc: 0 }, ad: 1, chd: 0, inf: 0, foc: 0 };
  rt.ctx.bookingV2SplitApply();
  await rt.flush(); await rt.flush();
  assert.equal(closed.length, 0);
  const err = rt.toasts.filter((t) => t.kind === 'error');
  assert.equal(err.length, 1);
  assert.match(err[0].sub, /part too small/);
});

test('unsplit: POSTs van-unsplit with no fields; a booking with no parts sends nothing', async () => {
  const rt = runtime({ bks: withSplit(), handlers: {
    'POST /operations/trip-ops/trip_1/van-unsplit': { body: { trip: { id: 'trip_1' }, warnings: [] } },
    'GET /operations/van-groups': { body: { service_date: D, route_id: R, groups: [] } },
  } });
  rt.ctx.laOps.bookings = { reload: async () => null };
  rt.ctx.bookingV2VanUnsplit('b2', D);
  rt.ctx.bookingV2VanUnsplit('b1', D);
  await rt.flush(); await rt.flush(); await rt.flush();
  assert.deepEqual(plain(rt.requests[0]), { method: 'POST', path: '/operations/trip-ops/trip_1/van-unsplit', body: {} });
  assert.equal(rt.requests.filter((r) => r.method === 'POST').length, 1);
});

test('ops mode: the browser does not build or heal splits; legacy mode reaches the original', async () => {
  const names = ['bookingV2SyncAltPickupSplits', 'bookingV2HealAltSplits', 'bookingV2HealSplitPax', 'bookingV2HealOvnLegs'];
  const on = runtime({ enabled: true });
  names.forEach((n) => assert.equal(on.ctx[n](), false));
  const off = runtime({ enabled: false });
  names.forEach((n) => assert.equal(off.ctx[n](), undefined));
});

// §pickupTyped / §pickupClock (operation-backend todo/pickup-time-audit.md): the time box is oninput, so it runs per key.
test('pickup time: a half-typed time is not sent; a whole one goes as HH:MM, legacy shapes included', async () => {
  const rt = runtime({ handlers: {
    'GET /operations/van-groups': { body: { groups: [group()] } },
    'PATCH /operations/van-groups/vgrp_3': (body) => ({ body: group({ pickup_time: body.pickup_time }) }),
  } });
  await rt.O.vans.load(D, R);
  rt.requests.length = 0;
  for (const key of ['0', '07', '07:', '07:3']) rt.ctx.bookingV2VanGroupSetTime(D, R, 'PK', 3, key);
  await rt.flush(); await rt.flush();
  assert.deepEqual(plain(rt.requests), [], 'nothing goes out while the time is half typed');
  assert.equal(rt.toasts.length, 0, 'and nothing is refused');
  for (const typed of ['7:30', '08.00 a.m.', '1:30 p.m.', '']) { rt.ctx.bookingV2VanGroupSetTime(D, R, 'PK', 3, typed); await rt.flush(); await rt.flush(); }
  assert.deepEqual(plain(rt.requests).map((r) => r.body.pickup_time), ['07:30', '08:00', '13:30', null]);
});

test('O.clock reads one typed time as HH:MM and nothing else', () => {
  const rt = runtime();
  const c = rt.O.clock;
  assert.deepEqual(['07:30', '7:30', '07.30', '07:30:00', '08.00 a.m.', '04:00 s.m.', '07.40 a.m..', '12:15 a.m.', ' 06:05 '].map(c),
    ['07:30', '07:30', '07:30', '07:30', '08:00', '04:00', '07:40', '00:15', '06:05']);
  assert.equal(c(''), '');
  for (const t of ['07:', '0', '07:15-07:30', 'Before 08:30 at pier', '25:00', '13:00 p.m.', 'เช้า']) assert.equal(c(t), null, t);
});

// §pickupWindowWhole (operation-backend migration 606): a typed window or pier deadline is sent whole, as legacy keeps the text.
test('pickup time: a window and a pier deadline go whole as three fields; the members show the group window', async () => {
  const rt = runtime({ handlers: {
    'GET /operations/van-groups': { body: { groups: [group()] } },
    'PATCH /operations/van-groups/vgrp_3': (body) => ({ body: group({ pickup_time: body.pickup_time, pickup_time_end: body.pickup_time_end, pickup_at_pier: body.pickup_at_pier }) }),
  } });
  await rt.O.vans.load(D, R);
  rt.requests.length = 0;
  for (const key of ['07:15-', '07:15-0', '07:15-07:3', 'Before 08', 'Before 08:30 at']) rt.ctx.bookingV2VanGroupSetTime(D, R, 'PK', 3, key);
  await rt.flush(); await rt.flush();
  assert.deepEqual(plain(rt.requests).map((r) => r.body), [{ pickup_time: '07:15', pickup_time_end: null, pickup_at_pier: false }], 'only "07:15-" is whole on the way');
  rt.requests.length = 0;
  rt.ctx.bookingV2VanGroupSetTime(D, R, 'PK', 3, '07:15-07:30');
  await rt.flush(); await rt.flush();
  assert.equal(byId(rt.bks, 'b1').ops.pickupTimeFinal, '07:15-07:30', 'the member shows the window whole');
  rt.ctx.bookingV2VanGroupSetTime(D, R, 'PK', 3, 'Before 08:30 at pier');
  await rt.flush(); await rt.flush();
  assert.deepEqual(plain(rt.requests).map((r) => r.body), [
    { pickup_time: '07:15', pickup_time_end: '07:30', pickup_at_pier: false }, { pickup_time: null, pickup_time_end: '08:30', pickup_at_pier: true }]);
  assert.equal(byId(rt.bks, 'b1').ops.pickupTimeFinal, 'Before 08:30 at pier');
});

test('O.pickupWindow splits a typed pickup like pickupSplit, and O.pickupText joins it back', () => {
  const rt = runtime();
  const w = rt.O.pickupWindow;
  assert.deepEqual(plain(['07:30', '7:15-7:30', '07.45+08.00', '05.10-05.20 a.m.', 'Before 08:30 at pier', 'before 8.30 at the pier', '08:20-', ''].map(w)), [
    { pickupTime: '07:30' }, { pickupTime: '07:15', pickupTimeEnd: '07:30' }, { pickupTime: '07:45', pickupTimeEnd: '08:00' }, { pickupTime: '05:10', pickupTimeEnd: '05:20' },
    { pickupTimeEnd: '08:30', pickupAtPier: true }, { pickupTimeEnd: '08:30', pickupAtPier: true }, { pickupTime: '08:20' }, {}]);
  for (const t of ['07:30-07:15', '07:30-07:30', '07:15-0', 'Before 08 at pier', 'after lunch', '-07:30']) assert.equal(w(t), null, t);
  assert.deepEqual([rt.O.pickupText('07:15', '07:30', false), rt.O.pickupText(null, '08:30', true), rt.O.pickupText('07:15', null, false), rt.O.pickupText(null, null, false)],
    ['07:15-07:30', 'Before 08:30 at pier', '07:15', '']);
});

test('split part time: a typed window goes whole as pick_time / pick_time_end / pick_at_pier; the row shows the server\'s window', async () => {
  const alt = (o = {}) => ({ pick_area_id: 'pk-kata', pick_hotel: 'Kata Palm', pick_zone: 'PK', drop_area_id: null, drop_hotel: null, drop_zone: null, pick_time: null, pick_time_end: null, pick_at_pier: false, alt_who: 'Ms K', ...o });
  const parts = () => [partOf({ idx: 0, ad: 1 }), partOf({ idx: 1, ad: 1, source: 'alt_pickup', group: null, sequence: null, alt: alt() })];
  const bks = bookings().map((b) => (b.id === 'b1' ? { ...b, ops: { vanSplits: [{ opsIdx: 0, ad: 1, pax: 1, main: true }, { opsIdx: 1, ad: 1, pax: 1, fromAlt: true, pickHotel: 'Kata Palm', pickAreaId: 'pk-kata' }] } } : b));
  const rt = runtime({ bks, handlers: {
    'GET /v1/bookings/lg_1': { body: bookingRead(parts()) },
    'PATCH /operations/trip-ops/trip_1': (body) => ({ body: { trip: { operations: { van_parts: [partOf({ idx: 0, ad: 1 }),
      partOf({ idx: 1, ad: 1, source: 'alt_pickup', group: null, alt: alt({ pick_time: body.van_parts[1].pick_time, pick_time_end: body.van_parts[1].pick_time_end, pick_at_pier: body.van_parts[1].pick_at_pier }) })] } }, warnings: [] } }),
  } });
  rt.ctx.bkSplitOwnPick = (s) => !!(s && s.fromAlt && (s.pickHotel || s.pickAreaId));
  for (const key of ['06:10-', '06:10-06:2']) rt.ctx.bookingV2SetSplitPickTime('b1', 1, key, D);
  await rt.flush(); await rt.flush(); await rt.flush();
  rt.requests.length = 0;
  rt.ctx.bookingV2SetSplitPickTime('b1', 1, '06:10-06:25', D);
  await rt.flush(); await rt.flush(); await rt.flush();
  const patch = plain(rt.requests).find((r) => r.method === 'PATCH');
  assert.deepEqual([patch.body.van_parts[1].pick_time, patch.body.van_parts[1].pick_time_end, patch.body.van_parts[1].pick_at_pier], ['06:10', '06:25', false]);
  assert.equal(patch.body.van_parts[0].pick_time, undefined, 'only the part being timed carries a time');
  assert.equal(byId(rt.bks, 'b1').ops.vanSplits[1].pickTime, '06:10-06:25');
});

// ── §targetedWrites (2026-11-27): the whole-list van writes carry the version they were read with ──

test('return van: the van_parts PATCH carries the van_parts_version of the parts it was built from', async () => {
  const rt = runtime({ handlers: {
    'GET /v1/bookings/lg_1': { body: { id: 'lg_1', trips: [{ id: 'trip_1', operations: { van_parts: [partOf()], van_parts_version: 4242 } }] } },
    'PATCH /operations/trip-ops/trip_1': (body) => ({ body: { trip: { operations: { van_parts: [partOf({ return_van_id: body.van_parts[0].return_van_id })], van_parts_version: 4343 } }, warnings: [] } }),
  } });
  rt.ctx.bookingV2AssignVanReturn('b1', 'veh09', D);
  await rt.flush(); await rt.flush();
  const patch = rt.requests.find((r) => r.method === 'PATCH');
  assert.equal(patch.body.van_parts_version, 4242);
  assert.equal(byId(rt.bks, 'b1').ops.vanReturnId, 'veh09');
});

test('return van: 409 stale_version reads the booking and the day again and says the parts changed', async () => {
  let reads = 0;
  const rt = runtime({ handlers: {
    'GET /v1/bookings/lg_1': () => { reads++; return { body: { id: 'lg_1', trips: [{ id: 'trip_1', operations: { van_parts: [partOf()], van_parts_version: 7 } }] } }; },
    'PATCH /operations/trip-ops/trip_1': { status: 409, body: { statusCode: 409, code: 'stale_version', message: "Trip trip_1's van parts has changed since you read it" } },
    'GET /operations/van-groups': { body: { service_date: D, route_id: R, groups: [group()], order_versions: { PK: 11 } } },
  } });
  rt.O.bookings = { reload: () => { reads++; return Promise.resolve(null); } };
  rt.ctx.bookingV2AssignVanReturn('b1', 'veh09', D);
  for (let i = 0; i < 6; i++) await rt.flush();
  assert.equal(reads, 2, 'the read before the write, then the reload after the refusal');
  assert.ok(rt.requests.some((r) => r.method === 'GET' && r.path.indexOf('/operations/van-groups?') === 0), 'the day is read again');
  assert.ok(rt.toasts.some((t) => /changed by someone else/.test(JSON.stringify(t))), 'the person is told');
  assert.notEqual(byId(rt.bks, 'b1').ops.vanReturnId, 'veh09', 'nothing changed locally');
});

test('group order: PUT …/order carries the zone\'s order_versions entry from the day read, and keeps the new one', async () => {
  const two = group({ id: 'vgrp_4', number: 4, members: [] });
  const rt = runtime({ handlers: {
    'GET /operations/van-groups': { body: { service_date: D, route_id: R, groups: [group(), two], order_versions: { PK: 11 } } },
    'PUT /operations/van-groups/order': { body: { service_date: D, route_id: R, groups: [], order_versions: { PK: 12 } } },
  } });
  await rt.O.vans.load(D, R);
  rt.ctx.bookingV2GrpOrderSet(D, R, 'PK', [4, 3]);
  await rt.flush(); await rt.flush();
  const put = rt.requests.find((r) => r.method === 'PUT');
  assert.deepEqual(plain(put.body), { service_date: D, route_id: R, zone: 'PK', group_ids: ['vgrp_4', 'vgrp_3'], version: 11 });
  rt.ctx.bookingV2GrpOrderSet(D, R, 'PK', [3, 4]);
  await rt.flush(); await rt.flush();
  assert.equal(rt.requests.filter((r) => r.method === 'PUT')[1].body.version, 12, 'the next save sends the version the answer gave');
});

test('group order: 409 stale_version puts the order back, reads the day and says so', async () => {
  const two = group({ id: 'vgrp_4', number: 4, members: [] });
  let dayReads = 0;
  const rt = runtime({ handlers: {
    'GET /operations/van-groups': () => { dayReads++; return { body: { service_date: D, route_id: R, groups: [group(), two], order_versions: { PK: 11 } } }; },
    'PUT /operations/van-groups/order': { status: 409, body: { statusCode: 409, code: 'stale_version', message: 'The van order of zone PK has changed since you read it' } },
  } });
  await rt.O.vans.load(D, R);
  rt.ctx.bookingV2GrpOrderSet(D, R, 'PK', [4, 3]);
  for (let i = 0; i < 6; i++) await rt.flush();
  assert.equal(dayReads, 2, 'read again after the refusal');
  assert.deepEqual(plain(rt.ctx.bookingV2GrpOrderGet(D, R, 'PK')), [], 'the order the server holds (none dragged)');
  assert.ok(rt.toasts.some((t) => /changed by someone else/.test(JSON.stringify(t))));
});

// §boatPick2 (2026-12-03) · a By trip draw calls the day loader; an answer identical to the day's last one is applied but does not
// draw the whole page again (it was one more ~0.6 s draw after every boat pick on a 230-row day)
test('day loader: the same answer twice draws once; a changed answer draws again (§boatPick2)', async () => {
  let answer = { routes: [{ route_id: R, groups: [group()] }] };
  const rt = runtime({ handlers: { 'GET /operations/van-groups/day': () => ({ body: answer }) } });
  let clock = 1_000_000;
  rt.ctx.Date = class extends Date { static now() { return clock; } };
  let draws = 0;
  rt.ctx.bookingV2RedrawForData = () => { draws++; };
  rt.O.activeView = () => 'booking';
  await rt.O.vans.loadDay(D); await rt.flush();
  const first = draws;
  assert.ok(first >= 1, 'first answer draws');
  clock += 6000;
  await rt.O.vans.loadDay(D); await rt.flush();
  assert.equal(draws, first, 'same answer: no draw');
  clock += 6000;
  answer = { routes: [{ route_id: R, groups: [group({ van_id: 'veh08' })] }] };
  await rt.O.vans.loadDay(D); await rt.flush();
  assert.equal(draws, first + 1, 'changed answer draws');
});

// ── §btoSplit · one split part takes its own van (By trip, Transfer band) ──
test('assign van to the second split part: a group of its own with that part, the main part untouched', async () => {
  const split = { vanSplits: [{ opsIdx: 0, pax: 1, vanGroup: 3, vanId: 'veh07' }, { opsIdx: 4, pax: 1, vanGroup: 0, vanId: null }] };
  const rt = runtime({ handlers: { 'POST /operations/van-groups': { body: group({ id: 'vgrp_8', number: 8, van_id: 'veh09', pickup_time: null, members: [{ trip_id: 'trip_1', booking_id: 'lg_1', idx: 4, sequence: 1, return_van_id: null }] }) } } });
  const b = rt.bks.find((x) => x.id === 'b1'); b.ops = split;
  rt.ctx.bookingV2AssignVan('b1', 'veh09', D, 1);
  await rt.flush(); await rt.flush();
  const w = rt.requests.filter((r) => r.method === 'POST');
  assert.equal(w.length, 1);
  assert.deepEqual(plain(w[0].body), { service_date: D, route_id: R, zone: 'PK', members: [{ trip_id: 'trip_1', idx: 4 }], van_id: 'veh09' });
  assert.equal(b.ops.vanSplits[1].vanId, 'veh09');
  assert.equal(b.ops.vanSplits[0].vanId, 'veh07');
});

// ── §vaZoneHint · Auto popup names bookings whose pickup area looks wrong ────

const AUTO = 'GET /operations/van-days/' + D + '/auto-group';
const agm = (over = {}) => ({ trip_id: 't1', idx: 0, booking_id: 'lg_1', pax: 4, zone: 'PK', area_id: 'pk-karon', area: 'Karon', hotel: 'Metadee <Hotel>', pickup_text: '05:00', voucher: 'V1', area_hint: null, ...over });
async function autoHtml(answer) {
  const rt = runtime({ handlers: { [AUTO]: { body: { groups: [], unplaced: [], existing: [], vans: [], learned_days: 60, ...answer } } } });
  const el = { innerHTML: '', addEventListener() {}, querySelector: () => null, querySelectorAll: () => [] };
  let made = false;
  rt.ctx.document = { getElementById: () => (made ? el : null), createElement: () => el, body: { appendChild() { made = true; } }, addEventListener() {} };
  await rt.ctx.bookingV2VanAutoGroup(D, R);
  assert.deepEqual(plain(rt.requests.map((q) => q.method)), ['GET']); // showing the warning writes nothing
  return el.innerHTML.replace(/<style>[\s\S]*?<\/style>/, '');
}
const proposed = (...members) => ({ groups: [{ zone: 'PK', seats: 12, van_id: null, members }] });

test('Auto popup warns when the hotel is usually picked up in another area', async () => {
  const html = await autoHtml(proposed(agm({ area_hint: { area_id: 'pk-kata', area: 'Kata', times: 131, of: 133 } }), agm({ trip_id: 't2', voucher: 'V2' })));
  assert.match(html, /ตรวจโซนก่อนยืนยัน 1 booking/);
  assert.match(html, /V1<\/b>.*Metadee &lt;Hotel&gt;.*ตอนนี้ Karon.*ปกติรับที่ Kata.*131 จาก 133/);
  assert.match(html, /lva-zn odd/);
  assert.match(html, /laVanAuto\.confirm/); // a warning, not a block
});

test('Auto popup warns about a booking with no area, with or without a known one', async () => {
  const html = await autoHtml({ unplaced: [agm({ area_id: null, area: null, area_hint: { area_id: 'pk-kata', area: 'Kata', times: 9, of: 9 } }), agm({ trip_id: 't2', area_id: null, area: null, hotel: null })] });
  assert.match(html, /ตรวจโซนก่อนยืนยัน 2 booking/);
  assert.match(html, /ไม่มีโซน<\/span>.*ปกติรับที่ Kata/);
  assert.match(html, /\(ไม่ระบุโรงแรม\)/);
});

test('Auto popup shows no zone box when all is well, or the server sends no area_hint', async () => {
  const old = agm(); delete old.area_hint;
  assert.doesNotMatch(await autoHtml(proposed(agm(), old)), /ตรวจโซนก่อนยืนยัน/);
});
