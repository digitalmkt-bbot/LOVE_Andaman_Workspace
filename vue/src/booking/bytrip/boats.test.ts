import { describe, expect, it } from 'vitest';
import { autoPath, boatBody, clearScan, dayBoats, pickerVM, promisedBoat, Q, selOptions, tripOpsPath, unsplitBody, withPromise, withRaise } from './boats';
import { assignBoat, assignSelected, autoAssign, clearTrip, setBoat, unsplit, type BoatIO } from './boatWrites';
import { dayVM, type Catalogue, type DayInput } from './bytrip';
import type { AvailRow, ByTripDay, SrvBooking } from './types';

const D = '2026-12-06';
const cat: Catalogue = {
  routes: [
    { id: 'r5', name: 'Similan Islands by Speedboat', pier: 'tublamu', family_id: 'similan', times: ['08:30'], kind: 'marine' },
    { id: 'r10', name: 'Phi Phi Bamboo by Speedboat', pier: 'panwa', family_id: 'phiphi', times: ['09:00'], kind: 'marine' },
  ],
  families: [{ id: 'similan', name: 'Similan Islands', color: '#185fa5' }, { id: 'phiphi', name: 'Phi Phi Bamboo', color: '#c0392b' }],
};
const H = (ad: number, chd = 0, inf = 0, foc = 0) => ({ ad, chd, inf, foc, total: ad + chd + inf + foc });
const trip = (id: string, rid: string, pax: Record<string, number>, ops: object = {}, x: object = {}) => ({ id, route_id: rid, service_date: D, booking_mode: 'seat', pax, zone: 'PK', pickup_text: '07:15', operations: { boat_id: null, van_parts: [], ...ops }, ...x });
const bk = (id: string, o: Partial<SrvBooking>): SrvBooking => ({ id, external_id: 'BK-' + id, status: 'confirmed', voucher_ref: 'VC' + id, lead_pax: 'Lead ' + id, agent_id: 'a1', trips: [], ...o });
const names = { agents: {}, boats: { b1: { name: 'Aluminous1', pier: 'tublamu' }, b2: { name: 'Artemis', pier: 'tublamu' }, b9: { name: 'Phi Boat', pier: 'panwa' } }, areas: {}, vans: { v1: { name: 'Love3' } } };
const av = (rid: string, deps: { boat_id: string; capacity: number; chartered: boolean }[]): AvailRow => ({ route_id: rid, service_date: D, booked_pax: 0, locked_pax: 0, available_seats: 0, deployments: deps });
const srvBoat = (id: string, pax: number, cap: number) => ({ boat_id: id, pax, capacity: cap, over: pax > cap });
const srv = (boats: Record<string, ReturnType<typeof srvBoat>[]>): ByTripDay => ({ date: D, day: { bookings: 0, pax: H(0) }, routes: Object.keys(boats).map((rid) => ({ route_id: rid, bookings: 0, pax: H(0), boats: boats[rid] })) });
const input = (bookings: SrvBooking[], o: Partial<DayInput> = {}): DayInput => ({
  date: D, today: D, land: false, srv: srv({ r5: [srvBoat('b1', 10, 40), srvBoat('b2', 39, 40)] }), bookings, board: null,
  avail: [av('r5', [{ boat_id: 'b1', capacity: 40, chartered: false }, { boat_id: 'b2', capacity: 40, chartered: false }, { boat_id: 'b8', capacity: 30, chartered: true }]), av('r10', [{ boat_id: 'b9', capacity: 20, chartered: false }])],
  cat, names, ghosts: [], filter: { pier: 'all', family: '', route: null, q: '' }, ...o,
});

describe('request bodies (ops/37 setBoat, ops/83)', () => {
  it('as legacy\'s adapter builds them', () => {
    expect(tripOpsPath('t 1/x')).toBe('/operations/trip-ops/t%201%2Fx');
    expect(boatBody('b1')).toEqual({ boat_id: 'b1' });
    expect(boatBody('')).toEqual({ boat_id: null });
    expect(unsplitBody([{ boat_id: 'b2' }, { boat_id: 'b1' }])).toEqual({ boat_id: 'b2' });
    expect(withPromise({ boat_id: 'b1' }, 'full boat')).toEqual({ boat_id: 'b1', promise_reason: 'full boat' });
    expect(withRaise(withPromise({ boat_id: 'b1' }, 'x'), 'emergency')).toEqual({ boat_id: 'b1', promise_reason: 'x', raise_capacity: { reason: 'emergency' } });
    expect(autoPath('2026-12-06')).toBe('/operations/deployments/2026-12-06/auto-assign');
  });
});

describe('the picker (legacy bookingV2BoatPicker)', () => {
  const b = bk('1', { trips: [trip('t1', 'r5', { ad_fr: 2, chd_fr: 1 }, { boat_id: 'b1' })] });
  it('the route\'s boats of the day, not the chartered one, with the server\'s load → load with this booking / seats', () => {
    const vm = pickerVM(input([b]), '1', 'r5')!;
    expect(vm.tripId).toBe('t1');
    expect(vm.who).toBe('Lead 1');
    expect(vm.code).toBe('VC1');
    expect(vm.route).toBe('Similan SB');
    expect(vm.myPax).toBe(3);
    expect(vm.cur).toBe('b1');
    expect(vm.rows.map((r) => [r.id, r.pier, r.on, r.load, r.next, r.cap, r.over])).toEqual([['b1', 'TL', true, 10, 10, 40, false], ['b2', 'TL', false, 39, 42, 40, true]]);
    expect(vm.canSplit).toBe(true);
    expect(vm.splitN).toBe(0);
  });
  it('an overnight return leg with no boat on its route: every boat of the day', () => {
    const o = bk('2', { trips: [trip('t2', 'r10', { ad_fr: 1 }, {}, { ovn_leg: true })] });
    const vm = pickerVM(input([o], { avail: [av('r5', [{ boat_id: 'b1', capacity: 40, chartered: false }])] }), '2', 'r10')!;
    expect(vm.wide && vm.ovnFallback).toBe(true);
    expect(vm.rows.map((r) => [r.id, r.routeLabel])).toEqual([['b1', 'Similan Islands by Speedboat']]);
    expect(vm.canSplit).toBe(false);
  });
  it('the boats of the day skip a charter\'s', () => {
    expect(dayBoats(input([])).map((x) => x.boatId)).toEqual(['b1', 'b2', 'b9']);
  });
  it('a guaranteed upgrade names its boat', () => {
    const t = trip('t3', 'r5', { ad_fr: 2 }, { boat_id: 'b2', upgrade: { from_route_id: 'r10', to_route_id: 'r5', kind: 'promise', promised_boat_id: 'b2' } });
    expect(promisedBoat(t)).toBe('b2');
    const vm = pickerVM(input([bk('3', { trips: [t] })]), '3', 'r5')!;
    expect(vm.up).toEqual({ from: 'r10', fromName: 'Phi Phi Bamboo by Speedboat' });
  });
});

describe('Boat mode (legacy boatMode)', () => {
  const A = bk('a', { trips: [trip('ta', 'r5', { ad_fr: 2 }, { boat_id: 'b2' }, { pickup_text: '07:00' })] });
  const B = bk('b', { trips: [trip('tb', 'r5', { ad_fr: 3 }, {}, { pickup_text: '07:30' })] });
  const C = bk('c', { trips: [trip('tc', 'r5', { ad_fr: 4 }, { boat_id: 'b1' })] });
  const S = bk('s', { trips: [trip('ts', 'r5', { ad_fr: 6 }, { boat_id: 'b1', boat_splits: [{ boat_id: 'b1', ad: 4 }, { boat_id: 'b2', ad: 2 }] })] });
  it('rows clustered by boat: no boat first, then the catalogue\'s order; a header per boat with the server\'s day load', () => {
    const vm = dayVM(input([A, B, C, S]), { on: true, sel: { b: true } });
    const t = vm.trips[0];
    const seq = t.body.filter((x) => x.kind === 'boathd' || x.kind === 'row').map((x) => (x.kind === 'boathd' ? 'H:' + (x.id || '-') + ':' + x.n + ':' + x.dayPax + '/' + x.cap : 'R:' + x.row.key));
    expect(seq).toEqual(['H:-:1:3/0', 'R:b', 'H:b1:2:10/40', 'R:c', 'R:s#0', 'H:b2:2:39/40', 'R:a', 'R:s#1']);
    const rb = t.body.find((x) => x.kind === 'row' && x.row.key === 'b');
    expect(rb && rb.kind === 'row' && [rb.row.sel, rb.row.bm]).toEqual([true, { kind: 'pick', label: '+ assign', cur: false, pulled: false, up: false, canSplit: true, splitOn: false, upFrom: '' }]);
    expect(t.selBar).toEqual({ pax: 3, n: 1, options: [{ id: 'b1', text: 'Aluminous1 · 10/40 · ว่าง 30' }, { id: 'b2', text: 'Artemis · 39/40 · ว่าง 1' }] });
    expect(t.boatMode).toBe(true);
  });
  it('off: no headers, no cells', () => {
    const t = dayVM(input([A, B]), { on: false, sel: { b: true } }).trips[0];
    expect(t.body.some((x) => x.kind === 'boathd')).toBe(false);
    expect(t.selBar).toBe(null);
  });
  it('✕ ถอดทั้งลำ: the bookings on the boat alone, the split ones apart (legacy bookingV2BoatClearScan)', () => {
    const s = clearScan(input([A, B, C, S]), 'b1', 'r5');
    expect([s.one.map((b) => b.id), s.split.map((b) => b.id), s.pax]).toEqual([['c'], ['s'], 4]);
  });
  it('the bulk bar\'s options', () => {
    expect(selOptions(input([]), 'r10')).toEqual([{ id: 'b9', text: 'Phi Boat · 0/20 · ว่าง 20' }]);
  });
});

/* a fake page: records every request, answers from `reply`, and the questions from `answers` */
function fakeIO(reply: (m: string, p: string, b: unknown) => unknown, answers: { confirm?: boolean; prompt?: (string | null)[]; raise?: boolean } = {}) {
  const log: string[] = [], asked: string[] = [], fails: string[] = [], wrote: string[] = [];
  const prompts = [...(answers.prompt || [])];
  const io: BoatIO = {
    call: async (m, p, b) => { log.push(m + ' ' + p + ' ' + JSON.stringify(b)); const r = reply(m, p, b); if (r instanceof Error) throw r; return r; },
    post: async (p, b) => { log.push('POST ' + p + ' ' + JSON.stringify(b)); const r = reply('POST', p, b); if (r instanceof Error) throw r; return r; },
    queue: (fn) => fn(),
    fail: (t) => { fails.push(t); },
    wrote: (k) => { wrote.push(k); },
    confirm: (m) => { asked.push('confirm: ' + m); return answers.confirm !== false; },
    prompt: (m) => { asked.push('prompt: ' + m); return prompts.length ? prompts.shift()! : null; },
    alert: (m) => { asked.push('alert: ' + m); },
    canRaise: () => answers.raise !== false,
  };
  return { io, log, asked, fails, wrote };
}
const err = (code: string, message: string) => Object.assign(new Error(message), { status: 409, code });
const ctx = { date: D, promised: 'b2', name: (id: string) => ({ b1: 'Aluminous1', b2: 'Artemis' } as Record<string, string>)[id] || id };

describe('the writes (ops/37 setBoat and its callers)', () => {
  it('a yes: one PATCH, no If-Match, then trip-boat', async () => {
    const f = fakeIO(() => ({ trip: {} }));
    expect(await assignBoat(f.io, 't1', 'b1', 0, ctx)).toBe(true);
    expect(f.log).toEqual(['PATCH /operations/trip-ops/t1 {"boat_id":"b1"}']);
    expect(f.wrote).toEqual(['trip-boat']);
  });
  it('a split booking asks first; Cancel sends nothing', async () => {
    const f = fakeIO(() => ({}), { confirm: false });
    expect(await assignBoat(f.io, 't1', 'b1', 2, ctx)).toBe(false);
    expect(f.asked).toEqual(['confirm: ' + Q.splitDrop(2)]);
    expect(f.log).toEqual([]);
  });
  it('guaranteed_boat → the reason → promise_reason; boat_full → the raise → raise_capacity, each resent', async () => {
    let n = 0;
    const f = fakeIO(() => (++n === 1 ? err('guaranteed_boat', 'promised') : n === 2 ? err('boat_full', 'Boat Aluminous1 is full') : {}), { prompt: ['  moved by ops ', 'storm day'] });
    await setBoat(f.io, 't1', boatBody('b1'), ctx);
    expect(f.log).toEqual([
      'PATCH /operations/trip-ops/t1 {"boat_id":"b1"}',
      'PATCH /operations/trip-ops/t1 {"boat_id":"b1","promise_reason":"moved by ops"}',
      'PATCH /operations/trip-ops/t1 {"boat_id":"b1","promise_reason":"moved by ops","raise_capacity":{"reason":"storm day"}}',
    ]);
    expect(f.asked).toEqual(['prompt: ' + Q.promise('Artemis', D, 'Aluminous1'), 'prompt: ' + Q.raise('Boat Aluminous1 is full')]);
  });
  it('boat_full without the raise permission, or a Cancel: the refusal toast, nothing written', async () => {
    const f = fakeIO(() => err('boat_full', 'full'), { raise: false });
    expect(await assignBoat(f.io, 't1', 'b1', 0, ctx)).toBe(false);
    expect([f.log.length, f.asked, f.fails, f.wrote]).toEqual([1, [], ['Boat not assigned · boat_full'], []]);
    const g = fakeIO(() => err('boat_full', 'full'), { prompt: [null] });
    expect(await assignBoat(g.io, 't1', 'b1', 0, ctx)).toBe(false);
    expect([g.log.length, g.fails]).toEqual([1, ['Boat not assigned · boat_full']]);
  });
  it('รวมกลับ: the first part\'s boat after legacy\'s question', async () => {
    const f = fakeIO(() => ({}));
    expect(await unsplit(f.io, 't9', [{ boat_id: 'b2', ad: 4 }, { boat_id: 'b1', ad: 2, chd: 1 }], ctx)).toBe(true);
    expect(f.asked).toEqual(['confirm: ' + Q.unsplit(7, 'Artemis')]);
    expect(f.log).toEqual(['PATCH /operations/trip-ops/t9 {"boat_id":"b2"}']);
  });
  it('✕ ถอดทั้งลำ: one PATCH {boat_id:null} each; a guaranteed one is kept, a refused one listed', async () => {
    const f = fakeIO((m, p) => (p.endsWith('/t2') ? err('guaranteed_boat', 'g') : p.endsWith('/t3') ? err('cancelled', 'c') : {}));
    const one = ['t1', 't2', 't3'].map((t, i) => ({ tripId: t, ref: 'VC' + i, lead: 'L' + i, promised: '' }));
    expect(await clearTrip(f.io, 'b1', D, one, 9, ['VCs'], ctx.name)).toBe(true);
    expect(f.log).toEqual(['PATCH /operations/trip-ops/t1 {"boat_id":null}', 'PATCH /operations/trip-ops/t2 {"boat_id":null}', 'PATCH /operations/trip-ops/t3 {"boat_id":null}']);
    expect(f.asked).toEqual(['confirm: ' + Q.clearTrip('Aluminous1', 3, 9, D, ['VCs']), 'alert: ' + Q.clearTripDone('Aluminous1', 1, ['VC1'], ['VC2 (cancelled)'])]);
  });
  it('bulk bar: each ticked row, a refusal skipped and listed', async () => {
    const f = fakeIO((m, p) => (p.endsWith('/t2') ? err('boat_full', 'full') : {}));
    const done = await assignSelected(f.io, 'b1', D, [{ tripId: 't1', ref: '', lead: 'Anna', promised: '' }, { tripId: 't2', ref: '', lead: 'Boris', promised: '' }], ctx.name);
    expect(done).toEqual(['t1']);
    expect(f.asked).toEqual(['alert: ' + Q.selDone('Aluminous1', 1, ['Boris (boat_full)'])]);
  });
  it('auto: POST {route_id}; a refusal is the server\'s words in an alert', async () => {
    const f = fakeIO(() => ({ assigned: [] }));
    expect(await autoAssign(f.io, D, 'r5')).toBe(true);
    expect([f.log, f.wrote]).toEqual([['POST /operations/deployments/2026-12-06/auto-assign {"route_id":"r5"}'], ['trip-boat']]);
    const g = fakeIO(() => err('no_boats', 'No boat is deployed on this route that day'));
    expect(await autoAssign(g.io, D, 'r5')).toBe(false);
    expect([g.asked, g.wrote]).toEqual([['alert: No boat is deployed on this route that day'], []]);
  });
});
