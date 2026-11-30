// t_vue5a · Booking detail commands in Vue (§vue5a): Cancel, Restore, Reduce pax, Reschedule through the server's commands
//   npm run build:vue && node test/ui/t_vue5a.mjs
// The top bar's buttons are compared with legacy's detail on the same server answer (confirmed, cancelled, cancelled for weather).
// Then each dialog runs against a fake server: laOps.get / post answer the reads (the booking, cancel categories, the agent, the
// partial-cancel preview), laOps.bookingWrite records each command and answers it (or refuses it). Checked: the body and If-Match
// sent, that a refusal leaves the booking as it was with the dialog still open, the restore warnings toast, the *_anyway resend,
// and that the detail reads the booking again after a yes.
import fs from 'node:fs';
import path from 'node:path';
import { open, goView, ROOT } from './_harness.mjs';

if (!fs.existsSync(path.join(ROOT, 'js/vue/booking-vue.js'))) { console.log('✖ js/vue/booking-vue.js missing · run npm run build:vue first'); process.exit(1); }

const { page, errors, close } = await open({ width: 1800, height: 1300 });
let fails = 0;
const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✖ ') + m); if (!c) fails++; };
const dialogs = [];
page.on('dialog', (d) => { dialogs.push(d.type() + ': ' + d.message()); void d.accept(); });

const setup = await page.evaluate(() => {
  document.getElementById('la-login')?.remove();
  const O = window.laOps;
  const routes = (ROUTES || []).filter((r) => r && r.id && r.name);
  const ag = (SB_AGENTS || []).find((a) => a && a.id && a.name);
  const now = new Date();
  const day = (plus) => { const d = new Date(now); d.setDate(d.getDate() + plus); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const base = {
    id: 'srv-1', external_id: 'BK-T5001', code: 'BK-T5001', version: 3, status: 'confirmed', agent_id: ag.id, voucher_ref: 'VC-501',
    lead_pax: 'Anna Schmidt', hotel_name: 'JW Marriott', price_seat: 7400, total: 8000, owed: 8000, payment_method: 'invoice', payment_net_days: 15,
    booking_date: day(-5), created_at: new Date(now.getTime() - 5 * 86400000).toISOString(),
    trips: [{ id: 't1', route_id: routes[0].id, service_date: day(3), booking_mode: 'seat', subtotal: 4000, pax: { ad_fr: 2, chd_fr: 1 } },
            { id: 't2', route_id: routes[1 % routes.length].id, service_date: day(4), booking_mode: 'seat', subtotal: 3400, pax: { ad_fr: 2, chd_fr: 1 } }],
    passengers: [], add_ons: [], adjustments: [], fee_items: [], approvals: [], alt_pickups: [], addon_summary: [],
  };
  window.__db = {
    'srv-1': base,
    'srv-2': { ...base, id: 'srv-2', external_id: 'BK-T5002', code: 'BK-T5002', voucher_ref: 'VC-502', status: 'cancelled',
      cancellation: { category: 'guest', charge_type: 'none', charge_amount: 0, note: '', at: now.toISOString(), by: 'mai' }, cancellation_reason: 'Guest request' },
    'srv-3': { ...base, id: 'srv-3', external_id: 'BK-T5003', code: 'BK-T5003', voucher_ref: 'VC-503', status: 'cancelled_weather' },
  };
  window.__cats = [
    { code: 'guest', en: 'Guest request', th: 'ลูกค้าขอยกเลิก', group: 'guest', default_charge: 'full' },
    { code: 'sick', en: 'Sick / health', th: 'ป่วย', group: 'guest', default_charge: 'none' },
    { code: 'other', en: 'Other', th: 'อื่นๆ', group: 'other', default_charge: 'none' },
  ];
  window.__cmds = []; window.__previews = []; window.__toasts = []; window.__fails = []; window.__opened = [];
  window.__refuse = null;
  const byId = (id) => Object.values(window.__db).find((c) => c.id === id || c.external_id === id);
  const lists = {
    routes: (ROUTES || []).map((r) => ({ id: r.id, name: r.name, color: r.color || null, times: r.times || [], pier: r.pier || null })),
    agents: (SB_AGENTS || []).map((a) => ({ id: a.id, name: a.name, code: a.code })),
  };
  const answer = (p) => {
    let m;
    if ((m = /^\/v1\/bookings\/([^/]+)$/.exec(p))) { const b = byId(decodeURIComponent(m[1])); return b ? JSON.parse(JSON.stringify(b)) : undefined; }
    if ((m = /^\/v1\/bookings\/([^/]+)\/history$/.exec(p))) return { history: [] };
    if (p === '/v1/cancel-categories') return { categories: JSON.parse(JSON.stringify(window.__cats)) };
    if (p === '/v1/agents/' + encodeURIComponent(ag.id)) return { id: ag.id, name: ag.name, booking_channel: { cancel_policy: '< 1 day = 50% · No-show = 100%' } };
    if (p === '/v1/routes') return { routes: lists.routes };
    if (p === '/v1/agents') return { agents: lists.agents };
    if (p === '/v1/pickup-areas') return { areas: [] };
    if (p === '/v1/bookings') return { bookings: Object.values(window.__db).map((c) => JSON.parse(JSON.stringify(c))), total: 3 };
    if (p === '/v1/bookings/calendar') return { days: [], stats: { pax: 0, bookings: 0, confirmed: 0, confirmed_pax: 0, unconfirmed: 0, unconfirmed_pax: 0, foc_waiting_bookings: 0, avg_per_day: 0, avg_per_week: 0, weeks_in_month: 5, busiest: null, quietest: null, revenue: 0, today: null }, route_avgs: [], matrix: null };
    return null;
  };
  window.LA_LEGACY_UNAVAILABLE = true;
  O.enabled = () => true; O.state.loaded = true;
  const g = O.get;
  O.get = (p, q) => { const a = answer(p, q); if (a === undefined) { const e = new Error('Booking not found'); e.status = 404; return Promise.reject(e); }
    return a ? Promise.resolve(a) : (/^\/v1\//.test(p) ? Promise.resolve({}) : g(p, q)); };
  O.post = (p, body) => {
    const m = /^\/v1\/bookings\/([^/]+)\/partial-cancel\/preview$/.exec(p);
    if (!m) return Promise.resolve({});
    window.__previews.push({ p, body });
    const per = 1000;
    return Promise.resolve({ booking_id: m[1], trip_id: body.trip_id, per_pax: per, count: body.charged.count + body.waived.count,
      charged: { count: body.charged.count, amount: body.charged.count * per, max: body.charged.count * per },
      waived: { count: body.waived.count, amount: body.waived.count * per, max: body.waived.count * per }, total_after: 8000 - body.waived.count * per });
  };
  O.toast = (o) => { window.__toasts.push(o); };
  O.fail = (title, e) => { window.__fails.push(title + ' · ' + (e && e.message)); };
  O.bookingWrite = (method, p, bk, body) => {
    window.__cmds.push({ method, p, ifMatch: bk && bk.opsVersion, body: JSON.parse(JSON.stringify(body)) });
    if (window.__refuse) { const r = window.__refuse; return Promise.reject(Object.assign(new Error(r.message), r)); }
    const m = /^\/v1\/bookings\/([^/]+)\/(cancel|restore|partial-cancel|reschedule)$/.exec(p);
    const b = m && window.__db[decodeURIComponent(m[1])];
    if (!b) return Promise.reject(Object.assign(new Error('not found'), { status: 404 }));
    if (m[2] === 'reschedule' && !body.move_anyway) return Promise.reject(Object.assign(new Error(`Only 1 seat(s) free on the new day for 3 guest(s). Send move_anyway: true to move anyway.`), { status: 409, code: 'not_enough_seats' }));
    b.version += 1;
    let extra = {};
    if (m[2] === 'cancel') { b.status = 'cancelled'; b.cancellation = { category: body.category, charge_type: body.charge_type, charge_amount: body.charge_type === 'full' ? b.owed : body.charge_amount, note: body.note, at: new Date().toISOString(), by: 'me' }; b.cancellation_reason = 'Guest request · ' + body.note; }
    if (m[2] === 'restore') { b.status = 'confirmed'; b.cancellation = null; b.cancellation_reason = null; extra = { warnings: [{ code: 'lock_short', trip_id: 't1', lock_id: 'lk-9', wanted: 2, got: 1 }] }; }
    if (m[2] === 'partial-cancel') { const t = b.trips.find((x) => x.id === body.trip_id); for (const [k, n] of Object.entries(body.pax)) t.pax[k] -= n; }
    if (m[2] === 'reschedule') { for (const t of b.trips) if (t.service_date === body.from_date) t.service_date = body.to_date; }
    return Promise.resolve({ ...JSON.parse(JSON.stringify(b)), ...extra });
  };
  window.laOpsFetch = (url) => { const u = new URL(url, 'http://x'); const a = answer(u.pathname);
    return Promise.resolve({ ok: !!a, status: a ? 200 : 404, json: () => Promise.resolve(a || {}), text: () => Promise.resolve(JSON.stringify(a || {})) }); };
  return { d3: day(3), d4: day(4), d10: day(10), agent: ag.name };
});

const btns = (host) => page.evaluate((h) => [...document.querySelectorAll(h + ' .bkv2-nb-topbar button.bkv2-nb-btn')].filter((b) => b.offsetParent !== null)
  .map((b) => b.innerText.replace(/\s+/g, ' ').replace(/\s*↗$/, '').trim()), host);
async function legacyOpen(id) {
  await page.evaluate(async (id) => { await bookingV2OpenDetail(id); bookingV2Render(); }, id);
  await page.waitForFunction(() => !!document.querySelector('#bkv2-host .bkvc2-doc'), null, { timeout: 8000 }).catch(() => {});
  await page.waitForTimeout(400);
  await page.evaluate(() => bookingV2Render());
  await page.waitForTimeout(200);
}
async function vueOpen(id) {
  await goView(page, 'booking-vue', 300);
  await page.evaluate((id) => { window.laVue._test.openDetail(null); return window.laVue._test.openDetail(id); }, id);
  await page.waitForFunction(() => !!document.querySelector('#bkvue-host .bkvc2-doc'), null, { timeout: 8000 }).catch(() => {});
  await page.waitForTimeout(300);
}
const click = (label) => page.evaluate((l) => { const b = [...document.querySelectorAll('#bkvue-host .bkv2-nb-topbar button.bkv2-nb-btn')].find((x) => x.innerText.includes(l)); if (b) b.click(); return !!b; }, label);
const M = '.bkvue-action-modal';
const modalOpen = () => page.evaluate((m) => !!document.querySelector(m), M);
const chip = () => page.evaluate(() => document.querySelector('#bkvue-host .bkv2-nb-topbar .bkv2-chip')?.className || '');
const cmds = () => page.evaluate(() => window.__cmds.slice());

console.log('[a · the top bar against legacy]');
await goView(page, 'booking', 600);
for (const id of ['BK-T5001', 'BK-T5002', 'BK-T5003']) {
  await legacyOpen(id);
  const L = await btns('#bkv2-host');
  await vueOpen(id);
  const V = await btns('#bkvue-host');
  ok(L.length > 0 && JSON.stringify(L) === JSON.stringify(V), id + ' buttons match legacy: ' + V.join(' | ') + (JSON.stringify(L) === JSON.stringify(V) ? '' : '\n        legacy: ' + L.join(' | ')));
  await goView(page, 'booking', 200);
}
await vueOpen('BK-T5001');
ok(await page.evaluate(() => [...document.querySelectorAll('#bkvue-host .bkv2-nb-topbar button.bkv2-nb-btn')].map((b) => b.innerText.trim())[0]) === 'Edit', 'Edit opens the Vue form for a plain seat booking (§vue6c; legacy only for what the form cannot carry: t_vue6c)');

console.log('[b, c · Cancel]');
ok(await click('Cancel'), 'Cancel opens its dialog');
await page.waitForSelector(M + ' select.bkc-cat option[value="guest"]', { timeout: 5000 }).catch(() => {});
const opts = await page.evaluate((m) => [...document.querySelectorAll(m + ' select.bkc-cat option')].map((o) => o.textContent.trim()), M);
ok(opts.length === 4 && opts[1] === 'Guest request (ลูกค้าขอยกเลิก)' && opts[3] === 'Other (อื่นๆ)', 'the reasons are the server\'s: ' + opts.slice(1).join(', '));
ok(/Contract policy: < 1 day = 50% · No-show = 100%/.test(await page.evaluate((m) => document.querySelector(m).innerText, M)), 'the agent\'s contract policy is shown (GET /v1/agents/{id} booking_channel.cancel_policy)');
ok(/Full charge ฿8,000/.test(await page.evaluate((m) => document.querySelector(m).innerText.replace(/\s+/g, ' '), M)), 'Full charge shows what the server says is owed');
await page.selectOption(M + ' select.bkc-cat', 'guest');
ok(await page.isChecked(M + ' input[name=bkc-charge][value=full]'), 'picking Guest request pre-selects its default charge (Full)');
await page.selectOption(M + ' select.bkc-cat', 'sick');
ok(await page.isChecked(M + ' input[name=bkc-charge][value=none]'), 'picking Sick pre-selects No charge');
await page.selectOption(M + ' select.bkc-cat', 'guest');
await page.fill(M + ' textarea.bkc-reason', 'sick child');
await page.evaluate(() => { window.__refuse = { status: 409, code: 'x', message: 'The server says no' }; });
await page.click(M + ' button.bkvue-confirm');
await page.waitForTimeout(600);
ok(await modalOpen(), 'refused: the dialog stays open');
ok(await page.inputValue(M + ' select.bkc-cat') === 'guest' && await page.inputValue(M + ' textarea.bkc-reason') === 'sick child', 'refused: what was typed is kept');
ok(/confirmed/.test(await chip()) && await page.evaluate(() => window.__db['srv-1'].status) === 'confirmed', 'refused: the booking stays confirmed');
ok((await page.evaluate(() => window.__fails)).some((f) => /^Cancel refused · nothing changed · The server says no/.test(f)), 'refused: the server\'s message as the red toast');
await page.evaluate(() => { window.__refuse = null; window.__cmds = []; });
await page.click(M + ' button.bkvue-confirm');
await page.waitForFunction(() => /cancelled/.test(document.querySelector('#bkvue-host .bkv2-chip')?.className || ''), null, { timeout: 5000 }).catch(() => {});
let c = await cmds();
ok(c.length === 1 && c[0].method === 'POST' && c[0].p === '/v1/bookings/srv-1/cancel' && c[0].ifMatch === 3, 'Confirm sends POST /v1/bookings/srv-1/cancel with If-Match 3');
ok(JSON.stringify(c[0]?.body) === JSON.stringify({ category: 'guest', note: 'sick child', charge_type: 'full', charge_amount: 0 }), 'the body: ' + JSON.stringify(c[0]?.body));
ok(!(await modalOpen()), 'the dialog closes after the yes');
ok(/cancelled/.test(await chip()), 'the detail read the booking again: Cancelled');
ok(JSON.stringify(await btns('#bkvue-host')) === JSON.stringify(['กู้คืน (Restore)'].map((x) => '↺ ' + x)), 'the top bar now offers Restore');
ok((await page.evaluate(() => window.__toasts)).some((t) => t.title === 'ยกเลิก booking แล้ว' && t.status === 'CANCELLED' && t.sub === 'คิดค่าปรับเต็มจำนวน · sick child'), 'the toast as legacy (ยกเลิก booking แล้ว)');

console.log('[d · Restore]');
await page.evaluate(() => { window.__cmds = []; window.__toasts = []; });
dialogs.length = 0;
await click('Restore');
await page.waitForFunction(() => /confirmed/.test(document.querySelector('#bkvue-host .bkv2-chip')?.className || ''), null, { timeout: 5000 }).catch(() => {});
c = await cmds();
ok(dialogs.some((d) => d === 'confirm: Restore (un-cancel) booking VC-501 back to Confirmed?'), 'asks as legacy: ' + dialogs.join(' / '));
ok(c.length === 1 && c[0].p === '/v1/bookings/srv-1/restore' && JSON.stringify(c[0].body) === '{}' && c[0].ifMatch === 4, 'sends POST /restore {} with If-Match 4');
const tt = await page.evaluate(() => window.__toasts);
ok(tt.some((t) => t.title === 'กู้คืน booking แล้ว') && tt.some((t) => t.title === 'Restored with seat-lock shortfalls' && t.sub === 'lk-9 1/2'), 'the restored toast and the seat-lock shortfall (lk-9 1/2)');
ok(/confirmed/.test(await chip()), 'the detail reads it again: Confirmed');

console.log('[e · Reduce pax]');
await page.evaluate(() => { window.__cmds = []; window.__previews = []; });
await click('Reduce pax');
await page.waitForSelector(M + ' .bkp-rm-ad_fr', { timeout: 5000 }).catch(() => {});
ok((await page.evaluate((m) => document.querySelectorAll(m + ' select.bkp-trip option').length, M)) === 2, 'two trips: a trip select');
ok(JSON.stringify(await page.evaluate((m) => [...document.querySelectorAll(m + ' input[class^=bkp-rm-]')].map((i) => i.className), M)) === JSON.stringify(['bkp-rm-ad_fr', 'bkp-rm-chd_fr']), 'a row per pax kind on the trip');
await page.fill(M + ' .bkp-rm-ad_fr', '2');
await page.fill(M + ' .bkp-chg-cnt', '1');
await page.waitForFunction((m) => document.querySelector(m + ' .bkp-chg-amt')?.value === '1000' && document.querySelector(m + ' .bkp-waive-amt')?.value === '1000', M, { timeout: 4000 }).catch(() => {});
const pv = await page.evaluate(() => window.__previews.slice(-1)[0]);
ok(pv && pv.p === '/v1/bookings/srv-1/partial-cancel/preview' && pv.body.trip_id === 't1' && JSON.stringify(pv.body.pax) === '{"ad_fr":2}' && pv.body.charged.count === 1 && pv.body.waived.count === 1 && pv.body.charged.amount === undefined,
  'asks the server\'s preview (no amounts): ' + JSON.stringify(pv?.body));
ok(await page.inputValue(M + ' .bkp-chg-amt') === '1000' && await page.inputValue(M + ' .bkp-waive-amt') === '1000' && (await page.textContent(M + ' .bkp-waive-cnt')).trim() === '1', 'the ฿ boxes are the server\'s figures; 1 waived');
await page.selectOption(M + ' select.bkp-cat', 'sick');
await page.fill(M + ' .bkp-waive-amt', '800');
await page.click(M + ' button.bkvue-confirm');
await page.waitForFunction(() => !document.querySelector('.bkvue-action-modal'), null, { timeout: 5000 }).catch(() => {});
c = await cmds();
ok(c.length === 1 && c[0].p === '/v1/bookings/srv-1/partial-cancel' && c[0].ifMatch === 5, 'sends POST /partial-cancel with If-Match 5');
ok(JSON.stringify(c[0]?.body) === JSON.stringify({ trip_id: 't1', pax: { ad_fr: 2 }, category: 'sick', note: '', charged: { count: 1, amount: 1000 }, waived: { count: 1, amount: 800 } }), 'the body: ' + JSON.stringify(c[0]?.body));

console.log('[f · Reschedule]');
await page.evaluate(() => { window.__cmds = []; window.__toasts = []; window.laOpenBooking = (o) => { window.__opened.push(o); return true; }; });
dialogs.length = 0;
await page.waitForTimeout(600);
await click('Reschedule');
await page.waitForSelector(M + ' .bkr-newdate', { timeout: 5000 }).catch(() => {});
await page.selectOption(M + ' select.bkr-from', setup.d4);
await page.fill(M + ' .bkr-newdate', setup.d10);
await page.check(M + ' input[name=bkr-charge][value=partial]');
await page.fill(M + ' .bkr-amt', '500');
await page.check(M + ' input[name=bkr-collect][value=separate]');
await page.fill(M + ' .bkr-reason', 'guest asked');
await page.check(M + ' .bkr-editpickup');
await page.click(M + ' button.bkvue-confirm');
await page.waitForFunction(() => !document.querySelector('.bkvue-action-modal'), null, { timeout: 5000 }).catch(() => {});
c = await cmds();
const want = { from_date: setup.d4, to_date: setup.d10, reason: 'guest asked', charge_type: 'partial', charge_amount: 500, collect: 'separate' };
ok(c.length === 2 && c.every((x) => x.p === '/v1/bookings/srv-1/reschedule') && JSON.stringify(c[0].body) === JSON.stringify(want), 'sends POST /reschedule: ' + JSON.stringify(c[0]?.body));
ok(dialogs.some((d) => /^confirm: Only 1 seat\(s\) free on the new day for 3 guest\(s\)\n\nConfirm anyway\?$/.test(d)), 'the 409 not_enough_seats (Send move_anyway) is asked: ' + dialogs.join(' / '));
ok(JSON.stringify(c[1]?.body) === JSON.stringify({ ...want, move_anyway: true }), 'OK resends with move_anyway: true');
ok((await page.evaluate(() => window.__toasts)).some((t) => t.title === 'เลื่อนวันเดินทางแล้ว' && t.sub === setup.d4 + ' → ' + setup.d10 + ' · ค่าปรับ บางส่วน'), 'the toast as legacy (เลื่อนวันเดินทางแล้ว)');
ok(JSON.stringify(await page.evaluate(() => window.__opened)) === JSON.stringify([{ tab: 'all', detail: 'BK-T5001' }]), '"edit pickup after" opens the booking in legacy');

const real = errors.filter((e) => /^pageerror:|\[laVue\]/.test(e));
ok(real.length === 0, 'no page or Vue errors' + (real.length ? ': ' + real.slice(0, 3).join(' / ') : ''));
await close();
console.log(fails ? '\n✖ ' + fails + ' failed' : '\n✓ ผ่านทุกข้อ');
process.exit(fails ? 1 : 0);
