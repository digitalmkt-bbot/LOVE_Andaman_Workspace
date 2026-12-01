// t_vue2a · Booking › Calendar in Vue (§vue2a) against legacy Booking › Calendar, on the SAME server answer
//   npm run build:vue && node test/ui/t_vue2a.mjs
// A fake GET /v1/bookings/calendar is built in the page from the seed app's own programmes and open days (what legacy uses
// to pick chips), with an orphan (closed day, pax still booked), a programme whose every trip is cancelled and one with a
// cancelled trip. Both calendars draw it; each day's badge, chips (name + pax), "+N more" and lock badge must match.
import fs from 'node:fs';
import path from 'node:path';
import { open, goView, ROOT } from './_harness.mjs';

if (!fs.existsSync(path.join(ROOT, 'js/vue/booking-vue.js'))) { console.log('✖ js/vue/booking-vue.js missing · run npm run build:vue first'); process.exit(1); }

const { page, errors, close } = await open();
let fails = 0;
const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✖ ') + m); if (!c) fails++; };

const setup = await page.evaluate(() => {
  document.getElementById('la-login')?.remove();
  const O = window.laOps;
  const ym = (() => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); })();
  const [Y, M] = ym.split('-').map(Number), last = new Date(Y, M, 0).getDate();
  const fams = bookingV2Families().filter((f) => !(bookingV2FamilyRoutes(f.id) || []).some((r) => typeof laIsLandRoute === 'function' && laIsLandRoute(r.id)));
  const blank = () => ({ total: 0, ad: 0, chd: 0, inf: 0, foc: 0, pk: 0, kl: 0, nt: 0 });
  const days = [];
  let orphanDone = false, allDone = false, cutDone = false;
  for (let d = 1; d <= last; d++) {
    const date = ym + '-' + String(d).padStart(2, '0');
    const fl = [];
    fams.forEach((f, i) => {
      const open = bookingV2IsFamilyOpenOn(f.id, date);
      const pax = (d * 7 + i * 13) % 23;           // some 0s, so empty chips show too
      const row = { family_id: f.id, open, orphan: false, weather_closed: false, closed_routes: [], cut: blank(), all_closed: false, reason: null, reason_label: '',
        foc_pending: pax === 5, total: pax, ad: pax, chd: 0, inf: 0, foc: pax === 5 ? 1 : 0, pk: pax, kl: 0, nt: 0 };
      if (!open) { if (!orphanDone && d > 3) { orphanDone = true; row.total = row.ad = row.pk = 4; row.orphan = true; fl.push(row); } return; }
      if (!allDone && pax > 0 && d > 5) { allDone = true; Object.assign(row, { all_closed: true, closed_routes: ['rx'], reason: 'boat', reason_label: 'Cancelled (No boat)', weather_closed: true,
        cut: { ...blank(), total: pax, ad: pax, pk: pax }, total: 0, ad: 0, pk: 0, foc: 0, foc_pending: false }); }
      else if (!cutDone && pax > 6 && d > 8) { cutDone = true; Object.assign(row, { closed_routes: ['ry'], reason: 'weather', reason_label: 'Cancelled (Weather)', weather_closed: true,
        cut: { ...blank(), total: 3, ad: 3, pk: 3 }, total: pax - 3, ad: pax - 3, pk: pax - 3 }); }
      fl.push(row);
    });
    fl.sort((a, b) => Number(b.orphan) - Number(a.orphan) || b.total - a.total);
    const total = fl.reduce((s, f) => s + f.total, 0);
    days.push({ date, total, ad: total, chd: 0, inf: 0, foc: 0, pk: total, kl: 0, nt: 0, foc_pending: fl.some((f) => f.foc_pending), revenue: 0,
      bookings: total ? 2 : 0, trips: fl.filter((f) => f.total).length, locked_exact: d === 10 ? 6 : 0,
      badge_total: fl.reduce((s, f) => s + (f.orphan ? 0 : f.total), 0), has_orphan: fl.some((f) => f.orphan), families: fl });
  }
  const route_avgs = fams.map((f) => ({ family_id: f.id, name: f.name, color: f.color, pax: 10, bookings: 3, days_ran: 2, variants: 1, per_week: 2, per_day: 5 }));
  const stats = { pax: 1234, bookings: 56, confirmed: 50, confirmed_pax: 1200, unconfirmed: 6, unconfirmed_pax: 34, foc_waiting_bookings: 0, avg_per_day: 40,
    avg_per_week: 280, weeks_in_month: 5, busiest: { date: ym + '-14', pax: 99 }, quietest: { date: ym + '-02', pax: 1 }, revenue: 0, today: null };
  // matrix: each programme's routes and their pax per day (the Selected Day's trip rows); a programme's pax all on its first route
  const matrix = { day_totals: [], families: fams.map((f) => ({ family_id: f.id, name: f.name, color: f.color, cells: [],
    variants: (bookingV2FamilyRoutes(f.id) || []).map((r, ri) => ({ route_id: r.id, name: r.name || r.id, sum: 0,
      cells: days.map((d) => { const x = d.families.find((y) => y.family_id === f.id); return { date: d.date, total: ri === 0 && x ? x.total + x.cut.total : 0, open: true, state: 'pax', foc_pending: false }; }) })) })) };
  window.__cal = { days, stats, route_avgs, matrix };
  window.__firstRoute = (bookingV2FamilyRoutes(fams[0].id) || [])[0]?.id;
  window.__calls = 0;
  O.enabled = () => true; O.state.loaded = true;
  const g = O.get;
  O.get = (p, q) => {
    if (p === '/v1/bookings/calendar') { window.__calls++; return Promise.resolve(window.__cal); }
    if (/^\/v1\/bookings\b/.test(p)) return Promise.resolve({ bookings: [], items: [], total: 0, next: null });
    // the Selected Day's seats: one route with a boat, booked seats and a lock; the Vue panel asks for one day
    if (p === '/v1/availability' && q && q.from && q.from === q.to) {
      return Promise.resolve({ days: [{ route_id: window.__firstRoute, service_date: q.from, open: true, booked_pax: 12, locked_pax: 6, available_seats: 18, charter_pax: 0,
        deployments: [{ boat_id: 'b1', capacity: 36, chartered: false }] }] });
    }
    if (p === '/v1/availability') return Promise.resolve({ days: [] });
    if (p === '/v1/weather-closures') return Promise.resolve({ weather_closures: [] });
    return g(p, q);
  };
  return { ym, fams: fams.length, orphan: orphanDone, all: allDone, cut: cutDone };
});
console.log('month', setup.ym, '·', setup.fams, 'programmes · orphan', setup.orphan, '· all cancelled', setup.all, '· cut', setup.cut);

// what each calendar shows, per day: badge | chip name=pax ... | +N | lock
const read = (host) => page.evaluate((h) => [...document.querySelectorAll(h + ' .bkv2-cal-cell:not(.empty)')].map((c) => {
  const num = c.querySelector('.bkv2-cal-daynum span')?.textContent.trim();
  const badge = c.querySelector('.bkv2-cal-daytot')?.textContent.trim() || '';
  const chips = [...c.querySelectorAll('.bkv2-cal-chip')].map((x) => x.querySelector('.bkv2-cal-chip-name')?.textContent.replace(/\s+/g, ' ').trim() + '=' + (x.querySelector('.bkv2-cal-chip-pax')?.textContent.trim() || '') + (x.classList.contains('orphan') ? '!' : ''));
  const more = c.querySelector('.bkv2-cal-more')?.textContent.trim() || '';
  const lock = c.querySelector('.bkv2-cal-lock')?.textContent.replace(/\D/g, '') || '';
  const foc = !!c.querySelector('.bkv2-cal-foc');
  return [num, badge, chips.join(','), more, lock, foc].join(' | ');
}), host);

console.log('[1] legacy Booking › Calendar on the fake answer');
await goView(page, 'booking', 600);
await page.evaluate(() => { _bkV2.tab = 'cal'; _bkV2.view = 'cal'; _bkV2.calFams = []; bookingV2Render(); });
await page.waitForTimeout(800);
await page.evaluate(() => bookingV2Render());
await page.waitForTimeout(500);
const legacy = await read('#bkv2-host');
ok(legacy.length >= 28, 'legacy drew ' + legacy.length + ' days');

console.log('[2] Vue Calendar on the same answer');
await goView(page, 'booking-vue', 800);
const vue = await read('#bkvue-host');
ok(vue.length === legacy.length, 'Vue drew ' + vue.length + ' days');
let diff = 0;
for (let i = 0; i < Math.max(vue.length, legacy.length); i++) {
  if (vue[i] !== legacy[i]) { if (diff < 6) console.log('      day ' + (i + 1) + '\n        legacy: ' + legacy[i] + '\n        vue:    ' + vue[i]); diff++; }
}
ok(diff === 0, 'every day matches legacy (badge · chips · +more · lock · FOC dot)' + (diff ? ': ' + diff + ' differ' : ''));
if (setup.orphan) ok(vue.some((r) => r.includes('!')), 'an orphan chip is drawn');
else console.log('  · no closed programme-day in the seed data this month: orphan chip not exercised');
ok(vue.some((r) => /⚙/.test(r)), 'a fully cancelled programme is struck with its reason');
ok(vue.some((r) => / \| 6 \| /.test(r)), 'the lock badge shows');

console.log('[3] stats, averages, filter');
const stats = await page.$$eval('#bkvue-host .bkv2-stat', (n) => n.map((x) => x.innerText.replace(/\s+/g, ' ')));
ok(stats.length === 4 && /1,234\s*pax/.test(stats[0]), 'four cards: ' + (stats[0] || '').slice(0, 40));
ok(await page.$$eval('#bkvue-host .bkv2-route-card', (n) => n.length) === setup.fams, 'one average card per programme');
await page.$eval('#bkvue-host .bkv2-mode-btn:nth-child(2)', (b) => b.click());
await page.waitForTimeout(150);
ok(await page.$eval('#bkvue-host .bkv2-route-card .rc-val', (n) => n.textContent.trim()) === '5', 'Daily mode shows per_day');
const firstFam = await page.$eval('#bkvue-host .bkv2-cal-fpill:nth-child(3)', (b) => { b.click(); return b.textContent.trim(); });
await page.waitForTimeout(200);
const filtered = await read('#bkvue-host');
const famName = firstFam.trim();
ok(filtered.every((r) => r.split(' | ')[2].split(',').filter(Boolean).every((ch) => ch.includes(famName) || ch.endsWith('!'))), 'Programs filter keeps only "' + famName + '" (and orphans)');
await page.$eval('#bkvue-host .bkv2-cal-fpill:nth-child(2)', (b) => b.click());

console.log('[4] Selected Day and By Trip');
const dayEl = await page.$('#bkvue-host .bkv2-cal-cell[data-date="' + setup.ym + '-12"]');
await dayEl.click({ force: true }).catch(() => page.evaluate((d) => document.querySelector('#bkvue-host .bkv2-cal-cell[data-date="' + d + '"]').click(), setup.ym + '-12'));
await page.waitForTimeout(250);
ok(await page.$eval('#bkvue-host .bkv2-cal-cell[data-date="' + setup.ym + '-12"]', (c) => c.classList.contains('sel')), 'clicked day is selected');
ok(/Week total/.test(await page.$eval('#bkvue-host .bkv2-selday', (n) => n.innerText)), 'Selected Day shows the week total');
const sd = await page.waitForFunction(() => /12\/36/.test(document.querySelector('#bkvue-host .bkv2-selday')?.innerText || ''), null, { timeout: 5000 }).then(() => true, () => false);
ok(sd, 'a trip row with its seats bar (12/36 from the server)');
ok(/🔒 6/.test(await page.$eval('#bkvue-host .bkv2-selday', (n) => n.innerText)), "the day's seat lock is listed");
await page.evaluate(() => [...document.querySelectorAll('#bkvue-host .bkv2-selday button')].find((b) => /Lock seats/.test(b.textContent)).click());
await page.waitForTimeout(500);
ok(await page.evaluate(() => document.querySelector('.nav-item.active')?.dataset.view === 'booking' && _bkV2.tab === 'locks'), '"Lock seats" opens legacy Booking › Seat Locks');
await goView(page, 'booking-vue', 600);
await page.evaluate((d) => document.querySelector('#bkvue-host .bkv2-cal-cell[data-date="' + d + '"]').click(), setup.ym + '-12');
await page.waitForTimeout(300);
await page.evaluate((d) => document.querySelector('#bkvue-host .bkv2-cal-cell[data-date="' + d + '"]').dispatchEvent(new MouseEvent('dblclick', { bubbles: true })), setup.ym + '-12');
await page.waitForTimeout(600);
/* §vue7a: By trip · date runs in Vue, so the double-click opens the Vue tab on that day (t_vue7a compares it with legacy's) */
const st = await page.evaluate(() => [document.querySelector('.nav-item.active')?.dataset.view, document.querySelector('#bkvue-host .bkv2-utab.on')?.textContent.trim(), laBookingDay()].join(' | '));
ok(st === 'booking-vue | By trip · date | ' + setup.ym + '-12', 'double-click opens the Vue By trip on that day: ' + st);
await page.evaluate(() => [...document.querySelectorAll('#bkvue-host .bkv2-utab')].find((b) => b.textContent.trim() === 'Calendar').click());
await page.waitForTimeout(300);

console.log('[5] refresh and leave');
await goView(page, 'booking-vue', 600);
const n0 = await page.evaluate(() => window.__calls);
// a fresh object, as a real server answer is (the old one is what Vue already holds)
await page.evaluate(() => { window.__cal = { ...window.__cal, stats: { ...window.__cal.stats, pax: 4321 } }; window.laOps.wrote('booking'); });
const fresh = await page.waitForFunction(() => /4,321/.test(document.querySelector('#bkvue-host .bkv2-stat')?.innerText || ''), null, { timeout: 5000 }).then(() => true, () => false);
ok(fresh, 'a save reads the month again');
ok(await page.evaluate((n) => window.__calls > n, n0), 'calendar read again');

const real = errors.filter((e) => /^pageerror:|\[laVue\]/.test(e));
ok(real.length === 0, 'no page or Vue errors' + (real.length ? ': ' + real[0] : ''));
await close();
console.log(fails ? '\n✖ ' + fails + ' failed' : '\n✓ ผ่านทุกข้อ');
process.exit(fails ? 1 : 0);
