import assert from 'node:assert/strict';
import { test } from 'node:test';
import { runtime } from './fe-harness.mjs';

// §writeTimeout (2026-11-30), allotment_v2/js/ops/00-ops-core.js.
function rt(handlers = {}) {
  const timers = [];
  let now = 1_000_000;
  class FakeDate extends Date { static now() { return now; } }
  const r = runtime({ handlers, globals: {
    AbortController, Date: FakeDate,
    setTimeout: (fn, ms) => { const t = { fn, ms, on: true }; timers.push(t); return t; },
    clearTimeout: (t) => { if (t) t.on = false; },
  } });
  const fire = (ms) => timers.filter((t) => t.on && t.ms === ms).forEach((t) => { t.on = false; t.fn(); });
  return { ...r, timers, fire, tick: (ms) => { now += ms; } };
}
const settle = async () => { for (let i = 0; i < 30; i++) await new Promise((r) => setImmediate(r)); };

test('§writeTimeout: a write with no answer is given up after 60 s and the next queued write still runs', async () => {
  const r = rt();
  const sent = [];
  r.ctx.laOpsFetch = (path, opts) => {
    sent.push(opts.method + ' ' + path);
    if (path === '/hang') return new Promise((_, bad) => { opts.signal.addEventListener('abort', () => bad(Object.assign(new Error('aborted'), { name: 'AbortError' }))); });
    return Promise.resolve({ status: 200, ok: true, text: async () => '{"ok":true}' });
  };
  let first = null, second = null;
  r.O.queue(() => r.O.post('/hang', {})).catch((e) => { first = e; });
  r.O.queue(() => r.O.post('/next', {})).then((j) => { second = j; });
  await settle();
  assert.deepEqual(sent, ['POST /hang']);            // the second write waits behind the first
  assert.equal(r.O.pending(), 2);
  r.fire(60000);
  await settle();
  assert.equal(first && first.code, 'timeout');
  assert.equal(first.name, 'LaOpsError');
  assert.deepEqual(sent, ['POST /hang', 'POST /next']);
  assert.deepEqual(JSON.parse(JSON.stringify(second)), { ok: true });
  assert.equal(r.O.pending(), 0);
});

test('§writeTimeout: an answered write clears its timer, and a read has no time limit', async () => {
  const r = rt({ 'POST /a': { body: { ok: 1 } }, 'GET /b': { body: { ok: 2 } } });
  await r.O.post('/a', {});
  assert.equal(r.timers.filter((t) => t.on && t.ms === 60000).length, 0);
  await r.O.get('/b');
  assert.equal(r.timers.filter((t) => t.ms === 60000).length, 1);   // only the write ever set one
});

test('§writeTimeout: a network failure that is not the time limit passes through unchanged', async () => {
  const r = rt();
  r.ctx.laOpsFetch = () => Promise.reject(new TypeError('Failed to fetch'));
  await assert.rejects(() => r.O.post('/x', {}), (e) => e instanceof TypeError && e.code === undefined);
});


// §readCalm (2026-11-30), allotment_v2/js/ops/83-ops-fleet-server.js: a failed van-jobs day is not asked again by every redraw.
test('§readCalm: Transfer Fleet asks a failed day again only after 15 s', async () => {
  let n = 0, ok = false;
  const timers = []; let now = 5_000_000;
  class FakeDate extends Date { static now() { return now; } }
  const r = runtime({
    handlers: { 'GET /operations/van-jobs': () => { n++; return ok ? { body: { jobs: [{ van_id: 'v1', bookings: 2, pax: 5, has_out: true }] } } : { status: 500, body: { message: 'boom' } }; } },
    globals: { Date: FakeDate, vehJobsFor: () => ({ v1: { bk: 9, pax: 9 } }), renderVehicles: () => {} },
  });
  r.O.vanJobs = { cellOf: () => null };   // the adapter only loads beside the van jobs one
  r.load('83-ops-fleet-server.js');
  const ask = async () => { const out = r.ctx.vehJobsFor('2026-12-01'); await settle(); return JSON.parse(JSON.stringify(out)); };
  assert.deepEqual(await ask(), { v1: { bk: 9, pax: 9 } });     // not loaded yet: the legacy counts
  assert.equal(n, 1);
  await ask(); await ask(); await ask();
  assert.equal(n, 1, 'three redraws after the failure send nothing');
  now += 15001; ok = true;
  await ask();
  assert.equal(n, 2);
  assert.deepEqual(await ask(), { v1: { bk: 2, pax: 5 } });     // the server's counts once the read works
  assert.equal(n, 2);
});
