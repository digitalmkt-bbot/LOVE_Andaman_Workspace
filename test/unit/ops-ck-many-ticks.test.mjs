// §ckManyTicks (2026-12-28), booking/bookingV2LoadFromOpsBackend.js · more than 8 bookings changed by other desks at once are read as one
// "changed since" list. A check-in does not move its booking's updated_at, so the list leaves it out: those are read one by one.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const SOURCE = fs.readFileSync('allotment_v2/js/booking/bookingV2LoadFromOpsBackend.js', 'utf8');

function load(held, listed) {
  const calls = [], changeHooks = []; let out = 0; const peak = { n: 0 };
  const ctx = {
    console: { log() {}, warn() {} }, Promise, Date, Object, Array, Math, encodeURIComponent, String, Number,
    setTimeout: (fn) => { Promise.resolve().then(fn); return 1; }, clearTimeout() {},
    SB_BOOKINGS: held.map((id) => ({ id: 'legacy-' + id, opsId: id })),
    bookingV2FromOpsBooking: (b) => ({ id: 'legacy-' + b.id, opsId: b.id, ticked: b.ticked }), bookingV2LegacyOrder: () => 0,
  };
  ctx.window = ctx;
  ctx.LA_LEGACY_UNAVAILABLE = true;
  ctx.laOps = {
    onWrite() {}, onChange: (fn) => changeHooks.push(fn),
    onlyOf: (c) => (c && c.kind === 'booking' && c.action === 'updated' && (c.only === 'reconfirm' || c.only === 'doc_check') ? c.only : ''),
  };
  ctx.laOpsFetch = (path) => {
    calls.push(path);
    if (/updated_since=/.test(path)) return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve({ bookings: listed.map((id) => ({ id, ticked: true })) }) });
    const id = decodeURIComponent(path.split('/').pop());
    peak.n = Math.max(peak.n, ++out);
    return new Promise((ok) => setImmediate(() => { out--; ok({ ok: true, status: 200, json: () => Promise.resolve({ id, ticked: true }) }); }));
  };
  vm.createContext(ctx);
  vm.runInContext(SOURCE, ctx);
  ctx.bookingV2OpsAttachWriteInvalidation();
  const settle = async () => { for (let i = 0; i < 200; i++) await new Promise((r) => setImmediate(r)); };
  return { ctx, calls, settle, peak, change: (c) => changeHooks.forEach((fn) => fn(c)) };
}
const row = (id, over) => ({ kind: 'booking', entity_id: id, action: 'updated', changed_by: 'other', changed_at: '2026-12-27T08:01:00Z', ...over });

const ids = (n) => Array.from({ length: n }, (_, i) => 'b' + i);
const ticked = (w) => w.ctx.SB_BOOKINGS.filter((b) => b.ticked).length;

test('§ckManyTicks: 12 ticks at once all reach this screen, 4 reads at a time at most', async () => {
  const w = load(ids(12), []);
  ids(12).forEach((id) => w.change(row(id)));
  await w.settle();
  assert.equal(ticked(w), 12);
  assert.equal(w.calls.filter((p) => /updated_since=/.test(p)).length, 1);
  assert.equal(w.calls.length, 13);
  assert.ok(w.peak.n <= 4, 'peak ' + w.peak.n);
});

test('§ckManyTicks: bookings the list carries are not read again', async () => {
  const w = load(ids(12), ids(10));
  ids(12).forEach((id) => w.change(row(id)));
  await w.settle();
  assert.equal(ticked(w), 12);
  assert.deepEqual(w.calls.slice(1).sort(), ['/v1/bookings/b10', '/v1/bookings/b11']);
});

test('§ckManyTicks: 8 or fewer are read one by one, with no list, as before', async () => {
  const w = load(ids(8), []);
  ids(8).forEach((id) => w.change(row(id)));
  await w.settle();
  assert.equal(ticked(w), 8); assert.equal(w.calls.length, 8);
});
