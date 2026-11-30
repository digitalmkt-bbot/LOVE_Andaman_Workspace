/* The Seat Locks tab (legacy bookingV2RenderLocks): every lock with the server's numbers (GET /v1/seat-locks), the bulk locks
   (GET /v1/seat-lock-groups), the sweep bar (GET /v1/seat-locks/sweep), the names (routes with colour and kind, agents with
   colour, boats) and, for a lock with pending seats, that day's free seats (GET /v1/availability). The writes
   (§vue4c, locks/lockActions.ts) go to the server, then this store reads again (onDataChange). */
import { defineStore } from 'pinia';
import { api } from '../../core/api';
import { buildLocks, type AvailRow, type Lock, type Names, type SrvGroup, type SrvLock, type SrvSweep } from '../locks/locks';

export const useLocks = defineStore('locks', {
  state: () => ({
    rows: null as SrvLock[] | null,
    groups: [] as SrvGroup[],
    sweep: null as SrvSweep | null,
    names: null as Names | null,
    /** route|date → the day's availability row (null: the server has none) */
    avail: {} as Record<string, AvailRow | null>,
    availAsked: {} as Record<string, boolean>,
    loading: false,
    error: '',
  }),
  getters: {
    locks: (s): Lock[] => (s.rows ? buildLocks(s.rows, s.groups) : []),
  },
  actions: {
    async loadNames(force = false): Promise<void> {
      if (this.names && !force) return;
      const [ro, ag, bo] = await Promise.all([
        api.get<{ routes?: { id: string; name?: string; color?: string | null; kind?: string | null }[] }>('/v1/routes').catch(() => null),
        api.get<{ agents?: { id: string; name?: string; code?: string; color?: string | null }[] }>('/v1/agents', { active: 'all', names: 'all' }).catch(() => null),
        api.get<{ boats?: { id: string; name?: string }[] }>('/v1/boats').catch(() => null),
      ]);
      this.names = {
        route: new Map((ro?.routes ?? []).map((r) => [r.id, { name: r.name || r.id, color: r.color || '', land: r.kind === 'land' }])),
        agent: new Map((ag?.agents ?? []).map((a) => [a.id, { name: a.name || a.code || a.id, color: a.color || null }])),
        boat: new Map((bo?.boats ?? []).map((b) => [b.id, b.name || b.id])),
      };
    },
    async load(): Promise<void> {
      this.loading = true;
      try {
        const [l, g, s] = await Promise.all([
          api.get<{ seat_locks?: SrvLock[] }>('/v1/seat-locks'),
          api.get<{ seat_lock_groups?: SrvGroup[] }>('/v1/seat-lock-groups'),
          api.get<SrvSweep>('/v1/seat-locks/sweep').catch(() => null),
          this.loadNames(),
        ]);
        this.rows = l?.seat_locks ?? [];
        this.groups = g?.seat_lock_groups ?? [];
        this.sweep = s ?? null;
        this.error = '';
        // the free seats read before are read again with the locks (a save moves them too)
        const days = [...new Set(Object.keys(this.availAsked).map((k) => k.split('|')[1]))];
        this.availAsked = {};
        await this.loadAvail(days);
      } catch (e) {
        this.error = (e as Error)?.message || String(e);
      } finally {
        this.loading = false;
      }
    },
    /** the free seats of every route on these days (one read a day) */
    async loadAvail(days: string[]): Promise<void> {
      const want = days.filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d) && !this.availAsked['*|' + d]);
      await Promise.all(want.map(async (d) => {
        this.availAsked['*|' + d] = true;
        const j = await api.get<{ days?: AvailRow[] }>('/v1/availability', { from: d, to: d }).catch(() => null);
        for (const a of j?.days ?? []) this.avail[a.route_id + '|' + a.service_date] = a;
      }));
    },
  },
});
