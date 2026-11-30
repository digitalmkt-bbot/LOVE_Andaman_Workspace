/* Booking server data for what is on screen only (never the whole SB_BOOKINGS). Every figure is the server's:
   GET /v1/bookings/calendar answers the month's cards (stats), chips, averages and matrix, the same answer the
   legacy Calendar tab draws from (ops/73-ops-bk-calendar.js). */
import { defineStore } from 'pinia';
import { api } from '../../core/api';
import type { BookingKind } from './useBookingUi';

/** GET /v1/bookings/calendar → stats (operation-backend src/domain/booking-calendar-report.ts) */
export interface MonthStats {
  pax: number;
  bookings: number;
  confirmed: number;
  confirmed_pax: number;
  unconfirmed: number;
  unconfirmed_pax: number;
  foc_waiting_bookings: number;
  avg_per_day: number;
  avg_per_week: number;
  weeks_in_month: number;
  busiest: { date: string; pax: number } | null;
  quietest: { date: string; pax: number } | null;
  revenue: number;
  today: { date: string; pax: number; bookings: number; trips: number } | null;
}
interface CalendarAnswer { stats?: MonthStats }

type Key = string; // `${kind}|${YYYY-MM}`
const key = (kind: BookingKind, ym: string): Key => kind + '|' + ym;

export const useBookings = defineStore('bookings', {
  state: () => ({
    stats: {} as Record<Key, MonthStats>,
    loading: {} as Record<Key, boolean>,
    error: {} as Record<Key, string>,
  }),
  getters: {
    monthStats: (s) => (kind: BookingKind, ym: string): MonthStats | null => s.stats[key(kind, ym)] ?? null,
    isLoading: (s) => (kind: BookingKind, ym: string): boolean => !!s.loading[key(kind, ym)],
    errorOf: (s) => (kind: BookingKind, ym: string): string => s.error[key(kind, ym)] ?? '',
  },
  actions: {
    /** read the month from the server (again) · keeps the old figures on screen while it reads */
    async loadMonth(kind: BookingKind, ym: string): Promise<void> {
      const k = key(kind, ym);
      this.loading[k] = true;
      try {
        const j = await api.get<CalendarAnswer>('/v1/bookings/calendar', { month: ym, kind });
        if (j && j.stats) this.stats[k] = j.stats;
        delete this.error[k];
      } catch (e) {
        this.error[k] = (e as Error)?.message || String(e);
      } finally {
        this.loading[k] = false;
      }
    },
    /** drop what is held so the next read is fresh */
    forget(): void { this.stats = {}; this.error = {}; },
  },
});
