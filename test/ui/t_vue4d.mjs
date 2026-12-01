// t_vue4d · Booking › Seat Locks forms in Vue (§vue4d) against legacy's own, on the SAME fake server
//   npm run build:vue && node test/ui/t_vue4d.mjs
// The fixture is t_vue4c's (a daily lock, a pending lock, an office lock with a sub-group, two bulk locks, two whole-boat holds, …)
// plus each lock's history (GET …/log), the boat list of a hold (GET /v1/seat-locks/boat-options) and a sweep with rows.
// laOps.call / post / patch are replaced by a recorder that answers what the step wants (yes, a 409 with a code, a 403).
// For each form made real in Vue, legacy's runs first (its ops adapter, ops/30-ops-locks.js) and then Vue's with the same input:
//   [1] new lock (day, then bulk) · the window's text, the request, 409 seats_short → the pending question with "All" → resend
//   [2] edit lock (day, bulk, nothing changed, a refusal, seats_short on an edit) · text and PATCH with If-Match
//   [3] history (ประวัติ) · the window's head and history lines from the server's logs
//   [4] new whole-boat hold, edit hold (409 fixed_boat → the server's question → change_boat_anyway), swap boat (legacy's prompt)
//   [5] + sub-group (a day lock, a bulk lock's day)
//   [6] the sweep list and "คืนที่นั่งทั้งหมด"
//   [7] เหมาลำ · the Vue booking form filled from the hold; its save is POST /v1/seat-locks/{id}/convert with the hold's If-Match
//   [8] no button opens legacy; no page / Vue errors
import fs from 'node:fs';
import path from 'node:path';
import { open, goView, ROOT } from './_harness.mjs';

if (!fs.existsSync(path.join(ROOT, 'js/vue/booking-vue.js'))) { console.log('✖ js/vue/booking-vue.js missing · run npm run build:vue first'); process.exit(1); }

const { page, errors, close } = await open({ width: 1600, height: 1400 });
let fails = 0;
const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✖ ') + m); if (!c) fails++; };

const fx = await page.evaluate(() => {
  document.getElementById('la-login')?.remove();
  const O = window.laOps;
  const isLand = (r) => typeof laIsLandRoute === 'function' && laIsLandRoute(r);
  const marine = (ROUTES || []).filter((r) => r && r.id && r.name && !isLand(r));
  let landR = (ROUTES || []).find((r) => r && r.id && r.name && isLand(r));
  if (!landR) { landR = { id: 'rt_vue4b_land', name: 'Vue4b Land Tour', kind: 'land', color: '#7A6A89' }; ROUTES.push(landR); }
  const [r0, r1] = marine;
  const [a1, a2] = (SB_AGENTS || []).filter((a) => a && a.id && a.name);
  const boats = (typeof BOATS !== 'undefined' ? BOATS : []).filter((b) => b && b.id && b.name);
  const now = Date.now();
  const day = (n) => { const d = new Date(now); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + n); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const relAt = (d) => { const x = new Date(d + 'T00:00:00'); x.setDate(x.getDate() - 1); x.setHours(18, 0, 0, 0); return x.toISOString(); };
  const at = (n, h) => { const d = new Date(now); d.setDate(d.getDate() + n); d.setHours(h, 7, 0, 0); return d.toISOString(); };
  const row = (o) => Object.assign({ version: 1, route_id: r0.id, service_date: day(1), pax: 10, pending_pax: 0, released_pax: 0, holder_type: 'agent', agent_id: a1.id,
    status: 'active', state: 'active', expiry: null, reason: null, group_id: null, parent_id: null, sub_name: null, boat_id: null, boat_deal: null,
    created_at: '2026-11-01T00:00:00Z', drawn_pax: 0, used_pax: 0, remaining_pax: 10, held_pax: 10, allocated_pax: 0, sub_group_room: 10,
    holding: true, release_at: null, overdue: false, log: [] }, o);
  // each lock's history (GET …/log): legacy reads a lock's own on opening it and its sub-groups' from the list (include=log)
  const kidLog = [{ id: 21, lock_id: 'lk-c1', type: 'release', qty: 1, day: day(-1), at: at(-1, 15), by: 'mai', note: 'agent gave back' },
    { id: 22, lock_id: 'lk-c1', type: 'draw', qty: 1, day: day(-1), at: at(-1, 16), by: 'mai' }];
  window.__logs = {
    'lk-d3': [{ id: 11, lock_id: 'lk-d3', type: 'add', qty: 2, day: day(-3), at: at(-3, 9), by: 'ann', note: 'more for group' },
      { id: 12, lock_id: 'lk-d3', type: 'release-round', qty: 1, trip_date: day(2), day: day(-2), at: at(-2, 10), by: 'ann' },
      { id: 13, lock_id: 'lk-d3', type: 'expire', qty: null, day: day(-2), at: null, by: null }],
    'lk-c1': kidLog,
  };
  const seat = [
    row({ id: 'lk-d1', drawn_pax: 3, used_pax: 3, remaining_pax: 7, held_pax: 7, sub_group_room: 7, reason: 'Daily allotment', expiry: day(1) }),
    row({ id: 'lk-d2', agent_id: a2.id, route_id: r1.id, pax: 8, pending_pax: 3, drawn_pax: 1, used_pax: 1, held_pax: 4, remaining_pax: 4, sub_group_room: 7, reason: 'Waiting for room' }),
    row({ id: 'lk-d3', version: 5, holder_type: 'office', agent_id: null, service_date: day(2), pax: 5, drawn_pax: 1, used_pax: 0, held_pax: 4, remaining_pax: 3, allocated_pax: 2, sub_group_room: 3, reason: 'Office block' }),
    row({ id: 'lk-c1', holder_type: 'office', agent_id: null, parent_id: 'lk-d3', service_date: day(2), pax: 2, sub_name: 'Group A', drawn_pax: 1, used_pax: 1, held_pax: 0, remaining_pax: 1, allocated_pax: 0, sub_group_room: 0, created_at: '2026-11-02T00:00:00Z', log: kidLog }),
    row({ id: 'lk-d4', route_id: r1.id, service_date: day(4), pax: 6, remaining_pax: 6, held_pax: 6, sub_group_room: 6, reason: 'Fresh lock', expiry: day(3) }),
    row({ id: 'lk-old', service_date: day(-2), pax: 4, released_pax: 4, status: 'released', state: 'released', holding: false, held_pax: 0, remaining_pax: 0, reason: 'Given back' }),
    row({ id: 'lk-land', route_id: landR.id, pax: 4, reason: 'LAND-LOCK-TEST' }),
  ];
  const deps = (gid, rid, aid, from, to, dow, x) => {
    const out = [];
    for (let i = from; i <= to; i++) {
      const d = day(i), wd = new Date(d + 'T00:00:00').getDay();
      if (dow.length && dow.indexOf(wd) < 0) continue;
      const rr = Object.assign({ id: gid + '_' + d, group_id: gid, route_id: rid, agent_id: aid, service_date: d, pax: 6, remaining_pax: 6, held_pax: 6, sub_group_room: 6 }, x(d, i));
      if (rr.release_at === undefined) rr.release_at = gid === 'lg-b1' ? relAt(d) : null;
      rr.overdue = !!(rr.holding !== false && rr.release_at && now >= Date.parse(rr.release_at));
      out.push(row(rr));
    }
    return out;
  };
  const b1 = deps('lg-b1', r1.id, a2.id, -3, 5, [], (d, i) => i === 2 ? { status: 'released', state: 'released', holding: false, held_pax: 0, remaining_pax: 0, released_pax: 6, sub_group_room: 0 }
    : i === 4 ? { pending_pax: 2, held_pax: 4, remaining_pax: 4 } : i === -1 ? { drawn_pax: 2, used_pax: 2, held_pax: 4, remaining_pax: 4 } : i === 1 ? { drawn_pax: 1, used_pax: 1, held_pax: 5, remaining_pax: 5 } : {});
  const b2 = deps('lg-b2', r0.id, a1.id, 0, 13, [1, 3, 5], () => ({ pax: 4, remaining_pax: 4, held_pax: 4, sub_group_room: 4 }));
  const holds = [
    row({ id: 'lk-h1', agent_id: a2.id, boat_id: boats[0].id, boat_deal: 'any', pax: 30, boat_capacity: 45, expiry: day(-1), overdue: true, held_pax: null, remaining_pax: 0, sub_group_room: 0, reason: 'Charter talk, waiting deposit' }),
    row({ id: 'lk-h2', version: 3, agent_id: a1.id, route_id: r1.id, service_date: day(3), boat_id: (boats[1] || boats[0]).id, boat_deal: 'fixed', pax: 38, boat_capacity: 38, expiry: day(3), held_pax: null, remaining_pax: 0, sub_group_room: 0, reason: 'Company group' }),
  ];
  const groups = [
    { id: 'lg-b1', version: 2, route_id: r1.id, holder_type: 'agent', agent_id: a2.id, date_from: day(-3), date_to: day(5), weekdays: [], pax: 6, release_days_before: 1, release_time: '18:00',
      reason: 'Bulk season block', created_at: '2026-11-01T00:00:00Z', departures: b1.length, departures_past: 3, state: 'active', status: 'active', held_pax: 0, drawn_pax: 3, used_pax: 3, pending_pax: 2 },
    { id: 'lg-b2', version: 1, route_id: r0.id, holder_type: 'agent', agent_id: a1.id, date_from: day(0), date_to: day(13), weekdays: [1, 3, 5], pax: 4, release_days_before: null, release_time: null,
      reason: 'MWF block', created_at: '2026-11-03T00:00:00Z', departures: b2.length, departures_past: 0, state: 'active', status: 'active', held_pax: 0, drawn_pax: 0, used_pax: 0, pending_pax: 0 },
  ];
  window.__locks = [...seat, ...b1, ...b2, ...holds];
  window.__groups = groups;
  const ymd = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const av = (rid, d) => ({ route_id: rid, service_date: d, available_seats: rid === r1.id && d === day(1) ? 2 : 20, deployed_capacity: 40, unlimited: false, locked_pax: 0, sold: 0, capacity: 40, deployments: [] });
  const names = { agents: (SB_AGENTS || []).map((a) => ({ id: a.id, name: a.name, code: a.code, color: a.color || null, active: true, rate_type_id: a.rateTypeId || null })),
    routes: (ROUTES || []).map((r) => ({ id: r.id, name: r.name, color: r.color || null, kind: isLand(r) ? 'land' : 'marine', pier: r.pier || null, sort: r.sort ?? null })),
    boats: boats.map((b) => ({ id: b.id, name: b.name, type: b.type || '', cap: b.cap || 40, license_pax: b.licensePax || 40 })) };
  /* the hold form's boat list: the boats legacy lists for the route (its pier), the server's ok / why / placed route / bookings */
  const boatOpts = (q) => {
    const r = ROUTES.find((x) => x.id === q.route_id), rp = r ? (r.pier || '') : '';
    const own = q.lock_id ? window.__locks.find((l) => l.id === q.lock_id) : null;
    const isOwn = (b) => !!(own && own.status === 'active' && own.boat_id === b.id && own.service_date === q.service_date);
    const list = boats.filter((b) => { if (isOwn(b)) return true; const bp = typeof getBoatCurrentPier === 'function' ? getBoatCurrentPier(b, q.service_date) : (b.pier || ''); return !rp || !bp || bp === rp; });
    const out = list.map((b, i) => {
      const mine = isOwn(b), held = window.__locks.find((l) => l.boat_id === b.id && l.service_date === q.service_date && l.status === 'active');
      const okk = mine || i % 3 !== 1;
      const placed = !mine && i % 3 === 0 ? q.route_id : null;
      return { boat_id: b.id, name: b.name, capacity: (held && held.boat_capacity) || 31 + boats.indexOf(b) * 4, pier: b.pier || null, own: mine, ok: okk,
        why: okk ? null : { code: 'boat_has_bookings', message: 'Has bookings on ' + q.service_date + ': 6 seats' }, placed_route_id: placed,
        blockers: { charter_booking_id: null, hold_id: null, placed_route_id: placed, bookings: okk ? [] : [{ booking_id: 'bk' + i, voucher_ref: 'VC-' + i, agent_id: a1.id, route_id: q.route_id, pax: 6, from_lock: 0 }], pax: okk ? 0 : 6, sold: 0, short: 0 } };
    });
    out.sort((a, b) => Number(b.own) - Number(a.own) || Number(b.ok) - Number(a.ok) || b.capacity - a.capacity || a.boat_id.localeCompare(b.boat_id));
    return { route_id: q.route_id, service_date: q.service_date, boats: out };
  };
  window.__asked = [];
  const answer = (p, q) => {
    q = q || {};
    if (p === '/v1/seat-locks') { window.__asked.push(p + (q.include ? '?include=' + q.include : '')); return { seat_locks: JSON.parse(JSON.stringify(window.__locks)), summary: {} }; }
    if (p === '/v1/seat-lock-groups') { window.__asked.push(p); return { seat_lock_groups: JSON.parse(JSON.stringify(window.__groups)) }; }
    if (p === '/v1/seat-locks/sweep') return { locks: 17, n_bad: 2, n_over: 1, seats: 5, seats_moved: 2, seats_dead: 3, seats_over: 2,
      rows: [{ lock_id: 'lk-d1', route_id: r0.id, service_date: day(1), agent_id: a1.id, holder_type: 'agent', qty: 10, used: 5, live: 3, diff: 2, moved: 1, dead: 1, vcs: ['VC-1', 'VC-2', 'VC-3', 'VC-4', 'VC-5'] },
        { lock_id: 'lk-c1', parent_id: 'lk-d3', sub_name: 'Group A', route_id: r0.id, service_date: day(2), qty: 2, used: 4, live: 1, diff: 3, moved: 1, dead: 2, vcs: ['VC-9'] }],
      over: [{ lock_id: 'lk-d3', route_id: r0.id, service_date: day(2), holder_type: 'office', qty: 5, alloc: 4, unalloc: 1, used: 3, over: 2 }] };
    if (p === '/v1/seat-locks/boat-options') { window.__asked.push(p + '?' + q.route_id + '|' + q.service_date + '|' + (q.lock_id || '')); return boatOpts(q); }
    const lg = /^\/v1\/seat-lock(?:s|-groups)\/([^/]+)\/log$/.exec(p);
    if (lg) { window.__asked.push(p); return { events: JSON.parse(JSON.stringify(window.__logs[decodeURIComponent(lg[1])] || [])) }; }
    if (p === '/v1/availability') {
      if (q.route_id && (q.date || q.service_date)) return av(q.route_id, q.date || q.service_date);
      const out = [], from = new Date(q.from + 'T00:00:00'), to = new Date((q.to || q.from) + 'T00:00:00');
      for (const d = new Date(from); d <= to; d.setDate(d.getDate() + 1)) (ROUTES || []).forEach((r) => out.push(av(r.id, ymd(d))));
      return { days: out };
    }
    if (p === '/v1/agents') return { agents: names.agents };
    if (p === '/v1/routes') return { routes: names.routes };
    if (p === '/v1/boats') return { boats: names.boats };
    if (p === '/v1/me') return { username: 'tester', name: 'Tester' };
    if (p === '/v1/bookings') return { bookings: [], total: 0 };
    if (p === '/v1/bookings/calendar') return { days: [], stats: { pax: 0, bookings: 0, confirmed: 0, confirmed_pax: 0, unconfirmed: 0, unconfirmed_pax: 0, foc_waiting_bookings: 0, avg_per_day: 0, avg_per_week: 0, weeks_in_month: 5, busiest: null, quietest: null, revenue: 0, today: null }, route_avgs: [], matrix: null };
    return null;
  };
  window.LA_LEGACY_UNAVAILABLE = true;
  O.enabled = () => true; O.state.loaded = true;
  const g = O.get;
  O.get = (p, q) => { const a = answer(p, q); return a ? Promise.resolve(a) : (/^\/v1\/|^\/operations\//.test(p) ? Promise.resolve({}) : g(p, q)); };
  window.laOpsFetch = (url) => { const u = new URL(url, 'http://x'); const q = {}; u.searchParams.forEach((v, k) => { q[k] = v; }); const a = answer(u.pathname, q);
    return Promise.resolve({ ok: !!a, status: a ? 200 : 404, json: () => Promise.resolve(a || {}), text: () => Promise.resolve(JSON.stringify(a || {})) }); };
  return { r0: r0.id, r1: r1.id, a1: a1.name, a2: a2.name, a1id: a1.id, boatH2: (boats[1] || boats[0]).id, boatH2name: (boats[1] || boats[0]).name, day: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(day) };
});

/* ── the write side of the fake server: every lock write is recorded; __reply decides the answer ── */
await page.evaluate(() => {
  const O = window.laOps;
  window.__sent = []; window.__fails = []; window.__wrote = []; window.__reply = null;
  const answer = (m, p, b, h) => {
    if (p === '/v1/quote' || p === '/v1/quote/lock-draws' || p === '/v1/bookings/check' || p === '/v1/bookings/reserve-code') return Promise.resolve(p === '/v1/bookings/reserve-code' ? { code: 'BK-T4D' } : {});
    window.__sent.push({ m, p, b: JSON.parse(JSON.stringify(b ?? null)), h: Object.assign({}, h || {}) });
    const r = window.__reply ? window.__reply(m, p, b) : {};
    return r instanceof Error ? Promise.reject(r) : Promise.resolve(r);
  };
  O.call = (m, p, b, h) => answer(m, p, b, h);
  O.post = (p, b) => answer('POST', p, b, {});
  O.patch = (p, b) => answer('PATCH', p, b, {});
  O.bookingWrite = (m, p, bk, b) => answer(m, p, b, {});
  O.fail = (title, e) => { window.__fails.push(title + ' · ' + (e && e.message)); };
  const w = O.wrote; O.wrote = (k) => { window.__wrote.push(k); return w(k); };
  window.__err = (status, code, message, body) => Object.assign(new Error(message), { status, code, body: body || { message, code } });
});
const dialogs = [];
let accept = true, promptAnswer = '';
page.on('dialog', (d) => { dialogs.push(d.type() + ': ' + d.message()); void (d.type() === 'prompt' ? d.accept(promptAnswer) : (accept || d.type() === 'alert' ? d.accept() : d.dismiss())); });
const reset = () => page.evaluate(() => { window.__sent = []; window.__fails = []; window.__wrote = []; window.__reply = null; window.__asked = []; }).then(() => { dialogs.length = 0; accept = true; });
const sent = () => page.evaluate(() => window.__sent);
const state = () => page.evaluate(() => ({ fails: window.__fails, wrote: window.__wrote, asked: window.__asked }));
const reqStr = (a) => a.map((r) => r.m + ' ' + r.p + ' ' + (r.h['If-Match'] || '-') + ' ' + JSON.stringify(r.b)).join(' ‖ ');
const N = (s) => String(s || '').replace(/\s+/g, ' ').trim();
const vueReady = async () => {
  await page.evaluate(() => { if (!document.querySelector('#bkvue-host .bkv2-locks')) [...document.querySelectorAll('#bkvue-host .bkv2-utab')].find((b) => /^Seat Locks$/.test(b.textContent.trim())).click(); });
  await page.waitForFunction(() => !!document.querySelector('#bkvue-host [data-lk-nav]'), null, { timeout: 8000 });
  await page.waitForTimeout(300);
};
const vueClick = async (sel) => { await page.evaluate((s) => { const b = document.querySelector(s); if (!b) throw new Error('no ' + s); b.click(); }, sel); await page.waitForTimeout(300); };
const toVue = async () => { await goView(page, 'booking-vue', 400); await vueReady(); };
const legacyRun = async (js) => { await goView(page, 'booking', 300); await page.evaluate(js); await page.waitForTimeout(450); };
/** the text of a legacy overlay (rendered by bookingV2Render) that says `word`, Vue's left out */
const legacyModal = (word) => page.evaluate((w) => {
  const d = [...document.querySelectorAll('div[style*="position:fixed"]')].filter((x) => !x.closest('[class^="bkvue-lk"]') && (x.innerText || '').includes(w)).pop();
  return d ? d.innerText : '';
}, word);
const vueModal = (cls) => page.evaluate((c) => document.querySelector('.' + c)?.innerText || '', cls);
const same = (name, L, V) => ok(!!L && L === V, name + (L === V ? ': ' + V.slice(0, 110) + (V.length > 110 ? '…' : '') : '\n        legacy: ' + L + '\n        vue:    ' + V));
const sameReq = (name, Ls, Vs) => ok(Ls.length > 0 && reqStr(Ls) === reqStr(Vs), name + ' · the same request: ' + reqStr(Vs) + (reqStr(Ls) === reqStr(Vs) ? '' : '\n        legacy: ' + reqStr(Ls)));
const D = fx.day;

console.log('[0] legacy and Vue on the fake server');
await page.evaluate(() => window.laOps.locks.load());
await goView(page, 'booking', 600);
await page.evaluate(() => { _bkV2.tab = 'locks'; _bkV2LockUI.dayOff = 0; bookingV2Render(); });
await page.waitForTimeout(700);
await toVue();
ok(await page.evaluate(() => !!document.querySelector('#bkvue-host [data-lk-act="new-lock"]')), 'Vue draws + ล็อกที่นั่ง as a Vue action');

/* ── [1] new lock ── */
console.log('[1] new lock');
const DAYF = { scope: 'day', routeId: fx.r0, date: D[5], dateFrom: '', dateTo: '', dow: [], holderType: 'agent', holderName: fx.a2, qty: '7', reason: 'Weekend group', expiry: D[4], releaseDaysBefore: '1', releaseTime: '18:00' };
await reset();
await legacyRun(`_bkV2LockEditId = null; Object.assign(_bkV2LockForm, ${JSON.stringify(DAYF)}); bookingV2OpenLockModal();`);
const LnewTxt = N(await legacyModal('กันที่นั่งไว้ก่อน'));
await page.evaluate(() => bookingV2LockCreateSubmit());
await page.waitForTimeout(500);
const LnewReq = await sent();
await reset();
await toVue();
await vueClick('#bkvue-host [data-lk-act="new-lock"]');
const fillLock = async (F) => {
  const M = '.bkvue-lk-form ';
  if (F.scope === 'bulk') await vueClick(M + '[data-lkf-scope="bulk"]');
  await page.selectOption(M + '[data-lkf="route"]', F.routeId);
  await page.selectOption(M + '[data-lkf="holder"]', F.holderType);
  if (F.scope === 'bulk') {
    await page.fill(M + '[data-lkf="from"]', F.dateFrom); await page.fill(M + '[data-lkf="to"]', F.dateTo);
    for (const i of F.dow) await vueClick(M + '[data-lkf-dow="' + i + '"]');
    await page.fill(M + '[data-lkf="rdb"]', F.releaseDaysBefore); await page.fill(M + '[data-lkf="rtime"]', F.releaseTime);
  } else { await page.fill(M + '[data-lkf="date"]', F.date); await page.fill(M + '[data-lkf="expiry"]', F.expiry); }
  if (F.holderType === 'agent') await page.fill(M + '[data-lkf="agent"]', F.holderName);
  await page.fill(M + '[data-lkf="qty"]', F.qty); await page.fill(M + '[data-lkf="reason"]', F.reason);
  await page.waitForTimeout(200);
};
await fillLock(DAYF);
same('new day lock · the window says the same', LnewTxt, N(await vueModal('bkvue-lk-form')));
await vueClick('.bkvue-lk-form [data-lkf="go"]');
await page.waitForTimeout(500);
let Vs = await sent(), st = await state();
sameReq('new day lock', LnewReq, Vs);
ok(!(await vueModal('bkvue-lk-form')) && st.wrote.includes('seat_lock') && st.asked.includes('/v1/seat-locks'), 'new day lock · after the yes the window closes and every screen reads again');
ok(st.asked.includes('/v1/seat-locks?include=log'), 'new day lock · legacy\'s list reads again too (ops/30 on seat_lock)');
// the alert before sending
await reset();
await vueClick('#bkvue-host [data-lk-act="new-lock"]');
await vueClick('.bkvue-lk-form [data-lkf="go"]');
ok(dialogs.join('|') === 'alert: เลือกเส้นทางก่อน' && !(await sent()).length, 'new lock · no route: legacy\'s alert, nothing sent');
await page.evaluate(() => document.querySelector('.bkvue-lk-form button').click());
await page.waitForTimeout(200);

// bulk, with 409 seats_short → the pending question (create: with "All") → all resends
const BULKF = { scope: 'bulk', routeId: fx.r1, date: '', dateFrom: D[2], dateTo: D[9], dow: [2, 4], holderType: 'office', holderName: '', qty: '4', reason: 'Twice a week', expiry: '', releaseDaysBefore: '2', releaseTime: '17:30' };
const shortJs = `window.__reply = (m, p, b) => b && b.pending ? {} : window.__err(409, 'seats_short', 'Not enough free seats', { code: 'seats_short', short: [{ service_date: '${D[4]}', free: 1, want: 4, short: 3 }, { service_date: '${D[9]}', free: 0, want: 4, short: 4 }] });`;
await reset();
await legacyRun(shortJs + ` _bkV2LockEditId = null; _bkV2LockForm = Object.assign({}, _bkV2LockForm, ${JSON.stringify(BULKF)}); bookingV2OpenLockModal(); bookingV2LockCreateSubmit();`);
await page.waitForTimeout(400);
const LpendTxt = N(await page.evaluate(() => [...document.querySelectorAll('.lkpend-ask')].filter((x) => !x.closest('[class^="bkvue"]')).pop()?.innerText || ''));
await page.evaluate(() => { const b = [...document.querySelectorAll('.lkpend-ask [data-lkpend="all"]')].pop(); b.click(); });
await page.waitForTimeout(500);
const LbulkReq = await sent();
await page.evaluate(() => { try { bookingV2CloseLockModal(); } catch (_) { /* closed */ } });
await reset();
await page.evaluate(new Function(shortJs));
await toVue();
await vueClick('#bkvue-host [data-lk-act="new-lock"]');
await fillLock(BULKF);
await vueClick('.bkvue-lk-form [data-lkf="go"]');
await page.waitForTimeout(400);
const VpendTxt = N(await page.evaluate(() => [...document.querySelectorAll('body > .lkpend-ask')].pop()?.innerText || ''));
same('new bulk lock · 409 seats_short asks legacy\'s question (with "All")', LpendTxt, VpendTxt);
ok(/Pending ทั้งจำนวน/.test(VpendTxt) && !!(await vueModal('bkvue-lk-form')), 'new bulk lock · the "All" option shows, the window stays while it asks');
await vueClick('body > .lkpend-ask [data-lkpend="all"]');
await page.waitForTimeout(500);
Vs = await sent();
sameReq('new bulk lock · first try, then pending: "all"', LbulkReq, Vs);
ok(Vs.length === 2 && Vs[1].b.pending === 'all' && Vs[1].p === '/v1/seat-lock-groups' && !(await vueModal('bkvue-lk-form')), 'new bulk lock · resent to /v1/seat-lock-groups with pending all, the window closes');

/* ── [2] edit lock ── */
console.log('[2] edit lock');
await reset();
await legacyRun(`bookingV2LockEditOpen('lk-d1')`);
const LeditTxt = N(await legacyModal('แก้รายละเอียดล็อก'));
await page.evaluate(() => { _bkV2LockForm.qty = '12'; _bkV2LockForm.reason = 'Daily allotment +2'; _bkV2LockForm.expiry = ''; bookingV2LockEditSubmit(); });
await page.waitForTimeout(500);
const LeditReq = await sent();
await reset();
await toVue();
await vueClick('#bkvue-host [data-lk="list"] [data-lk-row="lk-d1"] [data-lk-act="edit"]');
same('edit lk-d1 · the window says the same (the "drawn already" note, fields locked)', LeditTxt, N(await vueModal('bkvue-lk-form')));
ok(await page.evaluate(() => document.querySelector('.bkvue-lk-form [data-lkf="route"]').disabled && !document.querySelector('.bkvue-lk-form [data-lkf="qty"]').disabled), 'edit lk-d1 · route locked, seats editable (as legacy)');
await page.fill('.bkvue-lk-form [data-lkf="qty"]', '12'); await page.fill('.bkvue-lk-form [data-lkf="reason"]', 'Daily allotment +2'); await page.fill('.bkvue-lk-form [data-lkf="expiry"]', '');
await vueClick('.bkvue-lk-form [data-lkf="go"]');
await page.waitForTimeout(500);
Vs = await sent(); st = await state();
sameReq('edit lk-d1', LeditReq, Vs);
ok(Vs.length === 1 && Vs[0].m === 'PATCH' && Vs[0].h['If-Match'] === '"1"' && st.wrote.includes('seat_lock') && !(await vueModal('bkvue-lk-form')), 'edit lk-d1 · PATCH with If-Match, every screen reads again, the window closes');
// nothing changed: nothing sent
await reset();
await vueClick('#bkvue-host [data-lk="list"] [data-lk-row="lk-d4"] [data-lk-act="edit"]');
await vueClick('.bkvue-lk-form [data-lkf="go"]');
ok(!(await sent()).length && !(await vueModal('bkvue-lk-form')), 'edit · nothing changed: nothing sent, the window closes');
// a lock with nothing drawn: route and date may move
await reset();
await legacyRun(`bookingV2LockEditOpen('lk-d4')`);
const Ld4Txt = N(await legacyModal('แก้รายละเอียดล็อก'));
await page.evaluate((d) => { _bkV2LockForm.date = d; _bkV2LockForm.holderType = 'office'; bookingV2LockEditSubmit(); }, D[6]);
await page.waitForTimeout(500);
const Ld4Req = await sent();
await reset();
await toVue();
await vueClick('#bkvue-host [data-lk="list"] [data-lk-row="lk-d4"] [data-lk-act="edit"]');
same('edit lk-d4 · the window says the same (no note)', Ld4Txt, N(await vueModal('bkvue-lk-form')));
await page.fill('.bkvue-lk-form [data-lkf="date"]', D[6]); await page.selectOption('.bkvue-lk-form [data-lkf="holder"]', 'office');
await vueClick('.bkvue-lk-form [data-lkf="go"]');
await page.waitForTimeout(500);
sameReq('edit lk-d4 · moved day and holder', Ld4Req, await sent());
// bulk: the group's PATCH with its version
await reset();
await legacyRun(`bookingV2LockEditOpen('lg-b2')`);
await page.evaluate(() => { _bkV2LockForm.qty = '6'; _bkV2LockForm.releaseDaysBefore = '2'; _bkV2LockForm.releaseTime = '12:00'; _bkV2LockForm.reason = 'MWF block (more)'; bookingV2LockEditSubmit(); });
await page.waitForTimeout(500);
const LbEditReq = await sent();
await reset();
await toVue();
await vueClick('#bkvue-host [data-lk="list"] [data-lk-row="lg-b2"] [data-lk-act="edit"]');
ok(/· \d+ รอบ/.test(await vueModal('bkvue-lk-form')), 'edit lg-b2 · the summary says the server\'s departures (· N รอบ)');
await page.fill('.bkvue-lk-form [data-lkf="qty"]', '6'); await page.fill('.bkvue-lk-form [data-lkf="rdb"]', '2'); await page.fill('.bkvue-lk-form [data-lkf="rtime"]', '12:00');
await page.fill('.bkvue-lk-form [data-lkf="reason"]', 'MWF block (more)');
await vueClick('.bkvue-lk-form [data-lkf="go"]');
await page.waitForTimeout(500);
Vs = await sent();
sameReq('edit lg-b2 (bulk)', LbEditReq, Vs);
ok(Vs[0]?.p === '/v1/seat-lock-groups/lg-b2' && Vs[0]?.h['If-Match'] === '"1"', 'edit lg-b2 · PATCH /v1/seat-lock-groups/lg-b2 with the group\'s If-Match');
// seats_short on an edit: the question has no "All"; split resends
const shortEd = `window.__reply = (m, p, b) => b && b.pending ? {} : window.__err(409, 'seats_short', 'Not enough free seats', { code: 'seats_short', short: [{ service_date: '${D[4]}', free: 2, want: 9, short: 7 }] });`;
await reset();
await legacyRun(shortEd + ` bookingV2LockEditOpen('lk-d4'); _bkV2LockForm.qty = '9'; bookingV2LockEditSubmit();`);
await page.waitForTimeout(400);
const LpendEd = N(await page.evaluate(() => [...document.querySelectorAll('.lkpend-ask')].filter((x) => !x.closest('[class^="bkvue"]')).pop()?.innerText || ''));
await page.evaluate(() => { const b = [...document.querySelectorAll('.lkpend-ask [data-lkpend="split"]')].pop(); b.click(); });
await page.waitForTimeout(500);
const LpendEdReq = await sent();
await page.evaluate(() => { try { bookingV2CloseLockModal(); } catch (_) { /* closed */ } });
await reset();
await page.evaluate(new Function(shortEd));
await toVue();
await vueClick('#bkvue-host [data-lk="list"] [data-lk-row="lk-d4"] [data-lk-act="edit"]');
await page.fill('.bkvue-lk-form [data-lkf="qty"]', '9');
await vueClick('.bkvue-lk-form [data-lkf="go"]');
await page.waitForTimeout(400);
const VpendEd = N(await page.evaluate(() => [...document.querySelectorAll('body > .lkpend-ask')].pop()?.innerText || ''));
same('edit · 409 seats_short asks legacy\'s question (no "All" on an edit)', LpendEd, VpendEd);
await vueClick('body > .lkpend-ask [data-lkpend="split"]');
await page.waitForTimeout(500);
sameReq('edit · split resends with pending: "split"', LpendEdReq, await sent());
// a refusal: the red toast, the window stays, nothing read again
await reset();
await page.evaluate(() => { window.__reply = () => window.__err(400, 'server_owned', 'date_from is the server\'s: release the rounds instead'); });
await vueClick('#bkvue-host [data-lk="list"] [data-lk-row="lk-d4"] [data-lk-act="edit"]');
await page.fill('.bkvue-lk-form [data-lkf="reason"]', 'x');
await vueClick('.bkvue-lk-form [data-lkf="go"]');
await page.waitForTimeout(400);
st = await state();
ok(st.fails.length === 1 && /Seat lock not saved · date_from is the server/.test(st.fails[0]) && !st.wrote.length && !!(await vueModal('bkvue-lk-form')), 'edit · a refusal: the server\'s message as the red toast, the window stays, nothing read again');
await page.evaluate(() => document.querySelector('.bkvue-lk-form button').click());
await page.waitForTimeout(200);

/* ── [3] history ── */
console.log('[3] history (ประวัติ)');
await reset();
await legacyRun(`bookingV2LockManageOpen('lk-d3')`);
await page.waitForTimeout(300);
const Lhist = await legacyModal('ประวัติ');
await page.evaluate(() => bookingV2LockManageClose());
await reset();
await toVue();
await vueClick('#bkvue-host [data-lk="list"] [data-lk-row="lk-d3"] [data-lk-act="hist"]');
await page.waitForTimeout(400);
const Vhist = await vueModal('bkvue-lk-hist');
st = await state();
const histPart = (s) => N((s.split(/\nประวัติ\n/)[1] || '').split(/\n\+ เพิ่มที่นั่ง|\nปิด/)[0]);
const headPart = (s) => N(s.split(/แบ่งย่อย \/ ยังไม่จัด/)[0]) + ' | ' + N((s.split(/แบ่งย่อย \/ ยังไม่จัด/)[1] || '').split('\n').filter(Boolean)[0]);
same('history · the lines (newest first, the sub-group\'s too)', histPart(Lhist), histPart(Vhist));
same('history · the head and the four figures', headPart(Lhist), headPart(Vhist));
ok(st.asked.includes('/v1/seat-locks/lk-d3/log') && st.asked.includes('/v1/seat-locks/lk-c1/log'), 'history · Vue reads GET /v1/seat-locks/lk-d3/log and the sub-group\'s');
await page.evaluate(() => [...document.querySelectorAll('.bkvue-lk-hist button')].pop().click());
await reset();
await legacyRun(`bookingV2LockManageOpen('lg-b1')`);
await page.waitForTimeout(300);
await page.evaluate(() => bookingV2LockManageClose());
const LgAsk = (await state()).asked.filter((x) => /\/log$/.test(x));
await reset();
await toVue();
await vueClick('#bkvue-host [data-lk="list"] [data-lk-row="lg-b1"] [data-lk-act="hist"]');
await page.waitForTimeout(300);
ok(LgAsk.includes('/v1/seat-lock-groups/lg-b1/log') && (await state()).asked.includes('/v1/seat-lock-groups/lg-b1/log'), 'history of a bulk lock · both read GET /v1/seat-lock-groups/lg-b1/log');
ok(/ยังไม่มีการปล่อยหรือเพิ่มที่นั่ง/.test(await vueModal('bkvue-lk-hist')), 'history · no lines: legacy\'s "ยังไม่มีการปล่อยหรือเพิ่มที่นั่ง"');
await page.evaluate(() => [...document.querySelectorAll('.bkvue-lk-hist button')].pop().click());

/* ── [4] whole-boat holds ── */
console.log('[4] whole-boat holds');
const H = { routeId: fx.r0, date: D[6], expiry: D[5], holderName: fx.a2, reason: 'Incentive group' };
await reset();
await legacyRun(`bookingV2BoatLockOpen(); bookingV2BoatLockSet('routeId', '${H.routeId}'); bookingV2BoatLockSet('date', '${H.date}'); bookingV2BoatLockPickList('${H.date}', '${H.routeId}', null);`);
await page.waitForTimeout(500);
await page.evaluate(() => bookingV2Render());
await page.waitForTimeout(300);
const Lboats = await page.evaluate(() => [...document.querySelectorAll('[data-bklk-boat]')].filter((x) => !x.closest('.bkvue-lk-hold')).map((x) => x.getAttribute('data-bklk-boat') + ':' + x.getAttribute('data-bklk-ok') + ':' + x.innerText.replace(/\s+/g, ' ').trim()));
const pickId = await page.evaluate(() => [...document.querySelectorAll('[data-bklk-boat][data-bklk-ok="1"]')].filter((x) => !x.closest('.bkvue-lk-hold')).pop()?.getAttribute('data-bklk-boat'));
await page.evaluate(([id, h]) => { bookingV2BoatLockSet('boatId', id); bookingV2BoatLockSetQ('holderName', h.holderName); bookingV2BoatLockSet('expiry', h.expiry); bookingV2BoatLockSetQ('reason', h.reason); }, [pickId, H]);
await page.waitForTimeout(300);
const LholdTxt = N(await legacyModal('ล็อกเรือทั้งลำ · ใบใหม่'));
await page.evaluate(() => bookingV2BoatLockSubmit());
await page.waitForTimeout(500);
const LholdReq = await sent();
await reset();
await toVue();
await vueClick('#bkvue-host [data-lk-act="new-hold"]');
await page.selectOption('.bkvue-lk-hold [data-lkh="route"]', H.routeId);
await page.fill('.bkvue-lk-hold [data-lkh="date"]', H.date);
await page.waitForTimeout(500);
const Vboats = await page.evaluate(() => [...document.querySelectorAll('.bkvue-lk-hold [data-bklk-boat]')].map((x) => x.getAttribute('data-bklk-boat') + ':' + x.getAttribute('data-bklk-ok') + ':' + x.innerText.replace(/\s+/g, ' ').trim()));
same('new hold · the boat list (the server\'s ok / why / placed route)', Lboats.join(' ‖ '), Vboats.join(' ‖ '));
await vueClick('.bkvue-lk-hold [data-bklk-boat="' + pickId + '"]');
await page.fill('.bkvue-lk-hold [data-lkh="agent"]', H.holderName);
await page.fill('.bkvue-lk-hold [data-lkh="expiry"]', H.expiry);
await page.fill('.bkvue-lk-hold [data-lkh="note"]', H.reason);
await page.waitForTimeout(200);
same('new hold · the window says the same', LholdTxt, N(await vueModal('bkvue-lk-hold')));
await vueClick('.bkvue-lk-hold [data-lkh="go"]');
await page.waitForTimeout(500);
Vs = await sent(); st = await state();
sameReq('new hold', LholdReq, Vs);
ok(Vs[0]?.p === '/v1/seat-locks' && !Vs[0]?.h['If-Match'] && st.wrote.includes('seat_lock') && !(await vueModal('bkvue-lk-hold')), 'new hold · POST /v1/seat-locks (no If-Match), the window closes, every screen reads again');
// edit hold: another boat on a "this boat" hold → 409 fixed_boat → the server's question → change_boat_anyway
const fixedJs = `window.__reply = (m, p, b) => b && b.change_boat_anyway ? {} : (b && b.boat_id !== '${fx.boatH2}' ? window.__err(409, 'fixed_boat', 'This hold names a specific boat. The agent may already be selling that boat name. Tell them first, then send change_boat_anyway: true') : {});`;
await reset();
// legacy's boat seats (ops/81 bookingV2BoatCapOn) come from the list read WITHOUT lock_id: read it too, or legacy shows the browser's own seats
await legacyRun(fixedJs + ` bookingV2BoatLockEditOpen('lk-h2'); bookingV2BoatLockPickList('${D[3]}', '${fx.r1}', 'lk-h2'); bookingV2BoatLockPickList('${D[3]}', '${fx.r1}');`);
await page.waitForTimeout(500);
await page.evaluate(() => bookingV2Render());
await page.waitForTimeout(300);
const LeditHoldTxt = N(await legacyModal('แก้ไขใบล็อกเรือทั้งลำ'));
const other = await page.evaluate((own) => [...document.querySelectorAll('[data-bklk-boat][data-bklk-ok="1"]')].filter((x) => !x.closest('.bkvue-lk-hold')).map((x) => x.getAttribute('data-bklk-boat')).find((id) => id !== own), fx.boatH2);
await page.evaluate((id) => { bookingV2BoatLockSet('boatId', id); bookingV2BoatLockSetQ('reason', 'Company group · moved'); bookingV2BoatLockSubmit(); }, other);
await page.waitForTimeout(600);
const LfixedQ = dialogs.slice(), LfixedReq = await sent();
await reset();
await page.evaluate(new Function(fixedJs));
await toVue();
await vueClick('#bkvue-host [data-lk="boats"] [data-lk-row="lk-h2"] [data-lk-act="edit-hold"]');
await page.waitForTimeout(500);
const VeditHoldTxt = N(await vueModal('bkvue-lk-hold'));
if (LeditHoldTxt !== VeditHoldTxt) { const a = LeditHoldTxt, b = VeditHoldTxt; let i = 0; while (a[i] === b[i]) i++; console.log('    diff at', i, '| L:', a.slice(i - 40, i + 160), '| V:', b.slice(i - 40, i + 160)); }
same('edit hold · the window says the same (its own boat first)', LeditHoldTxt, VeditHoldTxt);
ok(await page.evaluate(() => /ลำที่กันไว้ตอนนี้/.test(document.querySelector('.bkvue-lk-hold [data-bklk-boat]')?.innerText || '')) && (await state()).asked.some((a) => /boat-options\?.*\|lk-h2$/.test(a)), 'edit hold · the list asks with lock_id, its own boat on top ("ลำที่กันไว้ตอนนี้")');
if (other) await vueClick('.bkvue-lk-hold [data-bklk-boat="' + other + '"]');
await page.fill('.bkvue-lk-hold [data-lkh="note"]', 'Company group · moved');
await vueClick('.bkvue-lk-hold [data-lkh="go"]');
await page.waitForTimeout(600);
Vs = await sent(); st = await state();
ok(LfixedQ.length === 1 && LfixedQ.join('|') === dialogs.join('|'), 'edit hold · 409 fixed_boat asks the server\'s question: ' + dialogs.join('|').slice(0, 90) + (LfixedQ.join('|') === dialogs.join('|') ? '' : '\n        legacy: ' + LfixedQ.join('|')));
sameReq('edit hold · then the same PATCH with change_boat_anyway', LfixedReq, Vs);
ok(Vs.length === 2 && Vs[1].b.change_boat_anyway === true && Vs[1].h['If-Match'] === '"3"' && st.wrote.includes('seat_lock') && !(await vueModal('bkvue-lk-hold')), 'edit hold · OK resends with change_boat_anyway and If-Match, the window closes');
// Cancel on the question: nothing more sent, no toast, the window stays
await reset(); accept = false;
await page.evaluate(new Function(fixedJs));
await vueClick('#bkvue-host [data-lk="boats"] [data-lk-row="lk-h2"] [data-lk-act="edit-hold"]');
await page.waitForTimeout(500);
if (other) await vueClick('.bkvue-lk-hold [data-bklk-boat="' + other + '"]');
await vueClick('.bkvue-lk-hold [data-lkh="go"]');
await page.waitForTimeout(500);
st = await state();
ok((await sent()).length === 1 && !st.fails.length && !st.wrote.length && !!(await vueModal('bkvue-lk-hold')), 'edit hold · Cancel on the question: nothing more sent, no toast, the window stays');
await page.evaluate(() => [...document.querySelectorAll('.bkvue-lk-hold button')].find((b) => b.textContent.trim() === 'ยกเลิก').click());
// swap boat: legacy's numbered prompt from the server's free boats
await reset();
promptAnswer = '1';
await legacyRun(fixedJs + ` bookingV2BoatLockPickList('${D[3]}', '${fx.r1}');`);
await page.waitForTimeout(400);
await page.evaluate(() => bookingV2BoatLockSwapGo('lk-h2'));
await page.waitForTimeout(700);
const LswapQ = dialogs.slice(), LswapReq = await sent();
await reset(); promptAnswer = '1';
await page.evaluate(new Function(fixedJs));
await toVue();
await vueClick('#bkvue-host [data-lk="boats"] [data-lk-row="lk-h2"] [data-lk-act="swap"]');
await page.waitForTimeout(700);
Vs = await sent();
ok(LswapQ.length >= 1 && LswapQ.join('|') === dialogs.join('|'), 'swap · legacy\'s prompt and the fixed_boat question: ' + N(dialogs.join(' | ')).slice(0, 120) + (LswapQ.join('|') === dialogs.join('|') ? '' : '\n        legacy: ' + LswapQ.join('|') + '\n        vue:    ' + dialogs.join('|')));
sameReq('swap', LswapReq, Vs);
await reset(); promptAnswer = '';
await vueClick('#bkvue-host [data-lk="boats"] [data-lk-row="lk-h2"] [data-lk-act="swap"]');
await page.waitForTimeout(500);
ok(dialogs.length === 1 && /^prompt: Swap /.test(dialogs[0]) && !(await sent()).length, 'swap · an empty answer sends nothing');

/* ── [5] + sub-group ── */
console.log('[5] + sub-group');
await reset();
await legacyRun(`bookingV2SubOpen('lk-d3')`);
const LsubTxt = N(await legacyModal('แบ่งที่นั่งใต้'));
await page.evaluate(() => { Object.assign(_bkV2SubModal, { name: 'Group B', qty: '5', reason: 'sub-agent B' }); bookingV2SubCommit(); });
await page.waitForTimeout(500);
const LsubReq = await sent();
await reset();
await page.evaluate(() => { window.__reply = () => ({ id: 'lk-c2', adjusted_pax: 2, adjusted_parent: { pending_pax: 0 } }); });
await toVue();
await vueClick('#bkvue-host [data-lk="list"] [data-lk-row="lk-d3"] [data-lk-act="sub"]');
const VsubTxt = N(await vueModal('bkvue-lk-sub'));
ok(!!LsubTxt && LsubTxt.replace(/ หมดอายุ/, '') === VsubTxt, 'sub-group · the window says the same (legacy\'s หมดอายุ box left out)' + (LsubTxt.replace(/ หมดอายุ/, '') === VsubTxt ? ': ' + VsubTxt.slice(0, 90) : '\n        legacy: ' + LsubTxt + '\n        vue:    ' + VsubTxt));
await page.fill('.bkvue-lk-sub [data-lks="name"]', 'Group B'); await page.fill('.bkvue-lk-sub [data-lks="qty"]', '5'); await page.fill('.bkvue-lk-sub [data-lks="reason"]', 'sub-agent B');
await vueClick('.bkvue-lk-sub [data-lks="go"]');
await page.waitForTimeout(500);
Vs = await sent(); st = await state();
sameReq('sub-group (a day lock)', LsubReq, Vs);
ok(Vs[0]?.b.auto_adjust === true && Vs[0]?.h['If-Match'] === '"5"' && st.wrote.includes('seat_lock') && !(await vueModal('bkvue-lk-sub')), 'sub-group · auto_adjust and If-Match sent, the window closes, every screen reads again');
ok(dialogs.some((d) => /^alert: ที่นั่งในล็อกแม่ไม่พอ · เพิ่มที่นั่งให้ล็อกแม่อัตโนมัติ 2 ที่/.test(d)), 'sub-group · the parent grew: legacy\'s alert');
// a bulk lock: the travel day first
const bulkDay = await page.evaluate(() => Object.keys(laOps.locks.find('lg-b2').opsIds).sort()[1]);
await reset();
await legacyRun(`bookingV2SubOpen('lg-b2', '${bulkDay}')`);
await page.evaluate(() => { Object.assign(_bkV2SubModal, { name: 'MWF-1', qty: '2', reason: '' }); bookingV2SubCommit(); });
await page.waitForTimeout(500);
const LsubBReq = await sent();
await reset();
await toVue();
await vueClick('#bkvue-host [data-lk="list"] [data-lk-row="lg-b2"] [data-lk-act="sub"]');
await page.fill('.bkvue-lk-sub [data-lks="name"]', 'MWF-1'); await page.fill('.bkvue-lk-sub [data-lks="qty"]', '2');
await vueClick('.bkvue-lk-sub [data-lks="go"]');
ok(dialogs.join('|') === 'alert: เลือกวันเดินทางของกรุ๊ปย่อยก่อน' && !(await sent()).length, 'sub-group of a bulk lock · no day: legacy\'s alert, nothing sent');
const dayOpts = await page.evaluate(() => [...document.querySelectorAll('.bkvue-lk-sub [data-lks="date"] option')].map((o) => o.value).filter(Boolean));
ok(dayOpts.length === (await page.evaluate(() => Object.keys(laOps.locks.find('lg-b2').opsIds).length)), 'sub-group of a bulk lock · the days are the server\'s departures (' + dayOpts.length + ')');
await page.selectOption('.bkvue-lk-sub [data-lks="date"]', bulkDay);
await vueClick('.bkvue-lk-sub [data-lks="go"]');
await page.waitForTimeout(500);
sameReq('sub-group (a bulk lock\'s day)', LsubBReq, await sent());

/* ── [6] the sweep ── */
console.log('[6] the sweep list');
await reset();
await legacyRun(`bookingV2LockSweepOpen()`);
const LswTxt = N(await legacyModal('ที่นั่งที่กันไว้เปล่า'));
await page.evaluate(() => bookingV2LockSweepFixAll());
await page.waitForTimeout(500);
const LswQ = dialogs.slice(), LswReq = await sent();
await page.evaluate(() => bookingV2LockSweepClose());
await reset();
await page.evaluate(() => { window.__reply = (m, p) => (p === '/v1/seat-locks/sweep/fix' ? { seats: 5, locks: 2 } : {}); });
await toVue();
await vueClick('#bkvue-host [data-lk-act="sweep"]');
same('sweep · the window says the same', LswTxt, N(await vueModal('bkvue-lk-sweep')));
await vueClick('.bkvue-lk-sweep [data-lksw="fix"]');
await page.waitForTimeout(500);
Vs = await sent(); st = await state();
ok(LswQ.length >= 1 && LswQ[0] === dialogs[0], 'sweep fix · legacy\'s question: ' + N(dialogs[0]).slice(0, 80));
sameReq('sweep fix', LswReq, Vs);
ok(dialogs.includes('alert: คืนแล้ว 5 ที่ จาก 2 ล็อค') && st.wrote.includes('seat_lock'), 'sweep fix · legacy\'s answer alert, every screen reads again');
await page.evaluate(() => [...document.querySelectorAll('.bkvue-lk-sweep button')].pop().click());

/* ── [7] เหมาลำ ── */
console.log('[7] เหมาลำ (convert a hold into a charter booking)');
await reset();
await toVue();
await vueClick('#bkvue-host [data-lk="boats"] [data-lk-row="lk-h2"] [data-lk-act="convert"]');
await page.waitForFunction(() => !!document.querySelector('#bkvue-host .bkvue-form'), null, { timeout: 8000 });
await page.waitForTimeout(1200);
const store = () => page.evaluate(() => { const p = document.querySelector('#bkvue-host').__vue_app__.config.globalProperties.$pinia; const f = p._s.get('bookingForm'); return { hold: f.hold, agentId: f.draft?.agentId, trip: f.draft?.trips?.[0] && { routeId: f.draft.trips[0].routeId, date: f.draft.trips[0].date, mode: f.draft.trips[0].bookingMode, boat: f.draft.trips[0].charterBoatId } }; });
const S7 = await store();
ok(S7.hold?.id === 'lk-h2' && S7.agentId === fx.a1id && S7.trip?.routeId === fx.r1 && S7.trip?.date === D[3] && S7.trip?.mode === 'charter' && S7.trip?.boat === fx.boatH2,
  'เหมาลำ · the Vue form opens for the hold\'s agent, a charter of its boat on its route and day: ' + JSON.stringify(S7));
await page.evaluate(() => {
  const p = document.querySelector('#bkvue-host').__vue_app__.config.globalProperties.$pinia; const f = p._s.get('bookingForm'); const d = f.draft;
  d.leadPax = 'Hold Convert'; d.leadNationality = 'DE'; d.trips[0].pax.ad_fr = 30; d.guides.english = true; d.hotelName = 'Zqx Lodge'; d.rateTypeRef = d.rateTypeRef || 'rt-test';
  window.__reply = (m, pth) => (/\/convert$/.test(pth) ? { booking: { id: 'bk-conv', external_id: 'BK-CONV', version: 1, status: 'confirmed', trips: [] }, seat_lock: { id: 'lk-h2', status: 'converted' } } : {});
});
await page.waitForTimeout(400);
await vueClick('#bkvue-host .bkvue-draft');
await page.waitForTimeout(1200);
Vs = await sent(); st = await state();
const conv = Vs.find((r) => /\/convert$/.test(r.p));
const t0 = conv?.b?.trips?.[0] || {};
ok(!!conv && conv.m === 'POST' && conv.p === '/v1/seat-locks/lk-h2/convert' && conv.h['If-Match'] === '"3"', 'เหมาลำ · the save is POST /v1/seat-locks/lk-h2/convert with the hold\'s If-Match: ' + (conv ? conv.m + ' ' + conv.p + ' ' + conv.h['If-Match'] : Vs.map((r) => r.p).join(', ') + ' · ' + dialogs.join(' / ')));
ok(!!conv && conv.b.agentId === fx.a1id && t0.routeId === fx.r1 && t0.date === D[3] && t0.bookingMode === 'charter' && t0.charterBoatId === fx.boatH2,
  'เหมาลำ · the body is the booking form\'s (agent, a charter trip on the hold\'s boat / route / day): ' + JSON.stringify({ agentId: conv?.b?.agentId, trip: { routeId: t0.routeId, date: t0.date, bookingMode: t0.bookingMode, charterBoatId: t0.charterBoatId } }));
ok(!Vs.some((r) => r.p === '/v1/bookings' && r.m === 'POST'), 'เหมาลำ · no plain POST /v1/bookings (the hold and the booking are one step)');
ok(st.wrote.includes('booking') && st.wrote.includes('seat_lock'), 'เหมาลำ · every screen reads again (booking and seat_lock)');
ok(await page.evaluate(() => !document.querySelector('#bkvue-host .bkvue-form')), 'เหมาลำ · the form closes after the yes');

/* ── [8] ── */
console.log('[8] no button opens legacy');
await page.evaluate(() => { const p = document.querySelector('#bkvue-host').__vue_app__.config.globalProperties.$pinia; const u = p._s.get('bookingUi'); u.detailId = null; u.tab = 'locks'; });
await page.waitForTimeout(400);
await vueReady();
const leg = await page.evaluate(() => ({ legacy: document.querySelectorAll('#bkvue-host .bkv2-locks [data-lk-legacy]').length,
  arrows: [...document.querySelectorAll('#bkvue-host .bkv2-locks button')].filter((b) => /↗/.test(b.textContent)).length }));
ok(leg.legacy === 0 && leg.arrows === 0, 'no Seat Locks button jumps to legacy (↗)');
const real = errors.filter((e) => /^pageerror:|\[laVue\]/.test(e));
ok(real.length === 0, 'no page or Vue errors' + (real.length ? ': ' + real.slice(0, 3).join(' / ') : ''));
await close();
console.log(fails ? '\n✖ ' + fails + ' failed' : '\n✓ ผ่านทุกข้อ');
process.exit(fails ? 1 : 0);
