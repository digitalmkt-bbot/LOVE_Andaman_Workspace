// t_vue4c · Booking › Seat Locks writes in Vue (§vue4c) against legacy's own, on the SAME fake server
//   npm run build:vue && node test/ui/t_vue4c.mjs
// The fixture is t_vue4b's (a daily lock, a pending lock, an office lock with a sub-group, two bulk locks, two whole-boat holds, …).
// laOps.call / post / patch are replaced by a recorder that answers what the step wants (yes, a 409 with a code, a 403).
// For each action made real in Vue (release a round, release the overdue locks of a day, confirm pending seats, + seats with the
// 409 seats_short question and its resend and a sub-group's auto_adjust alert, คืน = release seats, release a whole-boat hold)
// legacy's action runs first (its ops adapter, ops/30-ops-locks.js) and then Vue's: the same question (window.confirm text or the
// dialog's text), the same method / path / If-Match / body; after a yes every screen reads again (wrote seat_lock, Vue and legacy
// GET /v1/seat-locks); a refusal is the red toast and changes nothing. The remaining write buttons still open legacy (↗).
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
  const row = (o) => Object.assign({ version: 1, route_id: r0.id, service_date: day(1), pax: 10, pending_pax: 0, released_pax: 0, holder_type: 'agent', agent_id: a1.id,
    status: 'active', state: 'active', expiry: null, reason: null, group_id: null, parent_id: null, sub_name: null, boat_id: null, boat_deal: null,
    created_at: '2026-11-01T00:00:00Z', drawn_pax: 0, used_pax: 0, remaining_pax: 10, held_pax: 10, allocated_pax: 0, sub_group_room: 10,
    holding: true, release_at: null, overdue: false, log: [] }, o);
  const seat = [
    row({ id: 'lk-d1', drawn_pax: 3, used_pax: 3, remaining_pax: 7, held_pax: 7, sub_group_room: 7, reason: 'Daily allotment', expiry: day(1) }),
    row({ id: 'lk-d2', agent_id: a2.id, route_id: r1.id, pax: 8, pending_pax: 3, drawn_pax: 1, used_pax: 1, held_pax: 4, remaining_pax: 4, sub_group_room: 7, reason: 'Waiting for room' }),
    row({ id: 'lk-d3', holder_type: 'office', agent_id: null, service_date: day(2), pax: 5, drawn_pax: 1, used_pax: 0, held_pax: 4, remaining_pax: 3, allocated_pax: 2, sub_group_room: 3, reason: 'Office block' }),
    row({ id: 'lk-c1', holder_type: 'office', agent_id: null, parent_id: 'lk-d3', service_date: day(2), pax: 2, sub_name: 'Group A', drawn_pax: 1, used_pax: 1, held_pax: 0, remaining_pax: 1, allocated_pax: 0, sub_group_room: 0, created_at: '2026-11-02T00:00:00Z' }),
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
    row({ id: 'lk-h2', agent_id: a1.id, route_id: r1.id, service_date: day(3), boat_id: (boats[1] || boats[0]).id, boat_deal: 'fixed', pax: 38, boat_capacity: 38, expiry: day(3), held_pax: null, remaining_pax: 0, sub_group_room: 0 }),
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
  const names = { agents: (SB_AGENTS || []).map((a) => ({ id: a.id, name: a.name, code: a.code, color: a.color || null })),
    routes: (ROUTES || []).map((r) => ({ id: r.id, name: r.name, color: r.color || null, kind: isLand(r) ? 'land' : 'marine' })), boats: boats.map((b) => ({ id: b.id, name: b.name })) };
  window.__asked = [];
  const answer = (p, q) => {
    q = q || {};
    if (p === '/v1/seat-locks') { window.__asked.push(p + (q.include ? '?include=' + q.include : '')); return { seat_locks: JSON.parse(JSON.stringify(window.__locks)), summary: {} }; }
    if (p === '/v1/seat-lock-groups') { window.__asked.push(p); return { seat_lock_groups: JSON.parse(JSON.stringify(window.__groups)) }; }
    if (p === '/v1/seat-locks/sweep') return { rows: [], over: [], locks: 9, n_bad: 1, n_over: 0, seats: 3, seats_moved: 0, seats_dead: 3, seats_over: 0 };
    if (p === '/v1/availability') {
      if (q.route_id && (q.date || q.service_date)) return av(q.route_id, q.date || q.service_date);
      const out = [], from = new Date(q.from + 'T00:00:00'), to = new Date((q.to || q.from) + 'T00:00:00');
      for (const d = new Date(from); d <= to; d.setDate(d.getDate() + 1)) (ROUTES || []).forEach((r) => out.push(av(r.id, ymd(d))));
      window.__asked.push('/v1/availability ' + q.from + '..' + q.to);
      return { days: out };
    }
    if (p === '/v1/agents') return { agents: names.agents };
    if (p === '/v1/routes') return { routes: names.routes };
    if (p === '/v1/boats') return { boats: names.boats };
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
  return { land: landR.name, r0: r0.name, r1: r1.name, a1: a1.name, a2: a2.name, boat: boats[0].name };
});

/* ── the write side of the fake server: every lock write is recorded; __reply decides the answer ── */
await page.evaluate(() => {
  const O = window.laOps;
  window.__sent = []; window.__fails = []; window.__wrote = []; window.__reply = null;
  const answer = (m, p, b, h) => {
    window.__sent.push({ m, p, b: JSON.parse(JSON.stringify(b ?? null)), h: Object.assign({}, h || {}) });
    const r = window.__reply ? window.__reply(m, p, b) : {};
    return r instanceof Error ? Promise.reject(r) : Promise.resolve(r);
  };
  O.call = (m, p, b, h) => answer(m, p, b, h);
  O.post = (p, b) => answer('POST', p, b, {});
  O.patch = (p, b) => answer('PATCH', p, b, {});
  O.fail = (title, e) => { window.__fails.push(title + ' · ' + (e && e.message)); };
  const w = O.wrote; O.wrote = (k) => { window.__wrote.push(k); return w(k); };
  window.__err = (status, code, message, body) => Object.assign(new Error(message), { status, code, body: body || { message, code } });
});
const dialogs = [];
let accept = true;
page.on('dialog', (d) => { dialogs.push(d.type() + ': ' + d.message()); void (accept || d.type() === 'alert' ? d.accept() : d.dismiss()); });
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
const vueDay = async (nav) => { await vueReady(); await vueClick('#bkvue-host [data-lk-nav="' + nav + '"]'); };
const legacyRun = async (js) => { await goView(page, 'booking', 300); await page.evaluate(js); await page.waitForTimeout(400); };
/** the text of a legacy overlay (rendered by bookingV2Render) that says `word`, Vue's left out */
const legacyModal = (word) => page.evaluate((w) => {
  const d = [...document.querySelectorAll('div[style*="position:fixed"]')].filter((x) => !x.closest('[class^="bkvue-lk"]') && (x.innerText || '').includes(w)).pop();
  return d ? d.innerText : '';
}, word);
const vueModal = (cls) => page.evaluate((c) => document.querySelector('.' + c)?.innerText || '', cls);
const today = await page.evaluate(() => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); });
const tomorrow = await page.evaluate(() => { const d = new Date(); d.setDate(d.getDate() + 1); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); });

console.log('[0] legacy and Vue on the fake server');
await page.evaluate(() => window.laOps.locks.load());
await goView(page, 'booking', 600);
await page.evaluate(() => { _bkV2.tab = 'locks'; _bkV2LockUI.dayOff = 0; bookingV2Render(); });
await page.waitForTimeout(700);
await goView(page, 'booking-vue', 500);
await vueReady();
ok(await page.evaluate(() => !!document.querySelector('#bkvue-host [data-lk-act]')), 'Vue draws real write buttons (data-lk-act)');

/** one action: legacy's question + request, then Vue's, compared; then Vue reads again after the yes */
async function same(name, legacyJs, vueSel, nav) {
  await reset();
  await legacyRun(legacyJs);
  const Ld = dialogs.slice(), Ls = await sent();
  await reset();
  await goView(page, 'booking-vue', 400);
  if (nav) await vueDay(nav); else await vueReady();
  await vueClick(vueSel);
  await page.waitForTimeout(700);
  const Vd = dialogs.slice(), Vs = await sent(), st = await state();
  ok(Ld.length > 0 || name.startsWith('confirm'), name + ' · legacy asked/sent: ' + (Ld.join(' / ').replace(/\n/g, '⏎') || '(no question)'));
  ok(Ld.join('|') === Vd.join('|'), name + ' · the same question' + (Ld.join('|') === Vd.join('|') ? '' : '\n        legacy: ' + Ld.join('|') + '\n        vue:    ' + Vd.join('|')));
  ok(Ls.length > 0 && reqStr(Ls) === reqStr(Vs), name + ' · the same request: ' + reqStr(Vs) + (reqStr(Ls) === reqStr(Vs) ? '' : '\n        legacy: ' + reqStr(Ls)));
  ok(st.wrote.includes('seat_lock') && st.asked.includes('/v1/seat-locks'), name + ' · after the yes every screen reads again (wrote seat_lock, Vue GET /v1/seat-locks)');
  ok(st.asked.includes('/v1/seat-locks?include=log'), name + ' · legacy\'s Seat Locks list reads again too (ops/30 on seat_lock)');
  ok(!st.fails.length, name + ' · no refusal toast');
  return { Vs };
}

console.log('[1] release a round (day box, today: the overdue bulk round)');
await same('release round', `bookingV2LockReleaseRoundGo('lg-b1', '${today}')`, '#bkvue-host [data-lk="day"] [data-lk-row="lg-b1"] [data-lk-act="round"]', 'today');
await reset(); accept = false;
await vueDay('today'); await vueClick('#bkvue-host [data-lk="day"] [data-lk-row="lg-b1"] [data-lk-act="round"]');
ok(dialogs.length === 1 && !(await sent()).length, 'release round · Cancel on the question sends nothing');
await reset();
await page.evaluate(() => { window.__reply = () => window.__err(409, 'stale_version', 'Seat lock lg-b1_x was changed by someone else'); });
const before = await page.evaluate(() => document.querySelector('#bkvue-host [data-lk="day"]').innerText);
await vueClick('#bkvue-host [data-lk="day"] [data-lk-row="lg-b1"] [data-lk-act="round"]');
await page.waitForTimeout(600);
let st = await state();
ok(st.fails.length === 1 && /Round not released/.test(st.fails[0]) && !st.wrote.length, 'release round · a refusal is the red toast, nothing read again: ' + st.fails.join(' / '));
ok(before === await page.evaluate(() => document.querySelector('#bkvue-host [data-lk="day"]').innerText), 'release round · a refusal changes nothing on screen');

console.log('[2] release every overdue lock of the day');
await same('release overdue', `bookingV2LockReleaseOverdueGo('${today}')`, '#bkvue-host [data-lk-act="overdue"]', 'today');

console.log('[3] confirm pending seats');
await same('confirm pending (day box)', `bookingV2LockPendConfirmGo('lk-d2', '${tomorrow}')`, '#bkvue-host [data-lk="day"] [data-lk-row="lk-d2"] [data-lk-act="pend"]', 'tomorrow');
await same('confirm pending (list)', `bookingV2LockPendConfirmGo('lk-d2', '${tomorrow}')`, '#bkvue-host [data-lk="list"] [data-lk-row="lk-d2"] [data-lk-act="pend"]');
await reset();
await page.evaluate(() => { window.__reply = () => window.__err(409, 'no_free_seats', 'No free seats on this trip yet - the lock stays pending'); });
await vueClick('#bkvue-host [data-lk="list"] [data-lk-row="lk-d2"] [data-lk-act="pend"]');
await page.waitForTimeout(500);
st = await state();
ok(dialogs.join('|') === 'alert: No free seats on this trip yet - the lock stays pending' && !st.fails.length && !st.wrote.length, 'confirm pending · no_free_seats: legacy\'s alert, no toast, nothing read again: ' + dialogs.join('|'));

console.log('[4] + seats');
await reset();
await legacyRun(`bookingV2LockAddOpen('lk-d1')`);
const LaddTxt = N(await legacyModal('เพิ่มที่นั่งในล็อกนี้'));
await page.evaluate(() => { _bkV2AddModal.add = '3'; _bkV2AddModal.note = 'agent asked'; bookingV2LockAddSubmit(); });
await page.waitForTimeout(500);
const LaddReq = await sent();
await reset();
await goView(page, 'booking-vue', 400); await vueReady();
await vueClick('#bkvue-host [data-lk="list"] [data-lk-row="lk-d1"] [data-lk-act="add"]');
const VaddTxt = N(await vueModal('bkvue-lk-add'));
ok(!!LaddTxt && LaddTxt === VaddTxt, '+ seats · the dialog says the same' + (LaddTxt === VaddTxt ? ': ' + VaddTxt.slice(0, 90) + '…' : '\n        legacy: ' + LaddTxt + '\n        vue:    ' + VaddTxt));
await page.fill('.bkvue-lk-add [data-lk-add="add"]', '3');
await page.fill('.bkvue-lk-add [data-lk-add="note"]', 'agent asked');
ok(/รวมเป็น\s*13 ที่/.test(await vueModal('bkvue-lk-add')), '+ seats · the total follows the number (13)');
await vueClick('.bkvue-lk-add [data-lk-add="go"]');
await page.waitForTimeout(600);
let Vs = await sent(); st = await state();
ok(reqStr(LaddReq) === reqStr(Vs), '+ seats · the same request: ' + reqStr(Vs) + (reqStr(LaddReq) === reqStr(Vs) ? '' : '\n        legacy: ' + reqStr(LaddReq)));
ok(!(await vueModal('bkvue-lk-add')) && st.wrote.includes('seat_lock') && st.asked.includes('/v1/seat-locks'), '+ seats · after the yes the dialog closes and the tab reads again');

// 409 seats_short → legacy's pending question, split resends with pending
const short = `window.__reply = (m, p, b) => b && b.pending ? {} : window.__err(409, 'seats_short', 'Not enough free seats', { code: 'seats_short', short: [{ service_date: '${tomorrow}', free: 2, want: 5, short: 3 }] });`;
await reset();
await legacyRun(short + ` bookingV2LockAddOpen('lk-d1'); _bkV2AddModal.add = '5'; bookingV2LockAddSubmit();`);
await page.waitForTimeout(400);
const LpendTxt = N(await page.evaluate(() => [...document.querySelectorAll('.lkpend-ask')].filter((x) => !x.closest('[class^="bkvue"]')).pop()?.innerText || ''));
await page.evaluate(() => { const b = [...document.querySelectorAll('.lkpend-ask [data-lkpend="split"]')].pop(); b.click(); });
await page.waitForTimeout(500);
const LpendReq = await sent();
await page.evaluate(() => { try { bookingV2LockAddClose(); } catch (_) { /* closed */ } });
await reset();
await page.evaluate(new Function(short));
await goView(page, 'booking-vue', 400); await vueReady();
await vueClick('#bkvue-host [data-lk="list"] [data-lk-row="lk-d1"] [data-lk-act="add"]');
await page.fill('.bkvue-lk-add [data-lk-add="add"]', '5');
await vueClick('.bkvue-lk-add [data-lk-add="go"]');
await page.waitForTimeout(400);
const VpendTxt = N(await page.evaluate(() => [...document.querySelectorAll('body > .lkpend-ask')].pop()?.innerText || ''));
st = await state();
ok(!!LpendTxt && LpendTxt === VpendTxt, '+ seats · 409 seats_short asks legacy\'s question' + (LpendTxt === VpendTxt ? ': ' + VpendTxt.slice(0, 80) + '…' : '\n        legacy: ' + LpendTxt + '\n        vue:    ' + VpendTxt));
ok(!st.fails.length && !st.wrote.length && !!(await vueModal('bkvue-lk-add')), '+ seats · while it asks: no toast, nothing read again, the dialog still open');
await vueClick('body > .lkpend-ask [data-lkpend="split"]');
await page.waitForTimeout(600);
Vs = await sent(); st = await state();
ok(reqStr(LpendReq) === reqStr(Vs) && Vs.length === 2 && Vs[1].b.pending === 'split', '+ seats · split resends with pending: "split": ' + reqStr(Vs) + (reqStr(LpendReq) === reqStr(Vs) ? '' : '\n        legacy: ' + reqStr(LpendReq)));
ok(!(await vueModal('bkvue-lk-add')) && st.wrote.includes('seat_lock'), '+ seats · after the yes the dialog closes and every screen reads again');
// ยกเลิก on the question sends nothing more
await reset();
await page.evaluate(new Function(short));
await vueClick('#bkvue-host [data-lk="list"] [data-lk-row="lk-d1"] [data-lk-act="add"]');
await vueClick('.bkvue-lk-add [data-lk-add="go"]');
await vueClick('body > .lkpend-ask [data-lkpend="cancel"]');
ok((await sent()).length === 1 && !(await page.evaluate(() => document.querySelector('body > .lkpend-ask'))) && !!(await vueModal('bkvue-lk-add')), '+ seats · ยกเลิก · ไม่ล็อก sends nothing more, the + seats dialog stays');
await page.evaluate(() => document.querySelector('.bkvue-lk-add button').click());
// a sub-group: auto_adjust, the parent grew → legacy's alert
await reset();
await page.evaluate(() => { window.__reply = () => ({ id: 'lk-c1', adjusted_pax: 2, adjusted_parent: { pending_pax: 1 } }); });
await vueClick('#bkvue-host [data-lk="list"] [data-lk-row="lk-d3"] button');
await vueClick('#bkvue-host [data-lk-kid="lk-c1"] [data-lk-act="add"]');
await page.fill('.bkvue-lk-add [data-lk-add="add"]', '4');
await vueClick('.bkvue-lk-add [data-lk-add="go"]');
await page.waitForTimeout(500);
Vs = await sent();
ok(Vs.length === 1 && Vs[0].p === '/v1/seat-locks/lk-c1/add' && Vs[0].b.auto_adjust === true && Vs[0].b.pax === 4, '+ seats · a sub-group sends auto_adjust: ' + reqStr(Vs));
ok(dialogs.some((d) => /^alert: ที่นั่งในล็อกแม่ไม่พอ · เพิ่มที่นั่งให้ล็อกแม่อัตโนมัติ 2 ที่/.test(d) && /Pending\) 1 ที่/.test(d)), '+ seats · the parent grew: legacy\'s alert');
// a refusal: toast, dialog open, nothing read again
await reset();
await page.evaluate(() => { window.__reply = () => window.__err(403, 'forbidden', 'Not allowed'); });
await vueClick('#bkvue-host [data-lk="list"] [data-lk-row="lk-d1"] [data-lk-act="add"]');
await vueClick('.bkvue-lk-add [data-lk-add="go"]');
await page.waitForTimeout(400);
st = await state();
ok(st.fails.length === 1 && /Seats not added/.test(st.fails[0]) && !st.wrote.length && !!(await vueModal('bkvue-lk-add')), '+ seats · a refusal: the red toast, the dialog stays, nothing read again');
await page.evaluate(() => document.querySelector('.bkvue-lk-add button').click());

console.log('[5] release seats (คืน)');
for (const id of ['lk-d1', 'lg-b1']) {
  await reset();
  await legacyRun(`bookingV2LockReleaseConfirm('${id}')`);
  const Lt = N(await legacyModal('Return held seats to pool'));
  await page.evaluate(() => bookingV2ReleaseModalCommit());
  await page.waitForTimeout(500);
  const Lr = await sent();
  await reset();
  await goView(page, 'booking-vue', 400); await vueReady();
  await vueClick('#bkvue-host [data-lk="list"] [data-lk-row="' + id + '"] [data-lk-act="release"]');
  const Vt = N(await vueModal('bkvue-lk-release'));
  ok(!!Lt && Lt === Vt, 'คืน ' + id + ' · the dialog says the same' + (Lt === Vt ? ': ' + Vt : '\n        legacy: ' + Lt + '\n        vue:    ' + Vt));
  await vueClick('.bkvue-lk-release [data-lk-rel="go"]');
  await page.waitForTimeout(600);
  const Vr = await sent(); st = await state();
  ok(reqStr(Lr) === reqStr(Vr) && Vr.length === 1, 'คืน ' + id + ' · the same request: ' + reqStr(Vr) + (reqStr(Lr) === reqStr(Vr) ? '' : '\n        legacy: ' + reqStr(Lr)));
  ok(!(await vueModal('bkvue-lk-release')) && st.wrote.includes('seat_lock'), 'คืน ' + id + ' · after the yes the dialog closes and every screen reads again');
}
await reset();
await page.evaluate(() => { window.__reply = () => window.__err(409, 'below_floor', 'Only 2 seats of this lock can be released'); });
await vueClick('#bkvue-host [data-lk="list"] [data-lk-row="lk-d1"] [data-lk-act="release"]');
await page.evaluate(() => { const i = document.querySelector('.bkvue-lk-release [data-lk-rel="n"]'); i.value = '3'; i.dispatchEvent(new Event('change')); });
await page.waitForTimeout(150);
await vueClick('.bkvue-lk-release [data-lk-rel="go"]');
await page.waitForTimeout(400);
Vs = await sent(); st = await state();
ok(Vs.length === 1 && Vs[0].b.pax === 3 && st.fails.length === 1 && /Only 2 seats/.test(st.fails[0]) && !st.wrote.length && !!(await vueModal('bkvue-lk-release')),
  'คืน · a 409 below_floor: the server\'s message as the red toast, the dialog stays, nothing read again');
await page.evaluate(() => [...document.querySelectorAll('.bkvue-lk-release button')].find((b) => b.textContent.trim() === 'Cancel').click());

console.log('[6] release a whole-boat hold');
await same('release hold (hold box)', `bookingV2BoatLockReleaseGo('lk-h2')`, '#bkvue-host [data-lk="boats"] [data-lk-row="lk-h2"] [data-lk-act="boat"]');

console.log('[7] the rest still opens legacy');
await page.evaluate(() => { window.__opened = []; window.laOpenBooking = (o) => { window.__opened.push(o); return true; }; });
await vueReady();
const leg = await page.evaluate(() => {
  const bs = [...document.querySelectorAll('#bkvue-host .bkv2-locks [data-lk-legacy]')];
  const labels = bs.map((b) => b.textContent.trim());
  bs.forEach((b) => b.click());
  const acts = [...document.querySelectorAll('#bkvue-host .bkv2-locks [data-lk-act]')].map((b) => b.textContent.trim());
  return { labels, acts, opened: window.__opened };
});
ok(leg.labels.length > 0 && leg.opened.length === leg.labels.length && leg.opened.every((o) => o.tab === 'locks') && leg.labels.every((l) => /↗$/.test(l)),
  leg.labels.length + ' buttons still open legacy (↗): ' + [...new Set(leg.labels.map((l) => l.replace(/\d+/g, 'N')))].join(' | '));
ok(leg.labels.every((l) => /^(\+ ล็อกเรือทั้งลำ|\+ ล็อกที่นั่ง|ดูรายการ|เหมาลำ|แก้ไข|เปลี่ยนลำ|\+ ย่อย|ประวัติ) ↗$/.test(l)), 'only new lock, new hold, the sweep list, convert, edit, swap, + sub-group and history jump to legacy');
ok(leg.acts.length > 0 && leg.acts.every((l) => !/↗/.test(l)), leg.acts.length + ' buttons act here, none marked ↗: ' + [...new Set(leg.acts.map((l) => l.replace(/\d+/g, 'N')))].join(' | '));

const real = errors.filter((e) => /^pageerror:|\[laVue\]/.test(e));
ok(real.length === 0, 'no page or Vue errors' + (real.length ? ': ' + real.slice(0, 3).join(' / ') : ''));
await close();
console.log(fails ? '\n✖ ' + fails + ' failed' : '\n✓ ผ่านทุกข้อ');
process.exit(fails ? 1 : 0);
