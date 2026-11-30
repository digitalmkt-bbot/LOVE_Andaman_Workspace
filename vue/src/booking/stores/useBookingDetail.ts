/* The booking open in the detail view (Phase 3, legacy bookingV2RenderBookingDetail): the server's own copy, GET /v1/bookings/{id}
   (the id may be the server's or the client's BK-… / b2c_…), and the names and route facts its sheet prints. Never SB_BOOKINGS. */
import { defineStore } from 'pinia';
import { api } from '../../core/api';
import type { DetailBooking, DetailNames, DetailRoute } from '../detail/types';
import type { HistoryLine } from '../detail/side';
import type { DeploymentRow } from '../cancellations/cancellations';

export const useBookingDetail = defineStore('bookingDetail', {
  state: () => ({
    id: null as string | null,
    booking: null as DetailBooking | null,
    loading: false,
    /** 'not_found' for a 404, else the error text */
    error: '',
    names: null as DetailNames | null,
    /** GET /v1/bookings/{id}/history · null until it answers (the Activity card shows the booking's Created line meanwhile) */
    history: null as HistoryLine[] | null,
    /** be-at-pier times read from the pickup-area table: 'route|area|date' → text ('' = none set) */
    pierTimes: {} as Record<string, string>,
    /** agent copy / guest copy (legacy _bkV2.vcMode) */
    mode: 'agent' as 'agent' | 'guest',
    /** the booking whose sheet lists every guest name (legacy _bkV2.vcAllFor) */
    allNamesFor: null as string | null,
    /** legacy bkSwBanner: the deployments of the booking's trip days (GET /operations/deployments), 'from|to' they were read for */
    swapRows: [] as DeploymentRow[],
    swapKey: '',
    /** boat id → name (GET /v1/boats), for the swap notice */
    boats: null as Map<string, string> | null,
  }),
  actions: {
    async loadNames(): Promise<void> {
      if (this.names) return;
      const [ro, ag, ar, rt, mk] = await Promise.all([
        api.get<{ routes?: DetailRoute[] }>('/v1/routes').catch(() => null),
        api.get<{ agents?: { id: string; name?: string; code?: string; house?: boolean }[] }>('/v1/agents', { active: 'all', names: 'all' }).catch(() => null),
        api.get<{ areas?: { id: string; name?: string; zone?: string | null }[] }>('/v1/pickup-areas').catch(() => null),
        api.get<{ rate_types?: { id: string; code?: string; name?: string }[] }>('/v1/rate-types', { active: 'all' }).catch(() => null),
        api.get<{ markets?: { id: string; name?: string }[] }>('/v1/markets').catch(() => null),
      ]);
      this.names = {
        route: new Map((ro?.routes ?? []).map((r) => [r.id, r])),
        agent: new Map((ag?.agents ?? []).map((a) => [a.id, a.name || a.code || a.id])),
        area: new Map((ar?.areas ?? []).map((a) => [a.id, { name: a.name, zone: a.zone }])),
        agentInfo: new Map((ag?.agents ?? []).map((a) => [a.id, { name: a.name || a.code || a.id, code: a.code || '', house: !!a.house }])),
        rate: new Map((rt?.rate_types ?? []).map((x) => [x.id, { code: x.code, name: x.name }])),
        market: new Map((mk?.markets ?? []).map((x) => [x.id, x.name || x.id])),
      };
    },
    /** read the booking (again) · an answer for a booking no longer open is dropped */
    async load(id: string): Promise<void> {
      if (this.id !== id) { this.id = id; this.booking = null; this.history = null; this.error = ''; this.swapRows = []; this.swapKey = ''; }
      this.loading = true;
      try {
        const [b] = await Promise.all([api.get<DetailBooking>('/v1/bookings/' + encodeURIComponent(id)), this.loadNames()]);
        if (this.id !== id) return;
        this.booking = b && b.id ? b : null;
        this.error = this.booking ? '' : 'not_found';
        if (this.booking) void this.loadHistory(id, this.booking.id);
      } catch (e) {
        if (this.id !== id) return;
        const st = (e as { status?: number })?.status;
        this.error = st === 404 ? 'not_found' : ((e as Error)?.message || String(e));
      } finally {
        if (this.id === id) this.loading = false;
      }
    },
    /** the booking's history lines (by its server id) · a failed read keeps the last answer */
    async loadHistory(openId: string, serverId: string): Promise<void> {
      try {
        const r = await api.get<{ history?: HistoryLine[] }>('/v1/bookings/' + encodeURIComponent(serverId) + '/history');
        if (this.id === openId) this.history = (r && r.history) || [];
      } catch { /* the Activity card keeps what it had */ }
    },
    /** GET /v1/pickup-time for a self-arrive trip with no time on the booking (legacy bookingV2GetPickupTime) · asked once */
    async loadPierTime(q: { route_id: string; area_id: string; date: string }): Promise<void> {
      const k = q.route_id + '|' + q.area_id + '|' + q.date;
      if (k in this.pierTimes) return;
      this.pierTimes[k] = '';
      try {
        const r = await api.get<{ pickup_time?: string | null; pickup_time_end?: string | null; pickup_at_pier?: boolean | null }>('/v1/pickup-time', q);
        const text = r && r.pickup_at_pier && r.pickup_time_end ? 'Before ' + r.pickup_time_end + ' at pier'
          : r && r.pickup_time && r.pickup_time_end ? r.pickup_time + '-' + r.pickup_time_end : (r?.pickup_time || '');
        this.pierTimes[k] = text;
      } catch { /* 404: no time set for that area on that date */ }
    },
    /** the deployments of the trip days (one read from the first to the last day) and the boat names · a failed read shows no notice */
    async loadSwaps(openId: string, dates: string[]): Promise<void> {
      const ds = dates.filter((x) => /^\d{4}-\d{2}-\d{2}$/.test(x)).sort();
      if (!ds.length) { this.swapRows = []; this.swapKey = ''; return; }
      const key = ds[0] + '|' + ds[ds.length - 1];
      try {
        const [j, b] = await Promise.all([
          api.get<{ deployments?: DeploymentRow[] }>('/operations/deployments', { from: ds[0], to: ds[ds.length - 1] }),
          this.boats ? Promise.resolve(null) : api.get<{ boats?: { id: string; name?: string }[] }>('/v1/boats').catch(() => null),
        ]);
        if (b) this.boats = new Map((b.boats ?? []).map((x) => [x.id, x.name || x.id]));
        if (this.id !== openId) return;
        this.swapRows = (j && j.deployments) || []; this.swapKey = key;
      } catch { if (this.id === openId) { this.swapRows = []; this.swapKey = key; } }
    },
    close() { this.id = null; this.booking = null; this.error = ''; },
  },
});
