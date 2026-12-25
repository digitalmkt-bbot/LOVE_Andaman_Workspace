// t_vueD1 · Dashboard in Vue (§vueD1) against the legacy Dashboard, on the SAME GET /v1/dashboard answer
//   npm run build:vue && node test/ui/t_vueD1.mjs
// laOps is stubbed (the seed page has no operation-backend login): one fake day answer feeds both pages. The header chips, the
// "ต้องจัดการ" count and its popover rows, and the Boat Operating card's three figures must match. The pier block and boat rows are
// checked against the answer itself: legacy still builds those from the browser's own deployments (TRIPS), Vue from the server's.
// Then: day stepping reads the next day, a save reads again, the page unmounts on leave, and the legacy Dashboard still draws.
import fs from 'node:fs';
import path from 'node:path';
import { open, goView, ROOT } from './_harness.mjs';
import { legacyDashboardBaseline } from './lib/legacyDashboardBaseline.mjs';

if (!fs.existsSync(path.join(ROOT, 'js/vue/booking-vue.js'))) { console.log('✖ js/vue/booking-vue.js missing · run npm run build:vue first'); process.exit(1); }

const { page, errors, close } = await open();
let fails = 0;
const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✖ ') + m); if (!c) fails++; };
const same = (a, b, m) => { const x = JSON.stringify(a), y = JSON.stringify(b); ok(x === y, m + (x === y ? '' : '\n      V ' + x + '\n      L ' + y)); };

await page.evaluate(() => {
  document.getElementById('la-login')?.remove();
  const O = window.laOps;
  O.enabled = () => true;
  O.state = Object.assign(O.state || {}, { loaded: true });
  window.__calls = [];
  window.__booked = 130;
  const route = (id, name, cap, booked, state = 'open') => ({ route_id: id, name, capacity: cap, booked_pax: booked, pending_approval_pax: 0, locked_pax: 0,
    free_seats: cap - booked, fill_percent: cap ? Math.round(booked / cap * 1000) / 10 : 0, state, charter_pax: 0, unlimited: false });
  // the seed app's own routes and boats, so legacy's renderer (which looks them up) knows them
  const rt = (pier) => ROUTES.find((r) => r.pier === pier && !(typeof laIsLandRoute === 'function' && laIsLandRoute(r.id)));
  const R = { pp: rt('panwa'), sm: rt('tublamu'), rn: rt('ranong') || ROUTES.filter((r) => r.pier === 'tublamu')[1] };
  const B = BOATS.filter((b) => !b.retired).slice(0, 5);
  B[1].capHist = [{ id: 'sr1', from: '2026-01-01', to: '', cap: (+B[1].cap || 0) + 6, reason: 'test' }];   // §dashCapDay: a date range; both pages show the day's seats, not b.cap
  const capDay = (b) => boatCapFor(b.id, TODAY_STR);
  window.__ids = { R: { pp: R.pp.id, sm: R.sm.id, rn: R.rn.id, rnPier: R.rn.pier }, B: B.map((b) => b.name) };
  window.__answer = (date) => ({
    version: 1, date, mode: 'day', generated_at: new Date().toISOString(),
    summary: { total_capacity: 740, booked_pax: window.__booked, pending_approval_pax: 4, pending_approval_count: 2, free_seats: null, fill_percent: window.__booked / 740 * 100,
      active_boats: 9, available_boats: 8, fixing_boats: 1, unavailable_boats: 0, operating_percent: 88.9, ready_boats: 13, seats_left: 740 - window.__booked },
    routes: [route(R.pp.id, R.pp.name, 500, 100), route(R.sm.id, R.sm.name, 240, 30), route(R.rn.id, R.rn.name, 60, 0, 'closed')],
    boats: [
      { boat_id: B[0].id, name: B[0].name, status: 'available', route_id: R.pp.id, capacity: capDay(B[0]), booked_pax: 90 },
      { boat_id: B[1].id, name: B[1].name, status: 'available', route_id: R.pp.id, capacity: capDay(B[1]), booked_pax: 10 },
      { boat_id: B[2].id, name: B[2].name, status: 'available', route_id: R.sm.id, capacity: capDay(B[2]), booked_pax: 30 },
      { boat_id: B[3].id, name: B[3].name, status: 'fixing', route_id: R.sm.id, capacity: 40, booked_pax: 0 },
      { boat_id: B[4].id, name: B[4].name, status: 'available', route_id: R.rn.id, capacity: 60, booked_pax: 0 },
    ],
    bookings: { count: 0, pending_approval_count: 2, cancelled_today: 1 }, alerts: [],
    unbilled: { count: 1234, baht: 3456789.12, agents: 17 },
    needs_action: { pending_approval: 3, weather_to_resolve: 2, weather_first_date: date, cancelled_today: 1,
      over_credit: { count: 2, baht: 54321, agents: [{ agent_id: 'a1', name: 'Agent One', over: 50000 }, { agent_id: 'a2', name: 'Agent Two', over: 4321 }] } },
  });
  /* the day's deployments in Boat Operation's order: two boats on the Phi Phi route, one on Similan, the fixing one, and one on the
     closed route. Legacy's TRIPS for the day is filled from the same rows, in that order, as ops/20-ops-deployments.js does; legacy's
     sold seats per route (getSeatsConsumed) read the same answer, as the server counts them. So both spread the same seats. */
  const today = TODAY_STR;
  window.__deps = [[B[1], R.pp], [B[0], R.pp], [B[2], R.sm], [B[3], R.sm], [B[4], R.rn]].map(([b, r]) => ({ boat_id: b.id, route_id: r.id, service_date: today, trip_type: 'normal', capacity: b.cap }));
  const T = {}; window.__deps.slice(0, 3).forEach((d) => { T[d.boat_id] = { route: d.route_id, type: 'normal', booked: 0 }; });
  TRIPS[today] = T;
  const sold = { [R.pp.id]: 100, [R.sm.id]: 30 };
  getSeatsConsumed = (rid, ds) => (ds === today ? sold[rid] || 0 : 0);
  window.__legacyDeps = Object.keys(T);
  const realGet = O.get;
  O.get = (p, q) => {
    if (p === '/v1/dashboard') { if (q.mode === 'day') window.__calls.push(q); return Promise.resolve(window.__answer(q.date)); }
    if (p === '/operations/deployments') return Promise.resolve({ deployments: window.__deps });
    if (p === '/v1/boats') return Promise.resolve({ boats: BOATS.map((b) => ({ id: b.id, name: b.name, capacity: b.cap })) });
    if (p === '/v1/routes') return Promise.resolve({ routes: [R.pp, R.sm, R.rn].map((r) => ({ id: r.id, name: r.name, pier: r.pier, color: r.color })) });
    if (p === '/v1/bookings/daily-counts') return Promise.resolve({ days: [{ date: q.to, bookings: 7, pax: 21 }], total_bookings: 7, total_pax: 21, internal_free_count: 0 });
    return realGet(p, q);
  };
  O.dashboard?.clear?.();
});

const read = (host) => page.evaluate((h) => {
  const root = document.getElementById(h);
  const txt = (el) => (el ? el.innerText.replace(/\s+/g, ' ').trim() : '');
  const chips = [...root.querySelectorAll('.dv-hd .dv-chip')].map(txt);
  const pop = [...root.querySelectorAll('.dv-pop .dv-pr')].map(txt);
  const av = [...root.querySelectorAll('.dv-avrow .dv-av')].slice(0, 3).map(txt);
  const cnt = txt([...root.querySelectorAll('.dv-c .dv-ct')].find((x) => /Boat Operating/.test(x.innerText))?.querySelector('.dv-cnt'));
  const rows = [...root.querySelectorAll('.dv-pr2')].map(txt), more = txt(root.querySelector('.dv-more'));
  return { day: txt(root.querySelector('.dv-dnum')), wk: txt(root.querySelector('.dv-dwk')), chips, pop, av, cnt, rows, more };
}, host);

console.log('[1] legacy Dashboard on the stubbed answer');
await legacyDashboardBaseline(page, 400);
await page.evaluate(() => renderDash());
await page.waitForFunction(() => /fill/.test(document.querySelector('#dash-wrap .dv-hd')?.innerText || ''), null, { timeout: 8000 }).catch(() => {});
await page.waitForTimeout(400);
const L = await read('dash-wrap');
ok(L.chips.length >= 4, 'legacy header drawn: ' + L.chips.join(' | '));

console.log('[2] Vue Dashboard on the same answer');
await goView(page, 'dashboard-vue', 800);
ok(await page.evaluate(() => laVue.current() === 'dashboard'), 'page mounted');
ok(await page.evaluate(() => location.hash === '#/dashboard'), 'URL is #/dashboard');
const ids = await page.evaluate(() => window.__ids);
await page.waitForFunction((n) => document.getElementById('dashvue-host')?.innerText.includes(n), ids.B[0], { timeout: 5000 }).catch(() => {});
await page.waitForFunction(() => /fill/.test(document.getElementById('dashvue-host')?.innerText || ''), null, { timeout: 5000 }).catch(() => {});
const V = await read('dashvue-host');
ok(V.day === L.day && V.wk === L.wk, 'date: ' + V.day + ' ' + V.wk + ' = ' + L.day + ' ' + L.wk);
for (let i = 0; i < 3; i++) ok(V.chips[i] === L.chips[i], 'chip ' + (i + 1) + ': "' + V.chips[i] + '" = "' + L.chips[i] + '"');
ok(V.chips[3] === 'จองเข้า 7 ใบ' || /7/.test(V.chips[3] || ''), 'bookings made that day from daily-counts: ' + V.chips[3]);
ok(V.chips[4] === L.chips[L.chips.length - 1], 'needs-action chip: "' + V.chips[4] + '" = "' + L.chips[L.chips.length - 1] + '"');
ok(/6/.test(V.chips[4] || ''), 'needs-action = 3 + 2 + 1');
ok(V.pop.length === 5 && JSON.stringify(V.pop) === JSON.stringify(L.pop), 'popover rows match:\n      V ' + V.pop.join(' | ') + '\n      L ' + L.pop.join(' | '));
ok(JSON.stringify(V.av) === JSON.stringify(L.av), 'Boat Operating figures: ' + V.av.join(' | ') + '  =  ' + L.av.join(' | '));
ok(V.cnt === L.cnt, 'ready chip: "' + V.cnt + '" = "' + L.cnt + '"');

console.log('[3] piers and boats from the answer');
const pb = await page.evaluate(() => {
  const r = document.getElementById('dashvue-host');
  const rows = [...r.querySelectorAll('.dv-pr2')].map((x) => x.innerText.replace(/\s+/g, ' ').trim());
  return { rows, more: r.querySelector('.dv-more')?.innerText.replace(/\s+/g, ' ').trim() || '', css: !!document.getElementById('dashvue-css')?.textContent?.includes('#dashvue-host *') };
});
ok(pb.css, 'legacy stylesheet in place, renamed to the Vue host');
const legacyRows = L.rows;
ok(legacyRows.length >= 3, 'legacy drew its pier and boat rows: ' + legacyRows.length);
same(pb.rows, legacyRows, 'pier and boat rows match legacy (the sold seats of each route spread over its boats, fill first)');
same(pb.more, L.more, 'open Boat Operation link: ' + pb.more);
console.log('      rows: ' + pb.rows.join(' / '));
ok(pb.rows.some((x) => x.includes(ids.B[1]) && /ว่าง/.test(x)), 'first deployed boat on the route is listed');

console.log('[4] popover and day stepping');
await page.$eval('#dashvue-host .dv-chip.warn', (b) => b.click());
ok(await page.evaluate(() => getComputedStyle(document.getElementById('dvvue-pop')).display === 'block'), 'chip opens the popover');
const n0 = await page.evaluate(() => window.__calls.length);
const d0 = V.day;
await page.$$eval('#dashvue-host .dv-arw', (b) => b[1].click());
await page.waitForTimeout(400);
ok(await page.evaluate((n) => window.__calls.length > n && window.__calls.slice(n).every((q) => !q.include), n0), 'next day read without rolling includes');
const d1 = await page.evaluate(() => document.querySelector('#dashvue-host .dv-dnum')?.innerText.trim());
ok(d1 !== d0, 'day moved: ' + d0 + ' → ' + d1);
ok(await page.evaluate(() => !!document.querySelector('#dashvue-host .dv-today')), 'TODAY button shows off today');
await page.$eval('#dashvue-host .dv-today', (b) => b.click());
await page.waitForTimeout(300);
ok(await page.evaluate(() => !document.querySelector('#dashvue-host .dv-today')), 'TODAY goes back');

console.log('[5] a save reads again');
await page.evaluate(() => { window.__booked = 222; window.laOps.wrote('booking'); });
const fresh = await page.waitForFunction(() => /222\s*pax/.test(document.querySelector('#dashvue-host .dv-chip')?.innerText || ''), null, { timeout: 5000 }).then(() => true, () => false);
ok(fresh, 'own save → fresh figures');

console.log('[6] leave');
await legacyDashboardBaseline(page, 600);
ok(await page.evaluate(() => laVue.current() === null), 'unmounted on leave');
await page.evaluate(() => renderDash());
await page.waitForTimeout(400);
ok(await page.evaluate(() => /fill/.test(document.querySelector('#dash-wrap .dv-hd')?.innerText || '')), 'legacy Dashboard still draws');

const errs = errors.filter((e) => !/favicon|net::ERR|Failed to load resource|ops-backend|laOpsFetch|401|opsSync|Access to fetch|CORS|did not load/i.test(e));
ok(errs.length === 0, 'no page errors' + (errs.length ? ': ' + errs.join(' / ') : ''));
await close();
console.log(fails ? '✖ ' + fails + ' failed' : '✓ all passed');
process.exit(fails ? 1 : 0);
