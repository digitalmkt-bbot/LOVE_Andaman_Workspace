// §bopCalm (2026-12-27) · owner: "ช้ามาก ทั้งหน้าของ Operation". Another desk's save made the open Boat Operation page drop its
// figures and ask the whole range again at once, every time, also over a read still on its way.
//   node --test test/unit/ops-bop-calm.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const SRC = fs.readFileSync('allotment_v2/js/ops/71-ops-boat-operation.js', 'utf8');
const D = '2026-12-27';
const tick = async () => { for (let i = 0; i < 20; i++) await new Promise((r) => setImmediate(r)); };

function harness() {
  const st = { reads: 0, release: [], writeFns: [], changeFns: [], timers: [], draws: 0, view: 'operation' };
  const O = {
    enabled: () => true, busy: () => false, activeView: () => st.view, today: () => D,
    onWrite(f) { st.writeFns.push(f); }, onChange(f) { st.changeFns.push(f); },
    shift: (d, n) => { const x = new Date(d + 'T00:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); },
    get: (path) => new Promise((res) => {
      if (path === '/v1/fleet/boat-operation') { const k = ++st.reads; st.release.push(() => res({ days: [{ date: D, k, assigned: [], available: [], unavailable: [], free_by_pier: {} }] })); }
      else res({ days: [] });
    }),
  };
  const ctx = {
    console, Promise, Date, JSON, Math, Object, Array, String, Number, Error, RegExp, Set, Map,
    setTimeout: (f, ms) => { if (ms >= 400) st.timers.push({ f, ms }); else setImmediate(f); return 1; }, clearTimeout() {}, laOps: O,
    BOATS: [], ROUTES: [], SB_BOOKINGS: [], _bop2: { pier: 'all', selDate: D },
    bop2GetDates: () => [D], renderOp: () => { st.draws++; },
  };
  ctx.window = ctx;
  vm.createContext(ctx);
  vm.runInContext(SRC, ctx);
  st.remote = () => { st.changeFns.forEach((f) => f({ kind: 'booking', entity_id: 'x' })); st.writeFns.forEach((f) => f('remote:booking')); };
  st.own = () => st.writeFns.forEach((f) => f('trip-boat'));
  st.answer = async () => { st.release.splice(0).forEach((f) => f()); await tick(); };
  return { ctx, st };
}

test('another desk\'s saves: no read at once, one read after the wait, however many saves', async () => {
  const { ctx, st } = harness();
  ctx.renderOp(); await tick(); await st.answer();
  assert.equal(st.reads, 1);
  for (let i = 0; i < 6; i++) { st.remote(); await tick(); }
  assert.equal(st.reads, 1, 'nothing asked at once');
  assert.equal(st.timers.length, 1, 'one wait');
  assert.ok(st.timers[0].ms >= 400 && st.timers[0].ms <= 30000);
  ctx.renderOp(); await tick();
  assert.equal(st.reads, 1, 'a draw meanwhile keeps the figures it holds');
  st.timers.shift().f(); await tick();
  assert.equal(st.reads, 2, 'read once after the wait');
});

test('a save by another desk during that read: the answer is kept, and one more read waits', async () => {
  const { ctx, st } = harness();
  ctx.renderOp(); await tick(); await st.answer();
  st.remote(); await tick(); st.timers.shift().f(); await tick();          // read 2 on its way
  st.remote(); st.remote(); await tick();
  assert.equal(st.reads, 2, 'no read on top of the one on its way');
  const draws = st.draws;
  await st.answer();
  assert.ok(st.draws > draws, 'the answer is drawn, not thrown away');
  assert.equal(st.reads, 2);
  assert.equal(st.timers.length, 1, 'the next read waits');
});

test('this window\'s own save still drops and asks at once', async () => {
  const { ctx, st } = harness();
  ctx.renderOp(); await tick(); await st.answer();
  st.own(); await tick();
  assert.equal(st.reads, 2);
});

test('page not open: another desk\'s save asks nothing, the next draw reads', async () => {
  const { ctx, st } = harness();
  ctx.renderOp(); await tick(); await st.answer();
  st.view = 'booking'; st.remote(); await tick();
  assert.equal(st.reads, 1); assert.equal(st.timers.length, 0);
  st.view = 'operation'; ctx.renderOp(); await tick();
  assert.equal(st.reads, 2);
});

test('§calmFast · another desk\'s save while this window\'s own read is on its way is not lost', async () => {
  const { ctx, st } = harness();
  ctx.renderOp(); await tick(); await st.answer();
  st.own(); await tick();                                   // own save: read 2 on its way
  assert.equal(st.reads, 2);
  st.remote(); await tick();                                // another desk saves meanwhile
  st.timers.shift().f(); await tick();                      // the wait ends while read 2 is still out
  assert.equal(st.reads, 2, 'no read on top');
  assert.equal(st.timers.length, 1, 'it waits again instead of forgetting');
  await st.answer();
  st.timers.shift().f(); await tick();
  assert.equal(st.reads, 3, 'read again once the own read is back');
});
