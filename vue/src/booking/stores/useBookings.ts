/* Booking server data for what is on screen only (never the whole SB_BOOKINGS). Every figure is the server's:
   GET /v1/bookings/calendar answers a month's cards (stats), day cells, programme averages and matrix, the same answer
   the legacy Calendar tab draws from (ops/73-ops-bk-calendar.js). */
import { defineStore } from 'pinia';
import { api } from '../../core/api';
import type { BookingKind } from './useBookingUi';
import type { AvailDay, CalendarAnswer, CalendarDay, ClosureSummary, MonthStats, RouteAvg } from '../calendar/types';

export type { MonthStats } from '../calendar/types';

type Key = string; // `${kind}|${YYYY-MM}`
const key = (kind: BookingKind, ym: string): Key => kind + '|' + ym;

export const useBookings = defineStore('bookings', {
  state: () => ({
    months: {} as Record<Key, CalendarAnswer>,
    loading: {} as Record<Key, boolean>,
    error: {} as Record<Key, string>,
    /** the Selected Day's seats per route (GET /v1/availability) and closed trips (GET /v1/weather-closures), by date */
    avail: {} as Record<string, AvailDay[]>,
    closures: {} as Record<string, ClosureSummary[]>,
    dayLoading: {} as Record<string, boolean>,
    dayError: {} as Record<string, string>,
  }),
  getters: {
    month: (s) => (kind: BookingKind, ym: string): CalendarAnswer | null => s.months[key(kind, ym)] ?? null,
    monthStats: (s) => (kind: BookingKind, ym: string): MonthStats | null => s.months[key(kind, ym)]?.stats ?? null,
    routeAvgs: (s) => (kind: BookingKind, ym: string): RouteAvg[] => s.months[key(kind, ym)]?.route_avgs ?? [],
    /** one day from whichever loaded month holds it */
    day: (s) => (kind: BookingKind, date: string): CalendarDay | null =>
      s.months[key(kind, date.slice(0, 7))]?.days?.find((d) => d.date === date) ?? null,
    isLoading: (s) => (kind: BookingKind, ym: string): boolean => !!s.loading[key(kind, ym)],
    errorOf: (s) => (kind: BookingKind, ym: string): string => s.error[key(kind, ym)] ?? '',
  },
  actions: {
    /** read the month from the server (again) · keeps the old figures on screen while it reads */
    async loadMonth(kind: BookingKind, ym: string): Promise<void> {
      const k = key(kind, ym);
      if (this.loading[k]) return;
      this.loading[k] = true;
      try {
        const j = await api.get<CalendarAnswer>('/v1/bookings/calendar', { month: ym, kind });
        if (j && j.stats) this.months[k] = { days: j.days ?? [], stats: j.stats, route_avgs: j.route_avgs ?? [], matrix: j.matrix };
        delete this.error[k];
      } catch (e) {
        this.error[k] = (e as Error)?.message || String(e);
      } finally {
        this.loading[k] = false;
      }
    },
    /** the Selected Day's seats and closed trips · two small reads for that one date */
    async loadDay(date: string): Promise<void> {
      if (this.dayLoading[date]) return;
      this.dayLoading[date] = true;
      try {
        const [a, c] = await Promise.all([
          api.get<{ days?: AvailDay[] }>('/v1/availability', { from: date, to: date }),
          api.get<{ weather_closures?: ClosureSummary[] }>('/v1/weather-closures', { from: date, to: date }),
        ]);
        this.avail[date] = (a && a.days) || [];
        this.closures[date] = ((c && c.weather_closures) || []).filter((x) => !x.reopened_at);
        delete this.dayError[date];
      } catch (e) {
        this.dayError[date] = (e as Error)?.message || String(e);
      } finally {
        this.dayLoading[date] = false;
      }
    },
    /** drop what is held so the next read is fresh */
    forget(): void { this.months = {}; this.error = {}; this.avail = {}; this.closures = {}; },
  },
});
