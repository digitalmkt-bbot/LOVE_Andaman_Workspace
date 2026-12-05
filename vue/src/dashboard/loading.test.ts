import { beforeEach, afterEach, expect, it, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { api } from '../core/api';
import { useDashboard } from './useDashboard';
import type { DayWithSeries } from './overview';

type Request = { path: string; q: Record<string, unknown>; resolve: (value: any) => void; reject: (error: Error) => void };
let requests: Request[];
const date = '2026-12-05';
const day = (ds = date, pax = 7): DayWithSeries => ({
  version: 1, date: ds, mode: 'day', generated_at: '', routes: [], boats: [],
  summary: { total_capacity: 10, booked_pax: pax, pending_approval_pax: 0, pending_approval_count: 0, free_seats: 3,
    fill_percent: 70, active_boats: 1, available_boats: 1, fixing_boats: 0, unavailable_boats: 0, operating_percent: 100 },
});
const chart = (pax = 9) => ({ series: [], series_stats: { total_pax: pax }, window: {} });
const flush = async () => { for (let i = 0; i < 8; i++) await Promise.resolve(); };
const rolling = () => requests.filter((r) => r.path === '/v1/dashboard' && r.q.window === 'rolling');

beforeEach(() => {
  requests = [];
  setActivePinia(createPinia());
  vi.spyOn(api, 'enabled').mockReturnValue(true);
  vi.spyOn(api, 'fail').mockImplementation(() => {});
  vi.spyOn(api, 'get').mockImplementation((path, q) => new Promise<any>((resolve, reject) => requests.push({ path, q: q ?? {}, resolve, reject })));
});
afterEach(() => vi.restoreAllMocks());

it('day-only data becomes ready even with every secondary request pending; widgets start independently', async () => {
  const s = useDashboard(); s.date = date;
  let finished = false;
  void s.load().then(() => { finished = true; });
  expect(rolling()).toHaveLength(0);
  expect(requests.filter((r) => r.path === '/v1/dashboard').every((r) => !r.q.include)).toBe(true);
  expect(requests.some((r) => r.q.mode === 'month' && !r.q.window)).toBe(true);
  expect(requests.some((r) => r.path === '/v1/bookings/recent')).toBe(true);
  requests.find((r) => r.path === '/v1/dashboard' && r.q.date === date && r.q.mode === 'day')!.resolve(day());
  await flush();
  expect(s.answer?.summary.booked_pax).toBe(7);
  expect(s.state).toBe('ready');
  expect(finished).toBe(false);
  expect(s.monthStatus['2026-12|']).toBe('loading');
  expect(s.feedStatus[date + '|b2c']).toBe('loading');
});

it('loads only the selected rolling window, shares in-flight reads and keeps the day response separate', async () => {
  const s = useDashboard(); s.date = date; s.days[date] = day();
  s.setOverview('month'); s.setOverview('month');
  expect(rolling()).toHaveLength(1);
  expect(rolling()[0].q).toEqual({ date, mode: 'month', window: 'rolling' });
  rolling()[0].resolve(chart());
  await flush();
  expect(s.chartState).toBe('ready');
  expect(s.overviewAnswer?.rolling_month?.series_stats?.total_pax).toBe(9);
  expect(s.days[date].rolling_month).toBeUndefined();
  s.setOverview('day');
  expect(rolling()).toHaveLength(1);
  s.setOverview('month');
  expect(rolling()).toHaveLength(1);
});

it('a late chart for a previous date does not replace the currently selected date', async () => {
  const s = useDashboard(); s.date = date; s.days[date] = day();
  s.setOverview('year');
  s.date = '2026-12-04'; s.days[s.date] = day(s.date); s.setOverview('year');
  rolling()[0].resolve(chart(999));
  await flush();
  expect(s.overviewAnswer?.rolling_year).toBeUndefined();
  expect(s.chartState).toBe('loading');
  rolling()[1].resolve(chart(12));
  await flush();
  expect(s.overviewAnswer?.rolling_year?.series_stats?.total_pax).toBe(12);
});

it('chart failures do not change day figures, and an explicit retry can recover', async () => {
  const s = useDashboard(); s.date = date; s.days[date] = day();
  s.setOverview('year');
  rolling()[0].reject(new Error('offline'));
  await flush();
  expect(s.chartState).toBe('failed');
  expect(s.answer?.summary.booked_pax).toBe(7);
  const retry = s.loadWindow('year', true);
  rolling()[1].resolve(chart());
  await retry;
  expect(s.chartState).toBe('ready');
});

it('a write invalidates hidden windows without prefetching them; selecting one then reads it again', async () => {
  const s = useDashboard(); s.date = date; s.days[date] = day();
  s.setOverview('month'); rolling()[0].resolve(chart());
  await flush();
  s.setOverview('day');
  void s.load(true);
  expect(rolling()).toHaveLength(1);
  s.setOverview('month');
  expect(rolling()).toHaveLength(2);
  rolling()[1].resolve(chart(20));
  await flush();
  expect(s.overviewAnswer?.rolling_month?.series_stats?.total_pax).toBe(20);
});

it('a write crossing an in-flight chart discards that result and rereads the selected window', async () => {
  const s = useDashboard(); s.date = date; s.days[date] = day();
  s.setOverview('year');
  void s.load(true);
  expect(rolling()).toHaveLength(1);
  rolling()[0].resolve(chart(999));
  await flush();
  expect(s.overviewAnswer?.rolling_year).toBeUndefined();
  expect(rolling()).toHaveLength(2);
  rolling()[1].resolve(chart(23));
  await flush();
  expect(s.overviewAnswer?.rolling_year?.series_stats?.total_pax).toBe(23);
});

it('a write during slow day/count/feed reads discards old answers and rereads each affected widget once', async () => {
  const s = useDashboard(); s.date = date;
  void s.load();
  const initial = [...requests];
  void s.load(true);
  for (const r of initial) {
    if (r.path === '/v1/dashboard' && r.q.mode === 'day' && r.q.date === date) r.resolve(day(date, 999));
    if (r.path === '/v1/bookings/daily-counts') r.resolve({ days: [{ date, bookings: 999, pax: 999 }] });
    if (r.path === '/v1/bookings/recent') r.resolve({ bookings: [], summary: { bookings: 999 } });
  }
  await flush();
  expect(s.answer).toBeNull();
  expect(s.counts[date]).toBeUndefined();
  expect(s.feedDays[date]).toBeUndefined();
  expect(s.feedAt).toBe(0);
  const counts = requests.filter((r) => r.path === '/v1/bookings/daily-counts');
  const feeds = requests.filter((r) => r.path === '/v1/bookings/recent');
  expect(counts).toHaveLength(2);
  expect(feeds).toHaveLength(6);
  const days = requests.filter((r) => r.path === '/v1/dashboard' && r.q.mode === 'day' && r.q.date === date);
  days[days.length - 1].resolve(day(date, 8));
  counts[1].resolve({ days: [{ date, bookings: 8, pax: 12 }] });
  for (const r of feeds.slice(3)) r.resolve({ bookings: [], summary: { bookings: 8 } });
  await flush();
  expect(s.answer?.summary.booked_pax).toBe(8);
  expect(s.madeToday).toBe(8);
  expect(s.feedDays[date]?.b2c?.summary?.bookings).toBe(8);
  expect(s.feedDays[date]?.b2b?.summary?.bookings).toBe(8);
});
