import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';

const source = fs.readFileSync('allotment_v2/js/ops/90-ops-boot.js', 'utf8');
const tick = async () => { for (let i = 0; i < 12; i++) await new Promise(r => setImmediate(r)); };
function boot(view = 'dashboard', scoped = false) {
  let active = { dataset: { view } }, ready = false, release, reject;
  const calls = [], failures = [];
  const ctx = {
    console, Promise, setTimeout, requestAnimationFrame: fn => fn(), location: {},
    laPierScoped: () => scoped,
    document: { querySelector: () => active },
    nav(el) { active = el; calls.push('nav:' + el.dataset.view); },
    laOpsBootScreen: { show() {}, hide() {} },
    laOps: {
      enabled: () => true, state: {}, busy: () => false,
      catalogue: { load: async () => { calls.push('catalogue'); } },
      deployments: { load: async () => { calls.push('deployments'); }, markCharters() {} },
      locks: {
        isReady: () => ready,
        load: () => {
          calls.push('locks');
          return new Promise((resolve, no) => {
            release = () => { ready = true; resolve(); };
            reject = no;
          });
        },
      },
      fail: (title, e) => failures.push(e.message),
      later: Object.assign(() => {}, { open: async () => false, start() {}, whenDone() {} }),
    },
  };
  ctx.window = ctx;
  vm.runInNewContext(source, ctx);
  return { ctx, calls, failures, release: () => release(), reject: () => reject(new Error('offline')) };
}

test('Dashboard boot completes without downloading locks; Booking waits for them, once', async () => {
  const b = boot();
  await tick();
  assert.equal(b.ctx.laOps.state.loaded, true);
  assert.deepEqual(b.calls, ['catalogue', 'deployments', 'nav:dashboard']);
  const p = b.ctx.nav({ dataset: { view: 'booking' } });
  assert.equal(b.calls.filter(x => x === 'locks').length, 1);
  assert.ok(!b.calls.includes('nav:booking'));
  b.release();
  await p;
  assert.ok(b.calls.includes('nav:booking'));
  b.ctx.nav({ dataset: { view: 'operation' } });
  assert.equal(b.calls.filter(x => x === 'locks').length, 1);
});

test('Boat Operation waits for holds; a refused load keeps the destination closed and can retry', async () => {
  const b = boot();
  await tick();
  const p = b.ctx.nav({ dataset: { view: 'operation' } });
  b.reject();
  await p;
  assert.deepEqual(b.failures, ['offline']);
  assert.ok(!b.calls.includes('nav:operation'));
  const retry = b.ctx.nav({ dataset: { view: 'operation' } });
  b.release();
  await retry;
  assert.ok(b.calls.includes('nav:operation'));
});

test('returning to Dashboard cancels a pending destination without a second lock download', async () => {
  const b = boot();
  await tick();
  const p = b.ctx.nav({ dataset: { view: 'booking' } });
  b.ctx.nav({ dataset: { view: 'dashboard' } });
  b.release();
  await p;
  assert.ok(!b.calls.includes('nav:booking'));
});

test('a direct Booking landing retains locks before completing boot', async () => {
  const b = boot('booking');
  await tick();
  assert.notEqual(b.ctx.laOps.state.loaded, true);
  assert.deepEqual(b.calls, ['catalogue', 'deployments', 'locks']);
  b.release();
  await tick();
  assert.equal(b.ctx.laOps.state.loaded, true);
});

test('pier-scoped Dashboard retains its legacy lock/hold dependency', async () => {
  const b = boot('dashboard', true);
  await tick();
  assert.notEqual(b.ctx.laOps.state.loaded, true);
  assert.ok(b.calls.includes('locks'));
  b.release();
  await tick();
  assert.equal(b.ctx.laOps.state.loaded, true);
});

test('Dashboard booking drill-down does not set state or open details before locks arrive', async () => {
  let release;
  const calls = [];
  const ctx = {
    window: null, console,
    document: { querySelectorAll: () => [{ dataset: {}, classList: { contains: () => false } }] },
    _bkV2: { tab: 'cal' },
    nav: () => calls.push('nav'),
    bookingV2OpenDetail: id => calls.push('detail:' + id),
    laOps: {
      enabled: () => true,
      locks: {
        isReady: () => ready,
        ensureReady: () => new Promise(resolve => { release = () => { ready = true; resolve(); }; }),
      },
      fail() {},
    },
  };
  let ready = false;
  ctx.window = ctx;
  vm.runInNewContext(fs.readFileSync('allotment_v2/js/shared/laOpenBooking.js', 'utf8'), ctx);
  ctx.laOpenBooking({ tab: 'bytrip', date: '2026-12-07', detail: 'BK-test' });
  assert.equal(ctx._bkV2.tab, 'cal');
  assert.deepEqual(calls, []);
  release();
  await tick();
  assert.equal(ctx._bkV2.filterDate, '2026-12-07');
  assert.deepEqual(calls, ['nav', 'detail:BK-test']);
});
