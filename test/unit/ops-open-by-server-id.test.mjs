// §openBySid · a caller that holds only the server's booking id (the "ใบ B2C ที่ต้องเช็ค" panel, a held order) opens the booking.
// Since the cutover the server id (lg_b2c_..., booking_<uuid>) is not the booking's legacy id (b2c_LOV-...): the booking was
// read and stored under its legacy id, and legacy was then asked to open the server id it does not know: empty detail.
//   node --test test/unit/ops-open-by-server-id.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const PICKUP = fs.readFileSync('allotment_v2/js/ops/00-ops-pickup.js', 'utf8');
const SRC = fs.readFileSync('allotment_v2/js/ops/40-ops-bookings.js', 'utf8');
const row = { id: 'lg_b2c_LOV-1_4', external_id: 'b2c_LOV-1_4', status: 'confirmed', version: 1, trips: [], passengers: [] };

function load(get) {
  const opened = [], gets = [];
  const ctx = { console, Promise, Date, JSON, Math, Object, Array, String, Number, Error, RegExp, Set, Map, parseInt, parseFloat, isNaN, setTimeout, clearTimeout, setInterval: () => 0, clearInterval() {},
    document: { addEventListener() {}, getElementById: () => null, querySelectorAll: () => [] },
    sessionStorage: { getItem: () => null, setItem() {} }, localStorage: { getItem: () => null, setItem() {} },
    SB_BOOKINGS: [], bookingV2OpenDetail: (id) => { opened.push(id); return 'opened'; }, bookingV2Render() {} };
  ctx.window = ctx;
  ctx.laOps = new Proxy({ enabled: () => true, get: (p) => { gets.push(p); return get(p); } }, { get: (t, k) => (k in t ? t[k] : () => null) });
  vm.createContext(ctx);
  vm.runInContext(PICKUP, ctx);
  vm.runInContext(SRC, ctx);
  return { ctx, opened, gets };
}

test('a server id that is not loaded: the booking is read, then opened under its own (legacy) id', async () => {
  const { ctx, opened, gets } = load(() => Promise.resolve(row));
  await ctx.bookingV2OpenDetail('lg_b2c_LOV-1_4');
  assert.deepEqual(gets, ['/v1/bookings/lg_b2c_LOV-1_4']);
  assert.deepEqual(opened, ['b2c_LOV-1_4']);
});

test('a server id of a booking already loaded opens at once, no read', () => {
  const { ctx, opened, gets } = load(() => Promise.resolve(row));
  ctx.SB_BOOKINGS.push({ id: 'b2c_LOV-1_4', opsId: 'lg_b2c_LOV-1_4', trips: [] });
  assert.equal(ctx.bookingV2OpenDetail('lg_b2c_LOV-1_4'), 'opened');
  assert.deepEqual(gets, []);
  assert.deepEqual(opened, ['b2c_LOV-1_4']);
});

test('the legacy id still opens as before, loaded or not', async () => {
  const a = load(() => Promise.resolve(row));
  await a.ctx.bookingV2OpenDetail('b2c_LOV-1_4');
  assert.deepEqual(a.opened, ['b2c_LOV-1_4']);
  const b = load(() => Promise.resolve(row));
  b.ctx.SB_BOOKINGS.push({ id: 'b2c_LOV-1_4', opsId: 'lg_b2c_LOV-1_4', trips: [] });
  b.ctx.bookingV2OpenDetail('b2c_LOV-1_4');
  assert.deepEqual([b.opened, b.gets], [['b2c_LOV-1_4'], []]);
});

test('an id the server does not know: legacy is asked with the same id, as before', async () => {
  const { ctx, opened } = load(() => Promise.reject(Object.assign(new Error('nf'), { status: 404 })));
  await ctx.bookingV2OpenDetail('nope');
  assert.deepEqual(opened, ['nope']);
});
