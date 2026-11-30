// §openServerId (2026-11-30) · the B2C check panel and held orders open a booking by the SERVER id (lg_b2c_…, booking_…) while
// this browser keys bookings on the legacy id (external_id). The open wrapper (40-ops-bookings.js §qsOpenAny) turns one into the
// other before legacy's function runs; before, the detail stayed empty.
//   node --test test/unit/ops-open-server-id.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const PICKUP = fs.readFileSync('allotment_v2/js/ops/00-ops-pickup.js', 'utf8');
const SRC = fs.readFileSync('allotment_v2/js/ops/40-ops-bookings.js', 'utf8');

function load({ server = {} } = {}) {
  const opened = [], gets = [];
  const ctx = { console, Promise, Date, JSON, Math, Object, Array, String, Number, Error, RegExp, Set, Map, parseInt, parseFloat, isNaN, setTimeout, clearTimeout, setInterval: () => 0, clearInterval() {},
    document: { addEventListener() {}, getElementById: () => null, querySelectorAll: () => [] },
    sessionStorage: { getItem: () => null, setItem() {} }, localStorage: { getItem: () => null, setItem() {} },
    SB_BOOKINGS: [{ id: 'b2c_LOV-1_1', opsId: 'lg_b2c_LOV-1_1', trips: [], passengers: [] }],
    bookingV2OpenDetail: (id) => { opened.push(id); return 'drawn'; } };
  ctx.window = ctx;
  const get = (path) => { gets.push(path); const id = decodeURIComponent(path.split('/').pop()); return server[id] ? Promise.resolve(server[id]) : Promise.reject(Object.assign(new Error('nf'), { status: 404 })); };
  ctx.laOps = new Proxy({ enabled: () => true, get }, { get: (t, k) => (k in t ? t[k] : () => null) });
  vm.createContext(ctx);
  vm.runInContext(PICKUP, ctx);
  vm.runInContext(SRC, ctx);
  return { ctx, opened, gets };
}
const settle = async () => { for (let i = 0; i < 30; i++) await new Promise((r) => setImmediate(r)); };

test('a loaded booking asked for by its server id opens under its legacy id, with no read', () => {
  const { ctx, opened, gets } = load();
  assert.equal(ctx.bookingV2OpenDetail('lg_b2c_LOV-1_1'), 'drawn');
  assert.deepEqual(opened, ['b2c_LOV-1_1']);
  assert.deepEqual(gets, []);
});

test('the legacy id still opens at once, as before', () => {
  const { ctx, opened, gets } = load();
  ctx.bookingV2OpenDetail('b2c_LOV-1_1');
  assert.deepEqual(opened, ['b2c_LOV-1_1']);
  assert.deepEqual(gets, []);
});

test('a booking not loaded, asked for by its server id: read, stored under its legacy id, opened under it', async () => {
  const ob = { id: 'booking_abc', external_id: 'b2c_LOV-2_1', code: 'BK-1', status: 'confirmed', trips: [], passengers: [] };
  const { ctx, opened, gets } = load({ server: { booking_abc: ob } });
  ctx.bookingV2OpenDetail('booking_abc');
  await settle();
  assert.deepEqual(gets, ['/v1/bookings/booking_abc']);
  assert.ok(ctx.SB_BOOKINGS.some((b) => b.id === 'b2c_LOV-2_1'), 'stored under the legacy id');
  assert.deepEqual(opened, ['b2c_LOV-2_1']);
});

test('an unknown id still reaches legacy as it was (legacy says not found)', async () => {
  const { ctx, opened } = load();
  ctx.bookingV2OpenDetail('nope');
  await settle();
  assert.deepEqual(opened, ['nope']);
});
