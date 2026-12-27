// §heldOnly (2026-12-27), booking/bookingV2LoadFromOpsBackend.js · a re-confirm or a document check alone by another desk is read
// again only by the windows that hold that booking; every other change is read by every window, as before.
//   node --test test/unit/ops-held-only.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const SOURCE = fs.readFileSync('allotment_v2/js/booking/bookingV2LoadFromOpsBackend.js', 'utf8');

function load(held) {
  const calls = [], changeHooks = [];
  const ctx = {
    console: { log() {}, warn() {} }, Promise, Date, Object, Array, Math, encodeURIComponent, String, Number,
    setTimeout: (fn) => { Promise.resolve().then(fn); return 1; }, clearTimeout() {},
    SB_BOOKINGS: held.map((id) => ({ id: 'legacy-' + id, opsId: id })),
    bookingV2FromOpsBooking: (b) => ({ id: 'legacy-' + b.id, opsId: b.id, docCheck: b.doc_check || null }),
  };
  ctx.window = ctx;
  ctx.LA_LEGACY_UNAVAILABLE = true;
  ctx.laOps = {
    onWrite() {}, onChange: (fn) => changeHooks.push(fn),
    onlyOf: (c) => (c && c.kind === 'booking' && c.action === 'updated' && (c.only === 'reconfirm' || c.only === 'doc_check') ? c.only : ''),
  };
  ctx.laOpsFetch = (path) => {
    calls.push(path);
    const id = decodeURIComponent(path.split('/').pop());
    return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve({ id, doc_check: { status: 'verified' } }) });
  };
  vm.createContext(ctx);
  vm.runInContext(SOURCE, ctx);
  ctx.bookingV2OpsAttachWriteInvalidation();
  const settle = async () => { for (let i = 0; i < 30; i++) await new Promise((r) => setImmediate(r)); };
  return { ctx, calls, settle, change: (c) => changeHooks.forEach((fn) => fn(c)) };
}
const row = (id, over) => ({ kind: 'booking', entity_id: id, action: 'updated', changed_by: 'other', changed_at: '2026-12-27T08:01:00Z', ...over });

test('§heldOnly: a document check or re-confirm alone is read only by a window that holds the booking', async () => {
  const w = load(['b1']);
  w.change(row('b1', { only: 'doc_check' }));
  w.change(row('b2', { only: 'doc_check' }));
  w.change(row('b3', { only: 'reconfirm' }));
  await w.settle();
  assert.deepEqual(w.calls, ['/v1/bookings/b1']);
  assert.equal(w.ctx.SB_BOOKINGS.length, 1);                          // the others were not brought into this window
  assert.equal(w.ctx.SB_BOOKINGS[0].docCheck.status, 'verified');     // the one it holds is up to date
});

test('§heldOnly: 100 document checks on bookings this window never loaded ask the server nothing (100 reads before)', async () => {
  const w = load([]);
  for (let i = 0; i < 100; i++) { w.change(row('x' + i, { only: 'doc_check' })); await w.settle(); }
  assert.equal(w.calls.length, 0);
});

test('§heldOnly: any other change is read by every window, held or not, as before', async () => {
  for (const over of [{}, { only: null }, { only: 'something-new' }, { action: 'created', only: 'doc_check' }]) {
    const w = load([]);
    w.change(row('b9', over));
    await w.settle();
    assert.deepEqual(w.calls, ['/v1/bookings/b9'], JSON.stringify(over));
  }
});

test('§heldOnly: the check-in screen\'s early mark follows the same rule', async () => {
  const w = load(['b1']);
  const skipped = row('b2', { only: 'reconfirm' }), kept = row('b1', { only: 'reconfirm' }), plain = row('b5', {});
  [skipped, kept, plain].forEach((c) => w.ctx._opsRemoteBookingMark(c));
  assert.deepEqual([skipped.__bookingRead, kept.__bookingRead, plain.__bookingRead], [true, true, true]);
  await w.ctx._opsRemoteBookingsFlush();
  await w.settle();
  assert.deepEqual(w.calls.slice().sort(), ['/v1/bookings/b1', '/v1/bookings/b5']);
});
