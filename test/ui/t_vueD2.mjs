// t_vueD2 · Dashboard in Vue (§vueD2) · Bookings overview and Bookings / day against the legacy Dashboard, on the SAME answers
//   npm run build:vue && node test/ui/t_vueD2.mjs
// laOps is stubbed (the seed page has no operation-backend login). One fake GET /v1/dashboard feeds both pages: the day (routes,
// charter heads, its own bar), its 30-day and 12-month windows (asked with the day by Vue, by ?window=rolling by legacy). One set of
// daily counts feeds both (Vue through laOps.get, legacy through its own cache). Overview in day / month / year and Bookings / day in
// 7 / 30 days must read the same, bar by bar. The subtitle's "เทียบเมื่อวาน" is left out: legacy still counts yesterday in the browser.
import fs from 'node:fs';
import path from 'node:path';
import { open, goView, ROOT } from './_harness.mjs';
import { legacyDashboardBaseline } from './lib/legacyDashboardBaseline.mjs';

if (!fs.existsSync(path.join(ROOT, 'js/vue/booking-vue.js'))) { console.log('✖ js/vue/booking-vue.js missing · run npm run build:vue first'); process.exit(1); }

const { page, errors, close } = await open();
let fails = 0;
const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✖ ') + m); if (!c) fails++; };

await page.evaluate(() => {
  document.getElementById('la-login')?.remove();
  const O = window.laOps;
  O.enabled = () => true;
  O.state = Object.assign(O.state || {}, { loaded: true });
  const R = ROUTES.filter((r) => !(typeof laIsLandRoute === 'function' && laIsLandRoute(r.id))).slice(0, 5).map((r) => r.id);
  const B = BOATS.filter((b) => !b.retired).slice(0, 3);
  const ymd = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const addDay = (ds, n) => { const d = new Date(ds + 'T12:00:00'); d.setDate(d.getDate() + n); return ymd(d); };
  const bucket = (key, i) => {
    const rb = {}; R.forEach((id, k) => { const v = (i * 7 + k * 11) % (k === 4 ? 5 : 23); if (v) rb[id] = v; });
    const booked = Object.values(rb).reduce((a, v) => a + v, 0), ch = i % 4 === 1 ? 12 : 0;
    return { bucket: key, booked, charter_pax: ch, total: booked + ch, capacity: i % 9 === 4 ? 0 : 120 + (i % 3) * 20, fill_percent: 0,
      weather_routes: i % 11 === 6 ? 1 : 0, route_booked: rb, charter_boats: ch ? [{ boat_id: B[0].id, pax: 9 }, { boat_id: null, pax: 3 }] : [] };
  };
  const win = (series, mode) => {
    const tot = {}; series.forEach((b) => Object.entries(b.route_booked).forEach(([id, v]) => { tot[id] = (tot[id] || 0) + v; }));
    const top = Object.entries(tot).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([id, pax]) => ({ route_id: id, name: id, pax }));
    const pax = series.reduce((a, b) => a + b.booked + b.charter_pax, 0), cap = series.reduce((a, b) => a + b.capacity, 0);
    return { series, top_routes: top, other_routes_pax: Object.entries(tot).filter(([id]) => !top.some((t) => t.route_id === id)).reduce((a, [, v]) => a + v, 0),
      series_stats: { total_pax: pax, total_capacity: cap, fill_percent: Math.round(pax / cap * 1000) / 10, average_per_bucket: Math.round(pax / series.length),
        charter_pax: series.reduce((a, b) => a + b.charter_pax, 0), weather_routes: series.reduce((a, b) => a + b.weather_routes, 0),
        best: { bucket: series[3].bucket, fill_percent: 41 }, slowest: { bucket: series[1].bucket, fill_percent: 7 } },
      window: { kind: 'rolling', from: series[0].bucket, to: series.at(-1).bucket } };
  };
  // the picked day's own bar: charter heads on two boats and one with none, two routes closed for weather
  const month = (ds) => win(Array.from({ length: 30 }, (_, i) => (i < 29 ? bucket(addDay(ds, i - 29), i) : { ...bucket(ds, i), charter_pax: 33, weather_routes: 2,
    charter_boats: [{ boat_id: B[0].id, pax: 20 }, { boat_id: B[1].id, pax: 10 }, { boat_id: null, pax: 3 }] })), 'month');
  const year = (ds) => { const d = new Date(ds + 'T12:00:00'); return win(Array.from({ length: 12 }, (_, i) => { const m = new Date(d.getFullYear(), d.getMonth() - 11 + i, 1); return bucket(ymd(m).slice(0, 7), i + 3); }), 'year'); };
  const route = (id, cap, booked, charter = 0) => ({ route_id: id, name: id, capacity: cap, booked_pax: booked, pending_approval_pax: 0, locked_pax: 0,
    free_seats: cap - booked, fill_percent: 0, state: 'open', charter_pax: charter, unlimited: false });
  const day = (ds) => {
    const rm = month(ds);
    return { version: 1, date: ds, mode: 'day', generated_at: new Date().toISOString(),
      summary: { total_capacity: 500, booked_pax: 140, pending_approval_pax: 0, pending_approval_count: 0, free_seats: null, fill_percent: 28, active_boats: 3, available_boats: 3,
        fixing_boats: 0, unavailable_boats: 0, operating_percent: 100, ready_boats: 3, seats_left: 360 },
      routes: [route(R[0], 200, 60), route(R[1], 150, 80, 33), route(R[2], 100, 0), route(R[3], 50, 0)], boats: [], alerts: [],
      series: [{ ...rm.series[29], bucket: ds, capacity: 543 }], unbilled: { count: 0, baht: 0, agents: 0 },
      needs_action: { pending_approval: 0, weather_to_resolve: 0, weather_first_date: ds, cancelled_today: 0 }, __rm: rm };
  };
  const realGet = O.get;
  O.get = (p, q) => {
    if (p === '/v1/dashboard') {
      if (q.window === 'rolling') return Promise.resolve(q.mode === 'year' ? year(q.date) : month(q.date));
      const d = day(q.date), rm = d.__rm; delete d.__rm;
      const inc = String(q.include || '');
      if (inc.includes('rolling_month')) d.rolling_month = rm;
      if (inc.includes('rolling_year')) d.rolling_year = year(q.date);
      if (inc.includes('month')) d.month = { ...d, days: [] };
      return Promise.resolve(d);
    }
    if (p === '/v1/routes') return Promise.resolve({ routes: ROUTES.map((r) => ({ id: r.id, name: r.name, pier: r.pier, color: r.color })) });
    if (p === '/v1/boats') return Promise.resolve({ boats: BOATS.map((b) => ({ id: b.id, name: b.name })) });
    if (p === '/v1/bookings/daily-counts') return Promise.resolve({ days: window.__counts(q.from, q.to) });
    return realGet(p, q);
  };
  window.__counts = (from, to) => { const out = []; for (let d = from, i = 0; d <= to; d = addDay(d, 1), i++) out.push({ date: d, bookings: (i * 5) % 9, pax: (i * 13) % 37 }); return out; };
  // legacy reads its counts from its own cache (bookingV2OpsDailyCounts), filled the way its loader fills it
  const ds = TODAY_STR, from = addDay(ds, -59), m = Object.create(null);
  window.__counts(from, ds).forEach((d) => { m[d.date] = { bk: d.bookings, pax: d.pax }; });
  _opsDailyCounts['daily|' + from + '|' + ds] = m;
  O.dashboard?.clear?.();
});

const readOv = (host) => page.evaluate((h) => {
  const root = document.getElementById(h);
  const txt = (el) => (el ? el.innerText.replace(/\s+/g, ' ').trim() : '');
  const ov = root.querySelector('.dv-ov');
  const sub = txt(ov?.querySelector('.dv-ovsub')).replace(/ · [+−-]?\d+ \S+$/, '');
  const plot = ov?.querySelector('.dv-plot > div');
  const cols = plot ? [...plot.children].map((c) => ({ t: txt(c), segs: [...c.querySelectorAll('[title]')].map((x) => x.getAttribute('title')).join(',') })) : [];
  return { title: txt(ov?.querySelector('.dv-ct .big')), chip: txt(ov?.querySelector('.dv-ct .dv-cnt')), sub, cols, legend: txt(ov?.querySelector('.dv-ovlg')),
    stats: [...(ov?.querySelectorAll('.dv-avrow .dv-av') || [])].map(txt), on: txt(ov?.querySelector('.dv-ovseg .on')) };
}, host);
const readBd = (host) => page.evaluate((h) => {
  const root = document.getElementById(h);
  const txt = (el) => (el ? el.innerText.replace(/\s+/g, ' ').trim() : '');
  const bd = root.querySelector('.dv-bd');
  return { hd: txt(bd?.querySelector('.dv-bdhd')), cols: [...(bd?.querySelectorAll('.dv-bdcol') || [])].map((c) => c.className + ':' + txt(c) + ':' + c.querySelector('.dv-bdbar i')?.style.height),
    foot: txt(bd?.querySelector('.dv-bdfoot')), path: bd?.querySelector('svg path')?.getAttribute('d') || '' };
}, host);
const same = (a, b, m) => {
  const x = JSON.stringify(a), y = JSON.stringify(b);
  let at = '';
  if (x !== y && Array.isArray(a) && Array.isArray(b)) {
    const i = a.findIndex((v, k) => JSON.stringify(v) !== JSON.stringify(b[k]));
    at = ' · first differs at ' + i + '\n      V ' + JSON.stringify(a[i]) + '\n      L ' + JSON.stringify(b[i]);
  }
  ok(x === y, m + (x === y ? '' : at || '\n      V ' + x.slice(0, 600) + '\n      L ' + y.slice(0, 600)));
};

async function legacy(mode, range) {
  await legacyDashboardBaseline(page, 300);
  await page.evaluate(([m, r]) => { window._dashBkMode = m; window._dashBkDayRange = r; renderDash(); }, [mode, range]);
  await page.waitForTimeout(500);
  await page.evaluate(() => renderDash());
  await page.waitForTimeout(300);
  return { ov: await readOv('dash-wrap'), bd: await readBd('dash-wrap') };
}
async function vue(mode, range) {
  await goView(page, 'dashboard-vue', 500);
  await page.waitForFunction(() => !!document.querySelector('#dashvue-host .dv-ov'), null, { timeout: 5000 }).catch(() => {});
  const segs = { day: 0, month: 1, year: 2 };
  await page.$$eval('#dashvue-host .dv-ovseg button', (b, i) => b[i].click(), segs[mode]);
  await page.$$eval('#dashvue-host .dv-bdseg b', (b, i) => b[i].click(), range === 30 ? 1 : 0);
  await page.waitForTimeout(250);
  return { ov: await readOv('dashvue-host'), bd: await readBd('dashvue-host') };
}

for (const [mode, range] of [['day', 7], ['month', 30], ['year', 7]]) {
  console.log('[' + mode + ' · ' + range + ' days]');
  const L = await legacy(mode, range);
  const V = await vue(mode, range);
  ok(L.ov.cols.length > 0, 'legacy drew ' + L.ov.cols.length + ' bars');
  same(V.ov.title, L.ov.title, 'title: ' + V.ov.title);
  same(V.ov.on, L.ov.on, 'period button on');
  same(V.ov.chip, L.ov.chip, 'weather chip: ' + (V.ov.chip || 'none'));
  same(V.ov.sub, L.ov.sub, 'subtitle: ' + V.ov.sub);
  // §dashDeck: the Vue Dashboard draws two or more charter boats as one "เหมา · n ลำ" bar; fold legacy's the same way before comparing
  const foldCharter = (cols) => {
    const ch = cols.filter((c) => /^\d+ เหมา/.test(c.t));
    if (ch.length < 2) return cols;
    const sum = ch.reduce((a, c) => a + (+c.t.split(' ')[0] || 0), 0);
    return cols.filter((c) => !ch.includes(c)).concat([{ t: sum + ' เหมา · ' + ch.length + ' ลำ', segs: '' }]);
  };
  same(V.ov.cols, mode === 'day' ? foldCharter(L.ov.cols) : L.ov.cols, 'bars, labels and segments (' + V.ov.cols.length + ')');
  same(V.ov.legend, L.ov.legend, 'legend: ' + (V.ov.legend || 'none'));
  same(V.ov.stats, L.ov.stats, 'figures: ' + V.ov.stats.join(' | '));
  same(V.bd.hd, L.bd.hd, 'Bookings / day head: ' + V.bd.hd);
  same(V.bd.cols, L.bd.cols, 'Bookings / day columns (' + V.bd.cols.length + ')');
  same(V.bd.foot, L.bd.foot, 'Bookings / day foot: ' + V.bd.foot);
  same(V.bd.path, L.bd.path, 'trend line');
}

console.log('[delta against yesterday]');
const sub = await page.evaluate(() => document.querySelector('#dashvue-host .dvvue-delta')?.innerText.trim());
ok(/^\+0 /.test(sub || ''),'day booked 140 vs yesterday 140 (both server answers): ' + sub);

const errs = errors.filter((e) => !/favicon|net::ERR|Failed to load resource|ops-backend|laOpsFetch|401|opsSync|Access to fetch|CORS|did not load/i.test(e));
ok(errs.length === 0, 'no page errors' + (errs.length ? ': ' + errs.join(' / ') : ''));
await close();
console.log(fails ? '✖ ' + fails + ' failed' : '✓ all passed');
process.exit(fails ? 1 : 0);
