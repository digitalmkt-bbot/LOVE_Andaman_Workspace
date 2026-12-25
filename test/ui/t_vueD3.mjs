// t_vueD3 · Dashboard in Vue (§vueD3) · "Seats available" against the legacy Dashboard's card (ops/60 §opsDashSeatCal, ops/99 §opsDashProg),
// on the SAME answers
//   npm run build:vue && node test/ui/t_vueD3.mjs
// laOps is stubbed (the seed page has no operation-backend login). One fake server feeds both pages: GET /v1/dashboard?mode=month (with and
// without a programme), /v1/availability, /v1/weather-closures, /operations/by-trip (marine and land), /v1/routes and /v1/route-families
// (built from the seed app's own ROUTES and families, so both pages name the same programmes).
// 📅 calendar: head, chips, legend, every cell (text, colour, ring, cursor) and the footer; a programme chip; the month arrows.
// ☰ programmes: the view switch is legacy's per-browser choice both ways (localStorage la_dash_calview); the day's line, every family
// and trip row (text, class, title), the footer; a family folded by hand; the pier filter; the day arrows.
// A running day in Vue opens the Booking (Vue) page's By trip on that day.
import fs from 'node:fs';
import path from 'node:path';
import { open, goView, ROOT } from './_harness.mjs';
import { legacyDashboardBaseline } from './lib/legacyDashboardBaseline.mjs';

if (!fs.existsSync(path.join(ROOT, 'js/vue/booking-vue.js'))) { console.log('✖ js/vue/booking-vue.js missing · run npm run build:vue first'); process.exit(1); }

const { page, errors, close } = await open();
let fails = 0;
const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✖ ') + m); if (!c) fails++; };
const same = (a, b, m) => {
  const x = JSON.stringify(a), y = JSON.stringify(b);
  let at = '';
  if (x !== y && Array.isArray(a) && Array.isArray(b)) {
    const i = a.findIndex((v, k) => JSON.stringify(v) !== JSON.stringify(b[k]));
    at = ' · first differs at ' + i + ' (V ' + a.length + ', L ' + b.length + ')\n      V ' + JSON.stringify(a[i]) + '\n      L ' + JSON.stringify(b[i]);
  }
  ok(x === y, m + (x === y ? '' : at || '\n      V ' + x.slice(0, 700) + '\n      L ' + y.slice(0, 700)));
};

const setup = await page.evaluate(() => {
  document.getElementById('la-login')?.remove();
  try { localStorage.removeItem('la_dash_calview'); } catch { /* */ }
  const O = window.laOps;
  O.enabled = () => true;
  O.state = Object.assign(O.state || {}, { loaded: true });
  const D = TODAY_STR;
  const ymd = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const addDay = (ds, n) => { const d = new Date(ds + 'T12:00:00'); d.setDate(d.getDate() + n); return ymd(d); };
  const famOf = (id) => (typeof bookingV2RouteFamily === 'function' ? bookingV2RouteFamily(id) : null);
  const FAMS = (typeof _BKV2_FAMILIES !== 'undefined' ? _BKV2_FAMILIES : []).map((f) => ({ id: f.id, name: f.name, color: f.color }));
  const land = (id) => typeof laIsLandRoute === 'function' && laIsLandRoute(id);
  const routes = ROUTES.map((r) => ({ id: r.id, name: r.name, pier: r.pier, color: r.color, family_id: famOf(r.id)?.id ?? null, times: r.times || [], kind: land(r.id) ? 'land' : 'marine' }));
  const sea = ROUTES.filter((r) => !land(r.id)).map((r) => r.id);
  const L1 = ROUTES.find((r) => land(r.id))?.id || null;
  const fams = [...new Set(routes.map((r) => r.family_id).filter(Boolean))];
  // the month: every state legacy colours, the numbers moved by the programme picked
  const STATES = ['t1', 't2', 't3', 't4', 't5', 'soldout', 'none', 'wx', 't3', 't5'];
  const monthAns = (first, fam) => {
    const y = +first.slice(0, 4), m = +first.slice(5, 7), n = new Date(y, m, 0).getDate(), k = fam ? 1 + fams.indexOf(fam) : 0;
    const days = [];
    for (let d = 1; d <= n; d++) {
      const ds = first.slice(0, 8) + String(d).padStart(2, '0'), st = STATES[(d + k) % STATES.length];
      const cap = st === 'none' || st === 'wx' ? 0 : 100 + ((d * 7 + k * 13) % 5) * 40;
      const free = st === 'soldout' ? 0 : st === 'none' || st === 'wx' ? 0 : Math.round(cap * (0.9 - (STATES.indexOf(st) * 0.15)));
      days.push({ date: ds, cap, free: Math.max(0, free), booked: cap - Math.max(0, free), weather_closed: (d + k) % 6 === 0 ? 1 : 0, state: st });
    }
    // a direct month request carries a summary like the day's (legacy O.dashboard.ensure refuses an answer without one)
    return { version: 1, date: first, mode: 'month', summary: { total_capacity: 0, booked_pax: 0, seats_left: 0, available_boats: 0, ready_boats: 0, fill_percent: 0 }, days };
  };
  // the programmes day: seats with boats, a day with no boat, a closed day, locks, a weather closure, a land route with no cap
  const P = sea.slice(0, 7);
  const avRow = (rid, ds, i) => {
    const caps = [[60, 40], [80], [], [40, 40], [100], [30], [50]][i] || [];
    const dep = caps.map((c, k) => ({ boat_id: BOATS[(i * 2 + k) % BOATS.length].id, capacity: c, chartered: false }));
    const cap = caps.reduce((a, c) => a + c, 0), booked = [52, 70, 6, 79, 20, 30, 0][i] ?? 0, locked = [8, 0, 0, 1, 12, 0, 0][i] ?? 0;
    return { route_id: rid, service_date: ds, booked_pax: booked, locked_pax: locked, available_seats: Math.max(0, cap - booked - locked), deployed_capacity: cap, deployments: dep, open: i !== 5 };
  };
  const avail = (from, to) => { const out = []; for (let ds = from; ds <= to; ds = addDay(ds, 1)) { P.forEach((rid, i) => out.push(avRow(rid, ds, (i + (ds === D ? 0 : 1)) % 7))); if (L1) out.push({ route_id: L1, service_date: ds, booked_pax: 9, locked_pax: 0, available_seats: null, unlimited: true, open: true }); } return out; };
  // legacy's getAllotment counts a trip as having seats when Boat Operation (TRIPS) holds a boat on it; the server's deployments say the
  // same on both pages. The seed's demo deployments and the boot's failed availability read are not this server's.
  Object.keys(TRIPS).forEach((k) => { delete TRIPS[k]; });
  for (let n = -1; n <= 3; n++) {
    const ds = addDay(D, n); TRIPS[ds] = {};
    avail(ds, ds).forEach((r) => (r.deployments || []).forEach((x) => { TRIPS[ds][x.boat_id] = { route: r.route_id, type: 'normal', booked: 0 }; }));
  }
  if (typeof BOAT_CAP_OVR !== 'undefined') Object.keys(BOAT_CAP_OVR).forEach((k) => { delete BOAT_CAP_OVR[k]; });
  O.availability?.clear?.();
  const WX = P[4];
  window.SB_WEATHER_CLOSURES = window.SB_WEATHER_CLOSURES || [];
  if (typeof SB_WEATHER_CLOSURES !== 'undefined') { SB_WEATHER_CLOSURES.length = 0; SB_WEATHER_CLOSURES.push({ id: 'wx1', routeId: WX, date: D }); }
  const byTrip = (ds, isLand) => {
    if (isLand) return { date: ds, land: true, day: { bookings: 2, pax: { ad: 7, chd: 2, inf: 0, foc: 0 } }, routes: L1 ? [{ route_id: L1, bookings: 2, pax: { ad: 7, chd: 2, inf: 0, foc: 0 }, seat_pax: 9 }] : [] };
    const rs = P.map((rid, i) => ({ route_id: rid, family_id: famOf(rid)?.id ?? null, bookings: (i % 3) + 1, pax: { ad: 10 + i, chd: i % 2 ? 3 : 0, inf: i === 2 ? 1 : 0, foc: i === 0 ? 2 : 0 }, seat_pax: 12 + i }))
      .filter((_, i) => ds === D ? i !== 6 : i % 2 === 0);
    return { date: ds, day: { bookings: 9, pax: { ad: 0, chd: 0, inf: 0, foc: 0 } }, routes: rs };
  };
  const calls = [];
  const realGet = O.get;
  O.get = (p, q) => {
    q = q || {};
    calls.push(p + ' ' + JSON.stringify(q));
    if (p === '/v1/dashboard') {
      if (q.mode === 'month') return Promise.resolve(monthAns(q.date.slice(0, 8) + '01', q.family || ''));
      const d = { version: 1, date: q.date, mode: 'day', summary: { total_capacity: 0, booked_pax: 0, seats_left: 0, available_boats: 0, ready_boats: 0, fill_percent: 0 }, routes: [], boats: [], series: [], alerts: [],
        needs_action: { pending_approval: 0, weather_to_resolve: 0, weather_first_date: q.date, cancelled_today: 0 }, unbilled: { count: 0, baht: 0, agents: 0 } };
      const inc = String(q.include || '');
      if (inc.includes('month')) d.month = monthAns(q.date.slice(0, 8) + '01', q.family || '');
      if (inc.includes('rolling_month')) d.rolling_month = { series: [], top_routes: [], series_stats: {} };
      if (inc.includes('rolling_year')) d.rolling_year = { series: [], top_routes: [], series_stats: {} };
      return Promise.resolve(d);
    }
    if (p === '/v1/availability') return Promise.resolve({ days: avail(q.from, q.to || q.from) });
    if (p === '/v1/weather-closures') return Promise.resolve({ weather_closures: (q.from && q.from > D) || (q.to && q.to < D) ? [] : [{ id: 'wx1', route_id: WX, service_date: D, reopened_at: null, pax: { pending: 0, cancelled: 0, rescheduled: 0, total: 0 } }] });
    if (p === '/operations/by-trip') return Promise.resolve(byTrip(q.date, q.land === 'true'));
    if (p === '/v1/routes') return Promise.resolve({ routes });
    if (p === '/v1/route-families') return Promise.resolve({ families: FAMS });
    if (p === '/v1/boats') return Promise.resolve({ boats: [] });
    if (p === '/v1/bookings/daily-counts') return Promise.resolve({ days: [] });
    if (p === '/operations/deployments') return Promise.resolve({ deployments: [] });
    if (p === '/v1/bookings/recent') return Promise.resolve({ bookings: [], summary: { bookings: 0, pax: 0, value: 0, average: 0, agents: 0, internal_free: 0 } });
    if (p === '/v1/agents') return Promise.resolve({ agents: [] });
    // no seat locks of their own: both pages take a trip's locked seats from /v1/availability's locked_pax
    if (p === '/v1/seat-locks') return Promise.resolve({ seat_locks: [], summary: {} });
    if (p === '/v1/seat-lock-groups') return Promise.resolve({ seat_lock_groups: [] });
    if (p === '/v1/seat-locks/sweep') return Promise.resolve({ rows: [], over: [] });
    return realGet(p, q);
  };
  window.__calls = calls;
  O.dashboard?.clear?.();
  O.locks?.load?.();
  return { D, fams: fams.length, P, WX, L1, boats: BOATS.length };
});
if (setup.boats < 14) console.log('  (only ' + setup.boats + ' boats in the seed: some trips share a boat)');
console.log('setup: today ' + setup.D + ' · ' + setup.fams + ' programmes · trips ' + setup.P.join(',') + ' · weather ' + setup.WX + ' · land ' + setup.L1);

const readCal = (host) => page.evaluate((h) => {
  const root = document.getElementById(h);
  const txt = (el) => (el ? el.innerText.replace(/\s+/g, ' ').trim() : '');
  const c = root.querySelector('.dv-cal');
  if (!c) return null;
  return {
    prog: c.classList.contains('dv-prog'),
    head: txt(c.querySelector('.dv-ct')), seg: txt(c.querySelector('.dv-vseg .on')),
    chips: [...c.querySelectorAll('.dv-chips > span')].map((s) => (s.title || txt(s)) + (s.classList.contains('on') ? '*' : '')), // §dashChipLine: Vue shows a code, the full name is the title
    legend: txt(c.querySelector('.dv-lg')),
    cells: [...c.querySelectorAll('.dv-calg > div')].map((d) => d.classList.contains('dv-cell') ? [txt(d), d.style.background, d.style.boxShadow, d.style.cursor, [...d.querySelectorAll('[style]')].map((x) => x.style.color).join(',')] : (d.classList.contains('dw') ? 'dw:' + txt(d) : 'pad')),
    top: [...c.querySelectorAll('.dp-pier > span')].map((s) => s.title || txt(s)).concat([...c.querySelectorAll('.dp-top > .dp-today, .dp-top > .dp-sum')].map(txt)).join(' '),
    pier: [...c.querySelectorAll('.dp-pier > span')].map((s) => (s.title || txt(s)) + (s.classList.contains('on') ? '*' : '')),
    rows: [...c.querySelectorAll('.dp-body .dp-r')].map((r) => [r.className, txt(r), r.getAttribute('title') || '', [...r.querySelectorAll('.dp-fr')].map((x) => x.className).join(',')]),
    fams: [...c.querySelectorAll('.dp-fm')].map((f) => f.style.getPropertyValue('--c')),
    none: txt(c.querySelector('.dp-none')),
    foot: txt(c.querySelector('.dv-calft')),
  };
}, host);

async function legacy(fn, arg) {
  await legacyDashboardBaseline(page, 300);
  if (fn) await page.evaluate(fn, arg);
  await page.evaluate(() => renderDash());
  await page.waitForTimeout(700);
  await page.evaluate(() => renderDash());
  await page.waitForTimeout(400);
  await page.evaluate(() => renderDash());
  await page.waitForTimeout(200);
  return readCal('dash-wrap');
}
async function vueOpen() {
  await goView(page, 'dashboard-vue', 500);
  await page.waitForFunction(() => !!document.querySelector('#dashvue-host .dv-cal'), null, { timeout: 5000 }).catch(() => {});
  await page.waitForTimeout(500);
}
const vClick = async (sel, i = 0) => { await page.$$eval('#dashvue-host ' + sel, (b, k) => b[k].click(), i); await page.waitForTimeout(450); };
const vRead = () => readCal('dashvue-host');
const cmp = (V, L, what) => {
  if (!V || !L) { ok(false, what + ': card missing (V ' + !!V + ', L ' + !!L + ')'); return; }
  same(V.prog, L.prog, what + ' · view ' + (V.prog ? '☰' : '📅'));
  same(V.head, L.head, what + ' · head: ' + V.head);
  same(V.chips, L.chips, what + ' · chips (' + V.chips.length + ')');
  if (!V.prog) { same(V.legend, L.legend, what + ' · legend'); same(V.cells, L.cells, what + ' · cells (' + V.cells.filter((c) => Array.isArray(c)).length + ' days)'); }
  else {
    same(V.top, L.top, what + ' · day line: ' + V.top);
    same(V.pier, L.pier, what + ' · pier filter');
    same(V.fams, L.fams, what + ' · programme colours (' + V.fams.length + ')');
    same(V.rows, L.rows, what + ' · rows (' + V.rows.length + ')');
    same(V.none, L.none, what + ' · empty line');
  }
  same(V.foot, L.foot, what + ' · footer: ' + V.foot);
};

console.log('[1] 📅 calendar, this month, every programme');
{
  const L = await legacy(() => { window._dashCalViewMode = 'cal'; localStorage.setItem('la_dash_calview', 'cal'); window._dashCalFam = ''; window._dashCalMonth = ''; });
  ok(L && L.cells.filter((c) => Array.isArray(c)).length >= 28, 'legacy drew the month');
  await vueOpen();
  cmp(await vRead(), L, 'calendar');
}

console.log('[2] 📅 a programme chip');
{
  const L = await legacy(() => { window._dashCalFam = (document.querySelectorAll('#dash-wrap .dv-chips > span')[2]?.getAttribute('onclick') || '').replace(/^.*dashCalSetFam\('([^']*)'\).*$/, '$1'); });
  await vueOpen();
  await vClick('.dv-chips > span', 2);
  cmp(await vRead(), L, 'programme ' + (L?.chips.find((c) => c.endsWith('*')) || '?'));
  ok((await page.evaluate(() => window.__calls.some((c) => c.startsWith('/v1/dashboard') && c.includes('"mode":"month"') && c.includes('"family"')))), 'Vue asked GET /v1/dashboard?mode=month&family=');
}

console.log('[3] 📅 next month, then back to All');
{
  const L = await legacy(() => { window._dashCalFam = ''; dashCalMonthShift(1); });
  await vueOpen();
  await vClick('.dv-chips > span', 0);
  await vClick('.dv-calnav .dv-calarw', 1);
  cmp(await vRead(), L, 'next month');
  await vClick('.dv-calnav .dv-calarw', 0);
  const V2 = await vRead();
  const L2 = await legacy(() => { dashCalMonthShift(-1); });
  cmp(V2, L2, 'back to this month');
}

console.log('[4] ☰ programmes, today (legacy chose it: Vue opens on it)');
{
  const L = await legacy(() => { dashCalSetView('prog'); window._dashProgDate = ''; window._dashProgPier = 'all'; window._dashProgOpen = {}; });
  ok(L && L.prog && L.rows.length > 0, 'legacy drew ' + (L?.rows.length || 0) + ' programme rows');
  await vueOpen();
  const V = await vRead();
  ok(V && V.prog, 'Vue opens on ☰ (localStorage la_dash_calview = prog)');
  cmp(V, L, 'programmes today');
  ok(L.rows.some((r) => r[3].includes('off')), 'a weather-closed or not-running trip is on the board');
}

console.log('[5] ☰ a family folded by hand, the pier filter, the next day');
{
  const fold = await page.evaluate(() => { const h = document.querySelector('#dash-wrap .dp-r.dp-h'); return (h?.getAttribute('onclick') || '').replace(/^.*dashProgTog\('([^']*)'\).*$/, '$1'); });
  await vueOpen();
  await vClick('.dp-r.dp-h', 0);
  const V1 = await vRead();
  await vClick('.dp-pier > span', 1);
  const V2 = await vRead();
  await vClick('.dp-pier > span', 0);
  await vClick('.dv-calnav .dv-calarw', 1);
  await page.waitForTimeout(400);
  const V3 = await vRead();
  cmp(V1, await legacy((f) => dashProgTog(f), fold), 'first family folded');
  cmp(V2, await legacy(() => dashProgSetPier('panwa')), 'Panwa only');
  cmp(V3, await legacy(() => { dashProgSetPier('all'); dashProgShift(1); }), 'next day (the fold kept)');
}

console.log('[6] the view switch goes back to 📅 both ways, a day opens production By trip');
{
  await vueOpen();
  await vClick('.dv-vseg > span', 0);
  ok(await page.evaluate(() => localStorage.getItem('la_dash_calview')) === 'cal', 'Vue\'s switch writes la_dash_calview = cal');
  const L = await legacy(() => { window._dashCalViewMode = ''; window._dashCalFam = ''; });
  ok(L && !L.prog, 'legacy reads it: 📅');
  await vueOpen();
  const day = await page.evaluate(() => { const c = [...document.querySelectorAll('#dashvue-host .dv-cell')].find((x) => x.style.cursor === 'pointer'); if (!c) return ''; c.click(); return c.querySelector('.d').innerText.replace(/\D.*$/s, ''); });
  await page.waitForTimeout(900);
  const where = await page.evaluate(() => ({ view: document.querySelector('.nav-item.active[data-view]')?.dataset.view, day: window._bkV2?.filterDate || '', tab: window._bkV2?.tab }));
  ok(where.view === 'booking' && where.tab === 'bytrip' && where.day && +where.day.slice(8) === +day, 'day ' + day + ' → Booking By trip on ' + where.day);
}

console.log('[7] no page errors');
ok(!errors.filter((e) => !/Access to fetch|CORS|did not load|ERR_/.test(e)).length, 'no page errors' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
await close();
console.log(fails ? '✖ ' + fails + ' failed' : '✓ all passed');
process.exit(fails ? 1 : 0);
