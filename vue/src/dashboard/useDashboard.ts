/* §vueD1 · the Dashboard (Vue) page's data, all through core/api.ts (laOps: token, 401, shared GET cache, red toast):
   GET /v1/dashboard?date=D&mode=day                                    the operational day only
   GET /v1/dashboard?date=D&mode=month|year&window=rolling               only the selected chart, independently
   GET /v1/dashboard?date=D-1&mode=day                                    yesterday, bare: its booked seats only (§vueD2)
   GET /v1/bookings/daily-counts?from=D-59&to=D                           bookings and pax made per day (header chip, Bookings / day)
   GET /operations/deployments?from=D&to=D                                the boats out, in Boat Operation's order (§vueD1b)
   GET /v1/routes · GET /v1/boats                                         names, piers, colours, each boat's own seats
   §vueD3 · Seats available:
   GET /v1/dashboard?date=YYYY-MM-01&mode=month[&family=]                 the calendar's month (and today's, for the footer)
   GET /v1/route-families · /v1/routes?from=D&to=D · /v1/availability?from=D&to=D · /v1/weather-closures?from=D&to=D
   GET /operations/by-trip?date=D (marine) and &land=true                 the programmes view of one day
   §vueD4 · Live bookings and the day-detail popup:
   GET /v1/bookings/recent?created_from=T-29&created_to=T&source=all&limit=200&view=lite   the newest page (T = today)
   GET /v1/bookings/recent?created_from=D&created_to=D&source=b2c|b2b&view=lite           the day's rows and summary per side, every page
   GET /v1/agents                                                          the agents' names and colours
   GET /v1/dashboard/day-detail?from=&to= · /v1/bookings/recent over the range           the popup, while it is open */
import { defineStore } from 'pinia';
import { api, todayTh } from '../core/api';
import { shiftDay, type CatRoute, type DashDeployment } from './dashboard';
import type { DayWithSeries, OvMode, SeriesAnswer } from './overview';
import type { SeatMonth } from './seats';
import type { AgentInfo, FeedPage, FeedSummary, LiteBooking, Side } from './live';
import { ddRows, rgOf, type DdAnswer, type DdRow, type DdSide, type LiteBookingDd, type Rg } from './dayDetail';
import type { AvailRow, ByTripRoute, FamilyInfo, RouteInfo } from '../booking/bytrip/types';

/** one day of the programmes view */
export interface ProgDay { routes: RouteInfo[]; avail: AvailRow[]; wx: string[]; trips: ByTripRoute[] }
/** legacy's per-browser choice of view (localStorage la_dash_calview), shared with the legacy Dashboard */
const CALVIEW_KEY = 'la_dash_calview';
function readCalView(): 'cal' | 'prog' { try { return localStorage.getItem(CALVIEW_KEY) === 'prog' ? 'prog' : 'cal'; } catch { return 'cal'; } }

type State = 'idle' | 'loading' | 'ready' | 'failed';
type Counts = Record<string, { bk: number; pax: number }>;

export const useDashboard = defineStore('dashboard', {
  state: () => ({
    date: todayTh(),
    /** date → answer · a newer answer replaces the old one only once it lands, so the screen never blanks while reading again */
    days: {} as Record<string, DayWithSeries>,
    status: {} as Record<string, State>,
    generation: 0,
    windows: {} as Record<string, SeriesAnswer>,
    windowStatus: {} as Record<string, State>,
    windowGeneration: {} as Record<string, number>,
    /** date → yesterday's booked seats (the bare day answer's summary.booked_pax) */
    yBooked: {} as Record<string, number>,
    /** date → the 60 days of counts ending on it */
    counts: {} as Record<string, Counts>,
    countsStatus: {} as Record<string, State>,
    routes: null as CatRoute[] | null,
    boats: null as Record<string, { name: string; cap: number }> | null,
    boatErrors: {} as Record<string, boolean>,
    /** date → that day's deployments, in the server's order */
    deps: {} as Record<string, DashDeployment[]>,
    /** Bookings overview period (legacy window._dashBkMode) and Bookings / day range (window._dashBkDayRange) */
    ovMode: 'day' as OvMode,
    bdRange: 7 as 7 | 30,
    /** §vueD3 · Seats available: the view, the month on the calendar (legacy _dashCalMonth, '' = the Dashboard day's), the programme chip
        (_dashCalFam), the programmes view's own day (_dashProgDate, '' = the Dashboard day), pier (_dashProgPier) and families opened by hand */
    calView: readCalView(),
    calMonth: '',
    calFam: '',
    progDate: '',
    progPier: 'all',
    progOpen: {} as Record<string, boolean>,
    /** 'YYYY-MM|family' → the month answer · status by the same key */
    months: {} as Record<string, SeatMonth>,
    monthStatus: {} as Record<string, State>,
    families: null as FamilyInfo[] | null,
    progDays: {} as Record<string, ProgDay>,
    progStatus: {} as Record<string, State>,
    /** §vueD4 · Live bookings: the newest page of the last 30 days, the picked day's rows and summary per side, the agents' names and colours */
    feedNewest: [] as LiteBooking[],
    feedAt: 0,
    feedDays: {} as Record<string, Partial<Record<Side, { rows: LiteBooking[]; summary: FeedSummary | null }>>>,
    feedStatus: {} as Record<string, State>,
    newestStatus: 'idle' as State,
    agents: null as Record<string, AgentInfo> | null,
    /** §vueD4 · the day-detail popup: open, the side picked, its range (legacy _ddFrom/_ddTo), "show all" and the answers by 'from|to' */
    ddOpen: false,
    ddSide: 'b2b' as DdSide,
    ddFrom: '',
    ddTo: '',
    ddShowAll: false,
    ddAnswers: {} as Record<string, DdAnswer>,
    ddLists: {} as Record<string, LiteBookingDd[]>,
    ddLoading: {} as Record<string, boolean>,
  }),
  getters: {
    answer: (s): DayWithSeries | null => s.days[s.date] ?? null,
    overviewAnswer: (s): DayWithSeries | null => {
      const day = s.days[s.date];
      return day ? { ...day, rolling_month: s.windows[s.date + '|month'], rolling_year: s.windows[s.date + '|year'] } : null;
    },
    chartState: (s): State => s.ovMode === 'day' ? (s.status[s.date] ?? 'idle') : (s.windowStatus[s.date + '|' + s.ovMode] ?? 'idle'),
    state: (s): State => s.status[s.date] ?? 'idle',
    dayCounts: (s): Counts => s.counts[s.date] ?? {},
    madeToday(): number { return this.dayCounts[this.date]?.bk ?? 0; },
    yesterday: (s): number | null => s.yBooked[s.date] ?? null,
    dayDeps: (s): DashDeployment[] => s.deps[s.date] ?? [],
    boatFailed: (s): boolean => !!(s.boatErrors[s.date] || s.boatErrors.routes || s.boatErrors.boats),
    boatNames: (s): Record<string, string> => Object.fromEntries(Object.entries(s.boats ?? {}).map(([id, b]) => [id, b.name])),
    month: (s): string => s.calMonth || s.date.slice(0, 7),
    pDate: (s): string => s.progDate || s.date,
    ddRg: (s): Rg => rgOf(s.ddFrom || s.date, s.ddTo || s.date),
    ddAnswer(): DdAnswer | null { const r = this.ddRg; return this.ddAnswers[r.from + '|' + r.to] ?? null; },
    /** every booking read this visit: the newest page, each day's pages, the popup's ranges (de-duplicated by feedRows) */
    feedPool(): LiteBooking[] {
      const out: LiteBooking[] = [...this.feedNewest];
      for (const d of Object.values(this.feedDays)) for (const s of ['b2c', 'b2b'] as Side[]) out.push(...(d[s]?.rows ?? []));
      for (const l of Object.values(this.ddLists)) out.push(...l);
      return out;
    },
    ddRowsNow(): DdRow[] {
      const r = this.ddRg;
      return ddRows(this.ddLists[r.from + '|' + r.to] ?? [], r, this.agents ?? {}, this.routes ?? []);
    },
  },
  actions: {
    setOverview(mode: OvMode) {
      this.ovMode = mode;
      void this.loadWindow(mode);
    },
    /** Keyed by date/mode; a late answer never becomes another day's chart.
        Generation changes invalidate hidden windows without eagerly reading them after every write. */
    async loadWindow(mode?: OvMode, fresh = false): Promise<void> {
      mode = mode ?? this.ovMode;
      if (!api.enabled() || mode === 'day') return;
      const ds = this.date, key = ds + '|' + mode, generation = this.generation;
      if (this.windowStatus[key] === 'loading') return;
      if (!fresh && this.windows[key] && this.windowGeneration[key] === generation) return;
      this.windowStatus[key] = 'loading';
      try {
        const j = await api.get<SeriesAnswer>('/v1/dashboard', { date: ds, mode, window: 'rolling' });
        if (!j || !Array.isArray(j.series) || !j.series_stats) throw new Error('invalid dashboard window response');
        if (generation === this.generation) {
          this.windows[key] = j; this.windowGeneration[key] = generation; this.windowStatus[key] = 'ready';
        }
      } catch (e) {
        if (generation === this.generation) {
          this.windowStatus[key] = 'failed';
          api.fail('Dashboard chart did not load', e);
        }
      } finally {
        if (generation !== this.generation) {
          this.windowStatus[key] = this.windows[key] ? 'ready' : 'idle';
          if (this.date === ds && this.ovMode === mode) await this.loadWindow(mode);
        }
      }
    },
    async loadDay(ds: string, fresh = false): Promise<void> {
      if (this.status[ds] === 'loading' || (!fresh && this.days[ds])) return;
      const generation = this.generation;
      this.status[ds] = 'loading';
      try {
        const j = await api.get<DayWithSeries>('/v1/dashboard', { date: ds, mode: 'day' });
        if (!j || j.version !== 1 || !j.summary) throw new Error('invalid dashboard response');
        if (generation === this.generation) { this.days[ds] = j; this.status[ds] = 'ready'; }
      } catch (e) {
        if (generation === this.generation) { this.status[ds] = 'failed'; api.fail('Dashboard data did not load', e); }
      } finally {
        if (generation !== this.generation) {
          this.status[ds] = this.days[ds] ? 'ready' : 'idle';
          if (this.date === ds) await this.loadDay(ds, true);
        }
      }
    },
    setDate(ds: string) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(ds || '')) return;
      this.date = ds;
      void this.load();
    },
    async loadCounts(ds: string, fresh = false): Promise<void> {
      if (this.countsStatus[ds] === 'loading' || (!fresh && this.counts[ds])) return;
      const generation = this.generation;
      this.countsStatus[ds] = 'loading';
      try {
        const j = await api.get<{ days?: { date: string; bookings: number; pax: number }[] }>('/v1/bookings/daily-counts', { from: shiftDay(ds, -59), to: ds });
        const m: Counts = {};
        for (const d of j?.days ?? []) m[d.date] = { bk: +d.bookings || 0, pax: +d.pax || 0 };
        if (generation === this.generation) { this.counts[ds] = m; this.countsStatus[ds] = 'ready'; }
      } catch (e) {
        if (generation === this.generation) { this.countsStatus[ds] = 'failed'; console.warn('[laVue] daily-counts failed', e); }
      } finally {
        if (generation !== this.generation) {
          this.countsStatus[ds] = this.counts[ds] ? 'ready' : 'idle';
          if (this.date === ds) await this.loadCounts(ds, true);
        }
      }
    },
    /** read the day (again, when fresh = true: after a save) · a failure shows the server's message as a red toast once */
    async load(fresh = false) {
      if (!api.enabled()) return;
      if (fresh) this.generation++;
      const ds = this.date;
      const jobs: Promise<unknown>[] = [];
      jobs.push(this.loadDay(ds, fresh), this.loadWindow(this.ovMode, fresh));
      if (fresh || this.yBooked[ds] === undefined) {
        jobs.push(api.get<DayWithSeries>('/v1/dashboard', { date: shiftDay(ds, -1), mode: 'day' }).then((j) => {
          if (j && j.summary) this.yBooked[ds] = +j.summary.booked_pax || 0;
        }).catch((e) => { console.warn('[laVue] yesterday dashboard failed', e); }));
      }
      jobs.push(this.loadCounts(ds, fresh));
      if (fresh || !this.deps[ds]) {
        this.boatErrors[ds] = false;
        jobs.push(api.get<{ deployments?: DashDeployment[] }>('/operations/deployments', { from: ds, to: ds }).then((j) => {
          this.deps[ds] = (j?.deployments ?? []).filter((d) => d.service_date === ds);
        }).catch((e) => { this.boatErrors[ds] = true; console.warn('[laVue] deployments failed', e); }));
      }
      if (!this.routes) {
        this.boatErrors.routes = false;
        jobs.push(api.get<{ routes?: CatRoute[] }>('/v1/routes').then((j) => { this.routes = j?.routes ?? []; })
          .catch((e) => { this.boatErrors.routes = true; console.warn('[laVue] routes failed', e); }));
      }
      if (!this.boats) {
        this.boatErrors.boats = false;
        jobs.push(api.get<{ boats?: { id: string; name?: string; capacity?: number | null }[] }>('/v1/boats').then((j) => {
          this.boats = Object.fromEntries((j?.boats ?? []).map((b) => [b.id, { name: b.name || b.id, cap: +(b.capacity ?? 0) || 0 }]));
        }).catch((e) => { this.boatErrors.boats = true; console.warn('[laVue] boats failed', e); }));
      }
      // Start secondary widgets independently: none waits for the day's API or holds up its reactive result.
      jobs.push(this.loadSeats(fresh), this.loadFeed(fresh), this.loadDetail(fresh));
      await Promise.all(jobs);
    },
    /** §vueD4 · the Live bookings cards' reads (legacy bookingV2OpsEnsureDashboard: the newest page of 30 days, the picked day whole) */
    async loadFeed(fresh = false, only?: Side | 'newest') {
      if (!api.enabled()) return;
      const ds = this.date, today = todayTh(), generation = this.generation;
      const jobs: Promise<unknown>[] = [];
      if ((!only || only === 'newest') && (fresh || !this.feedAt) && this.newestStatus !== 'loading') {
        this.newestStatus = 'loading';
        jobs.push(api.get<FeedPage>('/v1/bookings/recent', { created_from: shiftDay(today, -29), created_to: today, source: 'all', limit: 200, view: 'lite' })
          .then((j) => {
            if (generation === this.generation) { this.feedNewest = j?.bookings ?? []; this.feedAt = Date.now(); this.newestStatus = 'ready'; }
          })
          .catch((e) => { if (generation === this.generation) { this.newestStatus = 'failed'; console.warn('[laVue] recent bookings failed', e); } })
          .finally(async () => {
            if (generation !== this.generation) {
              this.newestStatus = 'idle';
              await this.loadFeed(true, 'newest');
            }
          }));
      }
      for (const side of ['b2c', 'b2b'] as Side[]) {
        if (only && only !== side) continue;
        const key = ds + '|' + side;
        if (this.feedStatus[key] === 'loading' || (!fresh && this.feedDays[ds]?.[side])) continue;
        this.feedStatus[key] = 'loading';
        jobs.push((async () => {
          const rows: LiteBooking[] = []; let summary: FeedSummary | null = null, cursor: string | null = null;
          for (let i = 0; i < 20; i++) {
            const q: Record<string, unknown> = { created_from: ds, created_to: ds, source: side, limit: 200, view: 'lite' };
            if (cursor) q.cursor = cursor;
            const j = await api.get<FeedPage>('/v1/bookings/recent', q);
            rows.push(...(j?.bookings ?? []));
            if (j?.summary && !summary) summary = j.summary;
            cursor = j?.next_cursor || null;
            if (!cursor) break;
          }
          if (generation === this.generation) {
            (this.feedDays[ds] ??= {})[side] = { rows, summary };
            this.feedStatus[key] = 'ready';
          }
        })().catch((e) => {
          if (generation === this.generation) { this.feedStatus[key] = 'failed'; console.warn('[laVue] the day\'s bookings failed', e); }
        }).finally(async () => {
          if (generation !== this.generation) {
            this.feedStatus[key] = this.feedDays[ds]?.[side] ? 'ready' : 'idle';
            if (this.date === ds) await this.loadFeed(true, side);
          }
        }));
      }
      if (!only && (fresh || !this.agents)) {
        jobs.push(api.get<{ agents?: { id: string; name?: string; code?: string | null; color?: string | null }[] }>('/v1/agents').then((j) => {
          this.agents = Object.fromEntries((j?.agents ?? []).map((a) => [a.id, { name: a.name, code: a.code ?? null, color: a.color ?? null }]));
        }).catch((e) => { console.warn('[laVue] agents failed', e); if (!this.agents) this.agents = {}; }));
      }
      await Promise.all(jobs);
    },
    /** legacy dashOpenDayDetail: always the Dashboard's day, the side the card was clicked on */
    ddOpenFor(side: DdSide) {
      this.ddSide = side === 'b2c' ? 'b2c' : 'b2b';
      this.ddFrom = this.ddTo = this.date; this.ddShowAll = false; this.ddOpen = true;
      void this.loadDetail();
    },
    /** a new range · one day moves the Dashboard's day with it (legacy setDashDate) */
    ddSet(from: string, to: string) {
      const r = rgOf(from, to);
      this.ddFrom = r.from; this.ddTo = r.to; this.ddShowAll = false;
      if (r.days === 1 && r.from !== this.date) this.setDate(r.from);
      void this.loadDetail();
    },
    ddClose() { this.ddOpen = false; },
    /** GET /v1/dashboard/day-detail for the range, and the bookings made in it (every page of GET /v1/bookings/recent) */
    async loadDetail(fresh = false) {
      if (!api.enabled() || !this.ddOpen) return;
      const r = this.ddRg, k = r.from + '|' + r.to;
      if (this.ddLoading[k] || (!fresh && this.ddAnswers[k] && this.ddLists[k])) return;
      this.ddLoading[k] = true;
      try {
        await Promise.all([
          api.get<DdAnswer>('/v1/dashboard/day-detail', { from: r.from, to: r.to }).then((j) => { if (j && j.b2c && j.b2b) this.ddAnswers[k] = j; })
            .catch((e) => { api.fail('Dashboard data did not load', e); }),
          (async () => {
            const rows: LiteBookingDd[] = []; let cursor: string | null = null;
            for (let i = 0; i < 50; i++) {
              const q: Record<string, unknown> = { created_from: r.from, created_to: r.to, source: 'all', limit: 200, view: 'lite' };
              if (cursor) q.cursor = cursor;
              const j = await api.get<{ bookings?: LiteBookingDd[]; next_cursor?: string | null }>('/v1/bookings/recent', q);
              rows.push(...(j?.bookings ?? []));
              cursor = j?.next_cursor || null;
              if (!cursor) break;
            }
            this.ddLists[k] = rows;
          })().catch((e) => { console.warn('[laVue] day-detail bookings failed', e); }),
        ]);
      } finally { this.ddLoading[k] = false; }
    },
    setCalView(v: 'cal' | 'prog') {
      this.calView = v === 'prog' ? 'prog' : 'cal';
      try { localStorage.setItem(CALVIEW_KEY, this.calView); } catch { /* private mode */ }
      void this.loadSeats();
    },
    /** §vueD3 · what the Seats available card needs for its view: the month on screen and today's (the footer), or the programmes day */
    async loadSeats(fresh = false) {
      if (!api.enabled()) return;
      const jobs: Promise<unknown>[] = [];
      if (fresh || !this.families) {
        jobs.push(api.get<{ families?: FamilyInfo[] }>('/v1/route-families').then((j) => { this.families = j?.families ?? []; })
          .catch((e) => { console.warn('[laVue] route families failed', e); if (!this.families) this.families = []; }));
      }
      if (this.calView === 'cal') {
        const today = todayTh();
        for (const m of [...new Set([this.month, today.slice(0, 7)])]) jobs.push(this.loadMonth(m, this.calFam, fresh));
      } else {
        jobs.push(this.loadProg(this.pDate, fresh));
      }
      await Promise.all(jobs);
    },
    async loadMonth(month: string, fam: string, fresh = false) {
      const k = month + '|' + fam;
      if ((!fresh && this.months[k]) || this.monthStatus[k] === 'loading') return;
      this.monthStatus[k] = 'loading';
      const q: Record<string, string> = { date: month + '-01', mode: 'month' };
      if (fam) q.family = fam;
      try {
        const j = await api.get<SeatMonth>('/v1/dashboard', q);
        if (!j || !Array.isArray(j.days)) throw new Error('invalid dashboard month response');
        this.months[k] = j; this.monthStatus[k] = 'ready';
      } catch (e) {
        this.monthStatus[k] = this.months[k] ? 'ready' : 'failed';
        api.fail('Dashboard data did not load', e);
      }
    },
    async loadProg(ds: string, fresh = false) {
      if ((!fresh && this.progDays[ds]) || this.progStatus[ds] === 'loading') return;
      this.progStatus[ds] = 'loading';
      try {
        const [rt, av, wx, sea, land] = await Promise.all([
          api.get<{ routes?: RouteInfo[] }>('/v1/routes', { from: ds, to: ds }),
          api.get<{ days?: AvailRow[] }>('/v1/availability', { from: ds, to: ds }),
          api.get<{ weather_closures?: { route_id: string; service_date: string; reopened_at?: string | null }[] }>('/v1/weather-closures', { from: ds, to: ds }).catch(() => null),
          api.get<{ routes?: ByTripRoute[] }>('/operations/by-trip', { date: ds }).catch(() => null),
          api.get<{ routes?: ByTripRoute[] }>('/operations/by-trip', { date: ds, land: 'true' }).catch(() => null),
        ]);
        this.progDays[ds] = {
          routes: rt?.routes ?? [], avail: (av?.days ?? []).filter((a) => a.service_date === ds),
          wx: (wx?.weather_closures ?? []).filter((c) => c && c.service_date === ds && !c.reopened_at).map((c) => c.route_id),
          trips: [...(sea?.routes ?? []), ...(land?.routes ?? [])],
        };
        this.progStatus[ds] = 'ready';
      } catch (e) {
        this.progStatus[ds] = this.progDays[ds] ? 'ready' : 'failed';
        api.fail('Dashboard data did not load', e);
      }
    },
  },
});
