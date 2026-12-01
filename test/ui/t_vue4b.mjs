// t_vue4b · Booking › Seat Locks in Vue (§vue4b, read only) against legacy's Seat Locks tab, on the SAME server answers
//   npm run build:vue && node test/ui/t_vue4b.mjs
// Legacy on operation-backend reads GET /v1/seat-locks (include=log) + /v1/seat-lock-groups + /v1/seat-locks/sweep into
// SB_SEAT_LOCKS (ops/30-ops-locks.js) and answers its lock helpers from the server's numbers (ops/30, ops/81); a pending lock's
// confirm button asks GET /v1/availability. Vue asks the same. One fake answer, built around today: a daily lock, a daily lock
// with pending seats, an office lock with a sub-group, a bulk lock (an overdue round today, a released round, a pending round),
// a bulk lock on Mon/Wed/Fri, two whole-boat holds (one overdue), a released lock, and a land-route lock (not on this page).
// Compared, text for text: the cards (and the 14-day spark), the day box on 4 days via the day nav, the whole-boat box, the
// filter bar, the list (grouped by holder, by route, all statuses, a sub-group opened). Then every write button Vue does not make
// itself (§vue4c: those are t_vue4c's) opens legacy's Seat Locks tab (laOpenBooking({tab:'locks'})). Since §vue4d (t_vue4d) every write button acts in Vue.
import fs from 'node:fs';
import path from 'node:path';
import { open, goView, ROOT } from './_harness.mjs';

if (!fs.existsSync(path.join(ROOT, 'js/vue/booking-vue.js'))) { console.log('✖ js/vue/booking-vue.js missing · run npm run build:vue first'); process.exit(1); }

const { page, errors, close } = await open({ width: 1600, height: 1400 });
let fails = 0;
const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✖ ') + m); if (!c) fails++; };
page.on('dialog', (d) => void d.dismiss());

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

/* the tab's sections, by what they say, in either host; each table row as its own text */
const sections = (host) => page.evaluate((h) => {
  const root = document.querySelector(h + ' .bkv2-locks'); if (!root) return null;
  const N = (s) => (s || '').replace(/ ↗/g, '').replace(/\s+/g, '');
  const kids = [...root.children];
  const find = (re) => kids.find((k) => re.test(k.innerText || ''));
  const rows = (el) => (el ? [...el.querySelectorAll('tbody tr')].map((tr) => N(tr.innerText)) : []);
  const cards = kids.find((k) => /grid-template-columns/.test(k.getAttribute('style') || ''));
  const dayEl = find(/ล็อกของวัน/), boatEl = find(/แบบการตกลง/), barEl = find(/จัดกลุ่ม/), list = kids[kids.length - 1];
  return {
    head: N(kids[0].innerText).replace(/loading…/, ''),
    sweep: N((find(/มีที่นั่งกันไว้เปล่า/) || {}).innerText),
    cards: N(cards && cards.innerText), spark: cards ? [...cards.querySelectorAll('i')].map((i) => i.style.height) : [],
    dayHead: dayEl ? N(dayEl.firstElementChild.innerText) : '', dayRows: rows(dayEl),
    boatBox: boatEl ? N(boatEl.firstElementChild.innerText) + '|' + N((boatEl.children[1] || {}).innerText) : '', boatRows: rows(boatEl),
    bar: barEl ? N(barEl.innerText) : '', listRows: rows(list), all: N(root.innerText),
  };
}, host);
const cmp = (name, L, V) => {
  if (Array.isArray(L)) {
    const bad = L.map((x, i) => [x, V[i]]).filter(([a, b]) => a !== b);
    ok(L.length === V.length && !bad.length, name + ' · ' + L.length + ' / ' + V.length + ' rows match' + bad.slice(0, 4).map(([a, b]) => '\n        legacy: ' + a + '\n        vue:    ' + b).join('') + (L.length !== V.length ? '\n        legacy: ' + L.join(' ‖ ') + '\n        vue:    ' + V.join(' ‖ ') : ''));
  } else ok(L === V, name + ' match' + (L === V ? '' : '\n        legacy: ' + L + '\n        vue:    ' + V));
};
const vueReady = () => page.evaluate(() => { if (!document.querySelector('#bkvue-host .bkv2-locks')) [...document.querySelectorAll('#bkvue-host .bkv2-utab')].find((b) => /^Seat Locks$/.test(b.textContent.trim())).click(); }).then(() => page.waitForFunction(() => !!document.querySelector('#bkvue-host [data-lk-nav]'), null, { timeout: 8000 })).then(() => page.waitForTimeout(300));
const vueClick = async (sel) => { await page.evaluate((s) => { const b = document.querySelector('#bkvue-host ' + s); if (!b) throw new Error('no ' + s); b.click(); }, sel); await page.waitForTimeout(250); return sections('#bkvue-host'); };

console.log('[1] legacy Seat Locks on the fake server');
await page.evaluate(() => window.laOps.locks.load());
await goView(page, 'booking', 600);
await page.evaluate(() => { _bkV2.tab = 'locks'; _bkV2LockUI.dayOff = 1; bookingV2Render(); });
await page.waitForTimeout(900);
await page.evaluate(() => bookingV2Render());
await page.waitForTimeout(500);
const L1 = await sections('#bkv2-host');
ok(L1 && /SeatLocks/.test(L1.head) && L1.listRows.length > 3, 'legacy drew the tab from the fake locks: ' + (L1 ? L1.listRows.length + ' list rows' : 'nothing'));
ok(L1 && L1.all.indexOf('LAND-LOCK-TEST') < 0, 'legacy leaves the land-route lock off the marine page');

console.log('[2] Vue Seat Locks on the same answers');
await goView(page, 'booking-vue', 500);
await page.evaluate(() => [...document.querySelectorAll('#bkvue-host .bkv2-utab')].find((b) => /^Seat Locks$/.test(b.textContent.trim())).click());
await page.waitForFunction(() => /ล็อกของวัน/.test(document.querySelector('#bkvue-host .bkv2-locks')?.innerText || ''), null, { timeout: 8000 }).catch(() => {});
await page.waitForTimeout(700);
const V1 = await sections('#bkvue-host');
ok(!!V1, 'Vue drew the tab');
const asked = await page.evaluate(() => window.__asked);
ok(asked.includes('/v1/seat-locks') && asked.includes('/v1/seat-locks?include=log'), 'legacy and Vue both read GET /v1/seat-locks (Vue without the log)');
ok(V1.all.indexOf('LAND-LOCK-TEST') < 0 && V1.all.indexOf(fx.land.replace(/\s+/g, '')) < 0, 'Vue leaves the land-route lock (and the land route) off the marine page');
cmp('header', L1.head, V1.head);
cmp('sweep bar', L1.sweep, V1.sweep);
cmp('cards', L1.cards, V1.cards);
ok(L1.spark.join(',') === V1.spark.join(',') && L1.spark.length === 14, 'the 14-day spark has the same bars: ' + V1.spark.join(','));
ok(/เลยกำหนดปล่อย/.test(V1.cards) && /เรือกันไว้ทั้งลำ/.test(V1.cards), 'the overdue card and the whole-boat card show');
cmp('day box (tomorrow) header', L1.dayHead, V1.dayHead);
cmp('day box (tomorrow) rows', L1.dayRows, V1.dayRows);
ok(V1.dayRows.some((r) => /Pending3/.test(r) && /ยืนยัน2ที่/.test(r)), 'the pending lock shows Pending 3 and confirm 2 (the free seats GET /v1/availability gave)');
cmp('whole-boat box', L1.boatBox, V1.boatBox);
cmp('whole-boat rows', L1.boatRows, V1.boatRows);
cmp('filter bar', L1.bar, V1.bar);
cmp('list rows (by holder)', L1.listRows, V1.listRows);

console.log('[3] the day nav: today, +2 (released round), +4 (pending bulk round)');
for (const [off, clicks] of [[0, ['[data-lk-nav="today"]']], [2, ['[data-lk-nav="tomorrow"]', '[data-lk-nav="next"]']], [4, ['[data-lk-nav="tomorrow"]', '[data-lk-nav="next"]', '[data-lk-nav="next"]', '[data-lk-nav="next"]']], [-1, ['[data-lk-nav="today"]', '[data-lk-nav="prev"]']]]) {
  await goView(page, 'booking', 400);
  await page.evaluate((o) => { _bkV2LockUI.dayOff = o; bookingV2Render(); }, off);
  await page.waitForTimeout(350);
  const Lx = await sections('#bkv2-host');
  await goView(page, 'booking-vue', 400);
  await vueReady();
  let V = null; for (const c of clicks) V = await vueClick(c);
  cmp('day ' + (off >= 0 ? '+' : '') + off + ' header', Lx.dayHead, V.dayHead);
  cmp('day ' + (off >= 0 ? '+' : '') + off + ' rows', Lx.dayRows, V.dayRows);
  if (off === 0) ok(/ปล่อยที่เลยกำหนด/.test(V.dayHead) && V.dayRows.some((r) => /เลยกำหนด·ยังกันอยู่/.test(r)), 'today: the overdue round and the release-overdue button');
  if (off === 2) ok(V.dayRows.some((r) => /ปล่อยแล้ว/.test(r)), '+2: the released round says ปล่อยแล้ว');
}

console.log('[4] the list grouped by route, every status, a sub-group opened');
await goView(page, 'booking', 400);
await page.evaluate(() => { _bkV2LockUI.grp = 'route'; _bkV2LockUI.st = 'all'; _bkV2LockUI.open = { 'lk-d3': true }; bookingV2Render(); });
await page.waitForTimeout(400);
const L4 = await sections('#bkv2-host');
await goView(page, 'booking-vue', 400);
  await vueReady();
await vueClick('[data-lk-seg="grp:route"]');
await vueClick('[data-lk-seg="st:all"]');
const V4 = await page.evaluate(() => { const tr = document.querySelector('#bkvue-host [data-lk-row="lk-d3"] button'); tr.click(); }).then(() => page.waitForTimeout(250)).then(() => sections('#bkvue-host'));
cmp('filter bar (route · all)', L4.bar, V4.bar);
cmp('list rows (by route, all, sub-group open)', L4.listRows, V4.listRows);
ok(V4.listRows.some((r) => /GroupA/.test(r)) && V4.listRows.some((r) => /Givenback/.test(r)), 'the sub-group row and the released lock show');

console.log('[5] every write button acts in Vue (§vue4c/§vue4d), none opens legacy any more');
await page.evaluate(() => { window.__opened = []; window.laOpenBooking = (o) => { window.__opened.push(o); return true; }; });
const W = await page.evaluate(() => ({
  legacy: [...document.querySelectorAll('#bkvue-host .bkv2-locks [data-lk-legacy]')].map((b) => b.textContent.trim()),
  acts: [...document.querySelectorAll('#bkvue-host .bkv2-locks [data-lk-act]')].map((b) => b.getAttribute('data-lk-act') + ':' + b.textContent.trim()),
  arrows: [...document.querySelectorAll('#bkvue-host .bkv2-locks button')].map((b) => b.textContent.trim()).filter((t) => /↗/.test(t)),
}));
const kinds = [...new Set(W.acts.map((x) => x.split(':')[0]))].sort();
ok(W.legacy.length === 0 && W.arrows.length === 0, 'no button jumps to legacy (no data-lk-legacy, no ↗)' + (W.legacy.length + W.arrows.length ? ': ' + W.legacy.concat(W.arrows).join(', ') : ''));
ok(W.acts.length >= 10 && ['add', 'boat', 'convert', 'edit', 'edit-hold', 'hist', 'new-hold', 'new-lock', 'release', 'sub', 'swap', 'sweep'].every((k) => kinds.includes(k)),
  W.acts.length + ' write buttons act here: ' + kinds.join(' '));
const unmarked = await page.evaluate(() => [...document.querySelectorAll('#bkvue-host .bkv2-locks button:not([data-lk-legacy]):not([data-lk-act])')].map((b) => b.textContent.trim()).filter((t) => !/^(‹|›|วันนี้|พรุ่งนี้|ใช้งานอยู่|ทั้งหมด|เอเจ้น|เส้นทาง|ไม่จัด|▸|▾|Retry)$/.test(t)));
ok(unmarked.length === 0, 'no other button (the day nav, the segments, the sub-group toggle, and the writes made in Vue: data-lk-act)' + (unmarked.length ? ': ' + unmarked.join(', ') : ''));

const real = errors.filter((e) => /^pageerror:|\[laVue\]/.test(e));
ok(real.length === 0, 'no page or Vue errors' + (real.length ? ': ' + real.slice(0, 3).join(' / ') : ''));
await close();
console.log(fails ? '\n✖ ' + fails + ' failed' : '\n✓ ผ่านทุกข้อ');
process.exit(fails ? 1 : 0);
