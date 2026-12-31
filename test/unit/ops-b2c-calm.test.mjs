import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

/* §b2cCalm · the two B2C lists are read at most once a minute on other people's booking changes, each window at its own moment */
const SRC = fs.readFileSync('allotment_v2/js/ops/44-ops-b2c-health.js', 'utf8');

function runtime() {
  const calls = [], hooks = []; let now = 1_000_000, timers = [];
  const O = { enabled: () => true, busy: () => false, onChange: (f) => hooks.push(f), queue: (f) => f(), fail() {}, toast() {},
    get: async (p) => { calls.push(p); return p.includes('unreviewed') ? { count: 0, items: [] } : { held_orders: [], issues: [], counts: {}, signature: '' }; } };
  const w = { laOps: O };
  const D = function () {}; D.now = () => now;
  const ctx = { window: w, console, Promise, JSON, Math: Object.assign(Object.create(Math), { random: () => 0.5 }), Number, String, Object, Array, Date: D, encodeURIComponent,
    setTimeout: (f, ms) => { timers.push({ f, at: now + ms }); return timers.length; }, clearTimeout: (i) => { if (timers[i - 1]) timers[i - 1].f = null; }, setInterval: () => 0 };
  vm.runInContext(SRC, vm.createContext(ctx));
  const flush = () => new Promise((r) => setImmediate(r));
  const go = async (ms) => { now += ms; const due = timers.filter((t) => t.f && t.at <= now); due.forEach((t) => { const f = t.f; t.f = null; f(); }); await flush(); await flush(); };
  const fire = (c) => hooks.forEach((f) => f(c));
  const n = (part) => calls.filter((p) => p.includes(part)).length;
  return { fire, go, n };
}

test('§b2cCalm: a burst of booking changes is one read of each list; the next read waits out the minute', async () => {
  const rt = runtime();
  for (let i = 0; i < 20; i++) rt.fire({ kind: 'booking', entity_id: 'b' + i });
  await rt.go(2900); assert.equal(rt.n('/v1/b2c/issues'), 0); assert.equal(rt.n('b2c-unreviewed'), 0);
  await rt.go(3000);                                   // 3 s + this window's spread (2.5 s)
  assert.equal(rt.n('/v1/b2c/issues'), 1); assert.equal(rt.n('b2c-unreviewed'), 1);
  for (let i = 0; i < 20; i++) { rt.fire({ kind: 'booking', entity_id: 'c' + i }); await rt.go(1000); }
  assert.equal(rt.n('/v1/b2c/issues'), 1, 'inside the minute: nothing more'); assert.equal(rt.n('b2c-unreviewed'), 1);
  await rt.go(45000);
  assert.equal(rt.n('/v1/b2c/issues'), 2, 'the changes of that minute are read together when it ends'); assert.equal(rt.n('b2c-unreviewed'), 2);
  await rt.go(120000); assert.equal(rt.n('/v1/b2c/issues'), 2, 'no change, no read');
  rt.fire({ kind: 'van_day', entity_id: 'x' }); await rt.go(10000); assert.equal(rt.n('/v1/b2c/issues'), 2);
  rt.fire({ kind: 'b2c_held_order', entity_id: 'h1' }); await rt.go(5600);
  assert.equal(rt.n('/v1/b2c/issues'), 3, 'after a quiet minute a change is read within seconds'); assert.equal(rt.n('b2c-unreviewed'), 2);
});
