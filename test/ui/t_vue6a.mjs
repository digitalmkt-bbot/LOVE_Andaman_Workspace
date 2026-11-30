// t_vue6a · New booking in Vue (§vue6a) against legacy's New booking form, on the SAME fake server
//   npm run build:vue && node test/ui/t_vue6a.mjs
// Both forms read the seed app's agents / rate types / routes / nationalities as the server's lists, POST /v1/quote answers a fake price
// (1,000 a head) and GET /v1/availability a day with no boat yet (PROVISIONAL, 4 pax waiting). The same agent, trip and pax are typed into
// legacy's form (its draft) and into the Vue form (through the screen). Compared: the review panel's text (price lines, total, seats chip),
// the POST /v1/quote body, and the POST /v1/bookings body each sends for Save Draft. Then Vue's Create: a plain refusal keeps the form as
// typed; a 409 route_not_in_programme asks legacy's question and resends with programme_anyway; the yes opens the new booking's detail.
import fs from 'node:fs';
import path from 'node:path';
import { open, goView, ROOT } from './_harness.mjs';

if (!fs.existsSync(path.join(ROOT, 'js/vue/booking-vue.js'))) { console.log('✖ js/vue/booking-vue.js missing · run npm run build:vue first'); process.exit(1); }

const { page, errors, close } = await open({ width: 1800, height: 1400 });
let fails = 0;
const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✖ ') + m); if (!c) fails++; };
const dialogs = [];
page.on('dialog', (d) => { dialogs.push(d.type() + ': ' + d.message()); void d.accept(); });

const setup = await page.evaluate(() => {
  document.getElementById('la-login')?.remove();
  const O = window.laOps;
  const land = (id) => (typeof laIsLandRoute === 'function' ? !!laIsLandRoute(id) : false);
  const mkts = (typeof SB_MARKETS !== 'undefined' ? SB_MARKETS : []);
  // an agent with a rate type that prices a marine route at PK, and may book it
  let pick = null;
  for (const a of SB_AGENTS || []) {
    if (!a || a.active === false || !a.rateTypeId || /^(WALKIN|STAFF|COMPANY)$/.test(a.code || '')) continue;
    const rt = (SB_RATE_TYPES || []).find((r) => r.id === a.rateTypeId);
    if (!rt) continue;
    const prog = (a.programPeriods || []).map((p) => p.routeId);
    const r = (rt.routes || []).find((rid) => { const sr = rt.seatRates?.[rid]?.PK; const ro = ROUTES.find((x) => x.id === rid);
      return ro && !land(rid) && sr && (+sr['adult-fr'] || 0) > 0 && (!prog.length || prog.includes(rid)); });
    if (r) { pick = { a, rt, r }; break; }
  }
  if (!pick) return { error: 'no seed agent with a priced marine route' };
  const { a: ag, rt, r: RID } = pick;
  const route = ROUTES.find((x) => x.id === RID);
  const nat = (BKV2_NATIONALITIES || []).find((n) => n.code === 'DE') || BKV2_NATIONALITIES[0];
  const now = new Date();
  const day = (plus) => { const d = new Date(now); d.setDate(d.getDate() + plus); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const D = day(6);
  window.LA_ME = { name: 'Test Desk', username: 'test' };
  window.__side = 'legacy';
  window.__quotes = []; window.__writes = []; window.__fails = []; window.__toasts = []; window.__codes = 0; window.__plan = [];
  window.__db = {};
  const mkt = (id) => (mkts.find((m) => m.id === id) || {}).name || id || '';
  const lists = {
    agents: (SB_AGENTS || []).map((a) => ({ id: a.id, code: a.code, name: a.name, active: a.active !== false, house: /^(WALKIN|STAFF|COMPANY)$/.test(a.code || ''),
      market_id: a.market || null, rate_type_id: a.rateTypeId || null, pay_type: a.payType || null, credit_days: a.creditDays ?? null,
      contract_version: a.contractVersion || null, program_route_ids: (a.programPeriods || []).map((p) => p.routeId) })),
    markets: mkts.map((m) => ({ id: m.id, name: m.name })),
    routes: (ROUTES || []).map((r) => ({ id: r.id, name: r.name, color: r.color || null, pier: r.pier || null, kind: land(r.id) ? 'land' : 'marine' })),
    nationalities: (BKV2_NATIONALITIES || []).map((n) => ({ code: n.code, name: n.name, custom: false })),
  };
  const rtOut = (t) => ({ id: t.id, code: t.code, name: t.name, valid_from: t.validFrom || null, valid_to: t.validTo || null,
    routes: (t.routes || []).map((rid) => ({ route_id: rid, longtail_bundle: null, zones: Object.fromEntries(Object.entries(t.seatRates?.[rid] || {}).map(([z, g]) =>
      [z, { net: { ad_fr: +g['adult-fr'] || 0, chd_fr: +g['child-fr'] || 0, ad_th: +g['adult-thai'] || 0, chd_th: +g['child-thai'] || 0 } }])) })) });
  const avail = (from, to) => ({ days: (D >= from && D <= to) ? [{ route_id: RID, service_date: D, open: true, booked_pax: 0, locked_pax: 0, available_seats: 0, unplaced_pax: 4, deployments: [] }] : [] });
  const answer = (p, q) => {
    let m;
    if (p === '/v1/agents') return { agents: lists.agents };
    if (p === '/v1/markets') return { markets: lists.markets };
    if (p === '/v1/routes') return { routes: lists.routes };
    if (p === '/v1/nationalities') return { nationalities: lists.nationalities };
    if (p === '/v1/agents/ranking') return { recent: [], top: [] };
    if (p === '/v1/me') return { name: 'Test Desk', username: 'test' };
    if ((m = /^\/v1\/rate-types\/([^/]+)$/.exec(p))) { const t = (SB_RATE_TYPES || []).find((x) => x.id === decodeURIComponent(m[1])); return t ? rtOut(t) : undefined; }
    if (p === '/v1/availability') return avail(q?.from || '', q?.to || '');
    if ((m = /^\/v1\/bookings\/([^/]+)\/history$/.exec(p))) return { history: [] };
    if ((m = /^\/v1\/bookings\/([^/]+)$/.exec(p))) { const b = Object.values(window.__db).find((x) => x.id === decodeURIComponent(m[1]) || x.external_id === decodeURIComponent(m[1])); return b ? JSON.parse(JSON.stringify(b)) : undefined; }
    if (p === '/v1/pickup-areas') return { areas: [] };
    if (p === '/v1/bookings/calendar') return { days: [], stats: { pax: 0, bookings: 0, confirmed: 0, confirmed_pax: 0, unconfirmed: 0, unconfirmed_pax: 0, foc_waiting_bookings: 0, avg_per_day: 0, avg_per_week: 0, weeks_in_month: 5, busiest: null, quietest: null, revenue: 0, today: null }, route_avgs: [], matrix: null };
    return null;
  };
  window.LA_LEGACY_UNAVAILABLE = true;
  O.enabled = () => true; O.state.loaded = true;
  const g = O.get;
  O.get = (p, q) => { const a = answer(p, q); if (a === undefined) { const e = new Error('not found'); e.status = 404; return Promise.reject(e); }
    return a ? Promise.resolve(a) : (/^\/(v1|operations)\//.test(p) ? Promise.resolve({}) : g(p, q)); };
  const heads = (px) => Object.values(px || {}).reduce((s, n) => s + (+n || 0), 0);
  O.post = (p, body) => {
    if (p === '/v1/quote') {
      window.__quotes.push({ side: window.__side, body: JSON.parse(JSON.stringify(body)) });
      const trips = (body.trips || []).map((t) => ({ subtotal: heads(t.pax) * 1000 }));
      const seat = trips.reduce((s, t) => s + t.subtotal, 0);
      return Promise.resolve({ seat, add_on: 0, foc_discount: 0, discount: 0, extra: 0, total: seat, price_mode: 'rate', trips, warnings: [] });
    }
    if (p === '/v1/bookings/reserve-code') { window.__codes++; return Promise.resolve({ code: 'BK-T6A0' + window.__codes }); }
    return Promise.resolve({});
  };
  O.call = (method, p, body) => (p === '/v1/bookings/check' ? Promise.resolve({ warnings: [] }) : Promise.resolve({}));
  O.toast = (o) => { window.__toasts.push(o); };
  O.fail = (title, e) => { window.__fails.push(title + ' · ' + (e && e.message)); };
  O.bookingWrite = (method, p, bk, body) => {
    window.__writes.push({ side: window.__side, method, p, ifMatch: bk && bk.opsVersion, body: JSON.parse(JSON.stringify(body)) });
    const next = window.__plan.shift() || { refuse: { status: 500, code: 'test_stop', message: 'test stop' } };
    if (next.refuse) return Promise.reject(Object.assign(new Error(next.refuse.message), next.refuse));
    const b = { id: 'srv-6a', external_id: body.external_id, code: body.code, version: 1, status: 'confirmed', agent_id: body.agentId, voucher_ref: body.voucherRef,
      lead_pax: body.leadPax, lead_nationality: body.leadNationality, booking_date: body.bookingDate, created_at: new Date().toISOString(), total: 4000, owed: 4000, price_seat: 4000,
      trips: body.trips.map((t, i) => ({ id: 't' + i, route_id: t.routeId, service_date: t.date, booking_mode: 'seat', subtotal: heads(t.pax) * 1000, pax: t.pax })),
      passengers: [], add_ons: [], adjustments: [], fee_items: [], approvals: [], alt_pickups: [], addon_summary: [] };
    window.__db[b.id] = b;
    return Promise.resolve(JSON.parse(JSON.stringify(b)));
  };
  window.laOpsFetch = (url) => { const u = new URL(url, 'http://x'); const a = answer(u.pathname, Object.fromEntries(u.searchParams));
    return Promise.resolve({ ok: !!a, status: a ? 200 : 404, json: () => Promise.resolve(a || {}), text: () => Promise.resolve(JSON.stringify(a || {})) }); };
  return { agentId: ag.id, label: '[' + mkt(ag.market) + '] ' + ag.code + ' · ' + ag.name, agentName: ag.name, routeId: RID, routeName: route.name, date: D, nat: nat.code, natName: nat.name };
});
if (setup.error) { console.log('✖ ' + setup.error); await close(); process.exit(1); }
console.log('  · agent ' + setup.label + ' · route ' + setup.routeName + ' · ' + setup.date);

const TYPED = { voucher: 'VC-6A-01', lead: 'Anna Schmidt', phone: '+49 151 000', email: 'anna@example.com', notes: 'VIP family', createdBy: 'mai' };
const reviewText = (host) => page.evaluate((h) => {
  const c = document.querySelector(h + ' .bkv2-review-inner .rv-card'); if (!c) return '';
  return c.innerText.replace(/\s+/g, ' ').replace(/Adjustments.*?(?=QUOTE TOTAL)/i, '').trim();
}, host);

console.log('[a · legacy\'s form, filled as a person would]');
await goView(page, 'booking', 500);
await page.evaluate(({ s, T }) => {
  bookingV2NewBooking();
  const d = _bkV2.newBooking;
  const a = SB_AGENTS.find((x) => x.id === s.agentId);
  d.agentId = a.id; bookingV2ApplyAgentRules(a);
  Object.assign(d, { voucherRef: T.voucher, leadPax: T.lead, leadPhone: T.phone, leadEmail: T.email, leadNationality: s.nat, notes: T.notes, createdBy: T.createdBy });
  d.guides.english = true;
  const t = d.trips[0];
  t.routeId = s.routeId; t.date = s.date; t.zone = 'PK'; t.pax.ad_fr = 2; t.pax.chd_fr = 1; t.pax.ad_th = 1;
  bookingV2Render();
}, { s: setup, T: TYPED });
await page.waitForFunction(() => window.__quotes.some((q) => q.side === 'legacy'), null, { timeout: 6000 }).catch(() => {});
await page.waitForTimeout(900);
await page.evaluate(() => bookingV2Render());
await page.waitForTimeout(300);
const L = await reviewText('#view-booking');
ok(/QUOTE TOTAL ฿4,000/.test(L), 'legacy shows the server\'s price: ' + L);
const legacyQuote = await page.evaluate(() => window.__quotes.filter((q) => q.side === 'legacy').slice(-1)[0]?.body);
const legacyCode = await page.evaluate(() => _bkV2.newBooking && _bkV2.newBooking.code);
dialogs.length = 0;
await page.evaluate(() => bookingV2SaveDraft());
await page.waitForFunction(() => window.__writes.some((w) => w.side === 'legacy'), null, { timeout: 8000 }).catch(() => {});
await page.waitForTimeout(500);
const legacyWrite = await page.evaluate(() => window.__writes.filter((w) => w.side === 'legacy').slice(-1)[0]);
ok(!!legacyWrite && legacyWrite.p === '/v1/bookings' && legacyWrite.method === 'POST', 'legacy Save Draft sent POST /v1/bookings' + (dialogs.length ? ' (asked: ' + dialogs.map((x) => x.slice(0, 60)).join(' / ') + ')' : ''));
await page.evaluate(() => { _bkV2.newBooking = null; _bkV2.editingId = null; bookingV2Render(); });

console.log('[b · the Vue form, filled through the screen]');
await page.evaluate(() => { window.__side = 'vue'; });
await goView(page, 'booking-vue', 600);
const H = '#bkvue-host';
ok(await page.isVisible(H + ' .bkvue-newbtn'), '"+ New booking" on the Vue Booking topbar');
await page.click(H + ' .bkvue-newbtn');
await page.waitForSelector(H + ' .bkvue-form', { timeout: 5000 }).catch(() => {});
ok(await page.isVisible(H + ' .bkvue-form') && !(await page.isVisible(H + ' .bkv2-topcard')), 'the form replaces the page, topbar included');
await page.waitForFunction((h) => /BK-T6A0\d/.test(document.querySelector(h + ' .bkvue-form-code')?.textContent || ''), H, { timeout: 4000 }).catch(() => {});
const vueCode = (await page.textContent(H + ' .bkvue-form-code')).trim();
ok(/^BK-T6A0\d$/.test(vueCode) && vueCode !== legacyCode, 'the form shows the code the server reserved for it: ' + vueCode);
ok(await page.inputValue(H + ' .bkvue-confirmedby') === 'Test Desk', 'Confirmed by = the login (GET /v1/me)');
ok(/Pick an agent to see live booking review/.test(await page.textContent(H + ' .bkvue-review')), 'no agent yet: the review asks for one');
await page.waitForFunction(() => window.__quotes.length >= 0, null, { timeout: 100 });
await page.click(H + ' #bkv2-agent-input');
await page.fill(H + ' #bkv2-agent-input', setup.agentName.slice(0, 6));
await page.waitForSelector(H + ' #bkv2-agent-dd.open .bkv2-nb-dd-item', { timeout: 4000 }).catch(() => {});
const agentItem = H + ` #bkv2-agent-dd .bkv2-nb-dd-item[data-label="${setup.label.replace(/"/g, '\\"')}"]`;
ok(await page.isVisible(agentItem), 'typing finds the agent in the dropdown');
await page.dispatchEvent(agentItem, 'mousedown');
await page.waitForSelector(H + ' #bkv2-route-input-0', { timeout: 5000 }).catch(() => {});
ok(await page.inputValue(H + ' #bkv2-agent-input') === setup.label, 'picked: the field shows [market] code · name');
await page.fill(H + ' .bkvue-voucher', TYPED.voucher);
await page.click(H + ' #bkv2-route-input-0');
await page.fill(H + ' #bkv2-route-input-0', setup.routeName);
const routeItem = H + ` #bkv2-route-dd-0 .bkv2-nb-dd-item[data-label="${setup.routeName.replace(/"/g, '\\"')}"]`;
await page.waitForSelector(routeItem, { timeout: 4000 }).catch(() => {});
await page.dispatchEvent(routeItem, 'mousedown');
await page.fill(H + ' .bkvue-trip-date', setup.date);
await page.dispatchEvent(H + ' .bkvue-trip-date', 'change');
for (const [k, n] of [['ad_fr', 2], ['chd_fr', 1], ['ad_th', 1]]) for (let i = 0; i < n; i++) await page.click(`${H} button.bkvue-pax-up.bkvue-pax-${k}`);
await page.fill(H + ' .bkvue-lead', TYPED.lead);
await page.click(H + ' .bkvue-nat-lead');
await page.fill(H + ' .bkvue-nat-lead', setup.nat);
await page.waitForSelector(`${H} .bkv2-nb-dd.open .bkv2-nb-dd-item[data-code="${setup.nat}"]`, { timeout: 3000 }).catch(() => {});
await page.dispatchEvent(`${H} .bkv2-nb-dd-item[data-code="${setup.nat}"]`, 'mousedown');
await page.fill(H + ' .bkvue-phone', TYPED.phone);
await page.fill(H + ' .bkvue-email', TYPED.email);
await page.check(H + ' .bkvue-guide-english');
await page.fill(H + ' .bkvue-notes', TYPED.notes);
await page.fill(H + ' .bkvue-createdby', TYPED.createdBy);
await page.waitForFunction((h) => /QUOTE TOTAL ฿4,000/.test(document.querySelector(h + ' .rv-card')?.innerText.replace(/\s+/g, ' ') || ''), H, { timeout: 6000 }).catch(() => {});
await page.waitForTimeout(400);
const V = await reviewText(H);
ok(V === L, 'the review panel reads as legacy\'s: ' + V + (V === L ? '' : '\n        legacy: ' + L));
ok(/PROVISIONAL/.test(V) && /4 pax/.test(V), 'seats chip from GET /v1/availability (no boat yet: PROVISIONAL)');
ok(/4 pax already waiting for a boat this day/.test(await page.textContent(H + ' .bkvue-allot')), 'the trip card\'s seat line, with the server\'s waiting pax');
ok((await page.textContent(H + ' .bkvue-trip-sub')).trim() === '฿4,000', 'the trip subtotal is the server\'s (฿4,000)');
const vueQuote = await page.evaluate(() => window.__quotes.filter((q) => q.side === 'vue').slice(-1)[0]?.body);
ok(!!vueQuote && JSON.stringify(vueQuote) === JSON.stringify(legacyQuote), 'POST /v1/quote body = legacy\'s: ' + JSON.stringify(vueQuote) + (JSON.stringify(vueQuote) === JSON.stringify(legacyQuote) ? '' : '\n        legacy: ' + JSON.stringify(legacyQuote)));
const nQuotes = await page.evaluate(() => window.__quotes.filter((q) => q.side === 'vue').length);
ok(nQuotes <= 6, 'the quote is debounced (' + nQuotes + ' asks for ~15 edits)');

console.log('[c · Save Draft sends legacy\'s body]');
const canon = (v) => Array.isArray(v) ? v.map(canon) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, canon(v[k])])) : v;
const strip = (b) => { const o = { ...b }; delete o.external_id; delete o.code; return canon(o); };
await page.evaluate(() => { window.__plan = [{ refuse: { status: 500, code: 'test_stop', message: 'test stop' } }]; window.__fails = []; });
await page.click(H + ' .bkvue-draft');
await page.waitForFunction(() => window.__writes.some((w) => w.side === 'vue'), null, { timeout: 5000 }).catch(() => {});
await page.waitForTimeout(300);
const vueDraftWrite = await page.evaluate(() => window.__writes.filter((w) => w.side === 'vue').slice(-1)[0]);
const same = vueDraftWrite && legacyWrite && JSON.stringify(strip(vueDraftWrite.body)) === JSON.stringify(strip(legacyWrite.body));
ok(!!same, 'POST /v1/bookings body = legacy\'s for the same draft (code aside)' + (same ? '' : '\n        vue:    ' + JSON.stringify(strip(vueDraftWrite?.body || {})) + '\n        legacy: ' + JSON.stringify(strip(legacyWrite?.body || {}))));
ok(vueDraftWrite?.body.code === vueCode && vueDraftWrite?.body.external_id === vueCode && vueDraftWrite?.body.intent === 'quote' && vueDraftWrite?.ifMatch == null, 'the reserved code goes as code + external_id, intent quote, no If-Match');

console.log('[d · a refusal keeps the form]');
ok(await page.isVisible(H + ' .bkvue-form'), 'refused: the form is still open');
ok(await page.inputValue(H + ' .bkvue-lead') === TYPED.lead && await page.inputValue(H + ' .bkvue-voucher') === TYPED.voucher && (await page.textContent(H + ' .bkvue-paxv-ad_fr')).trim() === '2', 'refused: what was typed is kept');
ok((await page.evaluate(() => window.__fails)).some((f) => /^Booking not saved · the form is back as you left it · test stop/.test(f)), 'refused: the server\'s message as the red toast');

console.log('[e · Confirm: a 409 *_anyway asks, resends, and the yes opens the detail]');
dialogs.length = 0;
await page.evaluate((rn) => { window.__writes = []; window.__plan = [{ refuse: { status: 409, code: 'route_not_in_programme', message: 'Route ' + rn + ' is not in the agent\'s programme. Add it to the agent\'s programme first, or send programme_anyway: true' } }, {}]; }, setup.routeId);
await page.click(H + ' .bkvue-confirm');
await page.waitForFunction((h) => !!document.querySelector(h + ' .bkvc2-doc'), H, { timeout: 8000 }).catch(() => {});
const w = await page.evaluate(() => window.__writes.slice());
ok(dialogs.some((x) => x === 'confirm: Route ' + setup.routeId + ' is not in the agent\'s programme\n\nConfirm to save anyway?'), 'asks legacy\'s question: ' + dialogs.join(' / '));
ok(w.length === 2 && w[0].body.intent === 'confirm' && !('programme_anyway' in w[0].body) && w[1].body.programme_anyway === true, 'resent once with programme_anyway: true');
ok(JSON.stringify(strip({ ...w[0]?.body, intent: 'quote' })) === JSON.stringify(strip(legacyWrite?.body || {})), 'the Confirm body is the draft\'s body with intent confirm');
ok(!(await page.isVisible(H + ' .bkvue-form')) && await page.isVisible(H + ' .bkvc2-doc'), 'the form closed and the new booking\'s detail opened');
ok(new RegExp(vueCode).test(await page.textContent(H + ' .bkvc2-doc')), 'the detail is the new booking (' + vueCode + ')');
ok((await page.evaluate(() => window.__toasts)).some((t) => t.title === 'บันทึก booking แล้ว' && t.status === 'CONFIRMED' && t.id === vueCode), 'the toast as legacy (บันทึก booking แล้ว · CONFIRMED)');

console.log('[f · plain checks before sending]');
await page.click(H + ' .bkv2-nb-back');   // back from the detail
await page.waitForTimeout(300);
await page.click(H + ' .bkvue-newbtn');
await page.waitForSelector(H + ' .bkvue-form', { timeout: 4000 }).catch(() => {});
dialogs.length = 0;
const before = await page.evaluate(() => window.__writes.length);
ok(await page.isDisabled(H + ' .bkvue-confirm') && await page.isDisabled(H + ' .bkvue-draft'), 'an empty form: Confirm and Save Draft are off, as legacy');
await page.click(H + ' .bkv2-nb-back');
ok(!(await page.isVisible(H + ' .bkvue-form')) && await page.isVisible(H + ' .bkv2-topcard'), 'Back on an untouched draft closes it without asking');
ok(await page.evaluate((b) => window.__writes.length === b, before), 'nothing was sent');

const real = errors.filter((e) => /^pageerror:|\[laVue\]/.test(e));
ok(real.length === 0, 'no page or Vue errors' + (real.length ? ': ' + real.slice(0, 3).join(' / ') : ''));
await close();
console.log(fails ? '\n✖ ' + fails + ' failed' : '\n✓ ผ่านทุกข้อ');
process.exit(fails ? 1 : 0);
