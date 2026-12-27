// §ckCalm (2026-12-27) · van check-in and pier check-in: another desk's save no longer makes the open sheet read at once / on top of
// a read that is out; this window's own write still does.   node --test test/unit/ops-checkin-calm.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const tick = async () => { for (let i = 0; i < 20; i++) await new Promise((r) => setImmediate(r)); };
function harness(file, path, extra) {
  const st = { reads: 0, release: [], writeFns: [], timers: [], view: 'piercheckin' };
  const O = {
    enabled: () => true, busy: () => false, activeView: () => st.view, redrawLater() {}, onWrite(f) { st.writeFns.push(f); }, onChange() {},
    get: (p) => new Promise((res) => { if (p === path) { const k = ++st.reads; st.release.push(() => res({ rows: [], k })); } else res({}); }),
  };
  const ctx = {
    console, Promise, Date, JSON, Math, Object, Array, String, Number, Error, RegExp, Set, Map,
    setTimeout: (f, ms) => { if (ms >= 400) st.timers.push({ f, ms }); else setImmediate(f); return 1; }, clearTimeout() {}, laOps: O,
    document: { getElementById: (id) => (id === 'vancheckin-host' ? { id, offsetParent: {}, querySelector: () => null, querySelectorAll: () => [], setAttribute() {}, getAttribute: () => null, removeAttribute() {} } : null), querySelector: () => null, querySelectorAll: () => [] },
    SB_BOOKINGS: [], ...extra,
  };
  ctx.window = ctx;
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync('allotment_v2/js/ops/' + file, 'utf8'), ctx);
  st.remote = () => st.writeFns.forEach((f) => f('remote:booking'));
  st.own = () => st.writeFns.forEach((f) => f('booking'));
  st.answer = async () => { st.release.splice(0).forEach((f) => f()); await tick(); };
  return { ctx, st, O };
}

test('van check-in: other desks\' saves read once after a wait, not on top of a read that is out', async () => {
  const { st, O } = harness('74-ops-van-checkin.js', '/v1/van-checkin', { _vanCkDate: '2026-12-27', _vckRoute: '', _vckFam: '', _vckQ: '' });
  O.vanCheckin.ensure('2026-12-27'); await tick();
  assert.equal(st.reads, 1);
  for (let i = 0; i < 5; i++) { st.remote(); await tick(); }
  assert.equal(st.reads, 1, 'nothing on top of the read that is out');
  await st.answer();
  while (st.timers.length && st.reads < 2) { st.timers.shift().f(); await tick(); }
  assert.equal(st.reads, 2, 'one read after the wait');
  await st.answer();
  assert.equal(O.vanCheckin.current().data.k, 2);
});

test('van check-in: this window\'s own write drops and reads at once', async () => {
  const { st, O } = harness('74-ops-van-checkin.js', '/v1/van-checkin', { _vanCkDate: '2026-12-27', _vckRoute: '', _vckFam: '', _vckQ: '' });
  O.vanCheckin.ensure('2026-12-27'); await tick(); await st.answer();
  st.own(); await tick();
  assert.equal(st.reads, 2);
});

test('pier check-in: a save by another desk during the read: next read waits; own write: at once', async () => {
  const { st, O } = harness('74-ops-pier-service.js', '/v1/pier-checkin', { pckDate: () => '2026-12-27' });
  O.pierService.ensure('2026-12-27'); await tick();
  st.remote(); await tick();
  await st.answer();
  assert.equal(st.reads, 1, 'not at once');
  assert.equal(st.timers.length, 1);
  assert.ok(st.timers[0].ms >= 400 && st.timers[0].ms <= 30000);
  st.timers.shift().f(); await tick();
  assert.equal(st.reads, 2);
  st.own(); await tick();                 // own write while read 2 is out
  await st.answer(); await tick();
  assert.equal(st.reads, 3, 'own write: read again at once');
});
