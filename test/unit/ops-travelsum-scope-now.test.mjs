// §tsScopeNow · with a route chip on, the scoped travel-summary read goes out together with the whole-day read
// (not after the first draw), and the sheet is drawn once when both are in.
//   node --test test/unit/ops-travelsum-scope-now.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { load } from './travelsum-harness.mjs';

const SERVER = fs.readFileSync('allotment_v2/js/ops/74-ops-travel-server.js', 'utf8');

test('route chip on: both summary reads start before either answers; one draw', async () => {
  const h = load({ _tsRoute: 'r_pw' }, {});
  const get0 = h.ctx.laOps.get, gates = [], started = [];
  h.ctx.laOps.get = (path, q) => {
    if (path !== '/v1/reports/travel-summary') return get0(path, q);
    started.push(q && q.route_id ? 'scoped' : 'day');
    return new Promise((ok) => gates.push(() => ok(get0(path, q))));
  };
  h.ctx.laOps.activeView = () => 'travelsum';
  vm.runInContext(SERVER, h.ctx);
  let draws = 0;
  let html = '';
  const host = { style: {}, get innerHTML() { return html; }, set innerHTML(v) { html = v; if (v !== 'loading') draws++; }, get firstChild() { return html ? {} : null; } };
  h.ctx.document = { getElementById: (id) => (id === 'travelsum-host' ? host : null) };
  const p = h.ctx.window.renderTravelSum();
  await new Promise((r) => setTimeout(r, 5));
  assert.deepEqual(started.slice().sort(), ['day', 'scoped'], 'both reads are out at once');
  gates.splice(0).forEach((go) => go());   // scoped lands first or together: no draw of its own while the day read is out
  await p;
  await new Promise((r) => setTimeout(r, 5));
  assert.equal(draws, 1, 'drawn once');
  assert.equal(started.length, 2, 'no further read after the draw');
});
