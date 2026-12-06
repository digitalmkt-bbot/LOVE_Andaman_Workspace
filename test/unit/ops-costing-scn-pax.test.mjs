// §scnPax (2026-12-06): calc-batch what-ifs of several plans go as one request, each scenario carrying the plan fields that differ from the
// first plan. A plan's own saved pax differed too, and was written over the heads asked for, so the profit-by-heads chart of
// "Day Trip - Se La Va" (pax 31, batch base pax 30) showed +1,874 (its 31-pax profit) at every head count but the server's curve points.
import test from 'node:test';
import assert from 'node:assert/strict';
import { plain, runtime } from './fe-harness.mjs';

const PRE = `
  function ctRead(k){ return null; }
  function ctWrite(k, v){}
  function ctRender(){}
  function ctProfitAt(pl, n, tpl){ return { p:-1, rev:0, revTour:0, revOd:0, ad:n, ch:0 }; }
`;
const plan = (id, pax) => ({ id, sort: 0, name: id, route_key: null, note: null, engines: '3EN', boats: 1, capacity: 40, pax, pax_th: 0, price: 3900,
  price_child: null, child_pct: 0, commission_pct: 0, fuel_price: 45, boat_id: null, rent_off: false, overrides: {}, groups: {}, on_demand: {} });

test('a what-if keeps the heads asked for, even when the plan\'s own pax differs from the batch\'s first plan', async () => {
  const rt = runtime({
    files: ['44-ops-costing-pl.js'], pre: PRE,
    handlers: {
      'GET /v1/costing/template': { body: { vat_rate: 7, dropped: [], lines: [] } },
      'GET /v1/costing/plans': { body: { plans: [plan('pA', 30), plan('pB', 31)] } },
      'GET /v1/costing/boat-rents': { body: { rents: [] } },
      'POST /v1/costing/calc-batch': (body) => ({ body: { scenarios: body.scenarios.map((s) => ({ pax: s.pax, children: 0, step_count: 0, break_even: null, capacity: 40,
        calc: { pax: s.pax, profit: s.pax * 100, revenue: 0, revenue_tour: 0, revenue_on_demand: 0, adults: s.pax, children: 0 } })) } }),
    },
  });
  await rt.O.costingPL.loadCosting();
  rt.ctx.document.getElementById = (id) => (id === 'ct-body' ? { offsetParent: {} } : null);
  const A = { id: 'pA', name: 'pA', eng: '3EN', boats: 1, cap: 40, pax: 30, paxTH: 0, price: 3900, fuel: 45, ovr: {}, grp: {}, od: {} };
  const B = { ...A, id: 'pB', name: 'pB', pax: 31 };
  rt.ctx.ctProfitAt(A, 5); rt.ctx.ctProfitAt(B, 5); rt.ctx.ctProfitAt(B, 12);
  await new Promise((r) => setTimeout(r, 300)); await rt.settle();
  const batch = rt.requests.filter((r) => r.path === '/v1/costing/calc-batch');
  assert.equal(batch.length, 1, 'one request for the three what-ifs');
  assert.deepEqual(plain(batch[0].body.scenarios.map((s) => s.pax)), [5, 5, 12], 'heads asked for, not plan B\'s saved 31');
  assert.equal(rt.ctx.ctProfitAt(B, 12).p, 1200);
  assert.equal(rt.ctx.ctProfitAt(B, 5).p, 500);
});
