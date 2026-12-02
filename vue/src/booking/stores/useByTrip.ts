/* §vue7a · By trip · date: the server answers for the day on screen (see bytrip/types.ts for each read).
   The catalogue (routes, programmes, agents, boats, areas, vans) is read once per mount; the day's answers per date,
   again after a save that can touch that day (core/changes.ts, debounced by the tab). */
import { defineStore } from 'pinia';
import { api } from '../../core/api';
import type { SrvGroup, SrvLock } from '../locks/locks';
import type { AvailRow, ByTripDay, ClosureView, DriverDay, FollowUp, ByTripNames, FamilyInfo, PfmRow, RouteInfo, SrvBooking, TourSale, VanBoard, VanDay, VanDayCell, VanStop } from '../bytrip/types';

export interface DayAnswers {
  srv: ByTripDay | null;
  bookings: SrvBooking[];
  board: VanBoard | null;
  avail: AvailRow[];
  routes: RouteInfo[];
  ghosts: SrvBooking[];
  /** §vue7d · the day's Daily PFM rows (GET /v1/pfm?date=) and on-tour sales (GET /v1/tour-sales?date=) for the row money cells */
  pfm: PfmRow[];
  sales: TourSale[];
  /** §vue7e · a closed trip's follow-up list (GET /v1/weather-closures/{closure_id}, one read per closed route), by booking id */
  follow: Record<string, FollowUp>;
  /** §vue7i · each closed route's closure as read (route id → GET /v1/weather-closures/{id}): the banner, the dialog, the panel */
  closures: Record<string, ClosureView>;
  /** §vue7f · the day's van stops (GET /operations/van-stops?service_date=, the server's order) and each van's driver / phone / plate of
      the day (GET /operations/van-days?from=D&to=D, legacy VANJOB_DRIVER) */
  stops: VanStop[];
  drivers: Record<string, DriverDay>;
  /** §vue7m · the day's lock rows with their log (GET /v1/seat-locks?from=D&to=D&include=log) and the bulk locks (GET /v1/seat-lock-groups);
      null when the read failed (the trips then show the server's locked seats only) */
  locks: SrvLock[] | null;
  lockGroups: SrvGroup[];
}

const MAX_PAGES = 20;

export const useByTrip = defineStore('byTrip', {
  state: () => ({
    days: {} as Record<string, DayAnswers>,
    loading: {} as Record<string, boolean>,
    error: {} as Record<string, string>,
    families: [] as FamilyInfo[],
    names: { agents: {}, boats: {}, areas: {}, vans: {} } as ByTripNames,
    namesAt: 0,
    /** §vue7n · the re-confirm colours staff picked (GET /v1/config/rc_status_colors, legacy rcStatusColors) · null: not read, legacy's defaults */
    rcColors: null as Record<string, string> | null,
    /** §vue7c · Van mode: the day's van groups (GET /operations/van-groups/day), per date, read while Van mode is on */
    vanDays: {} as Record<string, VanDay>,
    vanLoading: {} as Record<string, boolean>,
  }),
  actions: {
    /** the catalogue names, once (legacy holds them in the browser: SB_AGENTS, BOATS, VEHICLES, pickup areas) */
    async loadNames(force = false): Promise<void> {
      if (this.namesAt && !force) return;
      this.namesAt = Date.now();
      const safe = <T>(p: Promise<T>): Promise<T | null> => p.catch(() => null);
      const [fam, ag, bo, ar, va, rc] = await Promise.all([
        safe(api.get<{ families?: FamilyInfo[] }>('/v1/route-families')),
        safe(api.get<{ agents?: { id: string; name?: string; color?: string | null; pay_type?: string | null; sales_id?: string | null }[] }>('/v1/agents')),
        safe(api.get<{ boats?: { id: string; name?: string; color?: string | null; pier?: string | null }[] }>('/v1/boats')),
        safe(api.get<{ areas?: { id: string; name?: string; zone?: string | null; region?: string | null }[] }>('/v1/pickup-areas', { active: 'true' })),
        safe(api.get<{ vans?: { id: string; name?: string; plate?: string | null; driver?: string | null; driver_phone?: string | null; capacity?: number; ownership?: string | null }[] }>('/operations/vans')),
        safe(api.get<{ value?: unknown }>('/v1/config/rc_status_colors')),
      ]);
      // the stored value is an object (ops/61), once a JSON string in legacy's blob
      let rv = rc && rc.value;
      if (typeof rv === 'string') { try { rv = JSON.parse(rv || '{}'); } catch { rv = null; } }
      this.rcColors = rv && typeof rv === 'object' ? rv as Record<string, string> : null;
      this.families = (fam && fam.families) || [];
      const n: ByTripNames = { agents: {}, boats: {}, areas: {}, vans: {} };
      ((ag && ag.agents) || []).forEach((a) => { if (a && a.id) n.agents[a.id] = { name: a.name || a.id, color: a.color ?? null, payType: a.pay_type ?? null, sales: a.sales_id ?? null }; });
      ((bo && bo.boats) || []).forEach((b) => { if (b && b.id) n.boats[b.id] = { name: b.name || b.id, color: b.color ?? null, pier: b.pier ?? null }; });
      ((ar && ar.areas) || []).forEach((a) => { if (a && a.id) n.areas[a.id] = { name: a.name || '', zone: a.zone ?? null, region: a.region ?? null }; });
      ((va && va.vans) || []).forEach((v) => { if (v && v.id) n.vans[v.id] = { name: v.name || v.id, plate: v.plate ?? null, driver: v.driver ?? null, phone: v.driver_phone ?? null, capacity: +(v.capacity || 0), ownership: v.ownership ?? null }; });
      this.names = n;
    },
    /** every answer the day's tab draws from · the old answer stays on screen until the new one is in */
    async loadDay(date: string, land = false): Promise<void> {
      const k = date + '|' + (land ? 'land' : 'marine');
      if (this.loading[k]) return;
      this.loading[k] = true;
      try {
        const bookings = async (): Promise<SrvBooking[]> => {
          const all: SrvBooking[] = []; let cursor: string | null = null;
          for (let i = 0; i < MAX_PAGES; i++) {
            const q: Record<string, unknown> = { from: date, to: date, limit: 1000 };
            if (cursor) q.cursor = cursor;
            const j = await api.get<{ bookings?: SrvBooking[]; next_cursor?: string | null }>('/v1/bookings', q);
            all.push(...((j && j.bookings) || []));
            cursor = (j && j.next_cursor) || null;
            if (!cursor) break;
          }
          return all;
        };
        const [srv, list, board, av, rt, pfm, sales, stp, vdays, lks, lgs] = await Promise.all([
          api.get<ByTripDay>('/operations/by-trip', { date, land: land ? 'true' : '' }),
          bookings(),
          api.get<VanBoard>('/operations/van-board', { date }).catch(() => null),
          api.get<{ days?: AvailRow[] }>('/v1/availability', { from: date, to: date }),
          api.get<{ routes?: RouteInfo[] }>('/v1/routes', { from: date, to: date }),
          api.get<{ rows?: PfmRow[] }>('/v1/pfm', { date }).catch(() => null),
          api.get<{ tour_sales?: TourSale[] }>('/v1/tour-sales', { date }).catch(() => null),
          api.get<{ stops?: VanStop[] }>('/operations/van-stops', { service_date: date }).catch(() => null),
          api.get<{ days?: VanDayCell[] }>('/operations/van-days', { from: date, to: date }).catch(() => null),
          api.get<{ seat_locks?: SrvLock[] }>('/v1/seat-locks', { from: date, to: date, include: 'log' }).catch(() => null),
          api.get<{ seat_lock_groups?: SrvGroup[] }>('/v1/seat-lock-groups').catch(() => null),
        ]);
        const drivers: Record<string, DriverDay> = {};
        ((vdays && vdays.days) || []).forEach((c) => {
          if (c && c.van_id && c.service_date === date && (c.driver || c.driver_phone || c.plate)) drivers[c.van_id] = { driver: c.driver || '', phone: c.driver_phone || '', plate: c.plate || '' };
        });
        // legacy's "Rescheduled away" ghosts come with each route's manifest (rescheduled_away), read once for the day
        const rids = [...new Set((srv?.routes || []).map((r) => r.route_id))];
        const mans = await Promise.all(rids.map((r) => api.get<{ rescheduled_away?: SrvBooking[] }>('/v1/manifest', { date, route_id: r }).catch(() => null)));
        // §vue7e · the Manage column of a closed trip: its closure's follow-up list (legacy holds it once ops/27 has read it)
        const cids = [...new Set((srv?.routes || []).map((r) => r.cancelled?.closure_id || '').filter(Boolean))];
        const cls = await Promise.all(cids.map((c) => api.get<ClosureView>('/v1/weather-closures/' + encodeURIComponent(c)).catch(() => null)));
        const follow: Record<string, FollowUp> = {}, closures: Record<string, ClosureView> = {};
        cls.forEach((c) => { if (c && c.route_id) closures[c.route_id] = c; ((c && c.bookings) || []).forEach((f) => { if (f && f.booking_id) follow[f.booking_id] = f; }); });
        const seen = new Set<string>(), ghosts: SrvBooking[] = [];
        mans.forEach((m) => ((m && m.rescheduled_away) || []).forEach((b) => { if (b && !seen.has(b.id)) { seen.add(b.id); ghosts.push(b); } }));
        this.days[k] = { srv: srv && srv.day ? srv : null, bookings: list, board: board || null, avail: (av && av.days) || [], routes: (rt && rt.routes) || [], ghosts,
          pfm: (pfm && pfm.rows) || [], sales: (sales && sales.tour_sales) || [], follow, closures,
          stops: ((stp && stp.stops) || []).filter((s) => s && s.id && s.service_date === date), drivers,
          locks: lks ? (lks.seat_locks || []).filter((l) => l && l.service_date === date) : null, lockGroups: (lgs && lgs.seat_lock_groups) || [] };
        delete this.error[k];
      } catch (e) {
        this.error[k] = (e as Error)?.message || String(e);
      } finally {
        this.loading[k] = false;
      }
    },
    /** §vue7c · the day's van groups, every route in one read (legacy bookingV2OpsVansDay, ops/34 loadDay): their server ids, numbers,
        vans, pickup times, members in pickup order, display_order and each zone's order version · the old answer stays until the new one is in */
    async loadVanDay(date: string): Promise<void> {
      if (this.vanLoading[date]) return;
      this.vanLoading[date] = true;
      try {
        const j = await api.get<VanDay>('/operations/van-groups/day', { service_date: date });
        this.vanDays[date] = j || { routes: [] };
      } catch (e) {
        console.warn('[laVue] van groups did not load · ' + ((e as Error)?.message || e));
      } finally {
        this.vanLoading[date] = false;
      }
    },
  },
});
