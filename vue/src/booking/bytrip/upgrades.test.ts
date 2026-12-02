import { describe, expect, it } from 'vitest';
import {
  allotOf, boatsNeed, bsBody, bsOpen, bsSet, bsView, fillApply, fillBody, fillPath, planOf, routeUndoRows, sheetVM, targetsOf, upgBody, upgCheck, upgChip, upgForm, upgPick,
  upgView, vanMembers, vanUpgBody, vanUpgCheck, vanUpgForm, vanUpgOf, vanUndoRows, zonePickBody, zonePickForm, type VanUpgForm,
} from './upgrades';
import { boatSplitSave, routeUndo, vanUndo, vanUpgrade, zoneSave, type UpgIO } from './upgWrites';
import type { BoatIO } from './boatWrites';
import type { Catalogue, DayInput } from './bytrip';
import type { AvailRow, ByTripDay, SrvBooking } from './types';

const D = '2026-12-06';
const cat: Catalogue = {
  routes: [
    { id: 'r5', name: 'Similan Islands by Speedboat', pier: 'tublamu', family_id: 'similan', times: ['08:30'], kind: 'marine' },
    { id: 'r3', name: 'Similan Islands - PG', pier: 'tublamu', family_id: 'similan', times: ['08:00'], kind: 'marine' },
    { id: 'r10', name: 'Phi Phi Bamboo by Speedboat', pier: 'panwa', family_id: 'phiphi', times: ['09:00'], kind: 'marine' },
  ],
  families: [{ id: 'similan', name: 'Similan Islands', color: '#185fa5' }, { id: 'phiphi', name: 'Phi Phi Bamboo', color: '#c0392b' }],
};
const H = (ad: number) => ({ ad, chd: 0, inf: 0, foc: 0, total: ad });
const g2 = { id: 'vg2', number: 2, van_id: 'v2' }, gB = { id: 'vgB', number: 1, van_id: 'v3' };
const trip = (id: string, rid: string, pax: Record<string, number>, ops: object = {}) => ({ id, route_id: rid, service_date: D, booking_mode: 'seat', pax, zone: 'PK', pickup_text: '07:15-07:30', operations: { boat_id: null, van_parts: [], ...ops } });
const bk = (id: string, o: Partial<SrvBooking>): SrvBooking => ({ id, external_id: 'BK-' + id, status: 'confirmed', version: 4, voucher_ref: 'VC' + id, lead_pax: 'Lead ' + id, trips: [], ...o });
const vup = (key: string, upId: string | null) => ({ from_route_id: 'r5', to_route_id: 'r3', to_date: D, kind: 'fill', reason: 'x', charge: 200, upgrade_id: upId, van: { key, group_id: 'vgB', from_number: 4, to_number: 1 } });
const B: SrvBooking[] = [
  bk('d', { trips: [trip('td', 'r5', { ad_fr: 2 }, { boat_id: 'b1', pickup_final_text: '07:20', van_parts: [{ idx: 0, source: 'main', ad: 2, group: g2 }] })] }),
  bk('e', { trips: [trip('te', 'r5', { ad_fr: 2, chd_fr: 1 }, { boat_id: 'b1', van_parts: [{ idx: 0, source: 'main', ad: 2, chd: 1, group: g2 }] })] }),
  bk('x', { status: 'cancelled', trips: [trip('tx', 'r5', { ad_fr: 9 }, { van_parts: [{ idx: 0, source: 'main', ad: 9, group: g2 }] })] }),
  bk('c', { pickup_area_id: 'pk1', trips: [trip('tc', 'r5', { ad_fr: 3 }, { boat_id: 'b2' })] }),
  bk('i', { trips: [trip('ti', 'r5', { ad_fr: 5, chd_fr: 1 }, { boat_id: 'b1', boat_splits: [{ boat_id: 'b1', ad: 3, chd: 1 }, { boat_id: 'b2', ad: 2 }] })] }),
  bk('f', { upgrades: [{ id: 'uf', sell_price: 200, collected: false }], trips: [trip('tf', 'r3', { ad_fr: 2 }, { van_parts: [{ idx: 0, source: 'main', ad: 2, group: gB }], upgrade: vup('k1', 'uf') })] }),
  bk('g', { upgrades: [{ id: 'ug', sell_price: 200, collected: true }], trips: [trip('tg', 'r3', { ad_fr: 1 }, { van_parts: [{ idx: 0, source: 'main', ad: 1, group: gB }], upgrade: vup('k1', 'ug') })] }),
];
const names = { agents: {}, boats: { b1: { name: 'Aluminous1' }, b2: { name: 'Artemis' }, b8: { name: 'PG Boat' } }, areas: { pk1: { name: 'Patong', zone: 'PK' }, kl1: { name: 'Bang Niang', zone: 'KL', region: 'khao-lak' } }, vans: { v2: { name: 'Van 2' } } };
const av = (rid: string, booked: number, deps: { boat_id: string; capacity: number }[]): AvailRow => ({ route_id: rid, service_date: D, booked_pax: booked, locked_pax: 0, available_seats: deps.reduce((n, d) => n + d.capacity, 0) - booked, deployments: deps.map((d) => ({ ...d, chartered: false })) });
const srv: ByTripDay = { date: D, day: { bookings: 0, pax: H(0) }, routes: [{ route_id: 'r5', bookings: 0, pax: H(0), boats: [{ boat_id: 'b1', pax: 13, capacity: 20 }, { boat_id: 'b2', pax: 5, capacity: 20 }] }, { route_id: 'r3', bookings: 0, pax: H(0), boats: [] }] } as unknown as ByTripDay;
const inp: DayInput = { date: D, today: D, land: false, srv, bookings: B, board: null, avail: [av('r5', 18, [{ boat_id: 'b1', capacity: 20 }, { boat_id: 'b2', capacity: 20 }]), av('r3', 3, [{ boat_id: 'b8', capacity: 30 }])],
  cat, names, ghosts: [], filter: { pier: 'all', family: '', route: null, q: '' } } as DayInput;

function rec(o: { fail?: unknown } = {}) {
  const sent: { m: string; p: string; b: unknown; bk?: unknown }[] = [], fails: string[] = [], wrote: string[] = [], toasts: string[] = [];
  const io: UpgIO = {
    get: async (p) => { sent.push({ m: 'GET', p, b: null }); return {}; },
    post: async (p, b) => { sent.push({ m: 'POST', p, b }); if (o.fail) throw o.fail; return {}; },
    bookingWrite: async (m, p, bk, b) => { sent.push({ m, p, b, bk }); if (o.fail) throw o.fail; return {}; },
    queue: (fn) => fn(), fail: (t) => { fails.push(t); }, toast: (x) => { toasts.push(x.title); }, wrote: (k) => { wrote.push(k); },
    pickupWindow: (t) => (/^\d\d:\d\d$/.test(t) ? { pickupTime: t } : null),
  };
  return { io, sent, fails, wrote, toasts };
}
const err = (status: number, code: string, body: object = {}) => Object.assign(new Error(code), { status, code, body });

describe('⤴ whole van (ops/34)', () => {
  it('the members are the live bookings riding the group, in order, with their pickup', () => {
    const m = vanMembers(inp, 'r5', 'vg2');
    expect(m.map((x) => [x.bkId, x.pax, x.pick])).toEqual([['d', 2, '07:20'], ['e', 3, '07:15-07:30']]);
    expect(vanUpgOf(m, 'r5')).toBeNull();
    const u = vanUpgOf(vanMembers(inp, 'r3', 'vgB'), 'r3');
    expect(u).toEqual({ from: 'r5', key: 'k1' });
  });
  it('the dialog\'s form, its checks and its body', () => {
    const f = vanUpgForm(inp, { sid: 'vg2', g: 2, rid: 'r5', zone: 'PK', vid: 'v2' }) as VanUpgForm;
    expect(f.pick0).toBe('07:20'); expect(f.vanName).toBe('Van 2');
    expect(vanUpgForm(inp, { sid: 'none', g: 9, rid: 'r5', zone: 'PK', vid: '' })).toBe('No booking in this van group.');
    expect(vanUpgCheck(f)).toBe('Pick the destination programme.');
    expect(vanUpgCheck({ ...f, to: 'r3' })).toBe('Enter a reason.');
    const w = (t: string) => (/^\d\d:\d\d$/.test(t) ? { pickupTime: t } : null);
    expect(vanUpgBody({ ...f, to: 'r3', reason: ' fewer boats ', charge: '100.555' }, w)).toEqual({ to_route_id: 'r3', reason: 'fewer boats', charge: 100.56 });
    expect(vanUpgBody({ ...f, to: 'r3', reason: 'x', pick: '07:00' }, w)).toEqual({ to_route_id: 'r3', reason: 'x', charge: 0, pickup_time: '07:00', pickup_time_end: null, pickup_at_pier: false });
    expect(vanUpgBody({ ...f, to: 'r3', reason: 'x', pick: '7.0' }, w)).toEqual({ to_route_id: 'r3', reason: 'x', charge: 0, pickup_time: '7.0' });
  });
  it('the seats math and the boats needed (legacy bkUpgVanBoatsNeed)', () => {
    expect(boatsNeed([20, 30], 25)).toBe(1); expect(boatsNeed([20, 30], 45)).toBe(2); expect(boatsNeed([20], 45)).toBe(-1); expect(boatsNeed([20], 0)).toBe(0);
    expect(allotOf(inp, 'r5')).toEqual({ has: true, cap: 40, free: 22, used: 18, booked: 18 });
  });
  it('sends POST …/upgrade and …/upgrade/undo; the undo\'s 409s answer the blocked sheet', async () => {
    const f = { ...(vanUpgForm(inp, { sid: 'vg2', g: 2, rid: 'r5', zone: 'PK', vid: 'v2' }) as VanUpgForm), to: 'r3', reason: 'r' };
    const r = rec(); expect(await vanUpgrade(r.io, f)).toBe(true);
    expect(r.sent).toEqual([{ m: 'POST', p: '/operations/van-groups/vg2/upgrade', b: { to_route_id: 'r3', reason: 'r', charge: 0 } }]); expect(r.wrote).toEqual(['van-group']);
    const r2 = rec({ fail: err(409, 'van_blocked') }); expect(await vanUpgrade(r2.io, f)).toBe(false); expect(r2.fails).toEqual(['Upgrade refused · van_blocked']); expect(r2.wrote).toEqual([]);
    const u = rec(); expect(await vanUndo(u.io, 'vgB', 3)).toBe(true); expect(u.sent[0]).toEqual({ m: 'POST', p: '/operations/van-groups/vgB/upgrade/undo', b: {} });
    expect(await vanUndo(rec({ fail: err(409, 'not_enough_seats', { needed: 3, free: 1 }) }).io, 'vgB', 3)).toEqual({ blocked: { needed: 3, free: 1 } });
    expect(await vanUndo(rec({ fail: err(409, 'route_closed') }).io, 'vgB', 3)).toEqual({ blocked: null });
  });
  it('the undo sheet: the charges not collected, the blocked sentence', () => {
    expect(vanUndoRows(inp, vanMembers(inp, 'r3', 'vgB'))).toEqual([{ k: 'ค่า Upgrade', amt: '฿200', text: ' ยังไม่เก็บ · จะถูกลบออก' }, { k: 'เก็บแล้ว', text: '฿200 คงไว้ในบุคกิ้ง' }]);
    const s = sheetVM(inp, { mode: 'blocked', date: D, toRid: 'r3', fromRid: 'r5', who: '', whoSub: '2 booking · 3 pax', pax: 3, short: { free: 1 } });
    expect([s.dd, s.wd, s.my, s.blk, s.head]).toEqual(['6', 'Sunday', 'DECEMBER 2026', true, { a: 'Similan SB ว่างไม่พอ', red: 'ขาดอีก 2 ที่', tail: 'จึงย้ายกลับไม่ได้' }]);
    expect(s.from.chip).toEqual({ t: 'ว่าง 1 · ขาด 2', k: 'full' }); expect(s.canGo).toBe(true);
    const c = sheetVM(inp, { mode: 'blocked', date: D, toRid: 'r3', fromRid: 'r5', who: 'Ann Lee', whoSub: '', pax: 2, short: null });
    expect([c.head.a, c.from.chip, c.canGo, c.ini]).toEqual(['Similan SB ไม่ได้วิ่งวันนี้', { t: 'ไม่วิ่งวันนี้', k: 'full' }, false, 'AL']);
  });
});

describe('the pickup zone (ops/74)', () => {
  it('opens on the booking\'s zone; the body carries the boxes only when shown', () => {
    const f = zonePickForm(inp, 'c')!;
    expect([f.cur, f.curName, f.zone, f.tripId]).toEqual(['pk1', 'Patong', 'PK', 'tc']);
    const plan = planOf({ changes: [{ service_date: D, from: '07:15', to: '06:40' }], zone_differs: true, price_zones: ['PK'], area_zone: 'KL' });
    expect(zonePickBody({ ...f, sel: 'kl1', plan })).toEqual({ pickup_area_id: 'kl1', refresh_pickup_times: true, follow_zone: true });
    expect(zonePickBody({ ...f, sel: 'kl1', plan, time: false, follow: false })).toEqual({ pickup_area_id: 'kl1', refresh_pickup_times: false });
    expect(zonePickBody({ ...f, sel: 'kl1', plan: planOf({ changes: [] }) })).toEqual({ pickup_area_id: 'kl1' });
  });
  it('PATCH /v1/bookings/{id} with the version read; the same area sends nothing', async () => {
    const f = { ...zonePickForm(inp, 'c')!, sel: 'kl1' };
    const r = rec(); expect(await zoneSave(r.io, B[3], f)).toBe(true);
    expect(r.sent).toEqual([{ m: 'PATCH', p: '/v1/bookings/c', b: { pickup_area_id: 'kl1' }, bk: { opsId: 'c', opsVersion: 4 } }]); expect(r.wrote).toEqual(['booking']);
    expect(await zoneSave(rec().io, B[3], { ...f, sel: 'pk1' })).toBe('same');
    const bad = rec({ fail: err(409, 'stale_version') }); expect(await zoneSave(bad.io, B[3], f)).toBe(false); expect(bad.fails).toEqual(['Pickup zone not saved · nothing changed']);
  });
});

describe('⇆ the boat split (ops/37)', () => {
  it('opens on the booking\'s boat + an empty part, or its parts; one head cannot split', () => {
    const f = bsOpen(inp, 'c', 'r5');
    expect(typeof f !== 'string' && f.parts).toEqual([{ boatId: 'b2', ad: 3, chd: 0, inf: 0, foc: 0 }, { boatId: '', ad: 0, chd: 0, inf: 0, foc: 0 }]);
    const g = bsOpen(inp, 'i', 'r5');
    expect(typeof g !== 'string' && g.parts.map((p) => p.boatId + p.ad + p.chd)).toEqual(['b131', 'b220']);
    expect(bsOpen({ ...inp, bookings: [bk('s', { trips: [trip('ts', 'r5', { ad_fr: 1 })] })] }, 's', 'r5')).toBe('บุคกิ้งนี้มีคนเดียว แยกลงหลายลำไม่ได้');
  });
  it('the dialog: loads are the server\'s less this booking, the tally, the checks and the body', () => {
    let f = bsOpen(inp, 'c', 'r5'); if (typeof f === 'string') throw new Error(f);
    f = bsSet(f, 0, 'ad', '2'); f = { ...f, parts: [f.parts[0], { ...f.parts[1], boatId: 'b1' }] };
    let v = bsView(inp, f);
    expect([v.used, v.leftN, v.tallyMsg, v.can, v.parts[1].other, v.parts[0].other]).toEqual([2, 1, 'ยังไม่ได้จัด 1 คน', false, 13, 2]);
    f = bsSet(f, 1, 'ad', '9'); v = bsView(inp, f);
    expect([f.parts[1].ad, v.tallyMsg, v.can]).toEqual([1, 'ครบพอดี', true]);
    expect(bsBody(f)).toEqual({ body: { boat_splits: [{ boat_id: 'b2', ad: 2, chd: 0, inf: 0, foc: 0 }, { boat_id: 'b1', ad: 1, chd: 0, inf: 0, foc: 0 }] }, parts: f.parts });
    expect(bsBody({ ...f, parts: [f.parts[0], { ...f.parts[1], boatId: 'b2' }] })).toEqual({ alert: 'เลือกเรือซ้ำลำ — รวมให้เป็นก้อนเดียว หรือเปลี่ยนลำ' });
    expect(bsBody({ ...f, parts: [{ ...f.parts[0], ad: 3 }, { ...f.parts[1], ad: 0 }] })).toEqual({ body: { boat_id: 'b2' }, parts: [{ ...f.parts[0], ad: 3 }] });
    expect(fillPath('c', 'tc')).toBe('/v1/bookings/c/trips/tc/boat-split/fill');
    expect(fillBody(f)).toEqual({ parts: [{ boat_id: 'b2', ad: 2, chd: 0, inf: 0, foc: 0 }, { boat_id: 'b1', ad: 1, chd: 0, inf: 0, foc: 0 }] });
    expect(fillApply(f, { parts: [{ boat_id: 'b2', ad: 3 }, { boat_id: 'b1', ad: 0 }] }).parts.map((p) => p.ad)).toEqual([3, 0]);
  });
  it('saves through setBoat (PATCH …/trip-ops/{trip}) and says so', async () => {
    let f = bsOpen(inp, 'c', 'r5'); if (typeof f === 'string') throw new Error(f);
    f = { ...f, parts: [{ ...f.parts[0], ad: 2 }, { boatId: 'b1', ad: 1, chd: 0, inf: 0, foc: 0 }] };
    const calls: unknown[] = [], wrote: string[] = [];
    const bio = { call: async (m: string, p: string, b: unknown) => { calls.push([m, p, b]); return {}; }, post: async () => ({}), queue: (fn: () => Promise<unknown>) => fn(), fail: () => {}, wrote: (k: string) => wrote.push(k),
      confirm: () => true, prompt: () => null, alert: () => {}, canRaise: () => false } as unknown as BoatIO;
    const r = rec();
    expect(await boatSplitSave(bio, r.io, f, { date: D, promised: '', name: (id) => names.boats[id as 'b1']?.name || id }, () => {})).toBe(true);
    expect(calls).toEqual([['PATCH', '/operations/trip-ops/tc', { boat_splits: [{ boat_id: 'b2', ad: 2, chd: 0, inf: 0, foc: 0 }, { boat_id: 'b1', ad: 1, chd: 0, inf: 0, foc: 0 }] }]]);
    expect(wrote).toEqual(['trip-boat']); expect(r.toasts).toEqual(['แยกลงเรือแล้ว']);
  });
});

describe('⤴ route Upgrade (ops/40)', () => {
  it('the dialog\'s steps, checks and body', () => {
    let f = upgForm(inp, 'c', 'r5')!;
    f = { ...f, targets: targetsOf({ targets: [{ route_id: 'r3', route_name: 'Similan Islands - PG', pier: 'tublamu', free_seats: 27 }, { route_id: 'r10', route_name: 'Phi Phi', pier: 'panwa', free_seats: 2 }] }) };
    let v = upgView(inp, f);
    expect([v.groups.length, v.fold, v.otherN, v.btn, v.ready]).toEqual([1, 'open', 0, 'เลือกทริปก่อน', false]);
    expect(upgCheck(f)).toBe('Pick the destination programme.');
    f = upgPick(inp, f, 'to', 'r3'); f = upgPick(inp, f, 'kind', 'promise');
    v = upgView(inp, f);
    expect([f.boat, v.boats.map((b) => b.id + b.free), v.btn]).toEqual(['b8', ['b830'], 'ยืนยัน · สัญญาลำ PG Boat']);
    f = upgChip(upgChip(f, 'ลูกค้าขอเปลี่ยน'), 'ลูกค้าขอเปลี่ยน');
    expect(f.reason).toBe('ลูกค้าขอเปลี่ยน');
    expect(upgBody({ ...f, chargeOn: true, charge: '300' })).toEqual({ trip_id: 'tc', to_route_id: 'r3', reason: 'ลูกค้าขอเปลี่ยน', charge: 300, kind: 'promise', boat_id: 'b8' });
    expect(upgBody({ ...upgPick(inp, f, 'kind', 'fill'), charge: '300' })).toEqual({ trip_id: 'tc', to_route_id: 'r3', reason: 'ลูกค้าขอเปลี่ยน', charge: 0 });
  });
  it('the undo: its sheet row, POST …/upgrade/undo {trip_id} with If-Match, its 409s', async () => {
    const b = bk('h', { upgrades: [{ id: 'uh', sell_price: 500, collected: false }], trips: [trip('th', 'r3', { ad_fr: 2 }, { upgrade: { from_route_id: 'r5', to_route_id: 'r3', to_date: D, upgrade_id: 'uh' } })] });
    expect(routeUndoRows(b, b.trips![0].operations!.upgrade!)).toEqual([{ k: 'ค่า Upgrade', amt: '฿500', text: ' ยังไม่เก็บ · จะถูกลบออก' }]);
    const r = rec(); expect(await routeUndo(r.io, b, 'th', 2)).toBe(true);
    expect(r.sent).toEqual([{ m: 'POST', p: '/v1/bookings/h/upgrade/undo', b: { trip_id: 'th' }, bk: { opsId: 'h', opsVersion: 4 } }]); expect(r.wrote).toEqual(['booking']);
    expect(await routeUndo(rec({ fail: err(409, 'not_enough_seats', { needed: 2, free: 0 }) }).io, b, 'th', 2)).toEqual({ blocked: { needed: 2, free: 0 } });
    const bad = rec({ fail: err(409, 'not_upgraded') }); expect(await routeUndo(bad.io, b, 'th', 2)).toBe(false); expect(bad.fails).toEqual(['Undo upgrade refused · nothing changed']);
  });
});
