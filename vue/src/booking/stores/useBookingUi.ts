/* Booking screen UI state · the Vue counterpart of legacy's global _bkV2 (tab, cursor, filters, open booking, modes).
   UI only: no server data here (that is useBookings). Each Vue tab has its own copy; it never writes _bkV2. */
import { defineStore } from 'pinia';
import { todayTh } from '../../core/api';

export type BookingTab = 'cal' | 'bytrip' | 'all' | 'locks' | 'approvals' | 'cancel';
export type BookingKind = 'marine' | 'land';
export type AvgMode = 'week' | 'day' | 'total';

const RX_MONTH = /^\d{4}-\d{2}$/;
const RX_DATE = /^\d{4}-\d{2}-\d{2}$/;

export function shiftMonth(ym: string, by: number): string {
  const [y, m] = ym.split('-').map(Number);
  const d = new Date(Date.UTC(y, m - 1 + by, 1));
  return d.getUTCFullYear() + '-' + String(d.getUTCMonth() + 1).padStart(2, '0');
}

export const useBookingUi = defineStore('bookingUi', {
  state: () => ({
    tab: 'cal' as BookingTab,
    /** the month on screen, YYYY-MM */
    month: todayTh().slice(0, 7),
    /** marine page or Transfer / City Tour page (legacy _bkV2CityTourOnly) */
    kind: 'marine' as BookingKind,
    /** the day picked on the calendar (legacy _bkV2.selected.date), YYYY-MM-DD */
    selectedDate: null as string | null,
    /** Calendar "Programs" filter (legacy _bkV2.calFams) · empty = all */
    calFams: [] as string[],
    /** "Avg pax · per program" mode (legacy _bkV2.avgMode) */
    avgMode: 'week' as AvgMode,
    /** By Trip day, YYYY-MM-DD */
    date: null as string | null,
    routeId: null as string | null,
    search: '',
    /** the booking open in the detail view (server id) */
    detailId: null as string | null,
  }),
  actions: {
    setMonth(ym: string) { if (RX_MONTH.test(ym)) this.month = ym; },
    stepMonth(by: number) { this.month = shiftMonth(this.month, by); },
    goToday() { const t = todayTh(); this.month = t.slice(0, 7); this.selectedDate = t; },
    /** click a day: pick it (legacy bookingV2SelectDay) */
    selectDay(date: string) { if (RX_DATE.test(date)) this.selectedDate = date; },
    toggleFamily(id: string) {
      const i = this.calFams.indexOf(id);
      if (i >= 0) this.calFams.splice(i, 1); else this.calFams.push(id);
    },
    allFamilies() { this.calFams = []; },
  },
});
