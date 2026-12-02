import { afterEach, describe, expect, it, vi } from 'vitest';
import { addDays, buildLocks, type Names, type SrvGroup, type SrvLock } from './locks';
import { runLock } from './lockActions';
import {
  agentIdByName, boatRowLabel, createReq, editBody, editHoldForm, editLockForm, editLocked, editReqs, historyPaths, historyRows, holdReq, HOLD_ANYWAY,
  newHoldForm, newLockForm, routeGroups, subDays, subReq, swapFree, swapPrompt, swapReq, sweepFixAsk, sweepFixDone, sweepFixReq, sweepName, type BoatOption,
} from './lockForms';

const T = '2026-12-10';
const row = (o: Partial<SrvLock> & { id: string }): SrvLock => ({
  version: 4, route_id: 'r1', service_date: addDays(T, 1), pax: 10, pending_pax: 0, released_pax: 0, holder_type: 'agent', agent_id: 'a1', status: 'active', state: 'active',
  expiry: null, reason: null, group_id: null, parent_id: null, created_at: '2026-12-01T00:00:00Z', drawn_pax: 0, used_pax: 0, remaining_pax: 10, held_pax: 10,
  allocated_pax: 0, sub_group_room: 10, holding: true, release_at: null, overdue: false, ...o,
});
const rows: SrvLock[] = [
  row({ id: 'd1', pax: 12, released_pax: 2, reason: 'Daily', expiry: addDays(T, 1) }),
  row({ id: 'd3', version: 9, holder_type: 'office', agent_id: null, pax: 5, drawn_pax: 1, allocated_pax: 2, sub_group_room: 2 }),
  row({ id: 'c1', version: 2, parent_id: 'd3', pax: 2, sub_name: 'A', drawn_pax: 1, used_pax: 1 }),
  row({ id: 'g1_t', version: 2, group_id: 'g1', service_date: T, pax: 6, sub_group_room: 4 }),
  row({ id: 'g1_r', version: 3, group_id: 'g1', service_date: addDays(T, 1), pax: 6, released_pax: 6, status: 'released', state: 'released', holding: false }),
  row({ id: 'g1_n', version: 5, group_id: 'g1', service_date: addDays(T, 2), pax: 6, sub_group_room: 0 }),
  row({ id: 'g1_p', version: 1, group_id: 'g1', service_date: addDays(T, -1), pax: 6 }),
  row({ id: 'k_t', version: 6, parent_id: 'g1_t', service_date: T, pax: 2, sub_name: 'B', created_at: '2026-12-02T00:00:00Z' }),
  row({ id: 'k_n', version: 7, parent_id: 'g1_n', service_date: addDays(T, 2), pax: 2, sub_name: 'B', created_at: '2026-12-02T00:00:00Z' }),
  row({ id: 'h1', version: 3, boat_id: 'b1', boat_deal: 'any', pax: 30, boat_capacity: 45, held_pax: null, expiry: addDays(T, 1), reason: 'talk' }),
];
const groups: SrvGroup[] = [{ id: 'g1', version: 8, route_id: 'r1', holder_type: 'agent', agent_id: 'a1', date_from: addDays(T, -1), date_to: addDays(T, 2), weekdays: [1, 3],
  pax: 6, release_days_before: 1, release_time: '18:00', reason: 'Bulk', state: 'active', departures: 3 }];
const all = buildLocks(rows, groups);
const L = (id: string) => all.find((l) => l.id === id)!;
const names: Names = {
  route: new Map([['r1', { name: 'Similan', color: '', land: false, pier: 'tublamu', sort: 2 }], ['r2', { name: 'Phi Phi', color: '', land: false, pier: 'panwa', sort: 1 }],
    ['r0', { name: 'Surin', color: '', land: false, pier: 'tublamu', sort: 1 }], ['rl', { name: 'City Tour', color: '', land: true }]]),
  agent: new Map([['a1', { name: 'Klook', color: null }], ['a2', { name: 'Agoda', color: null }]]),
  boat: new Map([['b1', 'Sea Star'], ['b2', 'Ocean']]),
};

describe('new lock (ops/30 bookingV2LockCreateSubmit)', () => {
  const f = () => ({ ...newLockForm(), routeId: 'r1', date: T, qty: '5', holderName: 'klook' });
  it('legacy\'s alerts, in its order', () => {
    expect(createReq({ ...f(), routeId: '' }, names)).toEqual({ alert: 'เลือกเส้นทางก่อน' });
    expect(createReq({ ...f(), date: '' }, names)).toEqual({ alert: 'เลือกวันที่' });
    expect(createReq({ ...f(), qty: '0' }, names)).toEqual({ alert: 'ใส่จำนวนที่นั่งที่จะกันไว้' });
    expect(createReq({ ...f(), holderName: '' }, names)).toEqual({ alert: 'Type the agent that holds the lock' });
    expect(createReq({ ...f(), holderName: 'Nobody' }, names)).toEqual({ alert: '"Nobody" is not an agent · pick an agent from the list' });
    expect(createReq({ ...f(), scope: 'bulk' }, names)).toEqual({ alert: 'Pick the first day of the range' });
    expect(createReq({ ...f(), scope: 'bulk', dateFrom: T }, names)).toEqual({ alert: 'Pick the last day of the range' });
    expect(createReq({ ...f(), scope: 'bulk', dateFrom: T, dateTo: addDays(T, -1) }, names)).toEqual({ alert: 'The last day cannot be before the first day' });
  });
  it('a day lock: POST /v1/seat-locks, no If-Match, the agent by name', () => {
    expect(createReq({ ...f(), reason: 'note', expiry: T }, names)).toEqual({ req: { method: 'POST', path: '/v1/seat-locks', ifMatch: false,
      body: { route_id: 'r1', pax: 5, holder_type: 'agent', agent_id: 'a1', reason: 'note', service_date: T, expiry: T } } });
    expect(createReq({ ...f(), holderType: 'global' }, names, 'all')).toEqual({ req: { method: 'POST', path: '/v1/seat-locks', ifMatch: false,
      body: { route_id: 'r1', pax: 5, holder_type: 'global', service_date: T, pending: 'all' } } });
  });
  it('§lkExpTime · the release time rides with the expiry; one already past is legacy\'s alert', () => {
    expect(createReq({ ...f(), expiry: '2999-01-01', expiryTime: '18:00' }, names)).toEqual({ req: { method: 'POST', path: '/v1/seat-locks', ifMatch: false,
      body: { route_id: 'r1', pax: 5, holder_type: 'agent', agent_id: 'a1', service_date: T, expiry: '2999-01-01', expiry_time: '18:00' } } });
    expect(createReq({ ...f(), expiry: '', expiryTime: '18:00' }, names)).toMatchObject({ req: { body: { service_date: T } } });
    expect((createReq({ ...f(), expiry: '', expiryTime: '18:00' }, names) as { req: { body: Record<string, unknown> } }).req.body.expiry_time).toBeUndefined();
    expect(createReq({ ...f(), expiry: '2020-01-01', expiryTime: '09:30' }, names)).toEqual({ alert: 'เวลาปล่อยคืน 2020-01-01 09:30 ผ่านไปแล้ว · ล็อกจะไม่กันที่นั่งเลย' });
  });
  it('a bulk lock: POST /v1/seat-lock-groups with the range, weekdays as ticked and the release rule', () => {
    const r = createReq({ ...f(), scope: 'bulk', dateFrom: T, dateTo: addDays(T, 9), dow: [5, 1], holderType: 'office' }, names, 'split');
    expect(r).toEqual({ req: { method: 'POST', path: '/v1/seat-lock-groups', ifMatch: false, body: { route_id: 'r1', pax: 5, holder_type: 'office', date_from: T,
      date_to: addDays(T, 9), weekdays: [5, 1], release_days_before: 1, release_time: '18:00', pending: 'split' } } });
    const n = createReq({ ...f(), scope: 'bulk', dateFrom: T, dateTo: T, releaseDaysBefore: '' }, names);
    expect('req' in n && 'release_days_before' in n.req.body).toBe(false);
  });
});

describe('edit lock (ops/30 bookingV2LockEditSubmit)', () => {
  it('the form from the lock, and only what changed', () => {
    const f = editLockForm(L('d1'), names);
    expect(f).toMatchObject({ scope: 'day', routeId: 'r1', date: addDays(T, 1), holderType: 'agent', holderName: 'Klook', qty: '10', reason: 'Daily', expiry: addDays(T, 1) });
    expect(editBody(L('d1'), f, names)).toEqual({ body: {} });
    expect(editBody(L('d1'), { ...f, qty: '11', reason: '', expiry: '' }, names)).toEqual({ body: { pax: 13, reason: '', expiry: null } });
    expect(editBody(L('d1'), { ...f, holderType: 'office', routeId: 'r2', date: T }, names)).toEqual({ body: { holder_type: 'office', route_id: 'r2', service_date: T } });
    // §lkExpTime · a release time added / cleared rides along; with no expiry date none is sent (the server clears it)
    expect(editBody(L('d1'), { ...f, expiryTime: '17:30' }, names)).toEqual({ body: { expiry_time: '17:30' } });
    expect(editBody({ ...L('d1'), expiryTime: '17:30' }, { ...f, expiryTime: '' }, names)).toEqual({ body: { expiry_time: null } });
    expect(editBody(L('d1'), { ...f, expiry: '', expiryTime: '17:30' }, names)).toEqual({ body: { expiry: null } });
    expect(editBody(L('d1'), { ...f, qty: '' }, names)).toEqual({ alert: 'Enter the number of seats' });
    expect(editBody(L('d1'), { ...f, routeId: '' }, names)).toEqual({ alert: 'Pick a route first' });
  });
  it('a bulk lock: the group with its version; the release rule as a pair, the range when changed', () => {
    const f = editLockForm(L('g1'), names);
    expect(f).toMatchObject({ scope: 'bulk', dateFrom: addDays(T, -1), dateTo: addDays(T, 2), dow: [1, 3], releaseDaysBefore: '1', releaseTime: '18:00' });
    const b = editBody(L('g1'), { ...f, releaseDaysBefore: '2', dateTo: addDays(T, 5), dow: [1] }, names);
    expect(b).toEqual({ body: { release_days_before: 2, release_time: '18:00', date_to: addDays(T, 5), weekdays: [1] } });
    expect(editReqs(L('g1'), (b as { body: Record<string, unknown> }).body, 'split', T)).toEqual([{ method: 'PATCH', path: '/v1/seat-lock-groups/g1', version: 8, ifMatch: true,
      body: { release_days_before: 2, release_time: '18:00', date_to: addDays(T, 5), weekdays: [1], pending: 'split' } }]);
    expect(editReqs(L('d1'), { pax: 3 }, null, T)).toEqual([{ method: 'PATCH', path: '/v1/seat-locks/d1', version: 4, ifMatch: true, body: { pax: 3 } }]);
  });
  it('a sub-group\'s seats grow its parent; a bulk sub-group: one PATCH a day from today on', () => {
    const k = L('k_t');
    expect(editBody(k, { ...editLockForm(k, names), qty: '3' }, names)).toEqual({ body: { pax: 3, auto_adjust: true } });
    expect(editReqs(k, { pax: 3 }, null, T).map((r) => r.path + ' ' + r.version)).toEqual(['/v1/seat-locks/k_t 6', '/v1/seat-locks/k_n 7']);
  });
  it('a lock something was drawn from keeps its route, date and holder', () => {
    expect(editLocked(L('d1'), all)).toBe(false);
    expect(editLocked(L('d3'), all)).toBe(true);   // its sub-group drew one
  });
});

describe('the route list (legacy laIsLandRoute + laRouteOrdCmp + laPierName)', () => {
  it('boat routes under their pier, in the config order; a land route only when it is the lock\'s own', () => {
    expect(routeGroups(names, '').map((g) => g.label + ':' + g.routes.map((r) => r.name).join(','))).toEqual(['ทับละมุ:Surin,Similan', 'พันวา:Phi Phi']);
    expect(routeGroups(names, 'rl').map((g) => g.pier)).toEqual(['tublamu', 'panwa', 'other']);
  });
});

describe('+ sub-group (ops/30 bookingV2SubCommit)', () => {
  it('alerts, then the body with auto_adjust; a bulk lock needs its day', () => {
    expect(subReq(L('d3'), { name: ' ', qty: '2', reason: '', date: '' })).toEqual({ alert: 'Type a sub-group name (e.g. A)' });
    expect(subReq(L('d3'), { name: 'B', qty: '', reason: '', date: '' })).toEqual({ alert: 'Enter the number of seats for this sub-group' });
    expect(subReq(L('d3'), { name: ' B ', qty: '4', reason: 'sub A', date: '' })).toEqual({ req: { method: 'POST', path: '/v1/seat-locks/d3/sub-groups', version: 9, ifMatch: true,
      body: { sub_name: 'B', pax: 4, auto_adjust: true, reason: 'sub A' } } });
    expect(subReq(L('g1'), { name: 'C', qty: '2', reason: '', date: '' })).toEqual({ alert: 'เลือกวันเดินทางของกรุ๊ปย่อยก่อน' });
    expect(subReq(L('g1'), { name: 'C', qty: '2', reason: '', date: T })).toEqual({ req: { method: 'POST', path: '/v1/seat-lock-groups/g1/sub-groups', version: 8, ifMatch: true,
      body: { sub_name: 'C', pax: 2, auto_adjust: true, service_date: T } } });
  });
  it('a bulk lock\'s days: the server\'s departures from today on, released ones out, each with its own room', () => {
    expect(subDays(L('g1'), T)).toEqual([{ date: T, room: 4 }, { date: addDays(T, 2), room: 0 }]);
    expect(subDays(L('d3'), T)).toEqual([]);
  });
});

describe('whole-boat holds (ops/30 bookingV2BoatLockSubmit / SwapGo)', () => {
  const f = () => ({ ...newHoldForm(addDays(T, 1)), routeId: 'r1', boatId: 'b2', holderName: 'Agoda', minCap: '30', expiry: T });
  it('legacy\'s alerts', () => {
    expect(holdReq({ ...f(), routeId: '' }, names, null)).toEqual({ alert: 'Choose a route' });
    expect(holdReq({ ...f(), boatId: '' }, names, null)).toEqual({ alert: 'Choose a boat' });
    expect(holdReq({ ...f(), expiry: '' }, names, null)).toEqual({ alert: 'Expiry date is required for a whole-boat hold' });
    expect(holdReq({ ...f(), expiry: addDays(T, 2) }, names, null)).toEqual({ alert: 'Expiry must be on or before the travel date' });
    expect(holdReq({ ...f(), minCap: '0' }, names, null)).toEqual({ alert: 'Enter the minimum seats promised' });
  });
  it('new: POST /v1/seat-locks with boat_id; edit: PATCH with If-Match (+ change_boat_anyway)', () => {
    expect(holdReq(f(), names, null)).toEqual({ req: { method: 'POST', path: '/v1/seat-locks', ifMatch: false, body: { route_id: 'r1', service_date: addDays(T, 1), boat_id: 'b2',
      pax: 30, boat_deal: 'fixed', expiry: T, holder_type: 'agent', agent_id: 'a2', reason: '' } } });
    const e = editHoldForm(L('h1'), names);
    expect(e).toMatchObject({ editId: 'h1', boatId: 'b1', fixed: false, minCap: '30', holderName: 'Klook', capTouched: true, reason: 'talk' });
    expect(holdReq(e, names, L('h1'), { change_boat_anyway: true })).toEqual({ req: { method: 'PATCH', path: '/v1/seat-locks/h1', version: 3, ifMatch: true,
      body: { route_id: 'r1', service_date: addDays(T, 1), boat_id: 'b1', pax: 30, boat_deal: 'any', expiry: addDays(T, 1), holder_type: 'agent', agent_id: 'a1', reason: 'talk', change_boat_anyway: true } } });
  });
  it('the boat list\'s words and the swap prompt', () => {
    const o: BoatOption[] = [{ boat_id: 'b1', name: 'Sea Star', capacity: 45, ok: false, own: false, why: { code: 'boat_held', message: 'Held by another hold' } },
      { boat_id: 'b2', name: 'Ocean', capacity: 20, ok: true, placed_route_id: 'r2' }, { boat_id: 'b3', name: 'Wave', capacity: 38, ok: true }];
    expect(o.map((b) => boatRowLabel(b, names))).toEqual(['Held by another hold', 'ว่าง · วางไว้ที่ Phi Phi', 'ว่าง · ยังไม่ได้วางเส้นทาง']);
    expect(boatRowLabel({ ...o[0], own: true }, names)).toBe('ลำที่กันไว้ตอนนี้');
    const free = swapFree(o, L('h1'));
    expect(free.map((b) => b.boat_id)).toEqual(['b2', 'b3']);
    expect(swapPrompt('Sea Star', free, 30)).toBe('Swap Sea Star to which boat?\n\n1) Ocean - 20 seats  [below promised 30]\n2) Wave - 38 seats\n\nType the number:');
    expect(swapReq(L('h1'), 'b3')).toEqual({ method: 'PATCH', path: '/v1/seat-locks/h1', version: 3, ifMatch: true, body: { boat_id: 'b3' } });
  });
});

describe('a "do it anyway" 409 (ops/00 O.anyway with ops/30 HOLD_ASK)', () => {
  afterEach(() => { delete window.laOps; vi.restoreAllMocks(); });
  const fake = (call: (m: string, p: string, b: Record<string, unknown>, h?: Record<string, string>) => Promise<unknown>) => {
    const o = { call: vi.fn(call), post: vi.fn(), queue: (fn: () => Promise<unknown>) => fn(), fail: vi.fn(), wrote: vi.fn() };
    window.laOps = o as unknown as LaOps;
    return o;
  };
  const fixed = () => Object.assign(new Error('This hold names a specific boat'), { status: 409, code: 'fixed_boat' });
  it('OK: the server\'s message asked, the same request again with change_boat_anyway', async () => {
    const o = fake(async (_m, _p, b) => { if (!b.change_boat_anyway) throw fixed(); return {}; });
    const ask = vi.spyOn(window, 'confirm').mockReturnValue(true);
    const r = await runLock('Boat not swapped', [swapReq(L('h1'), 'b2')], { anyway: HOLD_ANYWAY });
    expect(r.ok).toBe(true);
    expect(ask).toHaveBeenCalledWith('This hold names a specific boat');
    expect(o.call.mock.calls.map((c) => c[2])).toEqual([{ boat_id: 'b2' }, { boat_id: 'b2', change_boat_anyway: true }]);
    expect(o.call.mock.calls[1][3]).toEqual({ 'If-Match': '"3"' });
  });
  it('Cancel: nothing more sent, no red toast, nothing read again', async () => {
    const o = fake(async () => { throw fixed(); });
    vi.spyOn(window, 'confirm').mockReturnValue(false);
    const r = await runLock('Boat not swapped', [swapReq(L('h1'), 'b2')], { anyway: HOLD_ANYWAY });
    expect(r.ok === false && r.declined).toBe(true);
    expect(o.call).toHaveBeenCalledTimes(1);
    expect(o.fail).not.toHaveBeenCalled();
    expect(o.wrote).not.toHaveBeenCalled();
  });
});

describe('history (legacy bookingV2LockHistoryHtml from GET …/log)', () => {
  it('reads the lock\'s log (a bulk lock: the group\'s) and each sub-group row\'s', () => {
    expect(historyPaths(L('d3'), all)).toEqual([{ lockId: 'd3', path: '/v1/seat-locks/d3/log' }, { lockId: 'c1', path: '/v1/seat-locks/c1/log' }]);
    expect(historyPaths(L('g1'), all).map((p) => p.path)).toEqual(['/v1/seat-lock-groups/g1/log', '/v1/seat-locks/k_t/log', '/v1/seat-locks/k_n/log']);
  });
  it('newest first, the kinds legacy shows, the sub-group named', () => {
    const at = (h: number) => new Date(2026, 11, 9, h, 5).toISOString();
    const rowsH = historyRows(L('d3'), all, {
      d3: [{ type: 'add', qty: 2, day: '2026-12-09', at: at(9), by: 'ann', note: 'more' }, { type: 'draw', qty: 1, day: '2026-12-09', at: at(10) },
        { type: 'release-round', qty: 3, trip_date: T, day: '2026-12-09', at: at(11) }],
      c1: [{ type: 'release', qty: 1, day: '2026-12-08', at: null, by: 'bob' }],
    });
    expect(rowsH).toEqual([
      { what: 'ปล่อยรอบ 3 ที่ · รอบ ' + T, color: '#A32D2D', sub: '', when: '2026-12-09 11:05' },
      { what: 'เพิ่มที่นั่ง 2 ที่', color: '#0F6E56', sub: '', when: '2026-12-09 09:05 · ann · more' },
      { what: 'ปล่อยที่นั่ง 1 ที่', color: '#A32D2D', sub: 'A', when: '2026-12-08 · bob' },
    ]);
  });
});

describe('the sweep (ops/30 bookingV2LockSweep / SweepFixAll)', () => {
  it('names, the question, the request and the answer\'s words', () => {
    expect(sweepName({ lock_id: 'c1', parent_id: 'd3', sub_name: 'A' }, all, names)).toBe('Office hold · A');
    expect(sweepName({ lock_id: 'g1_t', group_id: 'g1' }, all, names)).toBe('Klook');
    expect(sweepName({ lock_id: 'gone', agent_id: 'a9' }, all, names)).toBe('a9');
    expect(sweepFixAsk({ n_bad: 2, seats: 5, seats_moved: 1, seats_dead: 4 })).toBe('คืนที่นั่งที่ไม่มีใบจองรออยู่ กลับเข้าล็อคทั้งหมด?\n\n2 ล็อค · 5 ที่\n· ใบย้ายวันไปแล้ว 1 ที่\n· ใบยกเลิกไปแล้ว 4 ที่\n\nจำนวนที่กันไว้ (qty) ไม่เปลี่ยน · แก้เฉพาะตัวนับที่ใช้ไป');
    expect(sweepFixReq()).toEqual({ method: 'POST', path: '/v1/seat-locks/sweep/fix', ifMatch: false, body: {} });
    expect(sweepFixDone({ seats: 5, locks: 2 })).toBe('คืนแล้ว 5 ที่ จาก 2 ล็อค');
    expect(agentIdByName(names, ' KLOOK ')).toBe('a1');
  });
});
