import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const eq = (a, b) => assert.deepEqual(JSON.parse(JSON.stringify(a)), b);
const SOURCE = fs.readFileSync('allotment_v2/js/ops/44-ops-costing-pl.js', 'utf8');

function load(opts = {}) {
  const calls = [];
  const writes = [];
  const O = {
    enabled: () => opts.enabled !== false,
    today: () => '2026-10-13',
    onWrite: (fn) => { (opts.onWrite || (() => {}))(fn); },
    wrote: (k) => writes.push(k),
    fail: () => {},
    loadingHtml: () => 'loading',
    get: (p, q) => { calls.push(['GET', p, q]); return Promise.resolve((opts.get || (() => ({})))(p, q)); },
    post: (p, b) => { calls.push(['POST', p, b]); return Promise.resolve((opts.post || (() => ({})))(p, b)); },
    patch: (p, b) => { calls.push(['PATCH', p, b]); return Promise.resolve({}); },
    del: (p) => { calls.push(['DELETE', p]); return Promise.resolve(null); },
    call: (m, p, b) => { calls.push([m, p, b]); return Promise.resolve((opts.call || (() => ({})))(m, p, b)); },
    queue: (fn) => Promise.resolve().then(fn),
  };
  const window = { laOps: O, _px: { date: '2026-10-12', pier: '', tab: 'd', an: 47, mon: '2026-10' }, _ct: { pid: '' } };
  window.ctRead = () => 'legacy-read';
  window.ctWrite = () => { calls.push(['legacy-write']); };
  window.renderTripPL = opts.render || (() => {});
  window.ctRender = () => {};
  window.pxDay = () => 'legacy-day';
  window.pxTrip = () => 'legacy-trip';
  window.pxDayAgg = () => 'legacy-agg';
  window.pxAnalysis = () => 'legacy-analysis';
  window.pxClose = () => 'legacy-close';
  window.pxRan = () => 'legacy-ran';
  window.pxOvSave = () => 'legacy-override';
  const alerts = [];
  const ctx = { window, console, document: opts.document || { getElementById: () => null }, Number, String, Object, Array, JSON, Date, Promise, Math, encodeURIComponent, setTimeout, isFinite, confirm: () => true, alert: (m) => alerts.push(m) };
  vm.runInNewContext(SOURCE, ctx);
  return { window, calls, writes, alerts, c: window.__laOpsCostingCompat };
}

const serverTrip = {
  date: '2026-10-12', boat_id: 'b1', name: 'Boat One', route_id: 'r1', route_name: 'Phi Phi', route_color: '#123456', pier: 'panwa', departs: '08:00',
  status: 'part', pax: { ad: 10, chd: 2, inf: 1, foc: 0, total: 13, th: 3, fr: 10, bookings: 4, revenue: 26000 }, capacity: 60,
  revenue_gross: 26000, upsell: { rows: [{ voucher: 'V1', label: 'Upgrade', sell: 500, company: 400, commission: 100, seller: 'x', collected: true, kind: 'upgrade' }], sell: 500, company: 400, commission: 100 },
  revenue: 24300, cost: 20000, profit: 4300, would_cost: 20000, no_sail: false, ran: false, closed: null, actual_lines: 1,
  fuel_price: { price: 45, src: 'boat', from: '' }, fuel_litres: 300, plan: { id: 'p1', name: 'Plan' }, engines: '3EN', longtail: { charter: 1, join: 2, upgrades: 0, upgrades_due: 0 },
  vans: [], break_even: 22, check_revenue: false,
  rows: [
    { id: 'fuel', group: 'Fuel', label: 'Fuel', vat: true, estimate: 9000, actual: 8500, use: 8500, gross: 9100, source: 'actual', why: '300 L' },
    { id: 'meal', group: 'Food', label: 'Meal', vat: false, estimate: 3000, actual: null, use: 3000, gross: null, source: 'pending', why: 'waiting' },
    { id: 'park', group: 'Park', label: 'Park', vat: false, estimate: 8500, actual: null, use: 8500, gross: null, source: 'formula', why: '' },
  ],
};

test('server trip maps to the legacy trip shape the renderers read', () => {
  const { c } = load();
  const t = c.legacyTrip(serverTrip);
  assert.equal(t.bid, 'b1');
  assert.equal(t.px.tot, 13);
  assert.equal(t.px.bk, 4);
  assert.equal(t.rev, 24300);
  assert.equal(t.revGross, 26000);
  assert.equal(t.profit, 4300);
  assert.equal(t.st, 'part');
  assert.equal(t.be, 22);
  assert.equal(t.rows[0].src, 'r');
  assert.equal(t.rows[1].src, 'w');
  assert.equal(t.rows[2].src, 'f');
  assert.equal(t.rows[0].real, 8500);
  assert.equal(t.rows[1].real, null);
  assert.equal(t.up.company, 400);
  assert.equal(t.lt.chtr, 1);
  assert.equal(t.route.pier, 'panwa');
  assert.equal(t.closed, false);
});

test('day aggregate is built from server trips, month totals fill the previous period', () => {
  const { c } = load();
  const a = c.aggFromTrips('2026-10-12', [serverTrip, { ...serverTrip, boat_id: 'b2', profit: -100, revenue: 100, cost: 200 }]);
  assert.equal(a.trips, 2);
  assert.equal(a.loss, 1);
  assert.equal(a.cap, 120);
  assert.equal(a.routes.r1.n, 2);
  assert.equal(a.groups.Fuel, 17000);
  // parity O1: legacy pxDayAgg's per-group detail (§csDetail) for the Analysis tab's cost structure
  assert.deepEqual(JSON.parse(JSON.stringify(a.gdet.Fuel)), { v: 17000, est: 18000, trips: 2, src: { r: 17000 }, lines: { Fuel: 17000 }, routes: { r1: 17000 } });
  assert.deepEqual(JSON.parse(JSON.stringify(a.gdet.Food.src)), { w: 6000 });
  const m = c.aggFromTotals('2026-09-12', { trips: 3, revenue: 900, cost: 400, profit: 500, pax: 30, bookings: 8, loss_trips: 1, capacity: 150 });
  assert.equal(m.rev, 900);
  assert.equal(m.profit, 500);
  assert.equal(m.bk, 8);
  assert.equal(m.cap, 150);
});

test('§pxFam (N10): the server FAM split reaches the trip and the day sums as legacy pxDayAgg', () => {
  const { c } = load();
  const fam = { pax: 3, th: 0, cost: 1200, all: false, list: [{ booking_id: 'bk9', name: 'Aqua Travel', pax: 3, staff: false, full: 4500 }], zero: [{ booking_id: 'bk8', name: 'walk-in', pax: 2 }] };
  const t = c.legacyTrip({ ...serverTrip, fam, sale_profit: 5500 });
  eq(t.fam, { pax: 3, th: 0, cost: 1200, all: false, list: [{ id: 'bk9', name: 'Aqua Travel', pax: 3, staff: false, full: 4500 }], zero: [{ id: 'bk8', name: 'walk-in', pax: 2 }] });
  assert.equal(t.saleProfit, 5500);
  assert.equal(c.legacyTrip(serverTrip).fam.pax, 0, 'an older answer without fam reads as no FAM');
  const a = c.aggFromTrips('2026-10-12', [{ ...serverTrip, fam, sale_profit: -1 }, { ...serverTrip, boat_id: 'b2', no_sail: true, fam }]);
  assert.deepEqual([a.famCost, a.famPax, a.famTrips, a.saleLoss, a.zeroN], [1200, 3, 1, 1, 1], 'a boat that did not sail is left out');
  assert.deepEqual([a.famAg['Aqua Travel'].pax, a.famAg['Aqua Travel'].full, a.famAg['Aqua Travel'].cost], [3, 4500, 1200]);
  assert.deepEqual([a.routes.r1.famCost, a.routes.r1.famN], [1200, 1]);
  const m = c.aggFromTotals('2026-09-12', { trips: 1, fam_cost: 700, fam_pax: 4, fam_trips: 1, sale_loss: 2 });
  assert.deepEqual([m.famCost, m.famPax, m.famTrips, m.saleLoss], [700, 4, 1, 2]);
});

test('template, plan and rent round-trip between server and legacy shapes', () => {
  const { c } = load();
  const tpl = c.templateFromServer({ vat_rate: 7, dropped: ['snk'], lines: [
    { id: 'fuel', group: 'Fuel', label: 'Fuel', vat: true, on_demand: false, on_demand_qty: null, parts: [{ kind: 'fix', per: 'boat', qty: 360, qty_4en: 520, fuel: true }] },
    { id: 'van', group: 'Van', label: 'Van', vat: false, on_demand: true, on_demand_qty: 100, parts: [{ kind: 'var', unit: 130, unit_th: 100 }] },
  ] });
  assert.equal(tpl.vatRate, 7);
  eq(tpl.lines[0].parts[0], { k: 'fix', per: 'boat', q: 360, q4: 520, fuel: true });
  assert.equal(tpl.lines[1].od, 1);
  assert.equal(tpl.lines[1].odQ, 100);
  const body = c.templateToServer(tpl);
  assert.equal(body.vat_rate, 7);
  eq(body.lines[0].parts[0], { kind: 'fix', per: 'boat', qty: 360, qty_4en: 520, fuel: true });
  assert.equal(body.lines[1].on_demand, true);
  assert.equal(body.lines[1].on_demand_qty, 100);
  assert.equal(body.lines[1].parts[0].unit_th, 100);
  assert.equal(body.lines[0].on_demand_qty, null);

  const plan = c.planFromServer({ id: 'p1', name: 'Phi Phi', route_key: 'r1', note: null, engines: '4EN', boats: 2, capacity: 70, pax: 30, pax_th: 5, price: 2500, price_child: null,
    child_pct: 50, commission_pct: 10, fuel_price: 45, boat_id: 'b9', rent_off: true,
    overrides: { fuel: { off: true, parts: [{ qty: 400 }, null] } }, groups: { Food: { pct: 20 } }, on_demand: { van: { agent_qty: 10 } }, itinerary: [], tiers: [] });
  assert.equal(plan.famId, 'r1');
  assert.equal(plan.eng, '4EN');
  assert.equal(plan.priceCh, '');
  assert.equal(plan.rentOff, 1);
  eq(plan.ovr.fuel, { off: 1, p: [{ q: 400 }, {}] });
  assert.equal(plan.od.van.aQ, 10);
  const pb = c.planToServer(plan);
  assert.equal(pb.route_key, 'r1');
  assert.equal(pb.engines, '4EN');
  assert.equal(pb.price_child, null);
  assert.equal(pb.rent_off, true);
  assert.equal(pb.boat_id, 'b9');
  eq(pb.overrides.fuel, { off: 1, parts: [{ qty: 400 }, null] });
  assert.equal(pb.on_demand.van.agent_qty, 10);

  const rent = c.rentFromServer({ boat_id: 'b9', rented: true, mode: 'seat', amount: 0, per_seat: 800, days: 30, days_off: 2, trips_per_day: 1, vat: false, note: null, from: null, to: null, fuel_pct: null, owner_pays: ['dep', 'cap'] });
  assert.equal(rent.fuelMul, 100);
  eq(rent.ex, { dep: 1, cap: 1 });
  const rb = c.rentToServer({ ...rent, fuelMul: 100, from: '', to: '', note: '' });
  assert.equal(rb.fuel_pct, null);
  assert.equal(rb.from, null);
  assert.equal(rb.note, null);
  eq(rb.owner_pays, ['dep', 'cap']);
  assert.equal(c.rentToServer({ ...rent, fuelMul: 120 }).fuel_pct, 120);
});

test('analysis tab (parity O1): reads the window and the window before as server days, then legacy pxAnalysis draws', async () => {
  const days = [];
  const { window, calls, c } = load({ get: (p, q) => {
    if (p !== '/v1/reports/trip-pl/days') return {};
    const out = []; for (let d = q.from; d <= q.to; ) { out.push({ date: d, trips: [] }); const x = new Date(d + 'T00:00:00'); x.setDate(x.getDate() + 1); d = x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); }
    days.push(...out); return { from: q.from, to: q.to, pier: q.pier || null, days: out };
  } });
  window.laOps.shift = (ds, n) => { const x = new Date(ds + 'T00:00:00'); x.setDate(x.getDate() + n); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
  const all = c.analysisDays(47);
  assert.equal(all.length, 94);
  assert.equal(all[0], '2026-07-12');
  assert.equal(all[46], '2026-08-27');
  assert.equal(all[47], '2026-08-28');
  assert.equal(all[93], '2026-10-13');
  let drew = 0; const origRender = window.renderTripPL;
  window._px.tab = 'a';
  await origRender();
  const reads = calls.filter((x) => x[1] === '/v1/reports/trip-pl/days');
  assert.equal(reads.length, 2, 'two reads of at most 62 days');
  assert.equal(days.length, 94);
  assert.equal(calls.some((x) => x[1] === '/v1/reports/analysis'), false, 'the old server-drawn report is not read');
  assert.equal(window.pxAnalysis(), 'legacy-analysis', 'legacy pxAnalysis draws the page');
  calls.length = 0; await origRender();
  assert.equal(calls.filter((x) => x[1] === '/v1/reports/trip-pl/days').length, 0, 'fresh days are not read again');
  void drew;
});

test('wrapped functions fall back to the legacy originals when operations mode is off', () => {
  const { window } = load({ enabled: false });
  assert.equal(window.pxDay('2026-10-12', ''), 'legacy-day');
  assert.equal(window.pxTrip('2026-10-12', 'b1'), 'legacy-trip');
  assert.equal(window.ctRead('cost_plans'), 'legacy-read');
  assert.equal(window.pxAnalysis(), 'legacy-analysis');
});

test('pxTrip returns a safe stub before the server day has loaded', () => {
  const { window } = load();
  assert.equal(window.pxDay('2026-10-12', '').length, 0);
  const t = window.pxTrip('2026-10-12', 'b1');
  assert.equal(t.noSail, true);
  assert.equal(t.rows.length, 0);
});

test('costing reads come from the server cache and plan writes send POST, PATCH and DELETE', async () => {
  const srvTemplate = { vat_rate: 7, dropped: [], lines: [{ id: 'fuel', group: 'Fuel', label: 'Fuel', vat: true, on_demand: false, on_demand_qty: null, parts: [{ kind: 'var', unit: 1 }] }] };
  const srvPlan = { id: 'p_srv1', name: 'A', route_key: null, note: null, engines: '3EN', boats: 1, capacity: 65, pax: 20, pax_th: 0, price: 2500, price_child: null, child_pct: 0, commission_pct: 0, fuel_price: 45, boat_id: null, rent_off: false, overrides: {}, groups: {}, on_demand: {}, itinerary: [], tiers: [] };
  const { window, calls } = load({
    get: (p) => p === '/v1/costing/template' ? srvTemplate : p === '/v1/costing/plans' ? { plans: [srvPlan] } : { rents: [] },
    post: () => ({ ...srvPlan, id: 'p_new9', name: 'B' }),
  });
  assert.equal(window.ctRead('cost_plans'), null);
  window.ctWrite('cost_plans', []);
  assert.equal(calls.filter((x) => x[0] === 'DELETE').length, 0, 'write ignored before load');
  await window.laOps.costingPL.loadCosting();
  const plans = window.ctRead('cost_plans');
  assert.equal(plans.length, 1);
  assert.equal(plans[0].id, 'p_srv1');
  assert.equal(window.ctRead('cost_template').vatRate, 7);

  plans[0].price = 3000;
  plans.push({ id: 'pLOCAL1', name: 'B', famId: '', note: '', eng: '3EN', boats: 1, cap: 65, pax: 20, paxTH: 0, price: 2500, priceCh: '', chPct: 0, comm: 0, fuel: 45, ovr: {} });
  window._ct.pid = 'pLOCAL1';
  window.ctWrite('cost_plans', plans);
  await new Promise((r) => setTimeout(r, 10));
  const patch = calls.find((x) => x[0] === 'PATCH');
  assert.equal(patch[1], '/v1/costing/plans/p_srv1');
  assert.equal(patch[2].price, 3000);
  const post = calls.find((x) => x[0] === 'POST');
  assert.equal(post[1], '/v1/costing/plans');
  assert.equal(post[2].name, 'B');
  assert.equal(window._ct.pid, 'p_new9', 'selection follows the server id');
  assert.equal(window.ctRead('cost_plans')[1].id, 'p_new9');

  window.ctWrite('cost_plans', [window.ctRead('cost_plans')[1]]);
  await new Promise((r) => setTimeout(r, 10));
  assert.ok(calls.find((x) => x[0] === 'DELETE' && x[1] === '/v1/costing/plans/p_srv1'));
});

test('§pxOvr: a typed cost goes to the server, empty removes it, a bad number never leaves the browser, and a server line marked override reads as legacy\'s o', async () => {
  const { window, calls, writes, alerts } = load();
  let painted = 0; window.renderTripPL = () => { painted += 1; };
  await window.pxOvSave('b1', 'fuel', '1,500');
  await window.pxOvSave('b1', 'fuel', '');
  const puts = calls.filter((x) => x[0] === 'PUT');
  eq(puts.map((x) => [x[1], x[2]]), [
    ['/v1/trip-actuals/2026-10-12/b1/cost-override', { line_id: 'fuel', amount: 1500 }],
    ['/v1/trip-actuals/2026-10-12/b1/cost-override', { line_id: 'fuel', amount: null }],
  ]);
  assert.deepEqual([writes.length, painted], [2, 2]);
  await window.pxOvSave('b1', 'fuel', 'abc');
  await window.pxOvSave('b1', 'fuel', '-5');
  assert.equal(calls.filter((x) => x[0] === 'PUT').length, 2, 'not sent');
  assert.deepEqual([alerts.length, painted], [2, 4]);

  const legacy = load({ enabled: false }).window;
  assert.equal(legacy.pxOvSave('b1', 'fuel', '1'), 'legacy-override');

  const refused = load({ call: () => { throw Object.assign(new Error('closed'), { code: 'trip_closed' }); } });
  let failed = 0, repainted = 0;
  refused.window.laOps.fail = () => { failed += 1; };
  refused.window.renderTripPL = () => { repainted += 1; };
  await refused.window.pxOvSave('b1', 'fuel', '10');
  assert.deepEqual([failed, repainted, refused.writes.length], [1, 1, 0], 'a refusal repaints the old number');

  const trip = load().c.legacyTrip({ rows: [{ id: 'fuel', group: 'Fuel', label: 'Fuel', actual: 1500, use: 1500, source: 'override' }], pax: {}, upsell: {}, longtail: {}, fuel_price: {} });
  assert.deepEqual([trip.rows[0].src, trip.rows[0].real], ['o', 1500]);
});

test('close and ran post to the server trip-actuals commands', async () => {
  const { window, calls, writes } = load();
  window._px.date = '2026-10-12';
  await window.pxClose('b1');
  assert.ok(calls.find((x) => x[0] === 'POST' && x[1] === '/v1/trip-actuals/2026-10-12/b1/close'));
  assert.ok(writes.includes('trip-pl'));
  await window.pxRan('b1');
  assert.ok(calls.find((x) => x[1] === '/v1/trip-actuals/2026-10-12/b1/ran'));
});

test('§plQuiet: a write by anyone keeps the open Trip P&L on screen, reads again in the background, then draws once', async () => {
  const hooks = [];
  const host = { innerHTML: '', get firstChild(){ return this.innerHTML ? {} : null; }, querySelector(){ return /loading/.test(this.innerHTML) ? {} : null; } };
  let draws = 0;
  const { window, calls } = load({
    onWrite: (fn) => hooks.push(fn),
    document: { getElementById: (id) => id === 'trippl-host' ? host : null },
    get: (p, q) => ({ date: q.date, trips: [serverTrip] }),
    render: () => { draws += 1; host.innerHTML = 'page ' + draws; },
  });
  window.pxCSS = () => ''; window.pxBar = () => '';
  let free = null; window.laOps.whenFree = (fn) => { free = fn; };
  const reads = () => calls.filter((x) => x[1] === '/v1/reports/trip-pl').length;

  const first = window.renderTripPL();
  assert.match(host.innerHTML, /loading/, 'a first open shows the loading line');
  await first;
  assert.equal(host.innerHTML, 'page 1');

  hooks.forEach((h) => h('remote:booking'));               // someone saves somewhere
  assert.equal(window.pxDay('2026-10-12', '').length, 1, 'the cached day is kept, only marked stale');
  const again = window.renderTripPL();
  assert.equal(host.innerHTML, 'page 1', 'the page is not swapped for the loading line');
  await again;
  assert.equal(reads(), 2, 'the day is read again');
  assert.equal(host.innerHTML, 'page 1', 'no draw while the person may be typing');
  free();                                                   // whenFree: nobody is typing
  assert.equal(host.innerHTML, 'page 2', 'drawn once with the new answer');

  hooks.forEach((h) => h('remote:booking'));
  window.laOps.get = () => Promise.reject(new Error('down'));
  await window.renderTripPL();
  assert.equal(host.innerHTML, 'page 2', 'a failed background read keeps the page');

  window.laOps.get = (p, q) => { calls.push(['GET', p, q]); return Promise.resolve({ date: q.date, trips: [] }); };
  window._px.date = '2026-10-13';                           // a new day is a new choice: loading line is right
  const other = window.renderTripPL();
  assert.match(host.innerHTML, /loading/);
  await other;
  assert.equal(host.innerHTML, 'page 3');
});

/* §pxVatView · the "ยังไม่หัก VAT" view of the Trip P&L page */
test('the before-VAT view puts VAT back on revenue and on vat cost lines, only while the page draws', () => {
  const { window, c } = load();
  window.ctTpl = () => ({ vatRate: 7 });
  window.ctVatR = (t) => t.vatRate / (100 + t.vatRate);
  let on = false;
  window.pxVatGross = () => on;
  const net = c.legacyTrip(serverTrip);
  assert.equal(net.rev, 24300); assert.equal(net.cost, 20000); assert.equal(net.rows[0].vg, false);
  on = true;
  const g = c.legacyTrip(serverTrip);
  assert.equal(g.rev, Math.round(24300 * 1.07));
  assert.equal(Math.round(g.rows[0].use), 9095);          // fuel 8,500 after VAT = 9,095 with VAT
  assert.equal(g.rows[0].vg, true);
  assert.equal(g.rows[1].use, 3000);                       // a line with no VAT stays
  assert.equal(g.rows[1].vg, false);
  assert.equal(g.cost, 20595);
  assert.equal(g.profit, g.rev - g.cost);
  assert.equal(serverTrip.revenue, 24300);                 // the server's answer is not touched
  assert.equal(serverTrip.rows[0].use, 8500);
});

test('the before-VAT view changes nothing when the template has no VAT', () => {
  const { window, c } = load();
  window.ctTpl = () => ({ vatRate: 0 });
  window.ctVatR = () => 0;
  window.pxVatGross = () => true;
  const t = c.legacyTrip(serverTrip);
  assert.equal(t.rev, 24300); assert.equal(t.cost, 20000); assert.equal(t.profit, 4300);
});
