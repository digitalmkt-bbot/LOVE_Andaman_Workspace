/* Booking screen UI state · the Vue counterpart of legacy's global _bkV2 (tab, cursor, filters, open booking, modes).
   UI only: no server data here (that is useBookings). Each Vue tab has its own copy; it never writes _bkV2. */
import { defineStore } from 'pinia';
import { todayTh } from '../../core/api';

export type BookingTab = 'cal' | 'bytrip' | 'all' | 'locks' | 'approvals' | 'cancel';
export type BookingKind = 'marine' | 'land';
export type AvgMode = 'week' | 'day' | 'total';
export type CalView = 'cal' | 'mx';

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
    /** Calendar tab: month grid or Matrix (legacy _bkV2.view) */
    view: 'cal' as CalView,
    /** the day picked on the calendar (legacy _bkV2.selected.date), YYYY-MM-DD */
    selectedDate: null as string | null,
    /** Matrix: the programme or route whose cell was picked (legacy _bkV2.selected.familyId / routeId) */
    selectedFamily: null as string | null,
    selectedRoute: null as string | null,
    /** Matrix: programmes opened to their routes (legacy _bkV2.expanded), and those showing routes with no pax (_bkV2.mxEmpty) */
    expanded: [] as string[],
    mxEmpty: [] as string[],
    /** the Selected Day panel folded to a thin rail (legacy _bkV2.panelHid) */
    panelHid: false,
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
    /** the New booking form covers the tab (legacy _bkV2.newBooking set) */
    formOpen: false,
  }),
  actions: {
    setMonth(ym: string) { if (RX_MONTH.test(ym)) this.month = ym; },
    stepMonth(by: number) { this.month = shiftMonth(this.month, by); },
    goToday() { const t = todayTh(); this.month = t.slice(0, 7); this.selectedDate = t; },
    /** click a day: pick it (legacy bookingV2SelectDay) */
    selectDay(date: string) { if (RX_DATE.test(date)) { this.selectedDate = date; this.selectedFamily = null; this.selectedRoute = null; } },
    /** Matrix cell: a programme's or a route's day (legacy bookingV2SelectFamilyCell / bookingV2SelectCell) */
    selectCell(date: string, family: string | null, route: string | null) {
      if (!RX_DATE.test(date)) return;
      this.selectedDate = date; this.selectedFamily = family; this.selectedRoute = route;
    },
    toggleExpanded(id: string) { const i = this.expanded.indexOf(id); if (i >= 0) this.expanded.splice(i, 1); else this.expanded.push(id); },
    toggleMxEmpty(id: string) { const i = this.mxEmpty.indexOf(id); if (i >= 0) this.mxEmpty.splice(i, 1); else this.mxEmpty.push(id); },
    toggleFamily(id: string) {
      const i = this.calFams.indexOf(id);
      if (i >= 0) this.calFams.splice(i, 1); else this.calFams.push(id);
    },
    allFamilies() { this.calFams = []; },
  },
});
