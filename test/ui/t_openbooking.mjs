// t_openbooking · §vue1open · every jump into Booking goes through js/shared/laOpenBooking.js
//   node test/ui/t_openbooking.mjs
// Executive Board, B2C "go to" and the router land on the asked tab / day / programme, and By Trip's month strip
// (_bkV2T2Cursor, a top-level let in 08-app.js) moves to that day's month. Before §vue1open the B2C jump set
// window._bkV2T2Cursor (no effect) and the Executive Board jump did not set it at all.
import { open, goView } from './_harness.mjs';

const { page, errors, close } = await open();
let fails = 0;
const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✖ ') + m); if (!c) fails++; };
const st = () => page.evaluate(() => ({
  view: document.querySelector('.nav-item.active')?.dataset.view || '',
  ct: document.querySelector('.nav-item.active')?.dataset.citytour || '',
  tab: _bkV2.tab, date: _bkV2.filterDate, route: _bkV2.filterRoute, cursor: _bkV2T2Cursor,
  detail: _bkV2.detailId, form: !!_bkV2.newBooking, hash: location.hash,
}));
// a day in a month different from today, so a stale month strip shows
const far = await page.evaluate(() => { const d = new Date(); d.setMonth(d.getMonth() + 3, 14); return bookingV2LocalYMD(d); });

console.log('[1] functions');
ok(await page.evaluate(() => typeof laOpenBooking === 'function' && typeof laBookingState === 'function'), 'laOpenBooking / laBookingState loaded');

console.log('[2] Executive Board → By Trip');
await goView(page, 'dashboard', 300);
await page.evaluate(() => { _bkV2.filterRoute = 'old_route'; _bkV2.detailId = 'x'; });
await page.evaluate((d) => ebGoTrip(d, 'r_test'), far);
await page.waitForTimeout(500);
let s = await st();
ok(s.view === 'booking' && s.ct !== '1', 'on the Booking page (not City Tour): ' + s.view + '/' + s.ct);
ok(s.tab === 'bytrip' && s.date === far && s.route === 'r_test', 'tab/day/route set: ' + [s.tab, s.date, s.route].join(' '));
ok(s.cursor === far.slice(0, 7), 'month strip moved to ' + far.slice(0, 7) + ' (was not set before): ' + s.cursor);
ok(s.detail === null && !s.form, 'detail / form closed');
ok(s.hash.includes('tab=bytrip') && s.hash.includes('date=' + far), 'URL follows: ' + s.hash);
await page.evaluate((d) => ebGoTrip(d), far);
await page.waitForTimeout(300);
ok((await st()).route === 'r_test', 'no programme given → programme filter kept (as before)');

console.log('[3] B2C "go to" → By Trip, programme cleared');
await goView(page, 'dashboard', 300);
await page.evaluate(() => { _bkV2T2Cursor = '2000-01'; });
const near = await page.evaluate(() => bookingV2LocalYMD(new Date()));
// _laB2CGoTo is private to 01-auth-sync's closure; laOpenBooking is what it now calls, with the same arguments
await page.evaluate((d) => laOpenBooking({ tab: 'bytrip', date: d, route: null }), near);
await page.waitForTimeout(500);
s = await st();
ok(s.view === 'booking' && s.tab === 'bytrip' && s.date === near && s.route === null, 'landed: ' + [s.view, s.tab, s.date, s.route].join(' '));
ok(s.cursor === near.slice(0, 7), 'month strip moved (window._bkV2T2Cursor did nothing): ' + s.cursor);

console.log('[4] already on Booking → redraw in place, no page switch');
const navCalls = await page.evaluate(() => { let n = 0; const o = window.nav; window.nav = function(){ n++; return o.apply(this, arguments); }; window.__navN = () => n; return 0; });
await page.evaluate((d) => laOpenBooking({ tab: 'cal', date: d }), far);
await page.waitForTimeout(300);
s = await st();
ok(await page.evaluate(() => window.__navN()) === navCalls, 'no nav() call');
ok(s.tab === 'cal' && s.view === 'booking', 'tab switched to Calendar');

console.log('[5] router URL → state');
// the router reads URL changes only once booted; the seed page has no login restore to boot it, only a 4 s fallback timer
await page.evaluate(() => laRouter.boot());
await page.evaluate((d) => { location.hash = '#/booking?tab=bytrip&date=' + d + '&route=r9'; }, far);
await page.waitForTimeout(600);
s = await st();
ok(s.tab === 'bytrip' && s.date === far && s.route === 'r9' && s.cursor === far.slice(0, 7), 'URL applied: ' + [s.tab, s.date, s.route, s.cursor].join(' '));
await page.evaluate(() => { location.hash = '#/booking?tab=nonsense'; });
await page.waitForTimeout(600);
s = await st();
ok(s.tab === 'cal' && s.route === null, 'bad tab → Calendar, no route');

console.log('[6] laBookingDay');
await page.evaluate((d) => laOpenBooking({ tab: 'bytrip', date: d }), far);
await page.waitForTimeout(300);
ok(await page.evaluate(() => laBookingDay() === bookingV2Tab2ActiveDate()), 'same day as By Trip: ' + await page.evaluate(() => laBookingDay()));
ok(await page.evaluate((d) => laBookingDay() === d, far), 'the day just opened');

const real = errors.filter((e) => e.startsWith('pageerror'));
ok(real.length === 0, 'no page errors' + (real.length ? ': ' + real[0] : ''));
await close();
console.log(fails ? '\n✖ ' + fails + ' failed' : '\n✓ ผ่านทุกข้อ');
process.exit(fails ? 1 : 0);
