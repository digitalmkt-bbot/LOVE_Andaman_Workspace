// t_vueD4 · Dashboard in Vue (§vueD4) · the two "Live bookings" cards and the "รายละเอียดทั้งวัน" popup against the legacy Dashboard's
// (04-data-core.js _dashLiveFeedHtml, §dayDetail, as ops/73 §opsDashDetail draws them), on the SAME answers
//   npm run build:vue && node test/ui/t_vueD4.mjs
// laOps is stubbed (the seed page has no operation-backend login). One fake server feeds both pages:
//   GET /v1/bookings/recent  lite rows created over 40 days (B2C / B2B, cancelled, rejected, company-free, two trips, a long voucher),
//                            paged 6 a page with a cursor, filtered by created_from / created_to (Bangkok days) and source, with the
//                            side's summary; legacy reads the rows through laOpsFetch and the summary through laOps.get, Vue through laOps.get
//   GET /v1/agents           the seed's agents, two with a colour
//   GET /v1/dashboard/day-detail  both sides' summaries and bars, the travel groups and, for one day, the Executive Summary's 7-day grid
// Live cards: title, the header's figures and their titles, every row (text, class, chip colours and title, route colour, voucher title).
// Popup: the header (date, chips, presets, date boxes, Copy for LINE), the Executive Summary block, the two summary cards, the four bar
// cards and the keyed-time bars, the list; the other side; 7 days; the day arrow (the Dashboard follows); the "Copy for LINE" text;
// a row opens the Booking (Vue) page's detail; Escape closes.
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
  ok(x === y, m + (x === y ? '' : at || '\n      V ' + x.slice(0, 900) + '\n      L ' + y.slice(0, 900)));
};

const setup = await page.evaluate(() => {
  document.getElementById('la-login')?.remove();
  const O = window.laOps;
  O.enabled = () => true;
  O.state = Object.assign(O.state || {}, { loaded: true });
  window.LA_LEGACY_UNAVAILABLE = true;
  const D = TODAY_STR, NOW = Date.now();
  const ymd = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const addDay = (ds, n) => { const d = new Date(ds + 'T12:00:00'); d.setDate(d.getDate() + n); return ymd(d); };
  const bkkDay = (iso) => new Date(Date.parse(iso) + 7 * 3600e3).toISOString().slice(0, 10);
  const bkkMidnight = Date.parse(D + 'T00:00:00+07:00');
  const famOf = (id) => (typeof bookingV2RouteFamily === 'function' ? bookingV2RouteFamily(id) : null);
  const FAMS = (typeof _BKV2_FAMILIES !== 'undefined' ? _BKV2_FAMILIES : []).map((f) => ({ id: f.id, name: f.name, color: f.color }));
  const land = (id) => typeof laIsLandRoute === 'function' && laIsLandRoute(id);
  const routes = ROUTES.map((r) => ({ id: r.id, name: r.name, pier: r.pier, color: r.color, family_id: famOf(r.id)?.id ?? null, times: r.times || [], kind: land(r.id) ? 'land' : 'marine' }));
  const P = ROUTES.filter((r) => !land(r.id)).slice(0, 6);
  // the agents: two with a colour of their own, the rest with none (legacy's neutral chip)
  const AG = SB_AGENTS.slice(0, 5);
  AG.forEach((a, i) => { a.color = i === 0 ? '#F6C445' : i === 1 ? '#1B6AA6' : ''; });
  const agents = SB_AGENTS.map((a) => ({ id: a.id, name: a.name, code: a.code || null, color: a.color || null }));
  // the bookings: [ms before now, side, status, extras]
  const elapsed = NOW - bkkMidnight;
  const todayAt = (f) => Math.max(1000, Math.floor(elapsed * f / 60000) * 60000 + 30000);   // whole minutes + 30 s: "ago" never sits on a boundary
  const spec = [
    [3.5 * 60e3, 'b2b', 'confirmed', { agent: 0, trips: [[0, 1, { ad_fr: 2, chd_fr: 1 }]] }],
    [7.5 * 60e3, 'b2c', 'confirmed', { channel: 'Website', nat: 'DE', trips: [[1, 2, { ad_fr: 2 }]] }],
    [12.5 * 60e3, 'b2b', 'cancelled', { agent: 1, trips: [[2, 1, { ad_th: 3 }]] }],
    [todayAt(0.9), 'b2b', 'confirmed', { agent: 2, voucher: 'LONGVOUCHER-1234567890-XYZ', trips: [[0, 3, { ad_fr: 4, inf_fr: 1 }], [3, 4, { ad_fr: 4 }]] }],
    [todayAt(0.8), 'b2b', 'rejected', { agent: 3, trips: [[1, 1, { ad_fr: 2 }]] }],
    [todayAt(0.7), 'b2c', 'confirmed', { channel: 'Walk-in', nat: 'TH', free: 'pr_foc', trips: [[2, 1, { ad_th: 2, foc: 1 }]] }],
    [todayAt(0.6), 'b2b', 'pending_approval', { agent: 4, noVoucher: true, trips: [[3, 2, { ad_fr: 6, chd_fr: 2 }]] }],
    [todayAt(0.5), 'b2b', 'confirmed', { agent: 1, charter: true, trips: [[4, 5, { ad_fr: 10 }]] }],
    [todayAt(0.4), 'b2c', 'cancelled_weather', { channel: 'Facebook', nat: 'FR', trips: [[5, 2, { ad_fr: 2 }]] }],
    [todayAt(0.3), 'b2b', 'confirmed', { agent: 0, trips: [[5, 1, { ad_fr: 1, chd_fr: 1 }]] }],
    [todayAt(0.2), 'b2b', 'confirmed', { agent: 2, trips: [[0, 2, { ad_fr: 2 }]] }],
    [todayAt(0.1), 'b2b', 'confirmed', { agent: 3, trips: [[1, 6, { ad_fr: 3 }]] }],
    [elapsed + 3 * 3600e3, 'b2b', 'confirmed', { agent: 0, trips: [[2, 3, { ad_fr: 5 }]] }],
    [elapsed + 9 * 3600e3, 'b2c', 'confirmed', { channel: 'Website', nat: 'UK', trips: [[3, 2, { ad_fr: 2 }]] }],
    [elapsed + 15 * 3600e3, 'b2b', 'cancelled', { agent: 4, trips: [[4, 1, { ad_fr: 4 }]] }],
    [elapsed + 2 * 86400e3 + 3600e3, 'b2b', 'confirmed', { agent: 1, trips: [[0, 9, { ad_fr: 2 }]] }],
    [elapsed + 4 * 86400e3 + 3600e3, 'b2c', 'confirmed', { channel: 'Website', nat: 'US', trips: [[1, 12, { ad_fr: 3 }]] }],
    [elapsed + 6 * 86400e3 + 3600e3, 'b2b', 'confirmed', { agent: 2, trips: [[2, 20, { ad_fr: 2 }]] }],
    [elapsed + 12 * 86400e3, 'b2b', 'confirmed', { agent: 3, trips: [[3, 30, { ad_fr: 2 }]] }],
    [elapsed + 40 * 86400e3, 'b2b', 'confirmed', { agent: 0, trips: [[4, 1, { ad_fr: 2 }]] }],
  ].filter((s) => s[0] > 0);
  const BK = spec.map(([ago, side, status, x], i) => {
    const made = new Date(NOW - ago).toISOString(), a = side === 'b2b' ? AG[x.agent] : null;
    const trips = x.trips.map(([ri, inDays, pax], k) => ({ seq: k + 1, route_id: P[ri].id, service_date: addDay(D, inDays), booking_mode: x.charter ? 'charter' : 'seat', pax,
      pax_total: Object.values(pax).reduce((s, v) => s + v, 0) }));
    const heads = trips.reduce((s, t) => s + t.pax_total, 0), owed = x.free ? 0 : 1250 * heads + 350 * i;
    const ext = i === 1 ? 'b2c_D4_101_1' : 'BK-D4' + String(100 + i);
    return { id: 'srv-d4-' + i, external_id: ext, code: ext, voucher_ref: x.noVoucher ? null : (x.voucher || 'VC-D4' + i), status, version: 1, source: side === 'b2c' ? 'b2c' : 'staff',
      channel: side === 'b2c' ? 'direct' : 'agent', agent_id: a ? a.id : null, created_at: made, made_at: made, booked_at: made, booking_date: bkkDay(made),
      purpose: x.free || null, staff_id: null, lead_pax: 'Guest D4-' + i, lead_nationality: x.nat || (i % 3 ? 'CN' : 'TH'), hotel_name: i % 2 ? 'Hotel ' + i : null, pickup_area: i % 2 ? null : 'Area ' + i,
      total: owed, is_b2c_legacy: side === 'b2c', is_internal: !!x.free, is_company: !!x.free, internal_free: !!x.free, owed, b2c_channel: side === 'b2c' ? x.channel : null,
      report_market: null, view: 'lite', fee_items: [], trips };
  });
  const CXL = ['cancelled', 'rejected', 'cancelled_weather'];
  const summary = (rows, side) => {
    const live = rows.filter((b) => !CXL.includes(b.status) && (side === 'all' || (side === 'b2c') === b.is_b2c_legacy));
    const sold = live.filter((b) => !b.internal_free), value = sold.reduce((s, b) => s + b.owed, 0);
    return { bookings: sold.length, pax: live.reduce((s, b) => s + b.trips.reduce((x, t) => x + t.pax_total, 0), 0), value, average: sold.length ? Math.round(value / sold.length) : 0,
      agents: new Set(sold.filter((b) => b.agent_id).map((b) => b.agent_id)).size, internal_free: live.length - sold.length };
  };
  const PAGE = 6;
  const recent = (q) => {
    const side = q.source === 'b2c' || q.source === 'b2b' ? q.source : 'all';
    const inRange = BK.filter((b) => { const d = bkkDay(b.made_at); return d >= q.created_from && d <= q.created_to; });
    const rows = inRange.filter((b) => side === 'all' || (side === 'b2c') === b.is_b2c_legacy).sort((x, y) => (x.made_at < y.made_at ? 1 : -1));
    const at = +(q.cursor || 0), lim = Math.min(PAGE, +q.limit || PAGE), page = rows.slice(at, at + lim);
    const out = { bookings: JSON.parse(JSON.stringify(page)), summary: summary(inRange, side) };
    if (at + lim < rows.length) out.next_cursor = String(at + lim);
    return out;
  };
  // the day-detail answer (figures only: both pages draw them as they come)
  const agg = (key, n, pax, value, color) => ({ key, n, pax, value, color: color ?? null });
  const sideAns = (s, from, to, k) => {
    const one = from === to;
    return {
      summary: { bookings: 6 + k, pax: 21 + k, value: 48250 + 1000 * k, average: Math.round((48250 + 1000 * k) / (6 + k)), internal_free: s === 'b2c' ? 1 : 0, agents: s === 'b2b' ? 4 : 0, cancelled: s === 'b2c' ? 2 : 1 },
      by_route: P.slice(0, s === 'b2c' ? 3 : 5).map((r, i) => agg(r.name, 5 - i, 12 - 2 * i, 21000 - 3500 * i + k, r.color)),
      by_who: s === 'b2b' ? AG.slice(0, 4).map((a, i) => agg(a.name, 4 - i, 9 - i, 16000 - 2500 * i, a.color || null)) : [agg('Website', 3, 7, 14200), agg('Walk-in', 2, 4, 5600), agg('Facebook', 1, 2, 2500)],
      by_travel_month: [agg(D.slice(0, 7), 4, 11, 30100), agg(addDay(D, 40).slice(0, 7), 2, 6, 12150)],
      by_nationality: [agg('CN', 3, 8, 21000), agg('DE', 2, 5, 9800), agg('TH', 1, 3, 4100)],
      by_created: one ? [agg('07', 1, 0, 0), agg('09', 3, 0, 0), agg('13', 2, 0, 0), agg('18', 1, 0, 0)] : [agg(from, 3, 0, 0), agg(addDay(from, 2), 5, 0, 0), agg(to, 1, 0, 0)],
    };
  };
  const ST = ['ok', 'warn', 'bad', 'idle', 'wx', 'never', 'unk'];
  const ddAns = (from, to) => {
    const days = Math.round((Date.parse(to) - Date.parse(from)) / 864e5) + 1, one = from === to;
    const j = { from, to, days, b2c: sideAns('b2c', from, to, days), b2b: sideAns('b2b', from, to, days + 1),
      totals: { bookings: 14, pax: 46, value: 102500, internal_free: 1, cancelled: 3 },
      top_agents: AG.slice(0, 3).map((a, i) => agg(a.name, 4 - i, 9 - i, 16000 - 2500 * i, a.color || null)), top_route: agg(P[0].name, 7, 18, 31000, P[0].color),
      travel: { groups: [
        { kind: 'by_end', key: to, n: 2, pax: 5, b2b: 1, b2c: 1, top_routes: [{ route: P[0].name, n: 2 }] },
        { kind: 'day', key: addDay(to, 1), n: 4, pax: 11, b2b: 3, b2c: 1, top_routes: [{ route: P[0].name, n: 2 }, { route: P[1].name, n: 2 }] },
        { kind: 'day', key: addDay(to, 3), n: 2, pax: 6, b2b: 2, b2c: 0, top_routes: [{ route: P[2].name, n: 2 }] },
        { kind: 'month', key: addDay(to, 40).slice(0, 7), n: 3, pax: 7, b2b: 2, b2c: 1, top_routes: [{ route: P[3].name, n: 2 }, { route: P[4].name, n: 1 }] },
        { kind: 'month', key: addDay(to, 75).slice(0, 7), n: 1, pax: 2, b2b: 1, b2c: 0, top_routes: [{ route: P[1].name, n: 1 }] },
      ], next7: { bookings: 8, pax: 22 }, peak: addDay(to, 1), later_bookings: 4 },
      executive: null };
    if (one) {
      const ds = Array.from({ length: 7 }, (_, i) => addDay(to, i + 1));
      const cells = [];
      P.slice(0, 4).forEach((r, ri) => ds.forEach((d, di) => {
        const st = ST[(ri * 3 + di) % ST.length], cap = st === 'idle' ? 60 : 40 + 20 * ri, bk = st === 'idle' ? 0 : st === 'wx' ? 6 : Math.min(cap, 8 + 7 * di + 3 * ri);
        const be = st === 'never' ? null : st === 'unk' ? null : 18 + ri * 4;
        const need = st === 'ok' ? 0 : st === 'warn' ? 3 : st === 'bad' ? 11 : null;
        cells.push({ date: d, route_id: r.id, capacity: cap, booked: bk, available: Math.max(0, cap - bk), fill_percent: Math.round(bk / cap * 100), break_even: be, need,
          boats: 1 + (ri % 2), keyed: di === 0 ? 2 : 0, state: st, price: 1500 + 200 * ri });
      }));
      const pick = (f) => cells.filter(f);
      const live = cells.filter((c) => c.state !== 'wx' && c.state !== 'idle');
      j.executive = { days: ds, cells,
        totals: { capacity: live.reduce((s, c) => s + c.capacity, 0), booked: live.reduce((s, c) => s + c.booked, 0), available: live.reduce((s, c) => s + c.available, 0),
          need: live.reduce((s, c) => s + (c.need || 0), 0), short: pick((c) => (c.need || 0) > 0).sort((a, b) => b.need - a.need), full: pick((c) => c.state !== 'wx' && c.state !== 'idle' && c.available <= 0),
          near: pick((c) => c.state !== 'wx' && c.state !== 'idle' && c.available > 0 && c.available <= 5), idle: pick((c) => c.state === 'idle'), weather: pick((c) => c.state === 'wx'),
          never: pick((c) => c.state === 'never'), unknown: pick((c) => c.state === 'unk') },
        by_day: ds.map((d) => { const cs = live.filter((c) => c.date === d); return { date: d, capacity: cs.reduce((s, c) => s + c.capacity, 0), booked: cs.reduce((s, c) => s + c.booked, 0),
          available: cs.reduce((s, c) => s + c.available, 0), need: cs.reduce((s, c) => s + (c.need || 0), 0), trips: cs.length, unknown: cs.filter((c) => c.need == null).length,
          idle: cells.filter((c) => c.date === d && c.state === 'idle').length, never: cs.filter((c) => c.state === 'never').length }; }),
        routes: P.slice(0, 4).map((r, ri) => ({ route_id: r.id, name: r.name, color: r.color || null, pier: r.pier || null, never: ri === 1, break_even_avg: 18 + ri * 4 })),
        good_routes: [P[0].id] };
    }
    return j;
  };
  const calls = [];
  const realGet = O.get;
  O.get = (p, q) => {
    q = q || {};
    calls.push(p + ' ' + JSON.stringify(q));
    if (p === '/v1/bookings/recent') return Promise.resolve(recent(q));
    if (p === '/v1/dashboard/day-detail') return Promise.resolve(ddAns(q.from, q.to || q.from));
    if (p === '/v1/agents') return Promise.resolve({ agents });
    if (p === '/v1/dashboard') {
      const d = { version: 1, date: q.date, mode: q.mode || 'day', summary: { total_capacity: 0, booked_pax: 0, seats_left: 0, available_boats: 0, ready_boats: 0, fill_percent: 0 }, routes: [], boats: [], series: [], alerts: [],
        needs_action: { pending_approval: 0, weather_to_resolve: 0, weather_first_date: q.date, cancelled_today: 0 }, unbilled: { count: 0, baht: 0, agents: 0 }, days: [] };
      const inc = String(q.include || '');
      if (inc.includes('month')) d.month = { version: 1, date: q.date.slice(0, 8) + '01', mode: 'month', days: [] };
      if (inc.includes('rolling_month')) d.rolling_month = { series: [], top_routes: [], series_stats: {} };
      if (inc.includes('rolling_year')) d.rolling_year = { series: [], top_routes: [], series_stats: {} };
      return Promise.resolve(d);
    }
    if (p === '/v1/routes') return Promise.resolve({ routes });
    if (p === '/v1/route-families') return Promise.resolve({ families: FAMS });
    if (p === '/v1/availability') return Promise.resolve({ days: [] });
    if (p === '/v1/weather-closures') return Promise.resolve({ weather_closures: [] });
    if (p === '/operations/by-trip') return Promise.resolve({ date: q.date, day: { bookings: 0, pax: { ad: 0, chd: 0, inf: 0, foc: 0 } }, routes: [] });
    if (p === '/v1/boats') return Promise.resolve({ boats: [] });
    if (p === '/v1/bookings/daily-counts') return Promise.resolve({ days: [] });
    if (p === '/operations/deployments') return Promise.resolve({ deployments: [] });
    if (p === '/v1/seat-locks') return Promise.resolve({ seat_locks: [], summary: {} });
    if (p === '/v1/seat-lock-groups') return Promise.resolve({ seat_lock_groups: [] });
    if (/^\/v1\/bookings\/srv-d4-/.test(p)) return Promise.resolve(BK.find((b) => p.endsWith('/' + b.id)) || null);
    return realGet(p, q);
  };
  // legacy reads the rows through laOpsFetch (bookingV2OpsEnsureCreated)
  window.laOpsFetch = (url) => {
    const u = new URL(url, 'http://x'), q = {}; u.searchParams.forEach((v, k) => { q[k] = v; });
    calls.push('fetch ' + u.pathname + ' ' + JSON.stringify(q));
    const a = u.pathname === '/v1/bookings/recent' ? recent(q) : u.pathname === '/v1/bookings/daily-counts' ? { days: [] } : null;
    return Promise.resolve({ ok: !!a, status: a ? 200 : 404, json: () => Promise.resolve(a ? JSON.parse(JSON.stringify(a)) : {}), text: () => Promise.resolve(JSON.stringify(a || {})) });
  };
  // the seed's own bookings are not this server's
  SB_BOOKINGS.length = 0;
  window.__calls = calls;
  window.__copied = [];
  try { navigator.clipboard.writeText = (t) => { window.__copied.push(t); return Promise.resolve(); }; } catch { /* */ }
  O.dashboard?.clear?.();
  return { D, bookings: BK.length, agents: AG.map((a) => a.name), today: BK.filter((b) => bkkDay(b.made_at) === D).length };
});
console.log('setup: today ' + setup.D + ' · ' + setup.bookings + ' bookings (' + setup.today + ' made today) · agents ' + setup.agents.join(', '));

const readLive = (root) => page.evaluate((r) => {
  const txt = (el) => (el ? el.innerText.replace(/\s+/g, ' ').trim() : '');
  const mk = (m) => (m ? [m.style.background, m.style.color, m.getAttribute('title') || ''] : null);
  return [...document.querySelectorAll(r + ' .dv-lvhd')].map((h) => {
    const c = h.closest('.dv-c');
    return {
      title: txt(c.querySelector('.dv-ct')),
      // the two titles list the day's bookings; legacy lists them in SB_BOOKINGS' order, Vue newest first: compared as a set
      head: [...h.querySelectorAll('.s')].map((s) => [txt(s), (s.getAttribute('title') || '').replace(/ บาท$/, '').split(/ (?:·|\+|=) /).sort().join(' | '), [...s.querySelectorAll('b')].map((b) => b.className).join(',')]),
      rows: [...c.querySelectorAll('.dv-lvlist > div')].map((d) => [d.className, txt(d), mk(d.querySelector('.dv-lvmk')), d.querySelector('.rt')?.style.color || '', d.querySelector('.dt b')?.getAttribute('title') || '']),
      logos: [...c.querySelectorAll('.dv-lvm .la-agtab')].map(d => [txt(d), d.title, d.querySelector('[aria-hidden]')?.style.backgroundImage, d.querySelector('[aria-hidden]')?.style.height]),
      sync: txt(c.querySelector('.dv-sync')), btTitle: c.querySelector('.dv-ddbt')?.getAttribute('title') || '',
    };
  });
}, root);
const readDd = (ov) => page.evaluate((o) => {
  const root = document.querySelector(o);
  if (!root) return null;
  const txt = (el) => (el ? el.innerText.replace(/\s+/g, ' ').trim() : '');
  const lines = (el) => (el ? el.innerText.split('\n').map((s) => s.replace(/\s+/g, ' ').trim()).filter(Boolean) : []);
  const fit = root.querySelector('#dv-ddfit');
  return {
    hd1: txt(root.querySelector('.dv-ddhr1')),
    hdTitles: [...root.querySelectorAll('.dv-ddhr1 [title]')].map((e) => e.getAttribute('title')),
    pre: [...root.querySelectorAll('.dv-ddpv')].map((e) => txt(e) + (e.classList.contains('on') ? '*' : '')),
    inp: [...root.querySelectorAll('.dv-ddinp input')].map((i) => [i.value, i.min, i.max]),
    inpLbl: txt(root.querySelector('.dv-ddinp')),
    exec: lines(fit),
    execCls: fit ? [...fit.querySelectorAll('[class]')].map((e) => e.className).join(' ') : '',
    execTitles: fit ? [...fit.querySelectorAll('[title]')].map((e) => e.getAttribute('title')) : [],
    execStyles: fit ? [...fit.querySelectorAll('[style]')].map((e) => e.getAttribute('style').replace(/\s+/g, '').replace(/;$/, '')) : [],
    sums: [...root.querySelectorAll('.dv-ddsum')].map((e) => [e.className, txt(e), e.querySelector('.dv-ddshb i')?.style.width || '', [...e.querySelectorAll('[title]')].map((x) => x.getAttribute('title')).join('|')]),
    cards: [...root.querySelectorAll('.dv-ddg4 .dv-ddcard')].map((c) => [txt(c.querySelector('.dv-ddh')),
      [...c.querySelectorAll('.dv-ddbr')].map((b) => [txt(b), b.getAttribute('title') || '', b.querySelector('.tr i')?.style.width || '', b.querySelector('.tr i')?.style.background || '']),
      txt(c.querySelector('.dv-ddh2')), [...c.querySelectorAll('.dv-ddhb')].map((h) => [h.className, h.getAttribute('title'), h.querySelector('i')?.style.height || '', txt(h.querySelector('u'))]),
      txt(c.querySelector('.dv-ddnone'))]),
    listHead: txt(root.querySelector('.dv-ddlist .dv-ddh')), more: txt(root.querySelector('.dv-ddlist .dv-more')),
    rows: [...root.querySelectorAll('.dv-ddrows > div')].map((r) => [r.className, txt(r), (r.querySelector('.dv-ddmk') ? [r.querySelector('.dv-ddmk').style.background, r.querySelector('.dv-ddmk').style.color, r.querySelector('.dv-ddmk').getAttribute('title') || ''] : null),
      r.querySelector('.tx b')?.style.color || '', r.querySelector('.vc')?.getAttribute('title') || '']),
  };
}, ov);

async function legacyDash() {
  await legacyDashboardBaseline(page, 300);
  for (const w of [700, 400, 200]) { await page.evaluate(() => renderDash()); await page.waitForTimeout(w); }
}
async function legacyDd(fn, arg) {
  if (fn) await page.evaluate(fn, arg);
  await page.waitForTimeout(600);
  await page.evaluate(() => window._ddPaint && window._ddPaint());
  await page.waitForTimeout(400);
  await page.evaluate(() => window._ddPaint && window._ddPaint());
  await page.waitForTimeout(150);
  return readDd('#dv-ddov');
}
async function vueOpen() {
  await goView(page, 'dashboard-vue', 500);
  await page.waitForFunction(() => document.querySelectorAll('#dashvue-host .dv-lvhd').length === 2, null, { timeout: 6000 }).catch(() => {});
  await page.waitForTimeout(700);
}
const vueDd = async (fn) => { if (fn) await fn(); await page.waitForTimeout(700); return readDd('#dvvue-ddov'); };
const vClickDd = async (sel, i = 0) => { await page.$$eval('#dvvue-ddov ' + sel, (b, k) => b[k].click(), i); };
const cmpLive = (V, L, what) => {
  if (!V.length || V.length !== L.length) { ok(false, what + ': cards V ' + V.length + ' L ' + L.length); return; }
  V.forEach((v, i) => {
    const l = L[i], nm = what + ' · ' + (v.title.includes('B2C') ? 'B2C' : 'B2B');
    same(v.title, l.title, nm + ' · title: ' + v.title);
    same(v.head, l.head, nm + ' · header: ' + v.head.map((h) => h[0]).join(' | '));
    same(v.rows, l.rows, nm + ' · rows (' + v.rows.length + ')');
    same(v.logos, l.logos, nm + ' · LOVE logo asset, title and tile size');
    same([v.sync, v.btTitle], [l.sync, l.btTitle], nm + ' · foot');
  });
};
const cmpDd = (V, L, what) => {
  if (!V || !L) { ok(false, what + ': popup missing (V ' + !!V + ', L ' + !!L + ')'); return; }
  same(V.hd1, L.hd1, what + ' · head: ' + V.hd1);
  same(V.hdTitles, L.hdTitles, what + ' · head titles');
  same([V.pre, V.inp, V.inpLbl], [L.pre, L.inp, L.inpLbl], what + ' · presets ' + V.pre.join(' ') + ' · dates ' + V.inp.map((x) => x[0]).join('→'));
  same(V.exec, L.exec, what + ' · Executive Summary (' + V.exec.length + ' lines)');
  same(V.execCls, L.execCls, what + ' · Executive Summary classes');
  same(V.execTitles, L.execTitles, what + ' · Executive Summary titles (' + V.execTitles.length + ')');
  same(V.execStyles, L.execStyles, what + ' · Executive Summary styles (' + V.execStyles.length + ')');
  same(V.sums, L.sums, what + ' · summary cards');
  same(V.cards, L.cards, what + ' · bars (' + V.cards.length + ' cards)');
  same([V.listHead, V.more], [L.listHead, L.more], what + ' · list head: ' + V.listHead);
  same(V.rows, L.rows, what + ' · list rows (' + V.rows.length + ')');
};

console.log('[1] the two Live bookings cards, today');
await legacyDash();
const L1 = await readLive('#dash-wrap');
ok(L1.length === 2 && L1.every((c) => c.rows.length > 0), 'legacy drew both cards (' + L1.map((c) => c.rows.length).join(' + ') + ' rows)');
ok(L1[0]?.logos.length === 1, 'synced B2C fixture draws one LOVE logo; manually keyed bookings retain text chips');
await vueOpen();
const V1 = await readLive('#dashvue-host');
cmpLive(V1, L1, 'today');
ok(await page.evaluate(() => window.__calls.some((c) => c.startsWith('/v1/bookings/recent') && c.includes('"view":"lite"') && c.includes('"cursor"'))), 'Vue read the day\'s every page (view=lite, cursor)');

console.log('[2] the popup, B2B side, today');
await legacyDash();
const L2 = await legacyDd(() => dashOpenDayDetail('b2b'));
ok(!!L2 && L2.exec.length > 10, 'legacy drew the popup with its Executive Summary (' + (L2?.exec.length || 0) + ' lines)');
await page.evaluate(() => { window.__copied.length = 0; dashDayDetailCopy(); });
await page.waitForTimeout(200);
const Lline = await page.evaluate(() => window.__copied[0] || '');
await page.evaluate(() => dashDayDetailPick('b2c'));
const L2c = await readDd('#dv-ddov');
await page.evaluate(() => dashDayDetailPreset('d7'));
const L2w = await legacyDd();
await page.evaluate(() => dashDayDetailClose());
await vueOpen();
const V2 = await vueDd(() => page.$$eval('#dashvue-host .dv-ddbt', (b) => b[b.length - 1].click()));
cmpDd(V2, L2, 'B2B today');
ok(await page.evaluate(() => document.body.classList.contains('dd-open')), 'body.dd-open while the Vue popup is open');
await page.evaluate(() => { window.__copied.length = 0; });
await vClickDd('.dv-ddbtn');
await page.waitForTimeout(250);
const Vline = await page.evaluate(() => window.__copied[0] || '');
ok(Lline.length > 40, 'legacy copied a LINE text (' + Lline.split('\n').length + ' lines)');
same(Vline.split('\n'), Lline.split('\n'), 'Copy for LINE: the same text');
await vClickDd('.dv-ddsum[data-side="b2c"]');
const V2c = await vueDd();
cmpDd(V2c, L2c, 'B2C side');
await vClickDd('.dv-ddpv', 1);
const V2w = await vueDd();
cmpDd(V2w, L2w, '7 days');

console.log('[3] back to one day, the day arrow ‹ (the Dashboard follows), the Live cards on that day');
await vClickDd('.dv-ddpv', 0);
await page.waitForTimeout(300);
await vClickDd('.dv-ddhr1 .dv-arw', 0);
const V3 = await vueDd();
await page.keyboard.press('Escape');
await page.waitForTimeout(400);
ok(!(await page.evaluate(() => !!document.getElementById('dvvue-ddov') || document.body.classList.contains('dd-open'))), 'Escape closes the Vue popup (body.dd-open removed)');
await page.waitForTimeout(500);
const V3live = await readLive('#dashvue-host');
await legacyDash();
// Vue's popup was left on the B2C side
const L3 = await legacyDd(() => { dashOpenDayDetail('b2c'); dashDayDetailShift(-1); });
await page.evaluate(() => dashDayDetailClose());
await legacyDash();
const L3live = await readLive('#dash-wrap');
cmpDd(V3, L3, 'yesterday');
ok(await page.evaluate((d) => window._dashDate === d, setup.D) === false, 'legacy\'s Dashboard moved off today with the arrow');
cmpLive(V3live, L3live, 'yesterday');
await page.evaluate((d) => { if (typeof setDashDate === 'function') setDashDate(d); }, setup.D);

console.log('[4] a row opens the production Booking page\'s detail');
{
  await vueOpen();
  const id = await page.evaluate(() => { const r = document.querySelector('#dashvue-host .dv-lvlist .dv-lv'); r?.click(); return r ? 1 : 0; });
  await page.waitForTimeout(1200);
  const where = await page.evaluate(() => ({ view: document.querySelector('.nav-item.active[data-view]')?.dataset.view, detail: window._bkV2?.detailId, asked: window.__calls.filter((c) => /^\/v1\/bookings\/srv-d4-/.test(c)).length }));
  ok(id && where.view === 'booking' && where.detail, 'a Live card row → Booking detail (' + where.view + ')');
  ok(where.asked > 0, 'it reads the booking (GET /v1/bookings/{id})');
  await vueOpen();
  await page.$$eval('#dashvue-host .dv-ddbt', (b) => b[0].click());
  await page.waitForTimeout(800);
  await page.evaluate(() => document.querySelector('#dvvue-ddov .dv-ddrows .dv-ddrow')?.click());
  await page.waitForTimeout(1200);
  const w2 = await page.evaluate(() => ({ view: document.querySelector('.nav-item.active[data-view]')?.dataset.view, detail: window._bkV2?.detailId, ov: !!document.getElementById('dvvue-ddov'), dd: document.body.classList.contains('dd-open') }));
  ok(w2.view === 'booking' && w2.detail && !w2.ov && !w2.dd, 'a popup row closes the popup and opens Booking detail (' + w2.view + ')');
}

console.log('[5] no page errors');
ok(!errors.filter((e) => !/Access to fetch|CORS|did not load|ERR_/.test(e)).length, 'no page errors' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
await close();
console.log(fails ? '✖ ' + fails + ' failed' : '✓ all passed');
process.exit(fails ? 1 : 0);
