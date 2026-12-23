import assert from 'node:assert/strict';
import { test } from 'node:test';
import fs from 'node:fs';
import vm from 'node:vm';

// §lkPart (2026-12-23): a quiet re-read of the seat locks asks for the locks from yesterday on and keeps the older rows of the last
// whole read; the whole list (9.4 MB on production) is read at the start, after a lock write here, and every FULL_MS. ops/30-ops-locks.js.
const src = (f) => fs.readFileSync(f, 'utf8').split('\r\n').join('\n');
const between = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i + a.length); assert.ok(i >= 0 && j > i, `${a} .. ${b}`); return s.slice(i, j); };
const file = src('allotment_v2/js/ops/30-ops-locks.js');
const block = between(file, '  var FULL_MS = ', '  /* a whole-boat hold shows on Boat Operation');

function world(server) {
  let now = Date.parse('2026-12-23T04:00:00Z');
  const asked = [], A = [];
  const ctx = vm.createContext({
    Date: Object.assign(function (v) { return new Date(v); }, { now: () => now }), Promise, Array, String, console: { log() {}, warn() {} },
    window: {}, locks: () => A, build: (rows) => rows.map((r) => ({ id: r.id, date: r.service_date, used: r.used })),
    markHolds: () => {}, holdsSig: () => '', O: { today: () => '2026-12-23', get: async (path, q) => {
      if (path !== '/v1/seat-locks') return path.endsWith('groups') ? { seat_lock_groups: [] } : null;
      asked.push(q.from || 'all');
      return { seat_locks: server().filter((r) => !q.from || r.service_date >= q.from).map((r) => ({ ...r })) };
    } },
  });
  vm.runInContext('var ready = false, loading = null, again = false, lastLoadAt = 0, sweepData = null, holdSig = null;\n' + block, ctx);
  return { ctx, asked, A, tick: (ms) => { now += ms; } };
}
const row = (id, d, used = 0) => ({ id, service_date: d, used });

test('the first read is the whole list; a quiet re-read asks from yesterday on and keeps the older rows', async () => {
  let rows = [row('old', '2026-12-01', 3), row('yest', '2026-12-22', 1), row('today', '2026-12-23', 2), row('next', '2026-12-30')];
  const w = world(() => rows);
  await w.ctx.load(true);
  assert.deepEqual(w.asked, ['all'], 'nothing kept yet: the whole list even when asked quietly');
  assert.equal(w.A.length, 4);
  rows = [row('old', '2026-12-01', 9), row('yest', '2026-12-22', 5), row('today', '2026-12-23', 7), row('new', '2026-12-24', 1)];
  w.tick(60_000); await w.ctx.load(true);
  assert.deepEqual(w.asked, ['all', '2026-12-22']);
  const by = Object.fromEntries(w.A.map((l) => [l.id, l.used]));
  assert.deepEqual(by, { old: 3, yest: 5, today: 7, new: 1 }, 'from yesterday on is the server\'s now (a deleted lock is gone, a new one is in); older rows are kept');
});

test('a lock write here (not quiet) and kept rows older than 10 minutes read the whole list', async () => {
  const rows = [row('old', '2026-12-01'), row('today', '2026-12-23')];
  const w = world(() => rows);
  await w.ctx.load(false); await w.ctx.load(true); await w.ctx.load(false);
  assert.deepEqual(w.asked, ['all', '2026-12-22', 'all']);
  w.tick(9 * 60_000); await w.ctx.load(true);
  w.tick(2 * 60_000); await w.ctx.load(true);
  assert.deepEqual(w.asked.slice(3), ['2026-12-22', 'all']);
  assert.equal(w.A.length, 2);
});

test('a whole read asked for while a part read is in flight is not lost', async () => {
  const rows = [row('old', '2026-12-01'), row('today', '2026-12-23')];
  const w = world(() => rows);
  await w.ctx.load(false);
  const p = w.ctx.load(true); w.ctx.load(false);
  await p;
  assert.deepEqual(w.asked, ['all', '2026-12-22', 'all']);
});
