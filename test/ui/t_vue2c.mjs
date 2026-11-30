// t_vue2c · the Calendar's Matrix in Vue (§vue2c) against legacy's Matrix, on the SAME server answer
//   npm run build:vue && node test/ui/t_vue2c.mjs
// Legacy's Matrix (ops/73-ops-bk-calendar.js) draws only from GET /v1/bookings/calendar `matrix`, so both can be fed one fake
// answer and compared cell by cell: row label, each cell's text, its kind (closed / empty / closed-with-data / foc / weekend)
// and its computed colour (the heat shade), the month sums and A·C·I·F columns, and the day-total row. Collapsed, then with one
// programme opened (routes with pax, and the "อีก N variants ไม่มีคน" line), then with that line opened.
import fs from 'node:fs';
import path from 'node:path';
import { open, goView, ROOT } from './_harness.mjs';

if (!fs.existsSync(path.join(ROOT, 'js/vue/booking-vue.js'))) { console.log('✖ js/vue/booking-vue.js missing · run npm run build:vue first'); process.exit(1); }

const { page, errors, close } = await open({ width: 2200, height: 1200 });
let fails = 0;
const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✖ ') + m); if (!c) fails++; };

const setup = await page.evaluate(() => {
  document.getElementById('la-login')?.remove();
  const O = window.laOps;
  const ym = (() => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); })();
  const [Y, M] = ym.split('-').map(Number), last = new Date(Y, M, 0).getDate();
  const dates = Array.from({ length: last }, (_, i) => ym + '-' + String(i + 1).padStart(2, '0'));
  const COLORS = ['#185fa5', '#3B6D11', '#c0392b', '#0F6E56', '#BA7517'];
  const row = (cells) => {
    const live = cells.filter((c) => c.total > 0);
    return { cells, sum: live.reduce((s, c) => s + c.total, 0), live_days: live.length, min: live.length ? Math.min(...live.map((c) => c.total)) : 0,
      max: live.length ? Math.max(...live.map((c) => c.total)) : 0, ad: live.reduce((s, c) => s + c.total, 0), chd: 2, inf: 0, foc: live.length ? 1 : 0 };
  };
  const families = [0, 1, 2, 3].map((fi) => {
    const variants = [0, 1, 2].map((vi) => {
      const cells = dates.map((date, di) => {
        const open = !(fi === 1 && di % 6 === 0);                              // programme 2: some closed days
        let total = vi === 2 ? 0 : ((di * 5 + fi * 7 + vi * 3) % 17);           // the third route never has pax
        if (fi === 2 && vi === 0 && di === 4) { total = 6; }                    // a closed day with pax on it
        const isOpen = fi === 2 && vi === 0 && di === 4 ? false : open;
        return { date, total, open: isOpen, state: total ? (isOpen ? 'pax' : 'closed_with_pax') : (isOpen ? 'empty' : 'closed'), foc_pending: (di + fi) % 11 === 0 && total > 0 };
      });
      return { route_id: 'rv' + fi + vi, name: 'Route ' + fi + '-' + vi, ...row(cells) };
    });
    const cells = dates.map((date, di) => {
      const total = variants.reduce((s, v) => s + v.cells[di].total, 0), open = variants.some((v) => v.cells[di].open);
      return { date, total, open, state: total ? (open ? 'pax' : 'closed_with_pax') : (open ? 'empty' : 'closed'), foc_pending: variants.some((v) => v.cells[di].foc_pending) };
    });
    return { family_id: 'fam' + fi, name: 'Programme ' + fi, color: COLORS[fi], ...row(cells), variants };
  });
  const day_totals = dates.map((date, di) => ({ date, total: families.reduce((s, f) => s + f.cells[di].total, 0), ad: 1, chd: 0, inf: 0, foc: 0 }));
  const blankDay = (date) => ({ date, total: 0, ad: 0, chd: 0, inf: 0, foc: 0, pk: 0, kl: 0, nt: 0, foc_pending: false, revenue: 0, bookings: 0, trips: 0, locked_exact: 0, badge_total: 0, has_orphan: false, families: [] });
  window.__cal = {
    days: dates.map(blankDay),
    stats: { pax: 1, bookings: 1, confirmed: 1, confirmed_pax: 1, unconfirmed: 0, unconfirmed_pax: 0, foc_waiting_bookings: 0, avg_per_day: 0, avg_per_week: 0, weeks_in_month: 5, busiest: null, quietest: null, revenue: 0, today: null },
    route_avgs: families.map((f) => ({ family_id: f.family_id, name: f.name, color: f.color, pax: 0, bookings: 0, days_ran: 0, variants: 3, per_week: 0, per_day: 0 })),
    matrix: { day_totals, families },
  };
  O.enabled = () => true; O.state.loaded = true;
  const g = O.get;
  O.get = (p, q) => {
    if (p === '/v1/bookings/calendar') return Promise.resolve(window.__cal);
    if (/^\/v1\/bookings\b/.test(p)) return Promise.resolve({ bookings: [], items: [], total: 0, next: null });
    if (p === '/v1/availability') return Promise.resolve({ days: [] });
    if (p === '/v1/weather-closures') return Promise.resolve({ weather_closures: [] });
    return g(p, q);
  };
  return { ym, last };
});

// every matrix row as text: label | cells (text + kind + colour) | sum | A·C·I·F
const read = (host) => page.evaluate((h) => [...document.querySelectorAll(h + ' .bkv2-mx tbody tr')].map((tr) => {
  const tds = [...tr.children];
  const label = tds[0].innerText.replace(/\s+/g, ' ').trim();
  const cells = tds.slice(1).map((td) => {
    const k = ['closed', 'empty', 'closed-with-data', 'foc', 'blank', 'today', 'wk', 'sel', 'sum', 'px', 'z'].filter((c) => td.classList.contains(c)).join('.');
    return td.innerText.replace(/\s+/g, ' ').trim() + '[' + k + ']' + (td.classList.contains('cell') ? getComputedStyle(td).backgroundColor : '');
  });
  return [tr.className.trim(), label, ...cells].join(' | ');
}), host);
const compare = (what, a, b) => {
  let diff = 0;
  for (let i = 0; i < Math.max(a.length, b.length); i++) if (a[i] !== b[i]) { if (diff < 3) console.log('      row ' + i + '\n        legacy: ' + (a[i] || '').slice(0, 300) + '\n        vue:    ' + (b[i] || '').slice(0, 300)); diff++; }
  ok(diff === 0 && a.length === b.length && a.length > 0, what + ': ' + a.length + ' rows' + (diff ? ', ' + diff + ' differ' : ', all match'));
};

console.log('[1] legacy Matrix');
await goView(page, 'booking', 600);
await page.evaluate(() => { _bkV2.tab = 'cal'; _bkV2.view = 'mx'; _bkV2.expanded = new Set(); _bkV2.mxEmpty = new Set(); _bkV2.selected = null; _bkV2.panelHid = false; bookingV2Render(); });
await page.waitForTimeout(700);
await page.evaluate(() => bookingV2Render());
await page.waitForTimeout(300);
const L1 = await read('#bkv2-host');
await page.evaluate(() => { _bkV2.expanded.add('fam0'); bookingV2Render(); });
await page.waitForTimeout(200);
const L2 = await read('#bkv2-host');
await page.evaluate(() => { _bkV2.mxEmpty.add('fam0'); bookingV2Render(); });
await page.waitForTimeout(200);
const L3 = await read('#bkv2-host');
await page.evaluate(() => { _bkV2.expanded.add('fam1'); _bkV2.expanded.add('fam2'); bookingV2Render(); });
await page.waitForTimeout(200);
const L4 = await read('#bkv2-host');

console.log('[2] Vue Matrix on the same answer');
await goView(page, 'booking-vue', 800);
await page.evaluate(() => [...document.querySelectorAll('#bkvue-host .bkv2-vsegbtn')].find((b) => b.title === 'Matrix view').click());
await page.waitForTimeout(300);
const V1 = await read('#bkvue-host');
compare('collapsed', L1, V1);
await page.evaluate(() => document.querySelector('#bkvue-host tr.fam[data-fam="fam0"] td.rowh').click());
await page.waitForTimeout(200);
const V2 = await read('#bkvue-host');
compare('Programme 0 opened (routes with pax + "อีก 1 variant" line)', L2, V2);
await page.evaluate(() => document.querySelector('#bkvue-host td.mxmore').click());
await page.waitForTimeout(200);
const V3 = await read('#bkvue-host');
compare('the empty route shown too', L3, V3);
await page.evaluate(() => { document.querySelector('#bkvue-host tr.fam[data-fam="fam1"] td.rowh').click(); });
await page.waitForTimeout(100);
await page.evaluate(() => { document.querySelector('#bkvue-host tr.fam[data-fam="fam2"] td.rowh').click(); });
await page.waitForTimeout(200);
const V4 = await read('#bkvue-host');
compare('Programmes 1 and 2 opened too (closed days, a closed route with pax)', L4, V4);

console.log('[3] cells, panel, switch back');
ok(V4.some((r) => r.includes('[closed-with-data')), 'a closed route with pax is marked');
await page.evaluate(() => document.querySelector('#bkvue-host tr.fam[data-fam="fam3"] td.cell:not(.closed):not(.empty):not(.blank)').click());
await page.waitForTimeout(300);
ok(await page.evaluate(() => !!document.querySelector('#bkvue-host tr.fam[data-fam="fam3"] td.cell.sel') && /Selected Day/i.test(document.querySelector('#bkvue-host .bkv2-selday')?.innerText || '')), 'clicking a programme cell selects it and the Selected Day panel shows the day');
await page.evaluate(() => [...document.querySelectorAll('#bkvue-host .bkv2-mx-toolbar button')].find((b) => /พับ/.test(b.textContent)).click());
await page.waitForTimeout(200);
ok(await page.evaluate(() => !!document.querySelector('#bkvue-host .bkv2-selrail') && !document.querySelector('#bkvue-host .bkv2-selday')), 'the panel folds to a rail');
await page.evaluate(() => document.querySelector('#bkvue-host .bkv2-selrail').click());
await page.waitForTimeout(200);
ok(await page.evaluate(() => !!document.querySelector('#bkvue-host .bkv2-selday')), 'and opens again');
await page.evaluate(() => [...document.querySelectorAll('#bkvue-host .bkv2-vsegbtn')].find((b) => b.title === 'Calendar view').click());
await page.waitForTimeout(300);
ok(await page.evaluate(() => !!document.querySelector('#bkvue-host .bkv2-cal-grid') && !document.querySelector('#bkvue-host .bkv2-mx')), 'switching back shows the month grid');

const real = errors.filter((e) => /^pageerror:|\[laVue\]/.test(e));
ok(real.length === 0, 'no page or Vue errors' + (real.length ? ': ' + real[0] : ''));
await close();
console.log(fails ? '\n✖ ' + fails + ' failed' : '\n✓ ผ่านทุกข้อ');
process.exit(fails ? 1 : 0);
