// §wxLive (ops/27-ops-weather.js): a trip cancelled or re-opened on another desk shows without a reload.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const SOURCE = fs.readFileSync('allotment_v2/js/ops/27-ops-weather.js', 'utf8');
const row = (id, date, reason) => ({ id, route_id: 'r1', service_date: date, reason, closed_at: '2026-12-24T14:18:36Z' });
const change = (date, kind = 'weather_closure') => ({ kind, route_days: [{ route_id: 'r1', service_date: date }], changed_by: 'RNG01' });

function boot(closures, answer, view = 'operation') {
  const gets = [], draws = [], timers = []; let feed = null;
  const O = {
    enabled: () => true, busy: () => false, activeView: () => view, today: () => '2026-12-24', shift: (d) => d,
    get: (p, q) => { gets.push({ p, q: { ...q } }); return Promise.resolve(answer()); },
    onChange: (fn) => { feed = fn; }, onWrite: () => {}, redrawLater: (n) => draws.push(n), queue: (f) => f(), fail: () => {}, toast: () => {},
  };
  const window = { laOps: O, bookingV2RedrawForData: () => draws.push('booking') };
  const ctx = { window, document: { getElementById: () => null, addEventListener: () => {} }, console, SB_WEATHER_CLOSURES: closures, SB_BOOKINGS: [], ROUTES: [],
    setTimeout: (f) => { timers.push(f); return timers.length; }, clearTimeout: () => {} };
  vm.runInNewContext(SOURCE, ctx);
  timers.length = 0;
  const run = async () => { for (const f of timers.splice(0)) await f(); };
  return { gets, draws, run, timers, send: (c) => feed(c) };
}

test('two trips cancelled elsewhere: one read, both held, one board draw; other days stay', async () => {
  const held = [{ routeId: 'r1', date: '2026-12-19', opsId: 'wx19', reason: 'minpax', note: '' }];
  const b = boot(held, () => ({ weather_closures: [row('wx26', '2026-12-26', 'minpax'), row('wx27', '2026-12-27', 'boat')] }));
  b.send(change('2026-12-26')); b.send(change('2026-12-27'));
  await b.run();
  assert.equal(b.gets.length, 1);
  assert.deepEqual(b.gets[0].q, { from: '2026-12-26', to: '2026-12-27' });
  assert.deepEqual(held.map((c) => c.date + ' ' + c.reason).sort(), ['2026-12-19 minpax', '2026-12-26 minpax', '2026-12-27 boat']);
  assert.deepEqual(b.draws, ['renderOp']);
});

test('a trip re-opened elsewhere goes back to running', async () => {
  const held = [{ routeId: 'r1', date: '2026-12-27', opsId: 'wx27', reason: 'boat', note: '' }];
  const b = boot(held, () => ({ weather_closures: [] }));
  b.send(change('2026-12-27')); await b.run();
  assert.equal(held.length, 0);
  assert.deepEqual(b.draws, ['renderOp']);
});

test('a follow-up only change does not draw; other kinds do not read', async () => {
  const held = [];
  const b = boot(held, () => ({ weather_closures: [row('wx27', '2026-12-27', 'boat')] }));
  b.send(change('2026-12-27')); await b.run();
  b.send(change('2026-12-27')); await b.run();
  assert.deepEqual(b.draws, ['renderOp']);
  b.send(change('2026-12-27', 'booking'));
  assert.equal(b.timers.length, 0);
});

test('the booking screen draws through its own redraw', async () => {
  const b = boot([], () => ({ weather_closures: [row('wx27', '2026-12-27', 'boat')] }), 'booking');
  b.send(change('2026-12-27')); await b.run();
  assert.deepEqual(b.draws, ['booking']);
});
