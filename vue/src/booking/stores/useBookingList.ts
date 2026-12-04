/* All-bookings tab (legacy bookingV2RenderTab3): what is picked (status pill, search, sort, travel month, page) and what the server
   answered for it. The rows are the server's page (GET /v1/bookings with legacy's own parameters, 75-ops-booking-list.js pageParams);
   the cards and pill counts GET /v1/bookings/stats; the month strip GET /v1/bookings/month-counts. Never the whole SB_BOOKINGS. */
import { defineStore } from 'pinia';
import { api } from '../../core/api';
import type { ListFilter, ListPage, ListRow, ListSort, ListStats, MonthCounts, PageSize } from '../list/types';
import type { Names } from '../list/format';

const SORT_KEY = 'la_bkSort';          // shared with legacy: the same computer keeps one choice for both tabs
function savedSort(): ListSort {
  try { const v = localStorage.getItem(SORT_KEY) || ''; if (v === 'activity' || v === 'travel' || v === 'created') return v; } catch { /* private mode */ }
  return 'activity';
}

/** the server's page parameters for what is picked (legacy pageParams) */
export function pageParams(o: { month: string; land: boolean; status: ListFilter; q: string; sort: ListSort; page: number; size: PageSize }): Record<string, string | number> {
  const size = o.size === 'all' ? 5000 : Math.max(1, +o.size || 200);
  const p: Record<string, string | number> = { limit: size, offset: Math.max(0, (Math.max(1, o.page) - 1) * size) };
  if (o.q) p.q = o.q; else if (o.month && o.month !== 'all') p.travel_month = o.month;
  p.land = o.land ? 'true' : 'false';
  if (o.status === 'b2c') p.b2c = 'true';
  else if (o.status === 'pending_foc') p.pending_foc = 'true';
  else if (o.status && o.status !== 'all') p.status = o.status;
  if (o.sort === 'activity' || o.sort === 'travel') p.sort = o.sort; else p.order = 'desc';
  return p;
}

export const useBookingList = defineStore('bookingList', {
  state: () => ({
    status: 'all' as ListFilter,
    search: '',
    sort: savedSort(),
    /** travel month 'YYYY-MM', 'all', or null = not picked yet (this month if it has bookings, else the newest) */
    month: null as string | null,
    page: 1,
    pageSize: 200 as PageSize,
    land: false,
    rows: null as ListRow[] | null,
    total: 0,
    rowsKey: '',
    loading: false,
    error: '',
    stats: null as ListStats | null,
    monthCounts: null as MonthCounts | null,
    names: null as Names | null,
  }),
  actions: {
    setStatus(k: ListFilter) { this.status = k; this.page = 1; },
    setSearch(v: string) { this.search = v; this.page = 1; },
    setSort(k: ListSort) { this.sort = k; this.page = 1; try { localStorage.setItem(SORT_KEY, k); } catch { /* ignore */ } },
    /** a month (or 'all') also clears a search, else the search keeps overriding the month just clicked (legacy) */
    setMonth(m: string) { this.month = m; this.page = 1; if (this.search) this.search = ''; },
    setPage(p: number) { this.page = Math.max(1, p); },
    setPageSize(v: PageSize) { this.pageSize = v; this.page = 1; },

    async loadSummary(): Promise<void> {
      const land = this.land ? 'true' : 'false';
      const [s, m] = await Promise.all([
        api.get<ListStats>('/v1/bookings/stats', { land }).catch(() => null),
        api.get<MonthCounts>('/v1/bookings/month-counts', { land }).catch(() => null),
      ]);
      if (s) this.stats = s;
      if (m) this.monthCounts = m;
    },
    /** names for agents, rate types and routes · read once per page visit */
    async loadNames(): Promise<void> {
      if (this.names) return;
      const [a, r, ro] = await Promise.all([
        api.get<{ agents?: { id: string; name?: string; code?: string }[] }>('/v1/agents', { active: 'all', names: 'all' }).catch(() => null),
        api.get<{ rate_types?: { id: string; code?: string }[] }>('/v1/rate-types', { active: 'all' }).catch(() => null),
        api.get<{ routes?: { id: string; name?: string }[] }>('/v1/routes').catch(() => null),
      ]);
      this.names = {
        agent: new Map((a?.agents ?? []).map((x) => [x.id, x.name || x.code || x.id])),
        rate: new Map((r?.rate_types ?? []).map((x) => [x.id, x.code || x.id])),
        route: new Map((ro?.routes ?? []).map((x) => [x.id, x.name || x.id])),
      };
    },
    /** the page for what is picked · `month` is the resolved month (the screen works out a not-yet-picked one) */
    async loadPage(month: string): Promise<void> {
      const q = this.search.trim().toLowerCase();
      const params = pageParams({ month, land: this.land, status: this.status, q, sort: this.sort, page: this.page, size: this.pageSize });
      const key = JSON.stringify(params);
      this.loading = true;
      try {
        /* §vueListLite (2026-12-04) · view=lite: each row cut to what this list draws (operation-backend booking-lite.ts
           LITE_LIST_FIELDS: the ListRow fields in ../list/types.ts), same rows, total and paging. The rows are only drawn here;
           a click opens the booking by its id (laOpenBooking → GET /v1/bookings/{id}), never from this row. Not part of `params`,
           so the stale-answer check below and pageParams stay as they were. A server without view=lite answers full rows. */
        const j = await api.get<ListPage>('/v1/bookings', { ...params, view: 'lite' });
        // an answer for an older pick (the user moved on while it was on its way) is dropped
        const now = JSON.stringify(pageParams({ month, land: this.land, status: this.status, q: this.search.trim().toLowerCase(), sort: this.sort, page: this.page, size: this.pageSize }));
        if (now !== key) return;
        this.rows = (j && Array.isArray(j.bookings)) ? j.bookings : [];
        this.total = +(j?.total ?? 0) || 0;
        this.rowsKey = key;
        this.error = '';
      } catch (e) {
        this.error = (e as Error)?.message || String(e);
      } finally {
        this.loading = false;
      }
    },
  },
});
