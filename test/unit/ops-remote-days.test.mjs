// §remoteDays · another person's save that names its days drops only those days from the Travel Summary caches;
// this window's own writes, and changes that name no days, drop everything as before.
//   node --test test/unit/ops-remote-days.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { load, DATE } from './travelsum-harness.mjs';

const CORE = fs.readFileSync('allotment_v2/js/ops/00-ops-core.js', 'utf8');

test('writeDays: remote change with route_days → its dates; own write or no days → null', () => {
  const ctx = { console, window: {}, document: {}, sessionStorage: { getItem() { return null; } }, localStorage: { getItem() { return null; } }, setTimeout, clearTimeout, Promise, Date, JSON, Math };
  ctx.window = ctx;
  vm.createContext(ctx);
  try { vm.runInContext(CORE, ctx); } catch (_) {}
  const O = ctx.laOps;
  assert.ok(O && O.writeDays, 'laOps.writeDays exists');
  O.changed({ kind: 'booking', route_days: [{ service_date: '2026-12-01' }, { service_date: '2026-12-01' }, { service_date: '2026-12-02' }] });
  assert.deepEqual([...O.writeDays('remote:booking')], ['2026-12-01', '2026-12-02']);
  assert.equal(O.writeDays('cot-decision'), null, 'own write drops all');
  O.changed({ kind: 'route' });
  assert.equal(O.writeDays('remote:route'), null, 'no days named drops all');
});

test('Travel Summary keeps its day when another person saves another day; drops it for its own day', async () => {
  const h = load({}, {});
  const fire = (kind, days) => { h.ctx.writeDaysAns = days; h.ctx.writeFns.forEach((fn) => fn(kind)); };
  await h.ctx.window.renderTravelSum();
  const reads = () => h.calls.filter((c) => c[0] === '/v1/reports/travel-summary').length;
  const n0 = reads();
  fire('remote:booking', ['2099-01-01']);
  await h.ctx.window.renderTravelSum();
  assert.equal(reads(), n0, 'other day: drawn from what is held, no new read');
  fire('remote:booking', [DATE]);
  await h.ctx.window.renderTravelSum();
  assert.equal(reads(), n0 + 1, 'own day: read again');
  fire('cot-decision', null);
  await h.ctx.window.renderTravelSum();
  assert.equal(reads(), n0 + 2, 'own write: read again');
});
