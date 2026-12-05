import { describe, expect, it } from 'vitest';
import { bdView, curve, dayView, shortName, windowView, type DayWithSeries, type SeriesAnswer, type SeriesBucket } from './overview';

const LBL = { seats: 'ที่นั่งวันนี้', topRoute: 'เส้นทางเด่น', routes: 'เส้นทาง', charter: 'เหมา', noBoat: 'ยังไม่จัดเรือ', seatsWord: 'ที่นั่ง' };
const cat = [{ id: 'r1', name: 'Phi Phi Bamboo by Speedboat' }, { id: 'r2', name: 'Similan Islands by Speedboat' }, { id: 'r3', name: 'Krabi' }, { id: 'r4', name: 'Surin' }];
const route = (id: string, cap: number, booked: number, charter = 0) =>
  ({ route_id: id, name: id, capacity: cap, booked_pax: booked, pending_approval_pax: 0, locked_pax: 0, free_seats: 0, fill_percent: 0, state: 'open' as const, charter_pax: charter, unlimited: false });
const bucket = (b: string, o: Partial<SeriesBucket> = {}): SeriesBucket => ({ bucket: b, booked: 0, charter_pax: 0, capacity: 0, weather_routes: 0, route_booked: {}, charter_boats: [], ...o });
const summary = { total_capacity: 0, booked_pax: 0, pending_approval_pax: 0, pending_approval_count: 0, free_seats: 0, fill_percent: 0, active_boats: 0, available_boats: 0, fixing_boats: 0, unavailable_boats: 0, operating_percent: 0 };

describe('shortName', () => {
  it('cuts legacy long names', () => { expect(shortName('Phi Phi Bamboo by Speedboat')).toBe('Phi Phi Spd'); expect(shortName('Krabi')).toBe('Krabi'); });
});

describe('dayView', () => {
  const a: DayWithSeries = {
    version: 1, date: '2026-12-03', mode: 'day', generated_at: '', summary, boats: [],
    routes: [route('r1', 100, 40), route('r2', 80, 60, 33), route('r3', 50, 0)],
    series: [bucket('2026-12-03', { capacity: 243, weather_routes: 2, charter_boats: [{ boat_id: 'b1', pax: 30 }, { boat_id: null, pax: 3 }] })],
    rolling_month: { series: [bucket('2026-12-03', { weather_routes: 2, capacity: 999, charter_boats: [{ boat_id: 'b1', pax: 30 }, { boat_id: null, pax: 3 }] })] },
  };
  it('a bar per route with seats, fullest first, then charter per boat (no boat last); capacity from the day bar', () => {
    const v = dayView(a, cat, (id) => (id === 'b1' ? 'Verona' : ''), LBL);
    expect(v.bars.map((b) => [b.label, b.val])).toEqual([['Similan Spd', 60], ['Phi Phi Spd', 40], ['เหมา · Verona', 30], ['เหมา · ยังไม่จัดเรือ', 3]]);
    expect(v.bars[0].h).toBe(100);
    expect([v.total, v.cap, v.fill, v.weather]).toEqual([133, 243, 55, 2]);
    expect(v.stats.map((s) => s.val)).toEqual(['133', '55%', 'Similan Spd', '2']);
    expect(v.stats[2].sub).toBe('60 ที่นั่ง');
  });
  it('charter heads with no per-boat split keep one bar', () => {
    const v = dayView({ ...a, rolling_month: undefined, series: [bucket('2026-12-03', { capacity: 243 })] }, cat, () => '', LBL);
    expect(v.bars[v.bars.length - 1]).toMatchObject({ label: 'เหมาลำ Charter', val: 33 });
    expect(v.cap).toBe(243);
  });
  it('day-only responses preserve per-boat charter bars and weather without any rolling read', () => {
    const v = dayView({ ...a, rolling_month: undefined }, cat, () => 'Verona', LBL);
    expect(v.weather).toBe(2);
    expect(v.bars.filter((b) => b.charter !== undefined).map((b) => b.val)).toEqual([30, 3]);
  });
});

describe('windowView', () => {
  const w: SeriesAnswer = {
    series: [
      bucket('2026-12-01', { booked: 20, capacity: 100, route_booked: { r1: 10, r2: 5, r3: 3, r4: 2 } }),
      bucket('2026-12-02', { booked: 0, charter_pax: 10, capacity: 0 }),
      bucket('2026-12-03', { booked: 50, capacity: 200, weather_routes: 1, route_booked: { r1: 50 } }),
    ],
    top_routes: [{ route_id: 'r1', name: 'x', pax: 60 }, { route_id: 'r2', name: 'y', pax: 5 }, { route_id: 'r3', name: 'z', pax: 3 }],
    other_routes_pax: 2,
    series_stats: { total_pax: 80, total_capacity: 300, fill_percent: 26.7, average_per_bucket: 27, charter_pax: 10, weather_routes: 1,
      best: { bucket: '2026-12-03', fill_percent: 25 }, slowest: { bucket: '2026-12-01', fill_percent: 20 } },
  };
  const mon = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const L = { peak: 'วันพีค', quiet: 'วันเงียบ', topRoute: 'เส้นทางเด่น', avgPer: 'เฉลี่ย / วัน', seatsWord: 'ที่นั่ง' };
  it('stacks top 3, Other and Charter; capacity outline; flags', () => {
    const v = windowView(w, 'month', cat, '2026-12-02', mon, L);
    expect(v.bars[0].segs.map((s) => [s.label, s.v])).toEqual([['Phi Phi Spd', 10], ['Similan Spd', 5], ['Krabi', 3], ['Other', 2]]);
    expect(v.bars[1]).toMatchObject({ noBoat: true, today: true, total: 10 });
    expect(v.bars[2]).toMatchObject({ sel: true, weather: 1, capH: 100, totH: 25, label: '3' });
    expect(v.legend.map((l) => [l.label, l.val])).toEqual([['Phi Phi Spd', 60], ['Similan Spd', 5], ['Krabi', 3]]);
    expect(v.stats.map((s) => [s.val, s.sub])).toEqual([['3 Dec', '25% fill'], ['1 Dec', '20% fill'], ['Phi Phi Spd', '60 ที่นั่ง'], ['27', 'ที่นั่ง']]);
    expect([v.total, v.cap, v.fill, v.other, v.charter, v.weather]).toEqual([80, 300, 26.7, 2, 10, 1]);
  });
  it('year buckets are months', () => {
    const v = windowView({ series: [bucket('2026-11'), bucket('2026-12')], series_stats: { ...w.series_stats!, best: { bucket: '2026-12', fill_percent: 9 }, slowest: null } }, 'year', cat, '2026-12-03', mon, L);
    expect(v.bars.map((b) => [b.label, b.today, b.showLabel])).toEqual([['Nov', false, true], ['Dec', true, true]]);
    expect(v.stats[0].val).toBe('Dec');
    expect(v.stats[1].val).toBe('—');
  });
});

describe('bdView', () => {
  const counts: Record<string, { bk: number; pax: number }> = {};
  for (let d = 1; d <= 3; d++) counts['2026-12-0' + d] = { bk: d, pax: d * 10 };
  counts['2026-11-26'] = { bk: 1, pax: 7 };
  it('7 days ending on the picked day, trend against the 7 before', () => {
    const v = bdView(counts, '2026-12-03', '2026-12-02', 7);
    expect(v.cols.map((c) => c.ds)).toEqual(['2026-11-27', '2026-11-28', '2026-11-29', '2026-11-30', '2026-12-01', '2026-12-02', '2026-12-03']);
    expect([v.avg, v.prevAvg, v.delta, v.pct]).toEqual([9, 1, 8, 800]);
    expect(v.cols[v.cols.length - 1]).toMatchObject({ sel: true, h: 100, wd: 'THU', dd: 3 });
    expect(v.cols[v.cols.length - 2]).toMatchObject({ today: true, sel: false });
    expect(v.sel).toEqual({ bk: 3, pax: 30 });
  });
  it('30 days labels every fifth, the picked day and today', () => {
    const v = bdView(counts, '2026-12-03', '2026-12-03', 30);
    expect(v.slim).toBe(true);
    expect(v.cols.filter((c) => c.showLabel).length).toBe(7);
  });
  it('curve starts at the first bar centre', () => {
    expect(curve([0, 76], 76).startsWith('M 85.0 76.0')).toBe(true);
  });
});
