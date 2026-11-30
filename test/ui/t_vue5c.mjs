// t_vue5c · Booking › Cancellations in Vue (§vue5c) against legacy's tab, on the SAME server answers
//   npm run build:vue && node test/ui/t_vue5c.mjs
// Legacy on operation-backend (ops/73-ops-cancel-report.js) draws the tab from GET /v1/reports/cancellations?all=true&land=false
// (all time: legacy's tab has no period control) and the red bar §cxWhy (cxwBanner, ops/41-ops-cancel-reason.js) from
// GET /v1/bookings/cancelled-without-reason. Vue asks the same. Compared: the report's text (a full answer, then an empty one),
// the red bar, the tab badge, the dialog rows; on the booking detail the "ยังไม่ระบุเหตุผล" card and the mid-trip swap notice
// (legacy bkSwBanner, from the day's deployments). Then setting a reason in Vue sends POST /cancel-reason with the body and
// If-Match, and a refusal changes nothing.
import fs from 'node:fs';
import path from 'node:path';
import { open, goView, ROOT } from './_harness.mjs';

if (!fs.existsSync(path.join(ROOT, 'js/vue/booking-vue.js'))) { console.log('✖ js/vue/booking-vue.js missing · run npm run build:vue first'); process.exit(1); }

const { page, errors, close } = await open({ width: 1700, height: 1200 });
let fails = 0;
const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✖ ') + m); if (!c) fails++; };
const dialogs = [];
page.on('dialog', (d) => { dialogs.push(d.type() + ': ' + d.message()); void d.accept(); });

const fx = await page.evaluate(() => {
  document.getElementById('la-login')?.remove();
  const O = window.laOps;
  const routes = (ROUTES || []).filter((r) => r && r.id && r.name);
  const ags = (SB_AGENTS || []).filter((a) => a && a.id && a.name);
  const boats = (BOATS || []).filter((b) => b && b.id && b.name);
  const now = new Date();
  const day = (plus) => { const d = new Date(now); d.setDate(d.getDate() + plus); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const R = (typeof BKV2_CANCEL_REASONS !== 'undefined' ? BKV2_CANCEL_REASONS : []);
  const lab = (code) => bookingV2CancelLabel(code);
  window.__cats = R.map((r) => ({ code: r.code, en: r.en, th: r.th, group: r.group, default_charge: r.def }));
  const c0 = R[0].code, c1 = R[1].code;
  window.__report = {
    from: null, to: null, all_time: true, empty: false, bookings_in_period: 57, cancellations: 9, partial_cancels: 2, cancel_rate_pct: 15.8,
    no_shows: 1, no_show_rate_pct: 1.8, pax_cancelled: 31, pax_full: 27, pax_partial: 4, fees: 12850.5,
    by_reason: [
      { code: c0, label: lab(c0), group: R[0].group, count: 5, pax: 17, fee: 9000 },
      { code: 'weather', label: 'Weather (สภาพอากาศ)', group: 'operator', count: 3, pax: 9, fee: 0 },
      { code: 'tcx_minpax', label: 'Trip cancelled · Below break-even', group: 'operator', count: 2, pax: 3, fee: 0 },
      { code: c1, label: lab(c1), group: R[1].group, count: 1, pax: 2, fee: 3850.5 },
    ],
    fault: { customer: 6, operator: 5, other: 0, total: 11, customer_pct: 54.5, operator_pct: 45.5, other_pct: 0 },
    by_month: [{ month: '2026-09', count: 2 }, { month: '2026-10', count: 6 }, { month: '2026-11', count: 3 }],
    by_agent: [{ agent_id: null, name: 'B2C', count: 4 }].concat(ags.slice(0, 3).map((a, i) => ({ agent_id: a.id, name: a.name, count: 3 - i }))),
  };
  const cxRow = (i, b2c, o) => ({ id: 'srv-' + i, external_id: b2c ? 'b2c_LOV-90' + i + '_1' : 'BK-C' + i, version: 2 + i, code: b2c ? 'b2c_LOV-90' + i + '_1' : 'BK-C' + i,
    voucher_ref: b2c ? null : 'VC-C' + i, lead_pax: 'Guest ' + i, agent_id: b2c ? 'a_b2c' : ags[0].id, b2c, last_date: day(-3 + i), route_id: routes[i % routes.length].id,
    route_name: routes[i % routes.length].name, route_ids: [routes[i % routes.length].id], pax: 2 + i, cancelled_at: new Date(now.getTime() - (10 - i) * 86400000).toISOString(), ...o });
  window.__cxw = [cxRow(1, true), cxRow(2, false), cxRow(3, true)];
  const cxwList = () => ({ as_of: day(0), from: day(-60), days: 60, count: window.__cxw.length, pax: window.__cxw.reduce((s, b) => s + b.pax, 0),
    b2c_count: window.__cxw.filter((b) => b.b2c).length, bookings: JSON.parse(JSON.stringify(window.__cxw)) });
  /* the open booking: srv-1, a B2C one cancelled without a reason, on a day a mid-trip swap moved it to another boat */
  const d1 = window.__cxw[0].last_date;
  window.__db = {
    'srv-1': { id: 'srv-1', external_id: 'b2c_LOV-901_1', code: 'b2c_LOV-901_1', version: 3, status: 'cancelled', agent_id: ags[0].id, lead_pax: 'Guest 1',
      trips: [{ id: 't1', route_id: window.__cxw[0].route_id, service_date: d1, booking_mode: 'seat', pax: { ad_fr: 3 } }],
      passengers: [], add_ons: [], adjustments: [], fee_items: [], approvals: [], alt_pickups: [], addon_summary: [], cancellation: null },
  };
  window.__deps = [
    { boat_id: boats[2 % boats.length].id, route_id: window.__cxw[0].route_id, service_date: d1, capacity: 30, mid_trip_swap: null },
    { boat_id: boats[0].id, route_id: window.__cxw[0].route_id, service_date: d1, capacity: 30,
      mid_trip_swap: { to: boats[1].id, moved: { 'b2c_LOV-901_1': 3 }, stay: {}, cause: 'engine', t1: '13:10', t2: '13:55', note: 'calm sea', at: now.toISOString() } },
  ];
  window.__cmds = []; window.__fails = []; window.__refuse = null;
  const lists = {
    routes: (ROUTES || []).map((r) => ({ id: r.id, name: r.name, color: r.color || null, times: r.times || [], pier: r.pier || null })),
    agents: (SB_AGENTS || []).map((a) => ({ id: a.id, name: a.name, code: a.code })), boats: boats.map((b) => ({ id: b.id, name: b.name })),
  };
  const byId = (id) => Object.values(window.__db).find((c) => c.id === id || c.external_id === id);
  window.__asked = [];
  const answer = (p, q) => {
    q = q || {};
    let m;
    if (p === '/v1/reports/cancellations') { window.__asked.push(p + '?' + new URLSearchParams(q).toString()); return JSON.parse(JSON.stringify(window.__report)); }
    if (p === '/v1/bookings/cancelled-without-reason') return cxwList();
    if (p === '/v1/cancel-categories') return { categories: JSON.parse(JSON.stringify(window.__cats)) };
    if (p === '/operations/deployments') return { deployments: JSON.parse(JSON.stringify(window.__deps.filter((d) => (!q.from || d.service_date >= q.from) && (!q.to || d.service_date <= q.to)))) };
    if ((m = /^\/v1\/bookings\/([^/]+)$/.exec(p))) { const b = byId(decodeURIComponent(m[1])); return b ? JSON.parse(JSON.stringify(b)) : undefined; }
    if ((m = /^\/v1\/bookings\/([^/]+)\/history$/.exec(p))) return { history: [] };
    if (p === '/v1/routes') return { routes: lists.routes };
    if (p === '/v1/agents') return { agents: lists.agents };
    if (p === '/v1/boats') return { boats: lists.boats };
    if (p === '/v1/pickup-areas') return { areas: [] };
    if (p === '/v1/bookings') return { bookings: [], total: 0 };
    if (p === '/v1/bookings/calendar') return { days: [], stats: { pax: 0, bookings: 0, confirmed: 0, confirmed_pax: 0, unconfirmed: 0, unconfirmed_pax: 0, foc_waiting_bookings: 0, avg_per_day: 0, avg_per_week: 0, weeks_in_month: 5, busiest: null, quietest: null, revenue: 0, today: null }, route_avgs: [], matrix: null };
    return null;
  };
  window.LA_LEGACY_UNAVAILABLE = true;
  O.enabled = () => true; O.state.loaded = true;
  const g = O.get;
  O.get = (p, q) => { const a = answer(p, q); if (a === undefined) { const e = new Error('Booking not found'); e.status = 404; return Promise.reject(e); }
    return a ? Promise.resolve(a) : (/^\/(v1|operations)\//.test(p) ? Promise.resolve({}) : g(p, q)); };
  O.fail = (title, e) => { window.__fails.push(title + ' · ' + (e && e.message)); };
  O.bookingWrite = (method, p, bk, body) => {
    window.__cmds.push({ method, p, ifMatch: bk && bk.opsVersion, body: JSON.parse(JSON.stringify(body)) });
    if (window.__refuse) { const r = window.__refuse; return Promise.reject(Object.assign(new Error(r.message), r)); }
    const m = /^\/v1\/bookings\/([^/]+)\/cancel-reason$/.exec(p);
    const id = m && decodeURIComponent(m[1]);
    if (!id) return Promise.reject(Object.assign(new Error('not found'), { status: 404 }));
    window.__cxw = window.__cxw.filter((x) => x.id !== id);
    const b = window.__db[id];
    if (b) { b.version += 1; b.cancellation = { category: body.category, charge_type: 'none', charge_amount: 0, note: body.note || '', at: new Date().toISOString(), by: 'me' }; }
    return Promise.resolve(b ? JSON.parse(JSON.stringify(b)) : { id, version: 9, status: 'cancelled' });
  };
  window.laOpsFetch = (url) => { const u = new URL(url, 'http://x'); const q = {}; u.searchParams.forEach((v, k) => { q[k] = v; }); const a = answer(u.pathname, q);
    return Promise.resolve({ ok: !!a, status: a ? 200 : 404, json: () => Promise.resolve(a || {}), text: () => Promise.resolve(JSON.stringify(a || {})) }); };
  return { d1, tcx: (typeof TCX_R !== 'undefined' && TCX_R.minpax && TCX_R.minpax.en) || '', boat0: boats[0].name, boat1: boats[1].name, nCats: R.length };
});

const T = (s) => String(s || '').replace(/\s+/g, ' ').trim();
const body = (host) => page.evaluate((h) => { const b = [...document.querySelectorAll(h + ' .bkv2-bodycard')].find((x) => x.offsetParent !== null); return b ? b.innerText : ''; }, host).then(T);
const bar = (host) => page.evaluate((h) => document.querySelector(h + ' .cxw-bar')?.innerText || '', host).then(T);
const badge = (host) => page.evaluate((h) => { const b = [...document.querySelectorAll(h + ' .bkv2-utab')].find((x) => /^Cancellations/.test(x.innerText.trim())); return b ? b.innerText : ''; }, host).then(T);
const cards = (host) => page.evaluate((h) => { const b = [...document.querySelectorAll(h + ' .bkv2-bodycard')].find((x) => x.offsetParent !== null);
  return b ? [...b.querySelectorAll('div')].filter((d) => /border-radius: ?12px/.test(d.getAttribute('style') || '') && /padding: ?14px 16px/.test(d.getAttribute('style') || '')).map((d) => d.innerText.replace(/\s+/g, ' ').trim()) : []; }, host);
async function legacyTab() {
  await page.evaluate(() => { _bkV2.tab = 'cancel'; _bkV2.detailId = null; bookingV2Render(); });
  await page.waitForTimeout(800);
  await page.evaluate(() => bookingV2Render());
  await page.waitForTimeout(400);
}
async function vueTab() {
  await goView(page, 'booking-vue', 500);
  await page.evaluate(() => { window.laVue._test.openDetail(null); [...document.querySelectorAll('#bkvue-host .bkv2-utab')].find((b) => /^Cancellations/.test(b.innerText.trim())).click(); });
  await page.waitForFunction(() => /By reason|No cancellations yet/.test(document.querySelector('#bkvue-host')?.innerText || ''), null, { timeout: 8000 }).catch(() => {});
  await page.waitForTimeout(400);
}

console.log('[1] the report, legacy and Vue on one answer');
ok(fx.tcx === 'Below break-even', 'legacy reads tcx_minpax as the server labels it (' + fx.tcx + ')');
await goView(page, 'booking', 600);
await legacyTab();
const L = await body('#bkv2-host'), LC = await cards('#bkv2-host');
ok(/By reason/.test(L) && /Top cancelling agents/.test(L) && LC.length >= 8, 'legacy drew the report (' + LC.length + ' cards)');
await vueTab();
const V = await body('#bkvue-host'), VC = await cards('#bkvue-host');
ok(LC.length === VC.length, 'same number of cards: ' + LC.length + ' / ' + VC.length);
const cd = LC.map((c, i) => [c, VC[i]]).filter(([a, b]) => a !== b);
ok(cd.length === 0, 'every card matches legacy word for word' + cd.map(([a, b]) => '\n        legacy: ' + a + '\n        vue:    ' + b).join(''));
ok(L === V, 'the whole tab text matches' + (L === V ? '' : '\n        legacy: ' + L.slice(0, 400) + '\n        vue:    ' + V.slice(0, 400)));
ok(await page.evaluate(() => window.__asked.every((a) => /all=true/.test(a) && !/from=|to=/.test(a)) && window.__asked.slice(-1)[0] === '/v1/reports/cancellations?all=true&land=false'), 'all time on both (?all=true, no period: legacy has none); Vue asks ?all=true&land=false: ' + [...new Set(await page.evaluate(() => window.__asked))].join(' '));

console.log('[2] the red bar and the tab badge');
const LB = await (async () => { await goView(page, 'booking', 400); await legacyTab(); return bar('#bkv2-host'); })();
const LBadge = await badge('#bkv2-host');
await vueTab();
const VB = await bar('#bkvue-host'), VBadge = await badge('#bkvue-host');
ok(LB && LB === VB, 'the bar matches: ' + VB + (LB === VB ? '' : '\n        legacy: ' + LB));
ok(/3 ใบ \(12 คน\) ถูกยกเลิกแต่ยังไม่ระบุเหตุผล/.test(VB) && /2 ใบยกเลิกจาก B2C/.test(VB), "the bar's figures are the server list's (3 bookings, 12 pax, 2 B2C)");
ok(LBadge === VBadge && /Cancellations 3/.test(VBadge), 'the tab badge matches: ' + VBadge + (LBadge === VBadge ? '' : ' / legacy ' + LBadge));

console.log('[3] the dialog from the bar');
const dlgRows = (sel) => page.evaluate((s) => [...document.querySelectorAll(s + ' .cxw-row')].map((r) => [...r.children].slice(0, 2).map((c) => c.innerText.replace(/\s+/g, ' ').trim()).join(' | ')), sel);
const dlgOpts = (sel) => page.evaluate((s) => [...(document.querySelector(s + ' .cxw-row select')?.options || [])].map((o) => o.textContent.trim()), sel);
await goView(page, 'booking', 400); await legacyTab();
await page.evaluate(() => cxwOpen());
await page.waitForTimeout(300);
const LR = await dlgRows('#acct-modal'), LO = await dlgOpts('#acct-modal');
await page.evaluate(() => acctModalClose());
await vueTab();
await page.evaluate(() => [...document.querySelectorAll('#bkvue-host .cxw-bar button')][0].click());
await page.waitForFunction(() => (document.querySelector('.bkvue-cxw-modal select')?.options.length || 0) > 1, null, { timeout: 5000 }).catch(() => {});
const VR = await dlgRows('.bkvue-cxw-modal'), VO = await dlgOpts('.bkvue-cxw-modal');
ok(LR.length === 3 && JSON.stringify(LR) === JSON.stringify(VR), 'the three rows match legacy' + (JSON.stringify(LR) === JSON.stringify(VR) ? '' : '\n        legacy: ' + LR.join(' // ') + '\n        vue:    ' + VR.join(' // ')));
ok(VO.length === fx.nCats + 1 && JSON.stringify(LO) === JSON.stringify(VO), 'the reasons are the server categories, in legacy words (' + (VO.length - 1) + ')');
ok(/2 ใบ|3 ใบ/.test(await page.evaluate(() => document.querySelector('.bkvue-cxw-modal').innerText)), 'the header counts the rows');

console.log('[4] setting a reason in Vue: checks, refusal, the yes');
const rowSel = '.bkvue-cxw-modal .cxw-row[data-id="BK-C2"]';
dialogs.length = 0;
await page.click(rowSel + ' .cxw-save');
await page.waitForTimeout(200);
ok(dialogs.some((d) => d === 'alert: Please choose a cancellation reason.') && !(await page.evaluate(() => window.__cmds.length)), 'no reason: legacy\'s alert, nothing sent');
await page.selectOption(rowSel + ' select', 'other');
await page.click(rowSel + ' .cxw-save');
await page.waitForTimeout(200);
ok(dialogs.some((d) => d === 'alert: Please add a note for "Other".') && !(await page.evaluate(() => window.__cmds.length)), '"Other" without a note: legacy\'s alert, nothing sent');
await page.fill(rowSel + ' input.cxw-n', 'agent never said');
await page.evaluate(() => { window.__refuse = { status: 403, code: 'forbidden', message: 'You may not edit operations or sales' }; });
await page.click(rowSel + ' .cxw-save');
await page.waitForTimeout(700);
let c = await page.evaluate(() => window.__cmds);
ok(c.length === 1 && c[0].method === 'POST' && c[0].p === '/v1/bookings/srv-2/cancel-reason' && c[0].ifMatch === 4, 'sends POST /v1/bookings/srv-2/cancel-reason with If-Match 4: ' + JSON.stringify(c[0]));
ok(JSON.stringify(c[0]?.body) === JSON.stringify({ category: 'other', note: 'agent never said' }), 'the body: ' + JSON.stringify(c[0]?.body));
ok(await page.isVisible(rowSel) && await page.inputValue(rowSel + ' select') === 'other' && await page.inputValue(rowSel + ' input.cxw-n') === 'agent never said', 'refused: the row stays with what was picked');
ok(/3 ใบ \(12 คน\)/.test(await bar('#bkvue-host')) && /Cancellations 3/.test(await badge('#bkvue-host')), 'refused: the bar and the badge did not change');
ok((await page.evaluate(() => window.__fails)).some((f) => /^The cancellation reason was not saved · You may not edit/.test(f)), "refused: the server's message as the red toast");
await page.evaluate(() => { window.__refuse = null; window.__cmds = []; });
await page.click(rowSel + ' .cxw-save');
await page.waitForFunction(() => !document.querySelector('.bkvue-cxw-modal .cxw-row[data-id="BK-C2"]'), null, { timeout: 5000 }).catch(() => {});
await page.waitForTimeout(800);
ok(!(await page.isVisible(rowSel)), 'the yes: the row leaves the dialog');
ok(/2 ใบ \(8 คน\)/.test(await bar('#bkvue-host')) && /Cancellations 2/.test(await badge('#bkvue-host')), 'the bar and the badge read the list again: ' + await bar('#bkvue-host'));
await page.evaluate(() => document.querySelector('.bkvue-cxw-modal button').click());

console.log('[5] the detail: ยังไม่ระบุเหตุผล card and the boat-swap notice');
const detailParts = (host) => page.evaluate((h) => {
  const m = document.querySelector(h + ' .bkvc2-main'); if (!m) return null;
  const sw = [...m.children].filter((d) => /มีเหตุเปลี่ยนเรือ/.test(d.innerText || '')).map((d) => d.innerText.replace(/\s+/g, ' ').replace(/\s*ดูบันทึก$/, '').trim());
  return { card: (m.querySelector('.cxw-card')?.innerText || '').replace(/\s+/g, ' ').trim(), swap: sw, cancel: [...m.querySelectorAll('.bkv2-nb-card')].filter((d) => /^Cancelled ·/.test(d.innerText.trim())).length };
}, host);
await goView(page, 'booking', 400);
await page.evaluate(async (d1) => {
  await bookingV2OpenDetail('b2c_LOV-901_1');
  window.TRIPS = window.TRIPS || {}; TRIPS[d1] = TRIPS[d1] || {};
  for (const r of window.__deps) TRIPS[d1][r.boat_id] = { route: r.route_id, type: 'normal', booked: 0, ...(r.mid_trip_swap ? { swap: JSON.parse(JSON.stringify(r.mid_trip_swap)) } : {}) };
  bookingV2Render();
}, fx.d1);
await page.waitForFunction(() => !!document.querySelector('#bkv2-host .bkvc2-doc'), null, { timeout: 8000 }).catch(() => {});
await page.waitForTimeout(300);
const LD = await detailParts('#bkv2-host');
await goView(page, 'booking-vue', 300);
await page.evaluate(() => { window.laVue._test.openDetail(null); return window.laVue._test.openDetail('b2c_LOV-901_1'); });
await page.waitForFunction(() => !!document.querySelector('#bkvue-host .bkvc2-doc') && !!document.querySelector('#bkvue-host .bkvue-swap'), null, { timeout: 8000 }).catch(() => {});
await page.waitForTimeout(300);
const VD = await detailParts('#bkvue-host');
ok(LD && LD.card && LD.card === VD?.card, 'the card matches legacy: ' + VD?.card + (LD?.card === VD?.card ? '' : '\n        legacy: ' + LD?.card));
ok(/ยกเลิกจาก B2C/.test(VD?.card || ''), 'a b2c_ booking reads "ยกเลิกจาก B2C"');
ok(LD && LD.swap.length === 1 && JSON.stringify(LD.swap) === JSON.stringify(VD?.swap), 'the swap notice matches legacy (without its ดูบันทึก link): ' + (VD?.swap || []).join(' / ') + (JSON.stringify(LD?.swap) === JSON.stringify(VD?.swap) ? '' : '\n        legacy: ' + (LD?.swap || []).join(' / ')));
ok(new RegExp(fx.boat0 + ' เสียกลางทาง \\(engine\\) · ลูกค้ากลับด้วย ' + fx.boat1 + ' 3 คน · รอเรือ 45 นาที · calm sea').test((VD?.swap || [])[0] || ''), 'the notice reads the server deployment record (boat names, 3 moved, 45 min wait)');
await page.evaluate(() => [...document.querySelectorAll('#bkvue-host .cxw-card button')][0].click());
await page.waitForFunction(() => (document.querySelector('.bkvue-cxw-modal select')?.options.length || 0) > 1, null, { timeout: 5000 }).catch(() => {});
const one = await dlgRows('.bkvue-cxw-modal');
ok(one.length === 1 && /^b2c_LOV-901_1 Guest 1 B2C/.test(one[0]), 'ระบุเหตุผล opens the dialog on this booking only: ' + one.join(' // '));
await page.evaluate(() => { window.__cmds = []; });
await page.selectOption('.bkvue-cxw-modal .cxw-row select', (await page.evaluate(() => window.__cats[0].code)));
await page.click('.bkvue-cxw-modal .cxw-save');
await page.waitForFunction(() => !document.querySelector('#bkvue-host .cxw-card'), null, { timeout: 5000 }).catch(() => {});
c = await page.evaluate(() => window.__cmds);
ok(c.length === 1 && c[0].p === '/v1/bookings/srv-1/cancel-reason' && c[0].ifMatch === 3 && JSON.stringify(c[0].body) === JSON.stringify({ category: await page.evaluate(() => window.__cats[0].code) }), 'sends POST /cancel-reason {category} with If-Match 3: ' + JSON.stringify(c[0]));
ok(!(await page.evaluate(() => !!document.querySelector('#bkvue-host .cxw-card'))), 'the detail read the booking again: the card is gone');
ok(/ทุกใบระบุเหตุผลแล้ว/.test(await page.evaluate(() => document.querySelector('.bkvue-cxw-modal')?.innerText || '')), 'the dialog says all done (legacy ทุกใบระบุเหตุผลแล้ว)');
await page.evaluate(() => document.querySelector('.bkvue-cxw-modal button').click());

console.log('[6] an empty report (a second answer), legacy and Vue');
await page.evaluate(() => { window.__report = { ...window.__report, empty: true, cancellations: 0, partial_cancels: 0, by_reason: [], by_month: [], by_agent: [] }; window.__cxw = []; window.laOps.wrote('booking'); });
await goView(page, 'booking', 400);
await page.evaluate(() => { try { window.laOps.srv.clear(); } catch (_) {} });
await legacyTab();
const LE = await body('#bkv2-host'), LEB = await bar('#bkv2-host');
await vueTab();
await page.waitForFunction(() => /No cancellations yet/.test(document.querySelector('#bkvue-host')?.innerText || ''), null, { timeout: 6000 }).catch(() => {});
const VE = await body('#bkvue-host'), VEB = await bar('#bkvue-host');
ok(/No cancellations yet/.test(LE) && LE === VE, 'the empty answer matches: ' + VE + (LE === VE ? '' : '\n        legacy: ' + LE));
ok(LEB === '' && VEB === '' && /^Cancellations$/.test(await badge('#bkvue-host')), 'no bar and no badge when the list is empty');

const real = errors.filter((e) => /^pageerror:|\[laVue\]/.test(e));
ok(real.length === 0, 'no page or Vue errors' + (real.length ? ': ' + real.slice(0, 3).join(' / ') : ''));
await close();
console.log(fails ? '\n✖ ' + fails + ' failed' : '\n✓ ผ่านทุกข้อ');
process.exit(fails ? 1 : 0);
