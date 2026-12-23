// §apprGoWait · approve in the agent-online popup on the Dashboard, press "Go to <date>" → By trip of that date, not the Dashboard (2026-12-23)
//   The Dashboard has not loaded the seat locks, so opening Booking waits for them. operation-backend is stubbed here; seat locks answer after LOCKMS.
//   1 Go from the Dashboard · 2 a menu click on Booking from the Dashboard survives a redraw while the locks load
import { serve } from './_harness.mjs';
import { chromium } from 'playwright';
const LOCKMS = 2500, day = new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10), now = new Date().toISOString();
let bad = 0; const check = (c, m, v) => { if (c) console.log('  ✓ ' + m); else { bad++; console.log('  ✗ ' + m + ' ' + JSON.stringify(v)); } };
const { srv, port } = await serve(), browser = await chromium.launch({ channel: 'chrome' });
async function app(){
  const ctx = await browser.newContext({ viewport: { width: 1640, height: 1000 } });
  await ctx.addInitScript(() => sessionStorage.setItem('la_ops_token', 'x.y.z'));
  let bk = { id: 'booking_aaaa1111', code: 'BK-26120001-TEST', version: 1, status: 'pending_approval', agent_id: 'a14', lead_pax: 'Sample Portal', voucher_ref: 'AS-1', hotel_name: 'Patong', total: 3400, created_at: now,
    trips: [{ id: 't1', route_id: 'r1', service_date: day, zone: 'PK', pax: { ad_fr: 2 }, pax_total: 2, status: 'active' }], approvals: [{ kind: 'approval', status: 'pending', reason: 'agent_portal', requested_at: now }] };
  const headers = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
  await ctx.route(u => u.hostname !== '127.0.0.1', async r => {
    const q = r.request(), u = new URL(q.url()), p = u.pathname;
    if (!/operationbackend/.test(u.host)) return r.abort();
    if (q.method() === 'OPTIONS') return r.fulfill({ status: 204, headers });
    let b = { items: [], data: [], total: 0, rows: [], bookings: [], locks: [], routes: [], days: [] };
    if (p === '/v1/me') b = { id: 'u1', username: 't', name: 'T', role: 'admin', can_edit: true, can_edit_any: true, actions: [] };
    else if (p === '/v1/seat-locks') await new Promise(s => setTimeout(s, LOCKMS));
    else if (p === '/v1/bookings/' + bk.id + '/approve') b = bk = { ...bk, version: 2, status: 'confirmed', approvals: [{ ...bk.approvals[0], status: 'approved' }] };
    else if (p === '/v1/bookings/' + bk.id) b = bk;
    else if (p === '/v1/bookings') b = { ...b, bookings: [bk], items: [bk], data: [bk], total: 1 };
    // the by-trip totals are not stubbed: a refused read leaves the page on its own figures
    await r.fulfill({ status: p === '/operations/by-trip' ? 503 : 200, headers, json: b }).catch(() => {});
  });
  const page = await ctx.newPage(); page.setDefaultTimeout(10000); page.on('dialog', d => d.accept());
  await page.goto(`http://127.0.0.1:${port}/allotment_v2.html#/dashboard`, { waitUntil: 'domcontentloaded', timeout: 30000 });
  await page.waitForFunction(() => window.laOps && window.laOps.state.loaded, null, { timeout: 20000 });
  await page.evaluate(() => { window.bookingV2PortalFill = () => null; if (!ROUTES.find(r => r.id === 'r1')) ROUTES.push({ id: 'r1', name: 'Early Similan', pier: 'tublamu', color: '#246' }); });
  await page.waitForSelector('#agol-ov [data-ap]');
  return page;
}
const at = page => page.evaluate(() => ({ locks: window.laOps.locks.isReady(), menu: document.querySelector('.nav-item.active').dataset.view, views: [...document.querySelectorAll('.view.active')].map(v => v.id), tab: _bkV2.tab, date: _bkV2.filterDate, loading: !!document.getElementById('la-ops-boot-screen'), flash: !!document.querySelector('tr.t2-goflash') }));
await Promise.all([
  (async () => {
    const page = await app();
    await page.click('#agol-ov [data-ap]'); await page.click('#apk-go');
    let w = await at(page); check(w.menu === 'dashboard' && !w.locks, '1a approved on the Dashboard, seat locks not loaded', w);
    await page.click('#apt button.g');
    const seen = await page.waitForSelector('tr.t2-goflash', { timeout: 9000 }).then(() => true, () => false);
    w = await at(page); check(seen && w.menu === 'booking' && w.views.join() === 'view-booking' && w.tab === 'bytrip' && w.date === day && !w.loading, '1b Go · By trip of that date, the row flashed', w);
  })(),
  (async () => {
    const page = await app();
    await page.click('#agol-ov [data-ok]');
    await page.evaluate(() => { nav(document.querySelector('.nav-item[data-view="booking"]')); window._laRerender(); });
    let w = await at(page); check(w.loading && !w.locks, '2a menu click on Booking · loading screen stays through a redraw', w);
    await page.waitForFunction(() => window.laOps.locks.isReady()); await page.waitForTimeout(500);
    w = await at(page); check(w.menu === 'booking' && !w.loading, '2b Booking opens when the locks are in', w);
  })()
]);
await browser.close(); srv.close(); console.log(bad ? bad + ' failed' : 'all ok'); process.exit(bad ? 1 : 0);
