/* §vueD2 · the Dashboard's "Bookings overview" (day / 30 days / 12 months) and "Bookings / day" cards, from the server's answers:
   GET /v1/dashboard?date=D&mode=day&include=rolling_month,rolling_year   the day answer, its 30-day and 12-month windows (series[],
                                                                          top_routes[], other_routes_pax, series_stats{})
   GET /v1/dashboard?date=D-1&mode=day                                    yesterday's booked seats (the "เทียบเมื่อวาน" figure)
   GET /v1/bookings/daily-counts?from=D-59&to=D                           bookings and pax made per day
   Here only legacy renderDash's picking of fields and its layout sums (bar heights, labels, the 7/30-day averages); every count is the
   server's. Same order and rounding as legacy, so both pages read alike. */
import type { CatRoute, DashAnswer } from './dashboard';

export type OvMode = 'day' | 'month' | 'year';
export interface SeriesBucket {
  bucket: string; booked: number; charter_pax: number; total?: number; capacity: number; fill_percent?: number; weather_routes: number;
  route_booked: Record<string, number>; charter_boats: { boat_id: string | null; pax: number }[];
}
export interface SeriesAnswer {
  series: SeriesBucket[]; top_routes?: { route_id: string; name: string; pax: number }[]; other_routes_pax?: number;
  series_stats?: { total_pax: number; total_capacity: number; fill_percent: number; average_per_bucket: number; charter_pax: number; weather_routes: number;
    best: { bucket: string; fill_percent: number } | null; slowest: { bucket: string; fill_percent: number } | null };
}
/** the day answer as asked with include=rolling_month,rolling_year */
export type DayWithSeries = DashAnswer & { series?: SeriesBucket[]; rolling_month?: SeriesAnswer; rolling_year?: SeriesAnswer };

const num = (v: unknown): number => (Number.isFinite(+(v as number)) ? +(v as number) : 0);

/** legacy _shortName: the long programme names cut for the legend and bar labels */
export function shortName(name: string): string {
  return String(name || '')
    .replace('Phi Phi Bamboo by Speedboat', 'Phi Phi Spd')
    .replace('Early OTA Phi Phi Bamboo', 'E.OTA Phi Phi')
    .replace('Early SY Phi Phi Bamboo', 'E.SY Phi Phi')
    .replace('Phi Phi Bamboo - FS', 'Phi Phi FS')
    .replace('Similan Islands by Speedboat', 'Similan Spd')
    .replace('Similan Islands by Catamaran', 'Similan Cat')
    .replace('Surin Islands by Speedboat', 'Surin Spd')
    .replace('Early Krabi + Phang Nga', 'Krabi+PgNga')
    .replace('Whale Shark Phi Phi Maiton Sunset', 'Whale Shark');
}

export const SEG_PAL = ['#5AA86E', '#D9A520', '#C86A3E', '#8A93A8'];
export const CHARTER_COLOR = '#7A5BC4';
const DAY_PAL = ['#5AA86E', '#D9A520', '#C86A3E', '#3E7FB0', '#7A5BC4', '#2E9B72', '#C4577F', '#A87F1E', '#2E8C9B'];
const CH_PAL = ['#7A5BC4', '#9B7FD6', '#5E43A6', '#B49BE2', '#4A3489'];

export interface DayBar { label: string; val: number; color: string; h: number; charter?: string }
export interface OvStat { val: string; key: string; sub: string; color: string }
export interface DayView { bars: DayBar[]; total: number; cap: number; fill: number; stats: OvStat[]; weather: number }

/** Day mode (legacy _bkDay for the picked day + the day plot): one bar per route with seats sold, then the charter heads per boat. */
export function dayView(a: DayWithSeries, cat: readonly CatRoute[], boatName: (id: string) => string, lbl: { seats: string; topRoute: string; routes: string; charter: string; noBoat: string; seatsWord: string }): DayView {
  const catName = new Map(cat.map((r) => [r.id, r.name || ''] as const));
  const routeBooked: [string, number][] = [];
  let booked = 0, capacity = 0, charter = 0;
  for (const r of a.routes) { const n = num(r.booked_pax); routeBooked.push([r.route_id, n]); booked += n; capacity += num(r.capacity); charter += num(r.charter_pax); }
  // the day's own bar of the 30-day window has the charter heads per boat and the weather count (legacy §dashDayBucket)
  const rb = a.rolling_month?.series?.find((x) => x.bucket === a.date) ?? null;
  const db = a.series?.find((x) => x.bucket === a.date) ?? null;
  const capB = db && db.capacity != null ? db : rb && rb.capacity != null ? rb : null;
  if (capB) capacity = num(capB.capacity);
  const weather = rb && rb.weather_routes != null ? num(rb.weather_routes) : 0;
  const rows = routeBooked.filter(([, v]) => v > 0).sort((x, y) => y[1] - x[1]);
  const bars: DayBar[] = rows.map(([id, v], i) => ({ label: catName.get(id) ? shortName(catName.get(id)!) : id, val: v, color: DAY_PAL[i % DAY_PAL.length], h: 0 }));
  if (charter > 0) {
    const by = new Map<string, number>();
    for (const c of rb?.charter_boats ?? []) { const n = num(c.pax); if (n > 0) by.set(c.boat_id || '', (by.get(c.boat_id || '') ?? 0) + n); }
    const list = [...by].filter(([, v]) => v > 0).sort((x, y) => (x[0] === '' ? 1 : 0) - (y[0] === '' ? 1 : 0) || y[1] - x[1]);
    let sum = 0;
    list.forEach(([id, v], i) => {
      sum += v;
      bars.push({ label: lbl.charter + ' · ' + (id ? boatName(id) || id : lbl.noBoat), val: v, color: id ? CH_PAL[i % CH_PAL.length] : '#C9BDE6', charter: id, h: 0 });
    });
    if (sum < charter) bars.push({ label: 'เหมาลำ Charter', val: charter - sum, color: '#C9BDE6', charter: '', h: 0 });
  }
  const max = Math.max(1, ...bars.map((b) => b.val));
  bars.forEach((b) => { b.h = Math.max(b.val / max * 100, 3); });
  const total = booked + charter;
  const fill = capacity > 0 ? Math.round(total / capacity * 100) : 0;
  const top = rows[0] ?? null;
  return {
    bars, total, cap: capacity, fill, weather,
    stats: [
      { val: total.toLocaleString(), key: lbl.seats, sub: 'seats booked', color: '#3a3a36' },
      { val: fill + '%', key: 'fill', sub: total + ' / ' + (capacity || '-'), color: '#0C6B47' },
      { val: top ? shortName(catName.get(top[0]) || top[0]) : '—', key: lbl.topRoute, sub: top ? top[1] + ' ' + lbl.seatsWord : '', color: '#3a3a36' },
      { val: String(rows.length), key: lbl.routes, sub: 'routes today', color: '#3a3a36' },
    ],
  };
}

export interface WinSeg { v: number; pct: number; color: string; label: string }
export interface WinBar {
  key: string; label: string; showLabel: boolean; sel: boolean; today: boolean; total: number; capH: number; totH: number;
  noBoat: boolean; weather: number; segs: WinSeg[];
}
export interface WinLegend { color: string; label: string; val: number }
export interface WinView { bars: WinBar[]; legend: WinLegend[]; other: number; charter: number; weather: number; total: number; cap: number; fill: number; stats: OvStat[] }

/** Month / year mode (legacy renderDash with ops/91 laOpsDashSeries + laOpsDashStats): the server's window, bars stacked by its top 3 routes. */
export function windowView(w: SeriesAnswer, mode: 'month' | 'year', cat: readonly CatRoute[], today: string, mon: readonly string[],
  lbl: { peak: string; quiet: string; topRoute: string; avgPer: string; seatsWord: string }): WinView {
  const catName = new Map(cat.map((r) => [r.id, r.name || ''] as const));
  const s = w.series_stats;
  const top = (w.top_routes ?? []).map((t, i) => ({ id: t.route_id, name: shortName(catName.get(t.route_id) || t.name), total: num(t.pax), color: SEG_PAL[i] }));
  const topIds = new Set(top.map((t) => t.id));
  const n = w.series.length;
  const tot = (b: SeriesBucket) => num(b.booked) + num(b.charter_pax);
  const trendMax = Math.max(1, ...w.series.map((b) => Math.max(num(b.capacity), tot(b))));
  const labelOf = (b: SeriesBucket) => (mode === 'year' ? mon[+b.bucket.slice(5, 7) - 1] : String(+b.bucket.slice(8, 10)));
  const bars: WinBar[] = w.series.map((b, i) => {
    const t = tot(b), sel = i === n - 1, isToday = mode === 'year' ? b.bucket === today.slice(0, 7) : b.bucket === today;
    const wx = num(b.weather_routes);
    const segs: { v: number; color: string; label: string }[] = [];
    for (const r of top) { const v = num(b.route_booked?.[r.id]); if (v > 0) segs.push({ v, color: r.color, label: r.name }); }
    const other = Object.entries(b.route_booked ?? {}).filter(([id]) => !topIds.has(id)).reduce((x, [, v]) => x + num(v), 0);
    if (other > 0) segs.push({ v: other, color: SEG_PAL[3], label: 'Other' });
    if (num(b.charter_pax) > 0) segs.push({ v: num(b.charter_pax), color: CHARTER_COLOR, label: 'Charter เหมาลำ' });
    return {
      key: b.bucket, label: labelOf(b), showLabel: mode === 'year' || sel || isToday || wx > 0 || i % 5 === 0, sel, today: isToday, total: t,
      capH: num(b.capacity) / trendMax * 100, totH: t / trendMax * 100, noBoat: num(b.capacity) === 0 && t > 0, weather: wx,
      segs: segs.map((x) => ({ ...x, pct: t > 0 ? x.v / t * 100 : 0 })),
    };
  });
  const fmtB = (bucket: string) => (mode === 'year' ? mon[+bucket.slice(5, 7) - 1] : +bucket.slice(8, 10) + ' ' + mon[+bucket.slice(5, 7) - 1]);
  const pick = (x: { bucket: string; fill_percent: number } | null | undefined) => (x && w.series.some((b) => b.bucket === x.bucket) ? x : null);
  const best = pick(s?.best), slow = pick(s?.slowest), t0 = top[0] ?? null;
  return {
    bars, legend: top.map((t) => ({ color: t.color, label: t.name, val: t.total })),
    other: num(w.other_routes_pax), charter: num(s?.charter_pax), weather: num(s?.weather_routes),
    total: num(s?.total_pax), cap: num(s?.total_capacity), fill: num(s?.fill_percent),
    stats: [
      { val: best ? fmtB(best.bucket) : '—', key: lbl.peak, sub: best ? best.fill_percent + '% fill' : '—', color: '#0C6B47' },
      { val: slow ? fmtB(slow.bucket) : '—', key: lbl.quiet, sub: slow ? slow.fill_percent + '% fill' : '—', color: '#B4560A' },
      { val: t0 ? t0.name : '—', key: lbl.topRoute, sub: t0 ? t0.total + ' ' + lbl.seatsWord : '', color: '#3a3a36' },
      { val: num(s?.average_per_bucket).toLocaleString(), key: lbl.avgPer, sub: lbl.seatsWord, color: '#3a3a36' },
    ],
  };
}

/* ── Bookings / day (legacy §dashV3 card "ai") ─────────────────────────────────────────────────────────────────────────── */
export interface BdCol { ds: string; pax: number; bk: number; h: number; sel: boolean; today: boolean; wd: string; dd: number; showLabel: boolean }
export interface BdView { cols: BdCol[]; avg: number; prevAvg: number; delta: number; pct: number; sel: { pax: number; bk: number }; path: string; slim: boolean }
const WD = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
export const BD_W = 340, BD_H = 76;
const addDays = (ds: string, n: number): string => { const d = new Date(ds + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };

/** legacy _dvCurve: a smooth line through the bar tops, in the 340 × 76 box the bars sit in */
export function curve(vals: readonly number[], max: number): string {
  const n = vals.length, cw = BD_W / n;
  const P = vals.map((v, i) => [(i + 0.5) * cw, BD_H - (v / max) * BD_H]);
  let d = 'M ' + P[0][0].toFixed(1) + ' ' + P[0][1].toFixed(1);
  for (let i = 0; i < n - 1; i++) {
    const p0 = i > 0 ? P[i - 1] : P[0], p1 = P[i], p2 = P[i + 1], p3 = i + 2 < n ? P[i + 2] : P[n - 1];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ' C ' + c1[0].toFixed(1) + ' ' + c1[1].toFixed(1) + ', ' + c2[0].toFixed(1) + ' ' + c2[1].toFixed(1) + ', ' + p2[0].toFixed(1) + ' ' + p2[1].toFixed(1);
  }
  return d;
}

/** the last `range` days ending on the picked day, and the `range` days before them for the trend */
export function bdView(counts: Readonly<Record<string, { bk: number; pax: number }>>, ds: string, today: string, range: 7 | 30): BdView {
  const of = (d: string) => counts[d] ?? { bk: 0, pax: 0 };
  const slim = range > 7;
  const days = Array.from({ length: range }, (_, i) => addDays(ds, i - (range - 1)));
  const max = Math.max(1, ...days.map((d) => of(d).pax));
  const avg = Math.round(days.reduce((a, d) => a + of(d).pax, 0) / days.length);
  const prev = Array.from({ length: range }, (_, i) => of(addDays(ds, i - (range * 2 - 1))).pax);
  const prevAvg = Math.round(prev.reduce((a, p) => a + p, 0) / Math.max(1, prev.length));
  const delta = avg - prevAvg;
  const pct = prevAvg > 0 ? Math.round(Math.abs(delta) / prevAvg * 100) : avg > 0 ? 100 : 0;
  const cols = days.map((d, i) => {
    const sel = i === days.length - 1, isToday = d === today, dt = new Date(d + 'T00:00:00Z');
    return { ds: d, pax: of(d).pax, bk: of(d).bk, h: of(d).pax / max * 100, sel, today: isToday, wd: WD[dt.getUTCDay()], dd: dt.getUTCDate(), showLabel: slim ? sel || isToday || i % 5 === 0 : true };
  });
  return { cols, avg, prevAvg, delta, pct, sel: of(ds), path: curve(days.map((d) => of(d).pax), max), slim };
}
