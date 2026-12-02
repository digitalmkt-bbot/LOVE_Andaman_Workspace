// §ckFresh / §ckIntent (2026-12-02) · "กด Status เป็น checking แล้ว บาง booking เด้งกลับเป็น Standby".
// 1. A day re-read that started before a tick (van arrival → refresh) landed after the tick's answer and put the row back to Standby:
//    a check-in answer of the last seconds is put back over any booking copy merged after it.
// 2. The server's check-in command is a toggle: picking "Check-in" on a row drawn from an old copy unticked it.
//    When the server's record of that slot answers the other way, the press is sent once more.
//   node --test test/unit/ops-checkin-fresh.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const SOURCE = fs.readFileSync('allotment_v2/js/ops/36-ops-checkin-cmds.js', 'utf8');

function tripAnswer(ticked, slot = 0) {
  return { id: 'trip1', service_date: '2026-12-02',
    operations: { checkins: { van: [{ kind: 'van', slot, checked_in_at: ticked ? '2026-12-02T00:05:52Z' : null }], pier: [] } } };
}

function runtime({ serverTicked = false } = {}) {
  let srv = serverTicked;
  const calls = [];
  const merged = [];
  const O = {
    enabled: () => true,
    queue: (fn) => Promise.resolve().then(fn),
    call: async (method, path) => { calls.push(path); srv = !srv; return { trip: tripAnswer(srv), warnings: [] }; },
    wrote() {}, fail(t, e) { throw e; }, toast() {},
  };
  const bk = { id: 'BK-1', opsId: 'bk_1', trips: [{ date: '2026-12-02', opsTripId: 'trip1' }], ops: {} };
  let local = {};                                       // what the screen shows (ckRead)
  const window = {
    laOps: O, SB_BOOKINGS: [bk],
    __laOpsDayActionsCompat: {
      parseCheckinKindAndSlot: (k) => { const m = /^(van|pier)(?:#(\d+))?$/.exec(k); return { kind: m[1], slot: m[2] ? +m[2] : 0 }; },
      mergeTripOperations: (b, date, trip) => { merged.push(trip); const r = trip.operations.checkins.van[0]; local = { at: r.checked_in_at }; },
    },
    ckRead: () => local, ckGuard: () => true, _ckBase: () => 'van',
    ckToggle: () => 'legacy', ckEventUndo() {}, ckStep() {}, ckEvSave() {}, ckBackSave() {}, ckTrySave() {}, ckSelfSave() {},
    ckPierReinstate() {}, ckReasonSave() {}, pckStageSet() {}, vckSetFlow() {},
    scrollTo() {},
  };
  const document = { getElementById: () => null };
  vm.runInNewContext(SOURCE, { window, document, SB_BOOKINGS: window.SB_BOOKINGS, console, Object, Array, String, Number, JSON, Date, Promise, encodeURIComponent, Math });
  return { window, O, bk, calls, merged, setLocal: (v) => { local = v; }, getLocal: () => local };
}

test('screen shows Standby, server already ticked: one pick of Check-in ends ticked (sent twice)', async () => {
  const rt = runtime({ serverTicked: true });
  rt.setLocal({});                                      // stale copy: not ticked
  await rt.window.ckToggle('BK-1', '2026-12-02', 'van');
  assert.equal(rt.calls.length, 2, 'the press is sent again once');
  assert.ok(rt.getLocal().at, 'row ends checked in');
});

test('screen and server agree: one press, one call', async () => {
  const rt = runtime({ serverTicked: false });
  rt.setLocal({});
  await rt.window.ckToggle('BK-1', '2026-12-02', 'van');
  assert.equal(rt.calls.length, 1);
  assert.ok(rt.getLocal().at);
});

test('untick on purpose stays one call', async () => {
  const rt = runtime({ serverTicked: true });
  rt.setLocal({ at: 'x' });
  await rt.window.ckToggle('BK-1', '2026-12-02', 'van');
  assert.equal(rt.calls.length, 1);
  assert.equal(rt.getLocal().at, null);
});

test('a booking copy merged right after the tick gets the tick back', async () => {
  const rt = runtime({ serverTicked: false });
  rt.setLocal({});
  await rt.window.ckToggle('BK-1', '2026-12-02', 'van');
  rt.setLocal({});                                      // the day's re-read (started before the tick) lands: Standby again
  const n = rt.merged.length;
  assert.equal(rt.O.ckFreshReapply(rt.bk), true);
  assert.equal(rt.merged.length, n + 1);
  assert.ok(rt.getLocal().at, 'the answer is put back');
});

test('an answer older than the window is not put back', async () => {
  const rt = runtime({ serverTicked: false });
  rt.setLocal({});
  const realNow = Date.now;
  await rt.window.ckToggle('BK-1', '2026-12-02', 'van');
  try {
    Date.now = () => realNow() + 16000;
    assert.equal(rt.O.ckFreshReapply(rt.bk), false);
  } finally { Date.now = realNow; }
});
