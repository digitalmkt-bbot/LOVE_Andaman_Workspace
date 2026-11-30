// t_vue3a · Booking detail in Vue (§vue3a) against legacy's booking detail, on the SAME server answer
//   npm run build:vue && node test/ui/t_vue3a.mjs
// Legacy's detail (bookingV2OpenDetail on operation-backend) reads GET /v1/bookings/{id}, converts it (40-ops-bookings.js fromServer)
// and draws the sheet (bkVcDoc). The Vue detail reads the same answer and draws its own sheet. Both get one fake booking for each case
// below and the seed app's routes, agents and pickup areas as the server's lists. Compared: the whole sheet's text, agent copy and
// guest copy, the FOC and cancellation cards, and the top bar with its buttons (Vue's "Edit ↗" is legacy's Edit). Then: a row in the Vue All bookings opens the Vue detail, Back returns.
import fs from 'node:fs';
import path from 'node:path';
import { open, goView, ROOT } from './_harness.mjs';

if (!fs.existsSync(path.join(ROOT, 'js/vue/booking-vue.js'))) { console.log('✖ js/vue/booking-vue.js missing · run npm run build:vue first'); process.exit(1); }

const { page, errors, close } = await open({ width: 1800, height: 1300 });
let fails = 0;
const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✖ ') + m); if (!c) fails++; };

const setup = await page.evaluate(() => {
  document.getElementById('la-login')?.remove();
  const O = window.laOps;
  const routes = (ROUTES || []).filter((r) => r && r.id && r.name);
  const pier = routes.find((r) => r.pier === 'tublamu') || routes[0];
  const other = routes.find((r) => r.id !== pier.id) || pier;
  const ag = (SB_AGENTS || []).find((a) => a && a.id && a.name);
  const rt = (SB_RATE_TYPES || []).find((x) => x && x.id && x.code);
  const mkt = (typeof SB_MARKETS !== 'undefined' ? SB_MARKETS : []).find((x) => x && x.id && x.name) || null;
  const areas = (SB_PICKUP_AREAS || []).filter((a) => a && a.id);
  const ntArea = areas.find((a) => a.zone === 'NoTransfer') || null;
  const pkArea = areas.find((a) => a.zone !== 'NoTransfer') || areas[0];
  const now = new Date();
  const day = (plus) => { const d = new Date(now); d.setDate(d.getDate() + plus); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const base = {
    id: 'srv-1', external_id: 'BK-T3001', code: 'BK-T3001', version: 3, status: 'confirmed', agent_id: ag.id, voucher_ref: 'VC-777',
    lead_pax: 'Anna Schmidt', lead_nationality: 'German', lead_phone: '+49 151 000', lead_email: 'anna@example.com',
    hotel_name: 'JW Marriott Khao Lak', room_number: '1204', pickup_area_id: pkArea.id, pickup_area: pkArea.name, pickup_zone: pkArea.zone,
    notes: 'Late check-out\nVegetarian lunch', booking_date: day(-5), created_at: new Date(now.getTime() - 5 * 86400000).toISOString(), created_by: 'mai',
    confirmed_at: new Date(now.getTime() - 4 * 86400000).toISOString(), confirmed_by: 'mai',
    guide_english: true, guide_russian: false, guide_chinese: false, guide_other_lang: 'German', special_meals_veg: 1, special_meals_vegan: 0, special_meals_halal: 0, special_meals_allergies: 'peanuts',
    price_seat: 7400, price_addon: 600, total: 8000, owed: 8000, payment_method: 'invoice', payment_net_days: 15, payment_source: 'contract', payment_contract_version: 'v3',
    rate_type_ref: rt ? rt.id : null, market: mkt ? mkt.id : null, market_sub: mkt ? 'Online' : null,
    made_at: new Date(now.getTime() - 5 * 86400000).toISOString(),
    trips: [{ id: 't1', route_id: pier.id, service_date: day(3), booking_mode: 'seat', subtotal: 4000, pax: { ad_fr: 2, chd_fr: 1, inf_fr: 0, foc: 0 }, pickup_time: '07:15', pickup_time_end: '07:30', operations: {} },
            { id: 't2', route_id: other.id, service_date: day(4), booking_mode: 'seat', subtotal: 3400, pax: { ad_fr: 2, chd_fr: 1 }, pickup_time: '06:50', operations: { pickup_time_final: '06:40' } }],
    passengers: [{ name: 'Max Schmidt', type: 'AD', nationality: 'German' }, { name: 'Lea Schmidt', type: 'CHD', nationality: 'German' }],
    /* the server's addon_summary is what it works out from add_ons (booking-addon-flags.ts): kept consistent here */
    add_ons: [{ type: 'snorkel', label: 'Snorkel set', qty: 2, amount: 300 }], adjustments: [], fee_items: [], approvals: [], alt_pickups: [], addon_summary: ['Snorkel set ×2'],
  };
  const cases = {
    plain: base,
    foc: { ...base, id: 'srv-2', external_id: 'BK-T3002', code: 'BK-T3002', status: 'pending_foc', voucher_ref: '', foc_reason: 'guide · tour leader',
      trips: [{ ...base.trips[0], pax: { ad_fr: 10, foc: 1 } }],
      approvals: [{ kind: 'foc', status: 'pending', foc_count: 1, requested_by: 'nok', requested_at: new Date(now.getTime() - 3600000).toISOString() }] },
    cancelled: { ...base, id: 'srv-3', external_id: 'BK-T3003', code: 'BK-T3003', status: 'cancelled', owed: 1500,
      cancellation: { category: 'guest', charge_type: 'partial', charge_amount: 1500, note: 'sick', at: new Date(now.getTime() - 7200000).toISOString(), by: 'mai' }, cancellation_reason: 'Guest request · sick',
      approvals: [{ kind: 'foc', status: 'approved', foc_count: 1, decided_by: 'boss', decided_at: new Date(now.getTime() - 86400000).toISOString() }] },
    self: { ...base, id: 'srv-4', external_id: 'BK-T3004', code: 'BK-T3004', hotel_name: '', room_number: '', pickup_area_id: ntArea ? ntArea.id : null, pickup_area: ntArea ? ntArea.name : '', pickup_zone: 'NoTransfer',
      cash_on_tour_amount: 1200, cash_on_tour_currency: 'THB', cash_on_tour_handling: 'deduct', cash_on_tour_note: 'pay at pier', adjustments: [{ kind: 'discount', mode: 'amount', value: 400, label: 'promo', note: 'repeat guest' }],
      fee_items: [{ type: 'reschedule', label: '', amount: 300 }], price_foc_discount: 500, owed: 7900,
      trips: [{ ...base.trips[0], pickup_time: null, pickup_time_end: 'xx', pickup_at_pier: false, pickup_text: 'Before 08:15 at pier' }] },
    b2c: { ...base, id: 'srv-5', external_id: 'b2c_LOV-7000001_1', code: 'b2c_LOV-7000001_1', display_code: 'LOV-7000001', agent_id: 'a_b2c', voucher_ref: '', payment_paid_status: 'paid', payment_paid: 8000, payment_balance: 0, total: 8000, owed: 8000,
      passengers: Array.from({ length: 13 }, (_, i) => ({ name: 'Guest ' + (i + 1), type: 'AD', nationality: 'Thai' })) },
  };
  /* the server's history lines (GET /v1/bookings/{id}/history), per booking */
  const H = (h, m) => new Date(now.getTime() - h * 3600000 - (m || 0) * 60000).toISOString();
  window.__history = {
    'srv-1': [{ at: H(120), by: 'mai', kind: 'created', tag: 'Created', text: 'Booking made' }, { at: H(96), by: 'mai', kind: 'confirm', tag: 'Confirmed', text: '' }, { at: H(2, 5), by: 'nok', kind: 'edit', tag: 'Edited', text: 'Pickup changed' }],
    'srv-3': [{ at: H(2), by: 'mai', kind: 'cancel', tag: 'Cancel', text: 'Guest request · sick' }],
    'srv-5': [{ at: H(30), by: 'lk_service', kind: 'b2c', tag: 'B2C', text: 'Imported' }],
  };
  window.__cases = cases;
  window.__asked = [];
  const lists = {
    routes: (ROUTES || []).map((r) => ({ id: r.id, name: r.name, color: r.color || null, times: r.times || [], pier: r.pier || null, ext_id: r.extId || null })),
    agents: (SB_AGENTS || []).map((a) => ({ id: a.id, name: a.name, code: a.code })),
    areas: areas.map((a) => ({ id: a.id, name: a.name, zone: a.zone })),
    rate_types: (SB_RATE_TYPES || []).map((x) => ({ id: x.id, code: x.code, name: x.name })),
    markets: (typeof SB_MARKETS !== 'undefined' ? SB_MARKETS : []).map((x) => ({ id: x.id, name: x.name })),
  };
  const byId = (id) => Object.values(cases).find((c) => c.id === id || c.external_id === id);
  const answer = (p) => {
    let m;
    if ((m = /^\/v1\/bookings\/([^/]+)$/.exec(p))) { window.__asked.push(decodeURIComponent(m[1])); const b = byId(decodeURIComponent(m[1])); return b ? JSON.parse(JSON.stringify(b)) : undefined; }
    if ((m = /^\/v1\/bookings\/([^/]+)\/history$/.exec(p))) { const b = byId(decodeURIComponent(m[1])); return b ? { history: JSON.parse(JSON.stringify(window.__history[b.id] || [])) } : undefined; }
    if (p === '/v1/routes') return { routes: lists.routes };
    if (p === '/v1/rate-types') return { rate_types: lists.rate_types };
    if (p === '/v1/markets') return { markets: lists.markets };
    if (p === '/v1/agents') return { agents: lists.agents };
    if (p === '/v1/pickup-areas') return { areas: lists.areas };
    if (p === '/v1/bookings') return { bookings: Object.values(cases).map((c) => JSON.parse(JSON.stringify(c))), total: 5 };
    if (p === '/v1/bookings/stats') return { total: 5, by_status: {} };
    if (p === '/v1/bookings/month-counts') return { months: [] };
    if (p === '/v1/bookings/calendar') return { days: [], stats: { pax: 0, bookings: 0, confirmed: 0, confirmed_pax: 0, unconfirmed: 0, unconfirmed_pax: 0, foc_waiting_bookings: 0, avg_per_day: 0, avg_per_week: 0, weeks_in_month: 5, busiest: null, quietest: null, revenue: 0, today: null }, route_avgs: [], matrix: null };
    return null;
  };
  window.LA_LEGACY_UNAVAILABLE = true;
  O.enabled = () => true; O.state.loaded = true;
  const g = O.get;
  O.get = (p, q) => { const a = answer(p, q); if (a === undefined) { const e = new Error('Booking not found'); e.status = 404; return Promise.reject(e); }
    return a ? Promise.resolve(a) : (/^\/v1\//.test(p) ? Promise.resolve({}) : g(p, q)); };
  window.laOpsFetch = (url) => { const u = new URL(url, 'http://x'); const a = answer(u.pathname);
    return Promise.resolve({ ok: !!a, status: a ? 200 : 404, json: () => Promise.resolve(a || {}), text: () => Promise.resolve(JSON.stringify(a || {})) }); };
  return { pier: pier.id, other: other.id, agent: ag.name, nt: !!ntArea, rt: rt ? rt.code : null, mkt: mkt ? mkt.name : null };
});
console.log('routes', setup.pier, setup.other, '· agent', setup.agent, '· NT area', setup.nt, '· rate type', setup.rt, '· market', setup.mkt);

const txt = (sel) => page.evaluate((s) => { const n = document.querySelector(s); return n ? n.innerText.replace(/\s+/g, ' ').trim() : null; }, sel);
const cards = (host) => page.evaluate((h) => [...document.querySelectorAll(h + ' .bkvc2-main > .bkv2-nb-card')].map((c) => c.innerText.replace(/\s+/g, ' ').replace(/Approve.*$/, '').trim()), host);
/* the right column: Use this voucher, For staff only, Activity (3b) */
const side = (host) => page.evaluate((h) => [...document.querySelectorAll(h + ' .bkvc2-side > .bkv2-nb-card')].map((c) => c.innerText.replace(/\s+/g, ' ').trim()), host);
const top = (host) => page.evaluate((h) => { const t = document.querySelector(h + ' .bkv2-nb-topbar'); if (!t) return ''; return [...t.querySelectorAll('.bkv2-nb-title,.bkv2-chip,.bkv2-foc-flag,button.bkv2-nb-btn')].map((n) => n.innerText.replace(/\s+/g, ' ').replace(/\s*↗$/, '').trim()).join(' | '); }, host);

async function legacyOpen(id, mode) {
  await page.evaluate(async ({ id, mode }) => {
    _bkV2.vcMode = mode; _bkV2.vcAllFor = null;
    await bookingV2OpenDetail(id);
    bookingV2Render();
  }, { id, mode });
  await page.waitForFunction(() => !!document.querySelector('#bkv2-host .bkvc2-doc'), null, { timeout: 8000 }).catch(() => {});
  await page.waitForTimeout(500);
  await page.evaluate(() => bookingV2Render());
  await page.waitForTimeout(300);
}
async function vueOpen(id, mode) {
  await goView(page, 'booking-vue', 300);
  await page.evaluate(({ id, mode }) => window.laVue._test.openDetail(id, mode), { id, mode });
  await page.waitForFunction(() => !!document.querySelector('#bkvue-host .bkvc2-doc'), null, { timeout: 8000 }).catch(() => {});
  await page.waitForTimeout(500);
}

await goView(page, 'booking', 600);
for (const [name, c] of Object.entries(await page.evaluate(() => Object.fromEntries(Object.entries(window.__cases).map(([k, v]) => [k, v.external_id]))))) {
  for (const mode of ['agent', 'guest']) {
    console.log(`[${name} · ${mode} copy]`);
    await legacyOpen(c, mode);
    const L = { doc: await txt('#bkv2-host .bkvc2-doc'), cards: await cards('#bkv2-host'), top: await top('#bkv2-host'), side: await side('#bkv2-host') };
    await vueOpen(c, mode);
    const V = { doc: await txt('#bkvue-host .bkvc2-doc'), cards: await cards('#bkvue-host'), top: await top('#bkvue-host'), side: await side('#bkvue-host') };
    ok(!!L.doc, 'legacy drew the sheet');
    const same = L.doc === V.doc;
    ok(same, 'the sheet matches legacy' + (same ? '' : (() => { let i = 0; while (i < Math.min(L.doc?.length || 0, V.doc?.length || 0) && L.doc[i] === V.doc[i]) i++; return '\n        legacy: …' + (L.doc || '').slice(Math.max(0, i - 60), i + 120) + '\n        vue:    …' + (V.doc || '').slice(Math.max(0, i - 60), i + 120); })()));
    if (mode === 'agent') {
      ok(JSON.stringify(L.cards) === JSON.stringify(V.cards), 'the FOC / cancellation cards match (' + V.cards.length + ')' + (JSON.stringify(L.cards) === JSON.stringify(V.cards) ? '' : '\n        legacy: ' + L.cards.join(' // ') + '\n        vue:    ' + V.cards.join(' // ')));
      ok(L.top === V.top, 'the top bar matches: ' + V.top + (L.top === V.top ? '' : '\n        legacy: ' + L.top));
    }
    for (let i = 0; i < Math.max(L.side.length, V.side.length); i++) {
      const same = L.side[i] === V.side[i], name = (L.side[i] || V.side[i] || '').split(' ').slice(0, 3).join(' ');
      ok(same, 'right column card ' + (i + 1) + ' (' + name + ') matches' + (same ? '' : '\n        legacy: ' + (L.side[i] || '(none)') + '\n        vue:    ' + (V.side[i] || '(none)')));
    }
    await goView(page, 'booking', 200);
  }
}

console.log('[Print, Save PNG (libraries stubbed: no internet in the test)]');
await vueOpen('BK-T3001', 'guest');
await page.evaluate(() => {
  window.__printed = ''; window.__saved = [];
  window.open = () => ({ document: { write: (h) => { window.__printed += h; }, close() {} }, focus() {} });
  window.html2canvas = (host) => Promise.resolve({ width: 1896, height: 2400, toBlob: (cb) => { window.__shot = host.innerText; cb(new Blob(['x'], { type: 'image/png' })); }, toDataURL: () => '' });
  const a = HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click = function () { if (this.download) window.__saved.push(this.download); else a.call(this); };
});
await page.evaluate(() => [...document.querySelectorAll('#bkvue-host .bkvc2-side button')].find((b) => b.textContent.trim() === 'Print').click());
const printed = await page.evaluate(() => window.__printed);
ok(/<title>VC-777-guest-copy<\/title>/.test(printed) && /GUEST COPY/.test(printed) && /class="bkvc2-doc"/.test(printed), 'Print writes the sheet on screen (guest copy) into its own window');
await page.evaluate(() => [...document.querySelectorAll('#bkvue-host .bkvc2-side button')].find((b) => b.textContent.trim() === 'Save PNG').click());
await page.waitForFunction(() => window.__saved.length > 0, null, { timeout: 4000 }).catch(() => {});
const saved = await page.evaluate(() => ({ files: window.__saved, shot: window.__shot || '', label: [...document.querySelectorAll('#bkvue-host .bkvc2-side button')].map((b) => b.textContent.trim()).join('|') }));
ok(saved.files[0] === 'VC-777-guest-copy.png' && /BOOKING CONFIRMATION/.test(saved.shot), 'Save PNG pictures the sheet and saves ' + (saved.files[0] || '(nothing)'));
ok(/Saved/.test(saved.label), 'the button says Saved for a moment');

console.log('[open from the Vue list, Back]');
await goView(page, 'booking-vue', 400);
await page.evaluate(() => window.laVue._test.openDetail(null));
await page.evaluate(() => [...document.querySelectorAll('#bkvue-host .bkv2-utab')].find((b) => b.textContent.trim() === 'All bookings').click());
await page.waitForFunction(() => document.querySelectorAll('#bkvue-host table.bkv2-tbl tbody tr.bkr').length >= 5, null, { timeout: 8000 }).catch(() => {});
const before = await page.evaluate(() => window.__asked.length);
await page.evaluate(() => document.querySelector('#bkvue-host tr.bkr').click());
await page.waitForFunction(() => !!document.querySelector('#bkvue-host .bkvc2-doc'), null, { timeout: 8000 }).catch(() => {});
ok(await page.evaluate(() => document.querySelector('.nav-item.active')?.dataset.view) === 'booking-vue', 'a row opens the detail on the Vue page (no jump to legacy)');
const asked = await page.evaluate((n) => window.__asked.slice(n), before);
ok(asked.length >= 1 && /^BK-T|^b2c_/.test(asked[0]), 'it reads that booking from the server by its id: ' + asked.join(', '));
await page.evaluate(() => [...document.querySelectorAll('#bkvue-host .bkv2-nb-back')][0].click());
await page.waitForTimeout(300);
ok(await page.evaluate(() => !document.querySelector('#bkvue-host .bkvc2-doc') && !!document.querySelector('#bkvue-host table.bkv2-tbl')), 'Back returns to the list');

console.log('[another desk saves the booking]');
await page.evaluate(() => document.querySelector('#bkvue-host tr.bkr').click());
await page.waitForFunction(() => !!document.querySelector('#bkvue-host .bkvc2-doc'), null, { timeout: 8000 }).catch(() => {});
await page.evaluate(() => { for (const c of Object.values(window.__cases)) c.lead_pax = 'Changed Elsewhere'; window.laOps.wrote('remote:booking'); });
await page.waitForFunction(() => /Changed Elsewhere/.test(document.querySelector('#bkvue-host .bkvc2-doc')?.innerText || ''), null, { timeout: 5000 }).catch(() => {});
ok(/Changed Elsewhere/.test(await txt('#bkvue-host .bkvc2-doc') || ''), 'the open detail reads the booking again after a save');

const real = errors.filter((e) => /^pageerror:|\[laVue\]/.test(e));
ok(real.length === 0, 'no page or Vue errors' + (real.length ? ': ' + real.slice(0, 3).join(' / ') : ''));
await close();
console.log(fails ? '\n✖ ' + fails + ' failed' : '\n✓ ผ่านทุกข้อ');
process.exit(fails ? 1 : 0);
