import { afterEach, describe, expect, it, vi } from 'vitest';
import { addDays, buildLocks, type SrvGroup, type SrvLock } from './locks';
import {
  addProblem, addReqs, autoAdjustedMsg, boatReleaseAsk, boatReleaseReq, confirmPendingReq, overdueOn, pendAskView, releaseMax, releaseOverdueAsk,
  releaseOverdueReq, releaseReqs, releaseRoundAsk, releaseRoundReq, releaseScope, runLock, shortOf,
} from './lockActions';

const T = '2026-12-10';
const NOW = new Date(T + 'T09:00:00').getTime();
const row = (o: Partial<SrvLock> & { id: string }): SrvLock => ({
  version: 4, route_id: 'r1', service_date: addDays(T, 1), pax: 10, pending_pax: 0, released_pax: 0, holder_type: 'agent', agent_id: 'a1', status: 'active', state: 'active',
  expiry: null, reason: null, group_id: null, parent_id: null, created_at: '2026-12-01T00:00:00Z', drawn_pax: 0, used_pax: 0, remaining_pax: 10, held_pax: 10,
  allocated_pax: 0, sub_group_room: 10, holding: true, release_at: null, overdue: false, ...o,
});
const rows: SrvLock[] = [
  row({ id: 'd1', drawn_pax: 3, used_pax: 3, held_pax: 7, sub_group_room: 7 }),
  row({ id: 'd3', version: 9, holder_type: 'office', agent_id: null, pax: 5, drawn_pax: 1, allocated_pax: 2, sub_group_room: 2, held_pax: 3 }),
  row({ id: 'c1', version: 2, parent_id: 'd3', pax: 2, sub_name: 'A', drawn_pax: 1, used_pax: 1, held_pax: 0 }),
  // a bulk lock: yesterday drew 2 (an overdue round), today, tomorrow released, the day after
  row({ id: 'g1_y', version: 1, group_id: 'g1', service_date: addDays(T, -1), pax: 6, drawn_pax: 2, held_pax: 4, overdue: true, release_at: addDays(T, -2) + 'T11:00:00Z' }),
  row({ id: 'g1_t', version: 2, group_id: 'g1', service_date: T, pax: 6, held_pax: 6, overdue: true, release_at: addDays(T, -1) + 'T11:00:00Z' }),
  row({ id: 'g1_r', version: 3, group_id: 'g1', service_date: addDays(T, 1), pax: 6, released_pax: 6, status: 'released', state: 'released', holding: false, held_pax: 0 }),
  row({ id: 'g1_n', version: 5, group_id: 'g1', service_date: addDays(T, 2), pax: 6, held_pax: 6 }),
  // a bulk lock's sub-group, one row a day
  row({ id: 'k_y', version: 1, parent_id: 'g1_y', service_date: addDays(T, -1), pax: 2, sub_name: 'B', created_at: '2026-12-02T00:00:00Z' }),
  row({ id: 'k_t', version: 6, parent_id: 'g1_t', service_date: T, pax: 2, sub_name: 'B', drawn_pax: 1, created_at: '2026-12-02T00:00:00Z' }),
  row({ id: 'k_n', version: 7, parent_id: 'g1_n', service_date: addDays(T, 2), pax: 2, sub_name: 'B', created_at: '2026-12-02T00:00:00Z' }),
  row({ id: 'h1', version: 3, boat_id: 'b1', boat_deal: 'any', pax: 30, boat_capacity: 45, held_pax: null }),
];
const groups: SrvGroup[] = [{ id: 'g1', version: 8, route_id: 'r1', holder_type: 'agent', agent_id: 'a1', date_from: addDays(T, -1), date_to: addDays(T, 2), weekdays: [], pax: 6, state: 'active' }];
const all = buildLocks(rows, groups);
const L = (id: string) => all.find((l) => l.id === id)!;

describe('the request each action sends (ops/30-ops-locks.js)', () => {
  it('keeps the server id and version of each day', () => {
    expect(L('g1').ids[T]).toBe('g1_t');
    expect(L('g1').vers[addDays(T, 2)]).toBe(5);
    expect(L('g1').version).toBe(8);
    expect(L('d1').version).toBe(4);
  });
  it('release a round: the day row, its version, no body', () => {
    expect(releaseRoundReq(L('g1'), T)).toEqual({ method: 'POST', path: '/v1/seat-locks/g1_t/release-departure', version: 2, ifMatch: true, body: {} });
    expect(releaseRoundReq(L('d1'), addDays(T, 1))).toMatchObject({ path: '/v1/seat-locks/d1/release-departure', version: 4 });
    expect(releaseRoundReq(L('g1'), addDays(T, 9))).toBeNull();
    expect(releaseRoundAsk('Klook', T, 6, true)).toBe('ปล่อยที่นั่งของรอบนี้คืนเข้า pool\n\nKlook · ' + T + ' · 6 ที่\n\nที่นั่งจะกลับไปขายให้ใครก็ได้ทันที\nรอบอื่นของล็อกนี้ไม่กระทบ\n\nยืนยัน?');
    expect(releaseRoundAsk('Klook', T, 6, false)).not.toContain('รอบอื่น');
  });
  it('release overdue: one plain POST with the day, the question counts every overdue lock of the day', () => {
    expect(releaseOverdueReq(T)).toEqual({ method: 'POST', path: '/v1/seat-locks/release-overdue', ifMatch: false, body: { service_date: T } });
    expect(overdueOn(all, T, NOW)).toEqual({ locks: 1, seats: 6 });
    expect(releaseOverdueAsk(T, 1, 6)).toContain(T + ' · 1 ล็อก · 6 ที่');
  });
  it('confirm pending: the day row and its version', () => {
    expect(confirmPendingReq(L('d1'), addDays(T, 1))).toEqual({ method: 'POST', path: '/v1/seat-locks/d1/confirm-pending', version: 4, ifMatch: true, body: {} });
  });
  it('+ seats: a lock, a sub-group (auto_adjust), a bulk lock (the group), a bulk sub-group (each day from today), pending', () => {
    expect(addProblem('0')).toBe('ใส่จำนวนที่จะเพิ่ม');
    expect(addProblem('3')).toBe('');
    expect(addReqs(L('d1'), '3', '', null, T)).toEqual([{ method: 'POST', path: '/v1/seat-locks/d1/add', version: 4, ifMatch: true, body: { pax: 3 } }]);
    expect(addReqs(L('c1'), 2, 'more', 'split', T)[0].body).toEqual({ pax: 2, note: 'more', pending: 'split', auto_adjust: true });
    expect(addReqs(L('g1'), '4', 'x', null, T)).toEqual([{ method: 'POST', path: '/v1/seat-lock-groups/g1/add', version: 8, ifMatch: true, body: { pax: 4, note: 'x' } }]);
    const k = addReqs(L('k_y'), '1', '', null, T);
    expect(k.map((r) => [r.path, r.version])).toEqual([['/v1/seat-locks/k_t/add', 6], ['/v1/seat-locks/k_n/add', 7]]);
    expect(k[0].body).toEqual({ pax: 1, auto_adjust: true });
  });
  it('the parent grew: legacy alert', () => {
    expect(autoAdjustedMsg({ adjusted_pax: 0 })).toBe('');
    expect(autoAdjustedMsg({ adjusted_pax: 3, adjusted_parent: { pending_pax: 1 } })).toBe('ที่นั่งในล็อกแม่ไม่พอ · เพิ่มที่นั่งให้ล็อกแม่อัตโนมัติ 3 ที่\n\nเรือว่างไม่พอ · รอที่ว่าง (Pending) 1 ที่\nกด "ยืนยัน" ที่ล็อกแม่เมื่อมีที่ว่าง');
  });
  it('seats_short: the days and the question legacy asks', () => {
    const e = { status: 409, code: 'seats_short', body: { short: [{ service_date: T, free: 2, want: 5, short: 3 }] } };
    const s = shortOf(e)!;
    expect(s).toEqual([{ date: T, free: 2, want: 5, short: 3 }]);
    expect(shortOf({ status: 409, code: 'below_floor' })).toBeNull();
    expect(pendAskView('add', s)).toMatchObject({ splitLbl: 'ล็อก 2 ที่ทันที · อีก 3 ที่เป็น Pending', showAll: false });
    expect(pendAskView('create', s).showAll).toBe(true);
    expect(pendAskView('add', [{ date: T, free: 0, want: 5, short: 5 }]).splitLbl).toBe('Pending ทั้ง 5 ที่ · รอที่ว่าง');
    expect(pendAskView('add', [...s, { date: addDays(T, 1), free: 0, want: 5, short: 5 }]).splitLbl).toBe('ล็อกเท่าที่ว่างของแต่ละรอบ · ส่วนที่ขาดเป็น Pending');
  });
  it('release seats: the ceiling is what the server lets go', () => {
    expect(releaseMax(L('d1'), T)).toBe(7);          // 10 − 3 drawn
    expect(releaseMax(L('d3'), T)).toBe(2);          // 5 − 2 in sub-groups − 1 drawn
    expect(releaseMax(L('c1'), T)).toBe(1);          // 2 − 1 drawn
    expect(releaseMax(L('g1'), T)).toBe(4);          // the tightest open departure (yesterday drew 2), the released one left out
    expect(releaseMax(L('k_y'), T)).toBe(1);         // a bulk sub-group: from today on, today drew 1
    expect(releaseScope(L('g1'))).toEqual({ text: 'ลดทุกวันในช่วง ' + addDays(T, -1) + ' → ' + addDays(T, 2) + ' · ถ้าจะคืนแค่วันเดียว ใช้ปุ่ม "ปล่อยรอบ" ในหน้า By trip date', wide: true });
    expect(releaseScope(L('c1'))).toEqual({ text: 'คืนเฉพาะวันที่ ' + addDays(T, 1) + ' · วันอื่นไม่กระทบ', wide: false });
    expect(releaseScope(L('d1')).text).toBe('');
    expect(releaseReqs(L('d1'), 2, T)).toEqual([{ method: 'POST', path: '/v1/seat-locks/d1/release', version: 4, ifMatch: true, body: { pax: 2 } }]);
    expect(releaseReqs(L('g1'), 2, T)[0]).toMatchObject({ path: '/v1/seat-lock-groups/g1/release', version: 8, body: { pax: 2 } });
    expect(releaseReqs(L('k_y'), 1, T).map((r) => r.path)).toEqual(['/v1/seat-locks/k_t/release', '/v1/seat-locks/k_n/release']);
  });
  it('a whole-boat hold: released whole, no pax', () => {
    expect(boatReleaseReq(L('h1'))).toEqual({ method: 'POST', path: '/v1/seat-locks/h1/release', version: 3, ifMatch: true, body: {} });
    expect(boatReleaseAsk('Andaman 1', 45, T)).toBe('Release the whole-boat hold?\n\nAndaman 1 (45 seats) on ' + T + '\n\nThe boat goes back into the seat pool immediately and anyone can book it.');
  });
});

describe('runLock (server first)', () => {
  afterEach(() => { delete window.laOps; });
  const fake = (call: (m: string, p: string, b: unknown, h?: Record<string, string>) => Promise<unknown>) => {
    const o = { call: vi.fn(call), post: vi.fn(async () => ({ released: 2 })), queue: (fn: () => Promise<unknown>) => fn(), fail: vi.fn(), wrote: vi.fn() };
    window.laOps = o as unknown as LaOps;
    return o;
  };
  it('a yes: If-Match sent, every screen reads again', async () => {
    const o = fake(async () => ({ id: 'd1' }));
    const r = await runLock('t', addReqs(L('d1'), 2, '', null, T));
    expect(r.ok).toBe(true);
    expect(o.call).toHaveBeenCalledWith('POST', '/v1/seat-locks/d1/add', { pax: 2 }, { 'If-Match': '"4"' });
    expect(o.wrote).toHaveBeenCalledWith('seat_lock');
    await runLock('t', [releaseOverdueReq(T)]);
    expect(o.post).toHaveBeenCalledWith('/v1/seat-locks/release-overdue', { service_date: T });
  });
  it('a refusal: the red toast, nothing read again', async () => {
    const o = fake(async () => { throw Object.assign(new Error('Only 1'), { status: 409, code: 'below_floor' }); });
    const r = await runLock('Seats not released', releaseReqs(L('d1'), 9, T));
    expect(r.ok).toBe(false);
    expect(o.fail).toHaveBeenCalledWith('Seats not released', expect.anything());
    expect(o.wrote).not.toHaveBeenCalled();
  });
  it('seats_short with onShort: no toast, the days back; a quiet code: no toast', async () => {
    let o = fake(async () => { throw Object.assign(new Error('short'), { status: 409, code: 'seats_short', body: { short: [{ service_date: T, free: 1, want: 3, short: 2 }] } }); });
    const r = await runLock('t', addReqs(L('d1'), 3, '', null, T), { onShort: true });
    expect(r.ok === false && r.short).toEqual([{ date: T, free: 1, want: 3, short: 2 }]);
    expect(o.fail).not.toHaveBeenCalled();
    o = fake(async () => { throw Object.assign(new Error('none'), { status: 409, code: 'no_free_seats' }); });
    await runLock('t', [confirmPendingReq(L('d1'), addDays(T, 1))!], { quiet: ['no_free_seats'] });
    expect(o.fail).not.toHaveBeenCalled();
  });
  it('part of a several-day write went through: the screen reads again', async () => {
    let n = 0;
    const o = fake(async () => { if (n++) throw Object.assign(new Error('no'), { status: 409, code: 'x' }); return {}; });
    const r = await runLock('t', addReqs(L('k_y'), 1, '', null, T));
    expect(r.ok).toBe(false);
    expect(o.call).toHaveBeenCalledTimes(2);
    expect(o.wrote).toHaveBeenCalledWith('seat_lock');
  });
});
