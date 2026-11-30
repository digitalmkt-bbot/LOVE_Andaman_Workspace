/* The approvals tab (legacy bookingV2RenderApprovals): the bookings waiting for approval and the newest decided ones, and the
   two commands (POST /v1/bookings/{id}/approve, /reject). Server first: the list changes only after the server said yes, then
   every screen reads again (laOps.wrote). */
import { defineStore } from 'pinia';
import { api } from '../../core/api';
import type { ApprovalBooking, ImpactRow } from '../approvals/approvals';

export const useApprovals = defineStore('approvals', {
  state: () => ({
    pending: null as ApprovalBooking[] | null,
    recent: [] as ApprovalBooking[],
    names: null as { agent: Map<string, string>; route: Map<string, string> } | null,
    loading: false,
    error: '',
    /** the booking a command is on its way for */
    busy: '' as string,
  }),
  actions: {
    async loadNames(): Promise<void> {
      if (this.names) return;
      const [ag, ro] = await Promise.all([
        api.get<{ agents?: { id: string; name?: string; code?: string }[] }>('/v1/agents', { active: 'all', names: 'all' }).catch(() => null),
        api.get<{ routes?: { id: string; name?: string }[] }>('/v1/routes').catch(() => null),
      ]);
      this.names = {
        agent: new Map((ag?.agents ?? []).map((a) => [a.id, a.name || a.code || a.id])),
        route: new Map((ro?.routes ?? []).map((r) => [r.id, r.name || r.id])),
      };
    },
    /** every page of the waiting bookings (cursor paging, at most 2000, as legacy loadPending) and the 15 newest decided */
    async load(land: boolean): Promise<void> {
      this.loading = true;
      try {
        const all: ApprovalBooking[] = [];
        let cursor: string | undefined;
        do {
          const j = await api.get<{ bookings?: ApprovalBooking[]; next_cursor?: string | null }>('/v1/bookings', { status: 'pending_approval', limit: 100, cursor, land: land ? 'true' : 'false' });
          all.push(...(j?.bookings ?? []));
          cursor = j?.next_cursor || undefined;
        } while (cursor && all.length < 2000);
        const [r] = await Promise.all([
          api.get<{ bookings?: ApprovalBooking[] }>('/v1/bookings/approvals/recent', { land: land ? 'true' : 'false', limit: 15 }).catch(() => null),
          this.loadNames(),
        ]);
        this.pending = all.filter((b) => b.status === 'pending_approval');
        this.recent = r?.bookings ?? [];
        this.error = '';
      } catch (e) {
        this.error = (e as Error)?.message || String(e);
      } finally {
        this.loading = false;
      }
    },
    impact(serverId: string): Promise<ImpactRow[]> {
      return api.get<{ impact?: ImpactRow[] }>('/v1/bookings/' + encodeURIComponent(serverId) + '/approval-impact').then((j) => j?.impact ?? [], () => []);
    },
    /** POST /approve or /reject · resolves with the server's answer, or null when it refused (the red toast says why) */
    async command(kind: 'approve' | 'reject', b: { serverId: string; version: number | null; key: string }, note?: string): Promise<{ warnings?: { code?: string; route_id?: string; service_date?: string; over_by?: number }[] } | null> {
      if (this.busy) return null;
      this.busy = b.key;
      try {
        const bk = { opsId: b.serverId, opsVersion: b.version ?? undefined };
        const j = await api.queue(() => api.bookingWrite<{ warnings?: { code?: string; route_id?: string; service_date?: string; over_by?: number }[] }>('POST', '/v1/bookings/' + encodeURIComponent(b.serverId) + '/' + kind, bk, note ? { note } : {}));
        api.wrote('booking');
        return j ?? {};
      } catch (e) {
        api.fail((kind === 'approve' ? 'Approve' : 'Reject') + ' refused · nothing changed', e);
        return null;
      } finally {
        this.busy = '';
      }
    },
  },
});
