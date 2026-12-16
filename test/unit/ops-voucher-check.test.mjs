import assert from 'node:assert/strict';
import test from 'node:test';
import { plain, runtime } from './fe-harness.mjs';

function bookingForm(handlers) {
  const draft = { voucherRef: 'VC-123', trips: [] };
  const state = { editingId: 'local-booking', newBooking: draft };
  const commits = [], painted = [];
  let nextTimer = 0;
  const liveTimers = new Map();
  const app = runtime({
    files: ['40-ops-bookings.js', '91-ops-booking-check.js'],
    handlers,
    globals: {
      _bkV2: state,
      SB_BOOKINGS: [{ id: state.editingId, opsId: 'server-booking' }],
      bookingV2CommitBooking() { commits.push(plain(app.ctx.bookingV2FindDuplicateBookings(draft, state.editingId, true))); },
      bookingV2FindDuplicateBookings() { return []; },
      bookingV2VoucherLiveCheck(value) { painted.push(value); },
      setTimeout(fn, ms) {
        if (ms === 300) { liveTimers.set(++nextTimer, fn); return nextTimer; }
        return 0;
      },
      clearTimeout(id) { liveTimers.delete(id); },
    },
  });
  return {
    ...app, draft, state, commits, painted,
    type(value) { draft.voucherRef = value; app.ctx.bookingV2VoucherLiveCheck(value); },
    flushTyping() { const callbacks = [...liveTimers.values()]; liveTimers.clear(); callbacks.forEach((fn) => fn()); },
  };
}

test('the complete duplicate precheck passes its warning to Save without another voucher lookup', async () => {
  const duplicate = { booking_id: 'other-booking', voucher_ref: 'VC-123', reasons: ['Same voucher'] };
  const app = bookingForm({
    'POST /v1/bookings/check': { body: { warnings: [{ code: 'possible_duplicate', duplicates: [duplicate] }] } },
  });
  await app.ctx.bookingV2CommitBooking('confirmed');
  assert.deepEqual(app.requests.map((r) => r.path), ['/v1/bookings/check']);
  assert.equal(app.requests[0].body.booking_id, 'server-booking');
  assert.equal(app.commits[0][0].bk.id, 'other-booking');
});

test('Save keeps the voucher lookup fallback when the precheck fails', async () => {
  const app = bookingForm({
    'POST /v1/bookings/check': { status: 503 },
    'GET /v1/bookings': { body: { bookings: [] } },
  });
  await app.ctx.bookingV2CommitBooking('confirmed');
  assert.deepEqual(app.requests.map((r) => r.path), ['/v1/bookings/check', '/v1/bookings?voucher_ref=VC-123&limit=100']);
  assert.deepEqual(app.commits, [[]]);
});

test('typing waits for the latest voucher text, and an older answer cannot repaint the warning', async () => {
  const finish = new Map();
  const app = bookingForm({
    'GET /v1/bookings': (_, path) => new Promise((resolve) => finish.set(path, resolve)),
  });
  for (const value of ['V', 'VC', 'VC-1']) app.type(value);
  assert.equal(app.requests.length, 0);
  app.flushTyping();
  assert.deepEqual(app.requests.map((r) => r.path), ['/v1/bookings?voucher_ref=VC-1&limit=100']);

  app.type('VC-123');
  app.flushTyping();
  finish.get(app.requests[1].path)({ body: { bookings: [] } });
  await app.settle();
  finish.get(app.requests[0].path)({ body: { bookings: [] } });
  await app.settle();
  assert.deepEqual(app.painted, ['V', 'VC', 'VC-1', 'VC-123', 'VC-123']);
});

test('a precheck response cannot save a newly opened form', async () => {
  let finish;
  const app = bookingForm({ 'POST /v1/bookings/check': () => new Promise((resolve) => { finish = resolve; }) });
  const pending = app.ctx.bookingV2CommitBooking('confirmed');
  app.state.newBooking = { voucherRef: 'VC-456' };
  finish({ body: { warnings: [] } });
  await pending;
  assert.deepEqual(app.commits, []);
});
