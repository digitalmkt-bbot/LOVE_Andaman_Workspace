/* §vueD1 · the Dashboard (Vue) page's data: the picked day's GET /v1/dashboard answer, the route catalogue (piers, colours) and the
   bookings made that day (GET /v1/bookings/daily-counts). All through core/api.ts (laOps: token, 401, shared GET cache, red toast). */
import { defineStore } from 'pinia';
import { api, todayTh } from '../core/api';
import type { CatRoute, DashAnswer } from './dashboard';

type State = 'idle' | 'loading' | 'ready' | 'failed';

export const useDashboard = defineStore('dashboard', {
  state: () => ({
    date: todayTh(),
    /** date → answer · a newer answer replaces the old one only once it lands, so the screen never blanks while reading again */
    days: {} as Record<string, DashAnswer>,
    status: {} as Record<string, State>,
    /** date → bookings made that day */
    made: {} as Record<string, number>,
    routes: null as CatRoute[] | null,
  }),
  getters: {
    answer: (s): DashAnswer | null => s.days[s.date] ?? null,
    state: (s): State => s.status[s.date] ?? 'idle',
    madeToday: (s): number => s.made[s.date] ?? 0,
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
      if (fresh || !this.days[ds]) {
        if (this.status[ds] !== 'loading') {
          this.status[ds] = 'loading';
          jobs.push(api.get<DashAnswer>('/v1/dashboard', { date: ds, mode: 'day' }).then((j) => {
            if (!j || j.version !== 1 || !j.summary) throw new Error('invalid dashboard response');
            this.days[ds] = j; this.status[ds] = 'ready';
          }).catch((e) => {
            this.status[ds] = this.days[ds] ? 'ready' : 'failed';
            api.fail('Dashboard data did not load', e);
          }));
        }
        jobs.push(api.get<{ days?: { date: string; bookings: number }[] }>('/v1/bookings/daily-counts', { from: ds, to: ds }).then((j) => {
          const d = (j?.days ?? []).find((x) => x.date === ds);
          this.made[ds] = d ? +d.bookings || 0 : 0;
        }).catch((e) => { console.warn('[laVue] daily-counts failed', e); }));
      }
      if (!this.routes) {
        jobs.push(api.get<{ routes?: CatRoute[] }>('/v1/routes').then((j) => { this.routes = j?.routes ?? []; })
          .catch((e) => { console.warn('[laVue] routes failed', e); }));
      }
      await Promise.all(jobs);
    },
  },
});
