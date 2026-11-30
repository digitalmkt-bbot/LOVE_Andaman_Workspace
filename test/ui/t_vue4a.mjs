// t_vue4a · Booking › รออนุมัติ in Vue (§vue4a) against legacy's approvals tab, on the SAME server answers
//   npm run build:vue && node test/ui/t_vue4a.mjs
// Legacy (bookingV2RenderApprovals on operation-backend) loads the waiting bookings (GET /v1/bookings?status=pending_approval,…)
// and the newest decided ones (GET /v1/bookings/approvals/recent); Vue asks the same. Both get one fake answer: over-capacity,
// discount, over-cap + discount, a B2C hold, a closed day, and three decided. Compared: the whole tab's text. Then Approve and
// Reject in Vue send the server's commands (POST /approve, /reject with If-Match) and the list reads again.
import fs from 'node:fs';
import path from 'node:path';
import { open, goView, ROOT } from './_harness.mjs';

if (!fs.existsSync(path.join(ROOT, 'js/vue/booking-vue.js'))) { console.log('✖ js/vue/booking-vue.js missing · run npm run build:vue first'); process.exit(1); }

const { page, errors, close } = await open({ width: 1600, height: 1200 });
let fails = 0;
const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✖ ') + m); if (!c) fails++; };
const dialogs = [];
page.on('dialog', (d) => { dialogs.push(d.type() + ': ' + d.message()); void (d.type() === 'prompt' ? d.accept('not enough boats') : d.accept()); });

await page.evaluate(() => {
  document.getElementById('la-login')?.remove();
  const O = window.laOps;
  const routes = (ROUTES || []).filter((r) => r && r.id && r.name);
  const ags = (SB_AGENTS || []).filter((a) => a && a.id && a.name);
  const now = Date.now(), iso = (h) => new Date(now - h * 3600000).toISOString();
  const day = (plus) => { const d = new Date(now + plus * 86400000); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const trip = (i, pax) => [{ id: 't' + i, route_id: routes[i % routes.length].id, service_date: day(5 + i), booking_mode: 'seat', pax: { ad_fr: pax } }];
  const mk = (i, status, ap, over) => ({ id: 'srv-' + i, external_id: 'BK-A' + (100 + i), code: 'BK-A' + (100 + i), version: 4, status, agent_id: ags[i % ags.length].id,
    lead_pax: 'Lead ' + i, trips: trip(i, 6), approvals: [ap], ...over });
  const P = (o) => ({ kind: 'approval', status: 'pending', requested_by: 'sales' + o.n, requested_at: iso(o.n), target_status: 'confirmed', ...o.x });
  window.__pending = [
    mk(1, 'pending_approval', P({ n: 1, x: { reason: 'over_capacity', over_capacity: true, over_total: 4, discount: null, days: [{ route_id: routes[1 % routes.length].id, service_date: day(6), need: 6, over_by: 4, licensed_free: 10 }] } })),
    mk(2, 'pending_approval', P({ n: 2, x: { reason: 'discount', over_capacity: false, discount: 1500, days: [] } })),
    mk(3, 'pending_approval', P({ n: 3, x: { reason: 'over_capacity+discount', over_capacity: true, over_total: 2, discount: 500, days: [{ route_id: routes[3 % routes.length].id, service_date: day(8), need: 6, over_by: 2, licensed_free: 3 }] } })),
    mk(4, 'pending_approval', P({ n: 4, x: { reason: 'b2c_hold', over_capacity: false, discount: null, days: [] } }), { id: 'srv-4', external_id: 'b2c_LOV-9000001_1', code: 'b2c_LOV-9000001_1' }),
    mk(5, 'pending_approval', P({ n: 5, x: { reason: 'closed_day', over_capacity: false, discount: null, days: [] } })),
    mk(6, 'pending_foc', { kind: 'foc', status: 'pending', foc_count: 1, requested_at: iso(6) }),
  ];
  const D = (i, st, h, by) => mk(10 + i, st === 'approved' ? 'confirmed' : 'rejected', { kind: 'approval', status: st, reason: 'over_capacity', over_capacity: true, requested_at: iso(h + 5), decided_by: by, decided_at: iso(h) });
  window.__recent = [D(1, 'approved', 20, 'boss'), D(2, 'rejected', 5, 'mgr'), D(3, 'approved', 50, 'boss')];
  window.__cmds = [];
  const names = { agents: (SB_AGENTS || []).map((a) => ({ id: a.id, name: a.name, code: a.code })), routes: (ROUTES || []).map((r) => ({ id: r.id, name: r.name })) };
  const answer = (p, q) => {
    q = q || {};
    if (p === '/v1/bookings' && /pending_approval/.test(String(q.status || ''))) return { bookings: JSON.parse(JSON.stringify(window.__pending.filter((b) => String(q.status).split(',').includes(b.status)))), next_cursor: null };
    if (p === '/v1/bookings/approvals/recent') return { bookings: JSON.parse(JSON.stringify(window.__recent)) };
    let m;
    if ((m = /^\/v1\/bookings\/([^/]+)\/approval-impact$/.exec(p))) return { booking_id: m[1], impact: [{ route_id: routes[1].id, route_name: routes[1].name, service_date: day(6), need: 6, sellable: 2, over_cap: 4, over_licence: m[1] === 'srv-1' ? 0 : 0 }] };
    if (p === '/v1/agents') return { agents: names.agents };
    if (p === '/v1/routes') return { routes: names.routes };
    if (p === '/v1/bookings') return { bookings: [], total: 0 };
    if (p === '/v1/bookings/calendar') return { days: [], stats: { pax: 0, bookings: 0, confirmed: 0, confirmed_pax: 0, unconfirmed: 0, unconfirmed_pax: 0, foc_waiting_bookings: 0, avg_per_day: 0, avg_per_week: 0, weeks_in_month: 5, busiest: null, quietest: null, revenue: 0, today: null }, route_avgs: [], matrix: null };
    return null;
  };
  window.LA_LEGACY_UNAVAILABLE = true;
  O.enabled = () => true; O.state.loaded = true;
  const g = O.get;
  O.get = (p, q) => { const a = answer(p, q); return a ? Promise.resolve(a) : (/^\/v1\//.test(p) ? Promise.resolve({}) : g(p, q)); };
  O.bookingWrite = (method, p, bk, body) => {
    window.__cmds.push({ method, p, ifMatch: bk && bk.opsVersion, body });
    const m = /^\/v1\/bookings\/([^/]+)\/(approve|reject)$/.exec(p);
    const b = m && window.__pending.find((x) => x.id === decodeURIComponent(m[1]));
    if (!b) return Promise.reject(Object.assign(new Error('not found'), { status: 404 }));
    b.status = m[2] === 'approve' ? 'confirmed' : 'rejected';
    b.approvals[0] = { ...b.approvals[0], status: m[2] === 'approve' ? 'approved' : 'rejected', decided_by: 'me', decided_at: new Date().toISOString() };
    window.__recent.unshift(JSON.parse(JSON.stringify(b)));
    return Promise.resolve({ ...b, version: 5, warnings: [] });
  };
  window.laOpsFetch = (url) => { const u = new URL(url, 'http://x'); const q = {}; u.searchParams.forEach((v, k) => { q[k] = v; }); const a = answer(u.pathname, q);
    return Promise.resolve({ ok: !!a, status: a ? 200 : 404, json: () => Promise.resolve(a || {}), text: () => Promise.resolve(JSON.stringify(a || {})) }); };
});

/* the waiting cards (sorted) of the visible body card */
const parts = (host) => page.evaluate((h) => {
  const b = [...document.querySelectorAll(h + ' .bkv2-bodycard')].find((x) => x.offsetParent !== null); if (!b) return { cards: [] };
  const T = (n) => n.innerText.replace(/\s+/g, ' ').trim();
  const vue = b.querySelectorAll('[data-bk]');
  return { cards: (vue.length ? [...vue] : [...b.querySelectorAll('div')].filter((d) => /border-left: ?4px/.test(d.getAttribute('style') || ''))).map(T).sort() };
}, host);
const body = (host) => page.evaluate((h) => { const b = [...document.querySelectorAll(h + ' .bkv2-bodycard')].find((x) => x.offsetParent !== null); return b ? b.innerText.replace(/\s+/g, ' ').trim() : ''; }, host);

console.log('[1] legacy รออนุมัติ');
await goView(page, 'booking', 600);
await page.evaluate(() => { _bkV2.tab = 'approvals'; bookingV2Render(); });
await page.waitForTimeout(900);
await page.evaluate(() => bookingV2Render());
await page.waitForTimeout(400);
const L = await body('#bkv2-host');
const LC = (await parts('#bkv2-host')).cards;
ok(/BK-A101/.test(L) && /BK-A112/.test(L), 'legacy drew the queue and the history');

console.log('[2] Vue รออนุมัติ on the same answers');
await goView(page, 'booking-vue', 500);
await page.evaluate(() => [...document.querySelectorAll('#bkvue-host .bkv2-utab')].find((b) => /รออนุมัติ|Pending approval/.test(b.textContent)).click());
await page.waitForFunction(() => /BK-A105/.test(document.querySelector('#bkvue-host')?.innerText || ''), null, { timeout: 8000 }).catch(() => {});
await page.waitForTimeout(300);
const V = await body('#bkvue-host');
const VP = await parts('#bkvue-host');
ok(LC.length === 5 && VP.cards.length === 5, 'five waiting cards on both (the pending FOC one is not an approval): ' + LC.length + ' / ' + VP.cards.length);
/* BK-A105 waits for a closed day: the server says closed_day. Legacy re-guesses it in the browser (bookingV2PendReason: the
   route is open in the seed, so "over capacity"); Vue prints the server's reason. Every other card must match word for word,
   in any order (legacy draws them in its local blob order, Vue in the server's). */
const strip = (s) => s.replace(/(BK-A105 Lead 5 · \S+) .*?(ขอโดย|requested by)/, '$1 … $2');
const diff = LC.map((c, k) => [c, VP.cards[k]]).filter(([a, b]) => strip(a) !== strip(b || ''));
ok(diff.length === 0, 'every card matches legacy, in any order' + diff.map(([a, b]) => '\n        legacy: ' + a + '\n        vue:    ' + b).join(''));
ok(VP.cards.some((c) => /BK-A105/.test(c) && /ทริปไม่ออกวันนั้น|not running/i.test(c)), "BK-A105 shows the server's reason (closed day)");
const tail = (s) => s.slice(s.search(/ประวัติล่าสุด|Recent history/i));
ok(tail(L) === tail(V) && L.slice(0, 200) === V.slice(0, 200), 'the header, the note and the history match legacy' + (tail(L) === tail(V) ? '' : '\n        legacy: ' + tail(L) + '\n        vue:    ' + tail(V)));

console.log('[3] Approve and Reject in Vue');
const btn = (key, label) => page.evaluate(({ key, label }) => {
  const card = document.querySelector('#bkvue-host [data-bk="' + key + '"]');
  const b = card && [...card.querySelectorAll('button')].find((x) => x.textContent.replace(/[✓\s]/g, '') === label.replace(/\s/g, ''));
  if (b) b.click(); return !!b;
}, { key, label });
ok(await btn('BK-A101', 'Approve') || await btn('BK-A101', 'อนุมัติ'), 'clicked Approve on BK-A101');
await page.waitForFunction(() => window.__cmds.length >= 1, null, { timeout: 5000 }).catch(() => {});
await page.waitForTimeout(800);
let c = await page.evaluate(() => window.__cmds);
ok(c[0] && c[0].method === 'POST' && c[0].p === '/v1/bookings/srv-1/approve' && c[0].ifMatch === 4, 'Approve sends POST /v1/bookings/srv-1/approve with If-Match 4: ' + JSON.stringify(c[0]));
ok(dialogs.some((d) => /Approve booking BK-A101/.test(d) && /Seats after approval/.test(d)), 'the question shows the seats after approval (server impact)');
let V2 = await body('#bkvue-host');
ok(!/BK-A101 Lead 1/.test(V2.split(/ประวัติล่าสุด|Recent history/i)[0]) && /BK-A101/.test(V2), 'BK-A101 left the queue and shows in the history after the server said yes');
ok(await btn('BK-A102', 'Reject') || await btn('BK-A102', 'ไม่อนุมัติ'), 'clicked Reject on BK-A102');
await page.waitForFunction(() => window.__cmds.length >= 2, null, { timeout: 5000 }).catch(() => {});
c = await page.evaluate(() => window.__cmds);
ok(c[1] && c[1].p === '/v1/bookings/srv-2/reject' && c[1].body && c[1].body.note === 'not enough boats', 'Reject sends POST /reject with the reason typed: ' + JSON.stringify(c[1]));

console.log('[4] a refused approve leaves the list as it was');
await page.evaluate(() => { const w = window.laOps.bookingWrite; window.laOps.bookingWrite = () => Promise.reject(Object.assign(new Error('Booking changed'), { status: 409, code: 'stale_version' })); window.__restoreW = w; });
await page.waitForFunction(() => !/BK-A102 Lead/.test((document.querySelector('#bkvue-host')?.innerText || '').split(/ประวัติล่าสุด|Recent history/i)[0]), null, { timeout: 5000 }).catch(() => {});
await page.waitForTimeout(500);
const before = await body('#bkvue-host');
await btn('BK-A103', 'Approve') || await btn('BK-A103', 'อนุมัติ');
await page.waitForTimeout(800);
const after = await body('#bkvue-host'); if (after !== before) console.log('      before: ' + before.slice(0, 300) + '\n      after:  ' + after.slice(0, 300));
ok(/BK-A103/.test(after.split(/ประวัติล่าสุด|Recent history/i)[0]) && after === before, 'BK-A103 is still waiting, nothing changed on screen');

console.log('[5] View detail');
await page.evaluate(() => { window.laOps.bookingWrite = window.__restoreW; });
await btn('BK-A105', 'View detail') || await btn('BK-A105', 'ดูรายละเอียด');
await page.waitForTimeout(500);
ok(await page.evaluate(() => !!document.querySelector('#bkvue-host .bkv2-nb-back')), 'View detail opens the booking detail on the Vue page');

const real = errors.filter((e) => /^pageerror:|\[laVue\]/.test(e));
ok(real.length === 0, 'no page or Vue errors' + (real.length ? ': ' + real.slice(0, 3).join(' / ') : ''));
await close();
console.log(fails ? '\n✖ ' + fails + ' failed' : '\n✓ ผ่านทุกข้อ');
process.exit(fails ? 1 : 0);
