/* §vueD1 · the Dashboard (Vue) page's data, all through core/api.ts (laOps: token, 401, shared GET cache, red toast):
   GET /v1/dashboard?date=D&mode=day&include=rolling_month,rolling_year   the day, with its 30-day and 12-month windows (§vueD2)
   GET /v1/dashboard?date=D-1&mode=day                                    yesterday, bare: its booked seats only (§vueD2)
   GET /v1/bookings/daily-counts?from=D-59&to=D                           bookings and pax made per day (header chip, Bookings / day)
   GET /operations/deployments?from=D&to=D                                the boats out, in Boat Operation's order (§vueD1b)
   GET /v1/routes · GET /v1/boats                                         names, piers, colours, each boat's own seats */
import { defineStore } from 'pinia';
import { api, todayTh } from '../core/api';
import { shiftDay, type CatRoute, type DashDeployment } from './dashboard';
import type { DayWithSeries, OvMode } from './overview';

type State = 'idle' | 'loading' | 'ready' | 'failed';
type Counts = Record<string, { bk: number; pax: number }>;

export const useDashboard = defineStore('dashboard', {
  state: () => ({
    date: todayTh(),
    /** date → answer · a newer answer replaces the old one only once it lands, so the screen never blanks while reading again */
    days: {} as Record<string, DayWithSeries>,
    status: {} as Record<string, State>,
    /** date → yesterday's booked seats (the bare day answer's summary.booked_pax) */
    yBooked: {} as Record<string, number>,
    /** date → the 60 days of counts ending on it */
    counts: {} as Record<string, Counts>,
    routes: null as CatRoute[] | null,
    boats: null as Record<string, { name: string; cap: number }> | null,
    /** date → that day's deployments, in the server's order */
    deps: {} as Record<string, DashDeployment[]>,
    /** Bookings overview period (legacy window._dashBkMode) and Bookings / day range (window._dashBkDayRange) */
    ovMode: 'day' as OvMode,
    bdRange: 7 as 7 | 30,
  }),
  getters: {
    answer: (s): DayWithSeries | null => s.days[s.date] ?? null,
    state: (s): State => s.status[s.date] ?? 'idle',
    dayCounts: (s): Counts => s.counts[s.date] ?? {},
    madeToday(): number { return this.dayCounts[this.date]?.bk ?? 0; },
    yesterday: (s): number | null => s.yBooked[s.date] ?? null,
    dayDeps: (s): DashDeployment[] => s.deps[s.date] ?? [],
    boatNames: (s): Record<string, string> => Object.fromEntries(Object.entries(s.boats ?? {}).map(([id, b]) => [id, b.name])),
  },
  actions: {
    setDate(ds: string) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(ds || '')) return;
      this.date = ds;
      void this.load();
    },
    /** read the day (again, when fresh = true: after a save) · a failure shows the server's message as a red toast once */
    async load(fresh = false) {
      if (!api.enabled()) return;
      const ds = this.date;
      const jobs: Promise<unknown>[] = [];
      if ((fresh || !this.days[ds]) && this.status[ds] !== 'loading') {
        this.status[ds] = 'loading';
        jobs.push(api.get<DayWithSeries>('/v1/dashboard', { date: ds, mode: 'day', include: 'rolling_month,rolling_year' }).then((j) => {
          if (!j || j.version !== 1 || !j.summary) throw new Error('invalid dashboard response');
          this.days[ds] = j; this.status[ds] = 'ready';
        }).catch((e) => {
          this.status[ds] = this.days[ds] ? 'ready' : 'failed';
          api.fail('Dashboard data did not load', e);
        }));
      }
      if (fresh || this.yBooked[ds] === undefined) {
        jobs.push(api.get<DayWithSeries>('/v1/dashboard', { date: shiftDay(ds, -1), mode: 'day' }).then((j) => {
          if (j && j.summary) this.yBooked[ds] = +j.summary.booked_pax || 0;
        }).catch((e) => { console.warn('[laVue] yesterday dashboard failed', e); }));
      }
      if (fresh || !this.counts[ds]) {
        jobs.push(api.get<{ days?: { date: string; bookings: number; pax: number }[] }>('/v1/bookings/daily-counts', { from: shiftDay(ds, -59), to: ds }).then((j) => {
          const m: Counts = {};
          for (const d of j?.days ?? []) m[d.date] = { bk: +d.bookings || 0, pax: +d.pax || 0 };
          this.counts[ds] = m;
        }).catch((e) => { console.warn('[laVue] daily-counts failed', e); }));
      }
      if (fresh || !this.deps[ds]) {
        jobs.push(api.get<{ deployments?: DashDeployment[] }>('/operations/deployments', { from: ds, to: ds }).then((j) => {
          this.deps[ds] = (j?.deployments ?? []).filter((d) => d.service_date === ds);
        }).catch((e) => { console.warn('[laVue] deployments failed', e); }));
      }
      if (!this.routes) {
        jobs.push(api.get<{ routes?: CatRoute[] }>('/v1/routes').then((j) => { this.routes = j?.routes ?? []; })
          .catch((e) => { console.warn('[laVue] routes failed', e); }));
      }
      if (!this.boats) {
        jobs.push(api.get<{ boats?: { id: string; name?: string; capacity?: number | null }[] }>('/v1/boats').then((j) => {
          this.boats = Object.fromEntries((j?.boats ?? []).map((b) => [b.id, { name: b.name || b.id, cap: +(b.capacity ?? 0) || 0 }]));
        }).catch((e) => { console.warn('[laVue] boats failed', e); }));
      }
      await Promise.all(jobs);
    },
  },
});
