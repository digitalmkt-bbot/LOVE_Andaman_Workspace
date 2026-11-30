// t_vue0 · Booking v2 → Vue, Phase 0 (§vue0)
//   npm run build:vue && node test/ui/t_vue0.mjs
// The Booking (Vue) page mounts beside the legacy Booking page, draws the month cards from laOps.get('/v1/bookings/calendar'),
// reads again after a save (own or remote, through laOps.wrote), unmounts when the user leaves, and the legacy Booking page
// still draws. laOps is stubbed: the seed page has no operation-backend login.
import fs from 'node:fs';
import path from 'node:path';
import { open, goView, ROOT } from './_harness.mjs';

if (!fs.existsSync(path.join(ROOT, 'js/vue/booking-vue.js'))) { console.log('✖ js/vue/booking-vue.js missing · run npm run build:vue first'); process.exit(1); }

const { page, errors, close } = await open();
let fails = 0;
const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✖ ') + m); if (!c) fails++; };

await page.evaluate(() => {
  window.__calls = [];
  window.__pax = 321;
  const O = window.laOps;
  O.enabled = () => true;
  const realGet = O.get;
  O.get = (p, q) => {
    if (p !== '/v1/bookings/calendar') return realGet(p, q);
    window.__calls.push(q);
    return Promise.resolve({ stats: { pax: window.__pax, bookings: 12, confirmed: 10, confirmed_pax: 300, unconfirmed: 2, unconfirmed_pax: 21,
      foc_waiting_bookings: 0, avg_per_day: 11, avg_per_week: 80, weeks_in_month: 5, busiest: { date: q.month + '-05', pax: 40 },
      quietest: { date: q.month + '-09', pax: 2 }, revenue: 0, today: null } });
  };
});

console.log('[1] mount');
ok(await page.evaluate(() => typeof laVue === 'object' && typeof laVue.route === 'function'), 'laVue loaded as a classic global');
await goView(page, 'booking-vue', 600);
ok(await page.evaluate(() => laVue.current() === 'booking-vue'), 'page mounted');
const cards = await page.$$eval('#bkvue-host .bkv2-stat', (n) => n.map((x) => x.innerText.replace(/\s+/g, ' ')));
ok(cards.length === 4, '4 cards drawn (' + cards.length + ')');
ok(/321 pax/.test(cards[0] || ''), 'pax from the server answer: ' + (cards[0] || '').slice(0, 40));
ok(/ยังไม่ยืนยัน 2/.test(cards[1] || ''), 'unconfirmed card');
ok(await page.evaluate(() => window.__calls.length === 1 && window.__calls[0].kind === 'marine'), 'one read, kind marine');
ok(await page.evaluate(() => location.hash === '#/booking-vue'), 'URL is #/booking-vue');

console.log('[2] month step');
// a DOM click: the seed page keeps its login modal over everything, so a pointer click would hit that
await page.$eval('#bkvue-host button[aria-label="Next month"]', (b) => b.click());
await page.waitForTimeout(300);
ok(await page.evaluate(() => window.__calls.length === 2 && window.__calls[1].month !== window.__calls[0].month), 'next month read');

console.log('[3] a save reads again');
await page.evaluate(() => { window.__pax = 999; window.laOps.wrote('booking'); });
// legacy listeners run on the same save, so give it time; the read itself waits 400 ms (debounce)
const fresh = await page.waitForFunction(() => /999\s+pax/.test(document.querySelector('#bkvue-host .bkv2-stat')?.innerText || ''), null, { timeout: 5000 }).then(() => true, () => false);
ok(fresh, 'own save → fresh figures');
await page.waitForTimeout(600);
const before = await page.evaluate(() => window.__calls.length);
await page.evaluate(() => { for (let i = 0; i < 5; i++) window.laOps.wrote('remote:booking'); });
await page.waitForTimeout(700);
ok(await page.evaluate((b) => window.__calls.length === b + 1, before), 'a burst of 5 remote saves → one read');

console.log('[4] leave');
await goView(page, 'booking', 800);
ok(await page.evaluate(() => laVue.current() === null), 'unmounted on leave');
const n = await page.evaluate(() => window.__calls.length);
await page.evaluate(() => window.laOps.wrote('booking'));
await page.waitForTimeout(700);
ok(await page.evaluate((b) => window.__calls.length === b, n), 'no reads after leaving');
ok(await page.evaluate(() => (document.getElementById('bkv2-host')?.innerText || '').trim().length > 10), 'legacy Booking still draws');

// laOps.enabled() is stubbed true, so legacy screens also try the real operation-backend from 127.0.0.1 (CORS refuses);
// those are the stub's doing. What must not happen is an uncaught error or a Vue one.
const real = errors.filter((e) => /^pageerror:|\[laVue\]/.test(e));
ok(real.length === 0, 'no page or Vue errors' + (real.length ? ': ' + real[0] : ''));
await close();
console.log(fails ? '\n✖ ' + fails + ' failed' : '\n✓ ผ่านทุกข้อ');
process.exit(fails ? 1 : 0);
