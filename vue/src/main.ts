/* §vue0 · entry of js/vue/booking-vue.js · global `laVue`.
   Legacy calls laVue.route(view) from nav() (js/04-data-core.js) on every page switch: the Vue app is mounted
   while its page is open and unmounted when the user leaves, so its timers and listeners stop with it.
   Vue pages live in their own .view next to the legacy ones (#view-booking-vue beside #view-booking); they never
   draw into a legacy host and never call legacy render functions. */
import { createApp, type App } from 'vue';
import { createPinia } from 'pinia';
import BookingCalendar from './booking/calendar/BookingCalendar.vue';
import DashboardPage from './dashboard/DashboardPage.vue';
import FleetWorkPage from './fleet/FleetWorkPage.vue';

/** data-view of the sidebar item → its host element and root component */
const PAGES = {
  'booking-vue': { host: 'bkvue-host', root: BookingCalendar },
  /* §vueDashboardOnly · preserve the original Dashboard route and permissions; only its renderer changes. */
  'dashboard': { host: 'dashvue-host', root: DashboardPage },
  'fl-work-vue': { host: 'fl-work-vue-host', root: FleetWorkPage },
} as const;
type PageId = keyof typeof PAGES;

let mounted: { view: PageId; app: App } | null = null;

function unmount(): void {
  if (!mounted) return;
  try { mounted.app.unmount(); } catch (e) { console.warn('[laVue] unmount failed', e); }
  mounted = null;
}

/** open (or leave) a Vue page · called with every nav() view name */
export function route(view: string): void {
  if (view === 'dashboard-vue') view = 'dashboard';
  if (view === 'dashboard' && window.laPierScoped?.()) { unmount(); return; }
  const page = (PAGES as Record<string, (typeof PAGES)[PageId]>)[view];
  if (mounted && mounted.view === view) {
    if (view === 'fl-work-vue') refreshFleetWork();  // language changes use the same route
    return;
  }
  unmount();
  if (!page) return;
  const el = document.getElementById(page.host);
  if (!el) { console.warn('[laVue] no #' + page.host); return; }
  el.innerHTML = '';
  const app = createApp(page.root);
  app.use(createPinia());
  app.config.errorHandler = (err) => { console.error('[laVue] ' + view + ' failed', err); };
  app.mount(el);
  mounted = { view: view as PageId, app };
}

/** which Vue page is open, if any (tests, debugging) */
export function current(): string | null { return mounted ? mounted.view : null; }

/** Fleet adapters notify the mounted board after their reads and writes complete. */
export function refreshFleetWork(): boolean {
  if (mounted?.view !== 'fl-work-vue') return false;
  document.getElementById(PAGES['fl-work-vue'].host)?.dispatchEvent(new Event('fleet-work-refresh'));
  return true;
}

export const version = '2a';
