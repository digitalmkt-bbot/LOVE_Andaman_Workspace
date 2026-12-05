/* §vue0 · entry of js/vue/booking-vue.js · global `laVue`.
   Legacy calls laVue.route(view) from nav() (js/04-data-core.js) on every page switch: the Vue app is mounted
   while its page is open and unmounted when the user leaves, so its timers and listeners stop with it.
   Vue pages live in their own .view next to the legacy ones (#view-booking-vue beside #view-booking); they never
   draw into a legacy host and never call legacy render functions. */
import { createApp, type App } from 'vue';
import { createPinia, type Pinia } from 'pinia';
import BookingCalendar from './booking/calendar/BookingCalendar.vue';
import DashboardPage from './dashboard/DashboardPage.vue';
import { useBookingUi } from './booking/stores/useBookingUi';
import { useBookingDetail } from './booking/stores/useBookingDetail';
import { useBookingForm } from './booking/stores/useBookingForm';

/** data-view of the sidebar item → its host element and root component */
const PAGES = {
  'booking-vue': { host: 'bkvue-host', root: BookingCalendar },
  /* §vueDashboardOnly · preserve the original Dashboard route and permissions; only its renderer changes. */
  'dashboard': { host: 'dashvue-host', root: DashboardPage },
} as const;
type PageId = keyof typeof PAGES;

let mounted: { view: PageId; app: App; pinia: Pinia } | null = null;

function unmount(): void {
  if (!mounted) return;
  try { mounted.app.unmount(); } catch (e) { console.warn('[laVue] unmount failed', e); }
  mounted = null;
}

/** open (or leave) a Vue page · called with every nav() view name */
export function route(view: string): void {
  if (view === 'dashboard-vue') view = 'dashboard';
  const page = (PAGES as Record<string, (typeof PAGES)[PageId]>)[view];
  if (mounted && mounted.view === view) return;      // same page again: keep its state
  unmount();
  if (!page) return;
  const el = document.getElementById(page.host);
  if (!el) { console.warn('[laVue] no #' + page.host); return; }
  el.innerHTML = '';
  const app = createApp(page.root);
  const pinia = createPinia();
  app.use(pinia);
  app.config.errorHandler = (err) => { console.error('[laVue] ' + view + ' failed', err); };
  app.mount(el);
  mounted = { view: view as PageId, app, pinia };
}

/** which Vue page is open, if any (tests, debugging) */
export function current(): string | null { return mounted ? mounted.view : null; }

export const version = '7a';

/** §vue7a · the By trip day on screen in the Vue Booking page ('' when that page or tab is not open) · js/shared/laOpenBooking.js
    laBookingDay() answers it first, so the change feed (ops/70) knows which day a save must touch to redraw now */
export function bookingDay(): string {
  if (!mounted || mounted.view !== 'booking-vue') return '';
  const ui = useBookingUi(mounted.pinia);
  return ui.tab === 'bytrip' && !ui.detailId && !ui.formOpen ? (ui.date || '') : '';
}

/** test hooks (test/ui): open a booking's detail on the Booking (Vue) page, as a row click does · null closes it */
export const _test = {
  openDetail(id: string | null, mode: 'agent' | 'guest' = 'agent'): boolean {
    if (!mounted || mounted.view !== 'booking-vue') return false;
    const ui = useBookingUi(mounted.pinia), d = useBookingDetail(mounted.pinia);
    d.mode = mode; d.allNamesFor = null;
    ui.detailId = id;
    return true;
  },
  /** §vue7a · open the By trip tab on a day (every programme, or one: §vue7e), as the Calendar's "Open day's bookings" does */
  byTrip(date: string, route: string | null = null): boolean {
    if (!mounted || mounted.view !== 'booking-vue') return false;
    const ui = useBookingUi(mounted.pinia);
    ui.formOpen = false; ui.detailId = null; ui.routeId = route; ui.date = date; ui.tab = 'bytrip';
    return true;
  },
  /** the New booking form's draft (null when closed), read-only use in tests */
  formDraft(): unknown {
    if (!mounted || mounted.view !== 'booking-vue') return null;
    return JSON.parse(JSON.stringify(useBookingForm(mounted.pinia).draft));
  },
};
