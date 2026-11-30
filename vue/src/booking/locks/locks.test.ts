import { describe, expect, it } from 'vitest';
import { addDays, boatBox, buildLocks, cutoffLabel, dayBox, freeOn, kpis, listView, locksOnDate, type Ctx, type ListFilter, type Names, type SrvGroup, type SrvLock } from './locks';

const T = '2026-12-10';
const NOW = new Date(T + 'T09:00:00').getTime();
const names: Names = {
  route: new Map([['r1', { name: 'Similan', color: '#1683C7', land: false }], ['r2', { name: 'Surin', color: '#C0392B', land: false }], ['rl', { name: 'City Tour', color: '#888888', land: true }]]),
  agent: new Map([['a1', { name: 'Klook', color: '#123456' }], ['a2', { name: 'Agoda', color: null }]]),
  boat: new Map([['b1', 'Andaman 1']]),
};
const row = (o: Partial<SrvLock> & { id: string }): SrvLock => ({
  route_id: 'r1', service_date: addDays(T, 1), pax: 10, pending_pax: 0, released_pax: 0, holder_type: 'agent', agent_id: 'a1', status: 'active', state: 'active',
  expiry: null, reason: null, group_id: null, parent_id: null, created_at: '2026-12-01T00:00:00Z', drawn_pax: 0, used_pax: 0, remaining_pax: 10, held_pax: 10,
  allocated_pax: 0, sub_group_room: 10, holding: true, release_at: null, overdue: false, ...o,
});
const relAt = (d: string) => new Date(addDays(d, -1) + 'T18:00:00').toISOString();
const deps = (gid: string, from: number, to: number, x: (d: string, i: number) => Partial<SrvLock> = () => ({})) => {
  const out: SrvLock[] = [];
  for (let i = from; i <= to; i++) {
    const d = addDays(T, i), at = relAt(d);
    out.push(row({ id: gid + '_' + d, group_id: gid, route_id: 'r2', agent_id: 'a2', service_date: d, pax: 6, remaining_pax: 6, held_pax: 6, release_at: at, overdue: NOW >= Date.parse(at), ...x(d, i) }));
  }
  return out;
};
const rows: SrvLock[] = [
  row({ id: 'd1', drawn_pax: 3, used_pax: 3, remaining_pax: 7, held_pax: 7, reason: 'daily' }),
  row({ id: 'd2', agent_id: 'a2', route_id: 'r2', pax: 8, pending_pax: 3, drawn_pax: 1, used_pax: 1, held_pax: 4, remaining_pax: 4 }),
  row({ id: 'd3', holder_type: 'office', agent_id: null, service_date: addDays(T, 2), pax: 5, drawn_pax: 1, used_pax: 0, held_pax: 4, allocated_pax: 2, sub_group_room: 3 }),
  row({ id: 'c1', parent_id: 'd3', service_date: addDays(T, 2), pax: 2, sub_name: 'Grp A', drawn_pax: 1, used_pax: 1, held_pax: 0 }),
  ...deps('g1', -3, 5, (d, i) => (i === 2 ? { status: 'released', state: 'released', holding: false, held_pax: 0, remaining_pax: 0, released_pax: 6, overdue: false }
    : i === 4 ? { pending_pax: 2, held_pax: 4 } : i === -1 ? { drawn_pax: 2, used_pax: 2, held_pax: 4 } : {})),
  row({ id: 'h1', boat_id: 'b1', boat_deal: 'any', pax: 30, boat_capacity: 45, expiry: addDays(T, -1), overdue: true, held_pax: null, reason: 'charter talk' }),
  row({ id: 'land1', route_id: 'rl', pax: 4 }),
  row({ id: 'old', service_date: addDays(T, -2), pax: 4, released_pax: 4, status: 'released', state: 'released', holding: false, held_pax: 0 }),
];
const groups: SrvGroup[] = [{ id: 'g1', route_id: 'r2', holder_type: 'agent', agent_id: 'a2', date_from: addDays(T, -3), date_to: addDays(T, 5), weekdays: [], pax: 6,
  release_days_before: 1, release_time: '18:00', departures: 9, departures_past: 3, state: 'active', used_pax: 2 }];
const all = buildLocks(rows, groups);
const ctx: Ctx = { all, names, land: false, today: T, now: NOW };
const none = () => null;
const F: ListFilter = { q: '', route: '', holder: '', scope: '', st: 'active', grp: 'holder' };

describe('buildLocks (ops/30 build)', () => {
  it('a day lock, a sub-group, a bulk lock with its departures, a hold', () => {
    const by = (id: string) => all.find((l) => l.id === id)!;
    expect(by('d1')).toMatchObject({ scope: 'day', qty: 10, used: 3, status: 'active', holderId: 'a1' });
    expect(by('c1')).toMatchObject({ parentId: 'd3', subName: 'Grp A', holderType: 'office' });
    const g = by('g1');
    expect(g).toMatchObject({ scope: 'bulk', isGroup: true, qty: 6, used: 2, departures: 9, departuresPast: 3, releasedDates: [addDays(T, 2)], status: 'active' });
    expect(g.pendBy).toEqual({ [addDays(T, 4)]: 2 });
    expect(by('h1')).toMatchObject({ scope: 'boat', boatId: 'b1', qty: 30, subName: 'any', status: 'active' });
    expect(by('old')).toMatchObject({ status: 'released', qty: 0 });
  });
  it('a bulk lock is on the days the server made a departure for', () => {
    expect(locksOnDate(all, addDays(T, 5)).map((l) => l.id)).toEqual(['g1']);
    expect(locksOnDate(all, addDays(T, 6)).map((l) => l.id)).toEqual([]);
  });
});

describe('the tab figures', () => {
  it('cards: counts, tomorrow, used and conversion, holds, overdue rounds', () => {
    const k = kpis(ctx);
    expect(k).toMatchObject({ active: 4, nDay: 3, nBulk: 1, boatActive: 1, boatSeats: 45, boatOd: 1 });
    // tomorrow: d1 held 7 + d2 held 4 + g1 held 6
    expect(k).toMatchObject({ tomorrowHeld: 17, tomorrowLocks: 3, tomorrowRoutes: 2 });
    // used: d1 3 + d2 1 + d3 0 + c1 1 + g1 2 (land and released 'old' used 0) · offered: 10 + 8 + 5 + 6×3 + old 0
    expect(k.used).toBe(7);
    expect(k.conv).toBe(Math.round((7 / 41) * 100));
    expect(k.odRounds).toBeGreaterThanOrEqual(1);   // today's round: due yesterday 18:00
    expect(k.spark[2]).toBe(4);                      // T+2: d3 4 (g1 released)
  });
  it('the day box: rows sorted by holder, pending and its free seats, released round, holds', () => {
    const d = dayBox(ctx, 1, (r, day) => (r === 'r2' && day === addDays(T, 1) ? { route_id: r, service_date: day, available_seats: 2, deployed_capacity: 40 } : null));
    expect(d.tag).toBe('พรุ่งนี้');
    expect(d.rows.map((r) => [r.holder, r.lock.id])).toEqual([['Agoda', 'd2'], ['Agoda', 'g1'], ['Klook', 'd1']]);
    expect(d.rows[0]).toMatchObject({ qty: 8, pend: 3, pendCan: 2, used: 1, held: 4 });
    expect(d.boats[0]).toMatchObject({ boat: 'Andaman 1', cap: 45, overdue: true, holder: 'Klook' });
    expect(d).toMatchObject({ locks: 3, qty: 10 + 5 + 6, pend: 3, used: 4, held: 17 });
    const r2 = dayBox(ctx, 2, none).rows.find((r) => r.lock.id === 'g1')!;
    expect(r2).toMatchObject({ released: true, rel: { kind: 'released' } });
    const today = dayBox(ctx, 0, none);
    expect(today.tag).toBe('วันนี้');
    expect(today.overdueLocks).toBe(1);
    expect(today.rows[0].rel.kind).toBe('overdue');
  });
  it('the whole-boat box', () => {
    const b = boatBox(ctx)!;
    expect(b).toMatchObject({ seats: 45, odCount: 1, odSeats: 45 });
    expect(b.rows[0]).toMatchObject({ fixed: false, minCap: 30, reason: 'charter talk' });
  });
  it('the list: the land lock is not on the marine page; groups, pending, sub-groups', () => {
    const v = listView(ctx, F, none, (s) => s, (s, ...a) => s.replace('{0}', String(a[0])));
    expect(v.count).toBe(4);
    expect(v.groups.map((g) => g.key)).toEqual(['Agoda', 'Klook', 'Office hold']);
    const g1 = v.groups[0].rows.find((r) => r.lock.id === 'g1')!;
    expect(g1).toMatchObject({ bulk: true, qty: 6, left: 6, rounds: { total: 9, past: 3 }, rel: 'ปล่อย 1 วันก่อน 18:00' });
    expect(g1.pendDates).toEqual([{ date: addDays(T, 4), n: 2 }]);
    const d2 = v.groups[0].rows.find((r) => r.lock.id === 'd2')!;
    expect(d2).toMatchObject({ left: 4, confirm: { date: addDays(T, 1), n: 3 } });   // no availability: legacy's "free unknown" = all pending
    const d3 = v.groups[2].rows[0];
    expect(d3).toMatchObject({ usedTot: 1, canSub: true, kids: [{ name: 'Grp A', used: 1, qty: 2, left: 1 }] });
    expect(v.groups[0].daySeats).toBe(4);
    expect(listView({ ...ctx, land: true }, F, none, (s) => s, (s) => s).count).toBe(1);
    expect(listView(ctx, { ...F, st: 'all', grp: 'none' }, none, (s) => s, (s) => s).count).toBe(5);
  });
  it('free seats and the cutoff label', () => {
    expect(freeOn({ route_id: 'r', service_date: T, available_seats: 5, deployed_capacity: 0 })).toBeNull();
    expect(freeOn({ route_id: 'r', service_date: T, available_seats: -2, deployed_capacity: 30 })).toBe(0);
    const g = all.find((l) => l.id === 'g1')!;
    expect(cutoffLabel({ ...g, releaseDaysBefore: 0 }, (s) => s, (s) => s)).toBe('ปล่อย วันเดินทาง 18:00');
  });
});
