// t_vue2d · Booking › All bookings in Vue (§vue2d) against legacy's All bookings, on the SAME server answers
//   npm run build:vue && node test/ui/t_vue2d.mjs
// Legacy's list (bookingV2RenderTab3 on operation-backend) asks GET /v1/bookings for the page on screen and converts each row; the
// Vue list draws the same rows. Both get one fake page, the same stats and month counts, and the seed app's own agent / rate type /
// route names. Compared: the KPI cards, the pills, the month strip, and every table row (day groups, code and tags, agent, trip, pax,
// travel date and "soon", total, status and FOC, activity). Then search, a pill, sort and paging in Vue ask the server what legacy asks.
import fs from 'node:fs';
import path from 'node:path';
import { open, goView, ROOT } from './_harness.mjs';

if (!fs.existsSync(path.join(ROOT, 'js/vue/booking-vue.js'))) { console.log('✖ js/vue/booking-vue.js missing · run npm run build:vue first'); process.exit(1); }

const { page, errors, close } = await open({ width: 1800, height: 1200 });
let fails = 0;
const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✖ ') + m); if (!c) fails++; };

const setup = await page.evaluate(() => {
  document.getElementById('la-login')?.remove();
  const O = window.laOps;
  const ymd = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const now = new Date(), ym = ymd(now).slice(0, 7);
  const ags = (SB_AGENTS || []).filter((a) => a && a.id).slice(0, 4);
  const rts = (SB_RATE_TYPES || []).filter((r) => r && r.id).slice(0, 2);
  const routes = (ROUTES || []).filter((r) => r && r.id && r.name).slice(0, 4);
  const iso = (daysAgo, h) => { const d = new Date(now.getTime() - daysAgo * 86400000); d.setHours(h, 15, 0, 0); return d.toISOString(); };
  const day = (plus) => { const d = new Date(now); d.setDate(d.getDate() + plus); return ymd(d); };
  const mk = (i, over) => ({
    id: 'srv-' + i, external_id: 'BK-T' + String(1000 + i), code: 'BK-T' + String(1000 + i), status: 'confirmed', created_at: iso(i % 4, 9 + i),
    agent_id: ags[i % ags.length]?.id, rate_type_ref: i % 3 === 0 ? rts[0]?.id : null, voucher_ref: 'VC' + i, lead_pax: 'Guest ' + i,
    total: 1500 * (i + 1), trips: [{ id: 't' + i, route_id: routes[i % routes.length].id, service_date: day((i % 9) - 1), booking_mode: 'seat', pax: { ad_fr: 2, chd_th: i % 2, foc: i === 3 ? 1 : 0 } }],
    last_activity: { at: iso(i % 4, 10 + i), kind: i % 5 === 0 ? 'create' : (i % 5 === 1 ? 'edit' : 'note'), text: i % 5 === 2 ? 'Pickup changed' : '', by: 'staff' + (i % 2) },
    is_new: i < 2, is_soon: (i % 9) - 1 >= 0 && (i % 9) - 1 <= 2, is_today: (i % 9) - 1 === 0, possible_duplicate: i === 4, pending_foc: i === 3,
    duplicates: i === 4 ? [{ booking_id: 'srv-x', code: 'BK-T9999', voucher_ref: 'VC4', reasons: ['VC ซ้ำ'] }] : [],
    ...over,
  });
  const rows = Array.from({ length: 12 }, (_, i) => mk(i, {}));
  rows[5] = mk(5, { status: 'cancelled', last_activity: { at: iso(1, 16), kind: 'cancel', text: 'ยกเลิก · ลูกค้าขอ', by: 'staff1' } });
  rows[6] = mk(6, { id: 'srv-b2c', external_id: 'b2c_LOV-1234567_1', display_code: 'LOV-1234567-1', agent_id: null, b2c_channel: 'web', status: 'quote', total: 0 });
  rows[7] = mk(7, { trips: [mk(7, {}).trips[0], { id: 't7b', route_id: routes[(8) % routes.length].id, service_date: day(3), booking_mode: 'seat', pax: { ad_fr: 1 } }] });
  window.__page = { bookings: rows, total: 12 };
  window.__stats = { total: 345, by_status: { confirmed: 300, quote: 20, completed: 15, rejected: 4, pending_foc: 6 }, confirmed_revenue: 1234567, b2c_count: 40, pending_foc_count: 6 };
  window.__months = { months: [{ month: ym, count: 12 }, { month: ymd(new Date(now.getFullYear(), now.getMonth() + 1, 1)).slice(0, 7), count: 5 }, { month: ymd(new Date(now.getFullYear(), now.getMonth() - 1, 1)).slice(0, 7), count: 30 }] };
  window.__asks = [];
  const names = {
    agents: (SB_AGENTS || []).map((a) => ({ id: a.id, name: a.name, code: a.code })),
    rate_types: (SB_RATE_TYPES || []).map((r) => ({ id: r.id, code: r.code })),
    routes: (ROUTES || []).map((r) => ({ id: r.id, name: r.name })),
  };
  const answer = (p, q) => {
    if (p === '/v1/bookings') { window.__asks.push(JSON.stringify(q)); return { bookings: window.__page.bookings, total: window.__page.total }; }
    if (p === '/v1/bookings/stats') return window.__stats;
    if (p === '/v1/bookings/month-counts') return window.__months;
    if (p === '/v1/agents') return { agents: names.agents };
    if (p === '/v1/rate-types') return { rate_types: names.rate_types };
    if (p === '/v1/routes') return { routes: names.routes };
    if (p === '/v1/bookings/calendar') return { days: [], stats: { pax: 0, bookings: 0, confirmed: 0, confirmed_pax: 0, unconfirmed: 0, unconfirmed_pax: 0, foc_waiting_bookings: 0, avg_per_day: 0, avg_per_week: 0, weeks_in_month: 5, busiest: null, quietest: null, revenue: 0, today: null }, route_avgs: [], matrix: null };
    return null;
  };
  window.LA_LEGACY_UNAVAILABLE = true;
  O.enabled = () => true; O.state.loaded = true;
  const g = O.get;
  O.get = (p, q) => { const a = answer(p, q); return a ? Promise.resolve(JSON.parse(JSON.stringify(a))) : (/^\/v1\//.test(p) ? Promise.resolve({}) : g(p, q)); };
  // legacy reads the summary through laOpsFetch
  window.laOpsFetch = (url) => { const u = new URL(url, 'http://x'); const q = {}; u.searchParams.forEach((v, k) => { q[k] = v; }); const a = answer(u.pathname, q);
    return Promise.resolve({ ok: !!a, status: a ? 200 : 404, json: () => Promise.resolve(a ? JSON.parse(JSON.stringify(a)) : {}), text: () => Promise.resolve(JSON.stringify(a || {})) }); };
  return { ym, agents: ags.length, routes: routes.length };
});
console.log('agents', setup.agents, '· routes', setup.routes, '· month', setup.ym);

const readTable = (host) => page.evaluate((h) => [...document.querySelectorAll(h + ' table.bkv2-tbl tbody tr')].map((tr) =>
  [tr.className.replace(/\s+/g, ' ').trim(), ...[...tr.children].map((td) => td.innerText.replace(/\s+/g, ' ').trim())].join(' | ')), host);
const readTop = (host) => page.evaluate((h) => ({
  kpis: [...document.querySelectorAll(h + ' .bkv2-kpi')].map((k) => k.innerText.replace(/\s+/g, ' ').trim()),
  pills: [...document.querySelectorAll(h + ' .bkv2-pill')].map((k) => k.innerText.replace(/\s+/g, ' ').trim()),
  months: [...document.querySelectorAll(h + ' [data-mon]')].map((k) => k.innerText.replace(/\s+/g, ' ').trim()),
}), host);

console.log('[1] legacy All bookings');
await goView(page, 'booking', 600);
await page.evaluate(() => { _bkV2.tab = 'all'; _bkV2.statusFilter = 'all'; _bkV2.search = ''; _bkV2.month = null; _bkV2.page = 1; _bkV2.sort = 'activity'; try { localStorage.setItem('la_bkSort', 'activity'); } catch (_) {} bookingV2Render(); });
await page.waitForTimeout(900);
await page.evaluate(() => bookingV2Render());
await page.waitForTimeout(600);
const LT = await readTable('#bkv2-host'), LTop = await readTop('#bkv2-host');
ok(LT.length >= 12, 'legacy drew ' + LT.length + ' table rows');

console.log('[2] Vue All bookings on the same answers');
await goView(page, 'booking-vue', 600);
await page.evaluate(() => [...document.querySelectorAll('#bkvue-host .bkv2-utab')].find((b) => b.textContent.trim() === 'All bookings').click());
await page.waitForFunction(() => document.querySelectorAll('#bkvue-host table.bkv2-tbl tbody tr.bkr').length >= 12, null, { timeout: 8000 }).catch(() => {});
await page.waitForTimeout(300);
const VT = await readTable('#bkvue-host'), VTop = await readTop('#bkvue-host');
let diff = 0;
for (let i = 0; i < Math.max(LT.length, VT.length); i++) if (LT[i] !== VT[i]) { if (diff < 5) console.log('      row ' + i + '\n        legacy: ' + (LT[i] || '').slice(0, 260) + '\n        vue:    ' + (VT[i] || '').slice(0, 260)); diff++; }
ok(diff === 0 && VT.length === LT.length, 'every table row matches legacy (' + VT.length + ' rows incl. day groups)' + (diff ? ': ' + diff + ' differ' : ''));
ok(JSON.stringify(VTop.kpis) === JSON.stringify(LTop.kpis), 'KPI cards match' + (JSON.stringify(VTop.kpis) === JSON.stringify(LTop.kpis) ? '' : '\n        legacy: ' + LTop.kpis.join(' / ') + '\n        vue:    ' + VTop.kpis.join(' / ')));
ok(JSON.stringify(VTop.pills) === JSON.stringify(LTop.pills), 'status pills match' + (JSON.stringify(VTop.pills) === JSON.stringify(LTop.pills) ? '' : '\n        legacy: ' + LTop.pills.join(' / ') + '\n        vue:    ' + VTop.pills.join(' / ')));
ok(JSON.stringify(VTop.months) === JSON.stringify(LTop.months), 'month strip matches' + (JSON.stringify(VTop.months) === JSON.stringify(LTop.months) ? '' : '\n        legacy: ' + LTop.months.join(' / ') + '\n        vue:    ' + VTop.months.join(' / ')));

console.log('[3] what Vue asks the server');
const lastAsk = () => page.evaluate(() => JSON.parse(window.__asks[window.__asks.length - 1] || '{}'));
let a = await lastAsk();
ok(a.travel_month === setup.ym && a.sort === 'activity' && a.limit === 200 && a.offset === 0 && a.land === 'false', 'first page: ' + JSON.stringify(a));
await page.evaluate(() => [...document.querySelectorAll('#bkvue-host .bkv2-pill')].find((p) => p.dataset.st === 'pending_foc').click());
await page.waitForTimeout(300);
a = await lastAsk();
ok(a.pending_foc === 'true' && !a.status, 'Pending FOC pill: ' + JSON.stringify(a));
await page.evaluate(() => [...document.querySelectorAll('#bkvue-host .bkv2-seg button')].find((b) => /วันเดินทาง/.test(b.textContent)).click());
await page.waitForTimeout(300);
a = await lastAsk();
ok(a.sort === 'travel', 'sort by travel date: ' + a.sort);
await page.fill('#bkvue-host .bkv2-search', 'Guest 3');
await page.waitForTimeout(700);
a = await lastAsk();
ok(a.q === 'guest 3' && !a.travel_month, 'search asks every month: ' + JSON.stringify(a));
ok(/Search · all months/.test(await page.$eval('#bkvue-host', (n) => n.innerText)), 'the month bar says the search covers all months');
await page.evaluate(() => [...document.querySelectorAll('#bkvue-host [data-mon]')][0].click());
await page.waitForTimeout(400);
ok(await page.$eval('#bkvue-host .bkv2-search', (n) => n.value) === '', 'picking a month clears the search (as legacy)');
await page.evaluate(() => { window.__page = { bookings: window.__page.bookings, total: 450 }; window.laOps.wrote('booking'); });
await page.waitForTimeout(900);
ok(await page.evaluate(() => [...document.querySelectorAll('#bkvue-host button')].some((b) => b.textContent.trim() === 'Next ›')), 'a page bigger than 200 rows shows the pager');
await page.evaluate(() => [...document.querySelectorAll('#bkvue-host button')].find((b) => b.textContent.trim() === '2').click());
await page.waitForTimeout(300);
a = await lastAsk();
ok(a.offset === 200, 'page 2 asks offset 200: ' + a.offset);

console.log('[4] open a booking');
await page.evaluate(() => document.querySelector('#bkvue-host tr.bkr').click());
await page.waitForTimeout(700);
/* Phase 3a: the row opens the booking's detail on the Vue page (t_vue3a compares that detail with legacy's) */
const st = await page.evaluate(() => [document.querySelector('.nav-item.active')?.dataset.view, !!document.querySelector('#bkvue-host .bkv2-nb-back')].join(' '));
ok(st === 'booking-vue true', 'a row opens the booking detail on the Vue page: ' + st);

const real = errors.filter((e) => /^pageerror:|\[laVue\]/.test(e));
ok(real.length === 0, 'no page or Vue errors' + (real.length ? ': ' + real[0] : ''));
await close();
console.log(fails ? '\n✖ ' + fails + ' failed' : '\n✓ ผ่านทุกข้อ');
process.exit(fails ? 1 : 0);
