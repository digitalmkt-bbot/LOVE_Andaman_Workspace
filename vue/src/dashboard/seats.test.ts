import { describe, expect, it } from 'vitest';
import { bdChips, calGrid, famChips, frChip, progLabel, progView, shiftMonth, todayFoot, type ProgDayInput, type SeatMonth, chipsThatFit, famCodes } from './seats';

const month: SeatMonth = { days: [
  { date: '2026-12-01', cap: 220, free: 99, booked: 121, weather_closed: 0, state: 't4' },
  { date: '2026-12-02', cap: 0, free: 0, booked: 0, weather_closed: 0, state: 'wx' },
  { date: '2026-12-04', cap: 310, free: 100, booked: 201, weather_closed: 2, state: 't3' },
  { date: '2026-12-05', cap: 100, free: 0, booked: 100, weather_closed: 0, state: 'soldout' },
] };

describe('calGrid', () => {
  const g = calGrid('2026-12', month, '2026-12-04');
  it('starts on Monday (1 Dec 2026 is a Tuesday) and has every day', () => {
    expect([g.label, g.lead, g.cells.length]).toEqual(['December 2026', 1, 31]);
  });
  it('a running day: free / cap, its pax and the weather count; today flagged', () => {
    const c = g.cells[3];
    expect([c.num, c.sub, c.extra, c.today, c.closed]).toEqual(['100', '/310 free', '201 pax · ⛈2', true, false]);
  });
  it('weather and a day the answer lacks are closed', () => {
    expect([g.cells[1].num, g.cells[1].sub, g.cells[1].extra, g.cells[1].closed]).toEqual(['⛈', 'Cancelled', null, true]);
    expect([g.cells[2].num, g.cells[2].sub, g.cells[2].closed]).toEqual(['—', 'Closed', true]);
  });
  it('sold out keeps its count and pax', () => { expect([g.cells[4].num, g.cells[4].extra]).toEqual(['0', '100 pax']); });
});

describe('todayFoot / shiftMonth / famChips / frChip / bdChips / progLabel', () => {
  it('today from the month, null when the month lacks it', () => {
    expect(todayFoot(month, '2026-12-04')).toEqual({ has: true, booked: 201, free: 100, cap: 310 });
    expect(todayFoot(month, '2026-12-02')?.has).toBe(false);
    expect(todayFoot(month, '2026-12-09')).toBeNull();
    expect(todayFoot(null, '2026-12-04')).toBeNull();
  });
  it('months across a year', () => { expect([shiftMonth('2026-12', 1), shiftMonth('2026-01', -1), shiftMonth('2026-12', -12)]).toEqual(['2027-01', '2025-12', '2025-12']); });
  it('each family once, in route order', () => {
    const fams = [{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }];
    expect(famChips([{ family_id: 'b' }, { family_id: null }, { family_id: 'a' }, { family_id: 'b' }], fams as never).map((f) => f.id)).toEqual(['b', 'a']);
  });
  it('the free chip: none / full / low / ok', () => {
    expect(frChip(0, 0, 5)).toEqual({ cls: 'none', text: 'ไม่จำกัด', n: null });
    expect(frChip(0, 0, 0).text).toBe('—');
    expect(frChip(50, 0, 50).cls).toBe('full');
    expect(frChip(50, 9, 41)).toEqual({ cls: 'low', text: 'ว่าง', n: 9 });
    expect(frChip(50, 10, 40).cls).toBe('');
  });
  it('only the non-zero head types', () => { expect(bdChips({ ad: 3, chd: 0, inf: 1, foc: 2 })).toEqual([{ n: 3, k: 'A', foc: false }, { n: 1, k: 'I', foc: false }, { n: 2, k: 'F', foc: true }]); });
  it('the day label', () => { expect(progLabel('2026-12-04')).toBe('Fri 4 Dec'); });
});

describe('progView', () => {
  const D = '2026-12-04';
  const base = (o: Partial<ProgDayInput> = {}): ProgDayInput => ({
    date: D,
    routes: [
      { id: 'r1', name: 'Similan by Speedboat', pier: 'tublamu', family_id: 'sim', times: ['08:00'] },
      { id: 'r2', name: 'Similan by Catamaran', pier: 'tublamu', family_id: 'sim', times: ['07:30'] },
      { id: 'r3', name: 'Phi Phi', pier: 'panwa', family_id: 'pp', times: ['08:30'] },
      { id: 'r4', name: 'Surin', pier: 'tublamu', family_id: 'sur', times: ['08:00'] },
    ] as never,
    families: [{ id: 'pp', name: 'Phi Phi', color: '#c0392b' }, { id: 'sim', name: 'Similan', color: '#3B6D11' }, { id: 'sur', name: 'Surin', color: '#000' }] as never,
    avail: [
      { route_id: 'r1', service_date: D, booked_pax: 52, locked_pax: 8, available_seats: 40, deployments: [{ boat_id: 'b1', capacity: 60, chartered: false }, { boat_id: 'b2', capacity: 40, chartered: false }], open: true },
      { route_id: 'r2', service_date: D, booked_pax: 6, locked_pax: 0, available_seats: 0, deployments: [], open: true },
      { route_id: 'r3', service_date: D, booked_pax: 20, locked_pax: 0, available_seats: 30, deployments: [{ boat_id: 'b3', capacity: 50, chartered: true }, { boat_id: 'b4', capacity: 50, chartered: false }], open: true },
      { route_id: 'r4', service_date: D, booked_pax: 0, locked_pax: 0, available_seats: 30, deployments: [{ boat_id: 'b5', capacity: 30, chartered: false }], open: false },
    ] as never,
    wx: new Set<string>(),
    trips: [
      { route_id: 'r1', bookings: 3, pax: { ad: 10, chd: 2, inf: 0, foc: 1 }, seat_pax: 12 },
      { route_id: 'r2', bookings: 1, pax: { ad: 4, chd: 0, inf: 0, foc: 0 }, seat_pax: 4 },
      { route_id: 'r4', bookings: 1, pax: { ad: 2, chd: 0, inf: 0, foc: 0 }, seat_pax: 2 },
    ] as never,
    fam: '', pier: 'all', open: {},
    ...o,
  });
  it('families in the families order, trips by departure; a family with two trips opens by itself', () => {
    const v = progView(base());
    expect(v.fams.map((f) => [f.id, f.open, f.rows.map((r) => r.id)])).toEqual([['pp', false, ['r3']], ['sim', true, ['r2', 'r1']], ['sur', false, ['r4']]]);
  });
  it('a trip with no boat counts the by-trip seats; seats and locks from availability; a closed trip with heads stays as off', () => {
    const v = progView(base());
    const sim = v.fams.find((f) => f.id === 'sim')!;
    expect(sim.rows.map((r) => [r.id, r.has, r.bk, r.cap, r.av, r.lk])).toEqual([['r2', false, 4, 0, 0, 0], ['r1', true, 52, 100, 40, 8]]);
    expect([sim.bk, sim.lk, sim.cap, sim.av, sim.capN, sim.run, sim.off]).toEqual([56, 8, 100, 40, 1, 2, 0]);
    const sur = v.fams.find((f) => f.id === 'sur')!;
    expect([sur.run, sur.off, sur.rows[0].run, sur.pax]).toEqual([0, 1, false, 2]);
  });
  it('the day totals count running trips with boats only (chartered boats out of the seats)', () => {
    const v = progView(base());
    expect([v.tCap, v.tFree, v.tBkd, v.bookings, v.pax]).toEqual([150, 70, 72, 5, 19]);
  });
  it('weather drops a trip from the totals; the pier and programme filters; a family folded by hand', () => {
    expect(progView(base({ wx: new Set(['r1']) })).tCap).toBe(50);
    expect(progView(base({ pier: 'panwa' })).fams.map((f) => f.id)).toEqual(['pp']);
    expect(progView(base({ fam: 'sim' })).fams.map((f) => f.id)).toEqual(['sim']);
    expect(progView(base({ open: { sim: false, pp: true } })).fams.map((f) => f.open)).toEqual([true, false, false]);
  });
});

describe('§dashChipLine · programme chips on one line', () => {
  it('gives each programme its code, a new one a code of its own', () => {
    expect(famCodes([{ id: 'similan', name: 'Similan Islands' }, { id: 'nyaung', name: 'Day Trip - Nyaung Oo Phee Island' }, { id: 'x1', name: 'Simba Island' }, { id: 'x2', name: 'Coral Bay' }]))
      .toEqual(['SIM', 'NOP', 'SI2', 'CBA']);
  });
  it('keeps All and the chosen chip, and takes the rest off from the end', () => {
    expect(chipsThatFit([10, 10, 10], 40, 4, 20, 0)).toEqual([true, true, true]);
    expect(chipsThatFit([10, 20, 20, 20, 20], 80, 4, 20, 0)).toEqual([true, true, false, false, false]);
    expect(chipsThatFit([10, 20, 20, 20, 20], 80, 4, 20, 4)).toEqual([true, false, false, false, true]);
  });
});
