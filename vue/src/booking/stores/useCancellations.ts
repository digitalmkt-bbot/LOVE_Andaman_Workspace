/* §vue5c · The Cancellations tab's report (GET /v1/reports/cancellations?all=true&land=, one per page: marine / City Tour) and the
   list of bookings cancelled without a reason (GET /v1/bookings/cancelled-without-reason, legacy cxwList). Setting a reason is the
   server's command POST /v1/bookings/{id}/cancel-reason {category, note?} with If-Match; nothing on screen changes before the
   server's yes, then every screen reads again (api.wrote). */
import { defineStore } from 'pinia';
import { api } from '../../core/api';
import type { CancelReport, CxwList, CxwRow } from '../cancellations/cancellations';

type Kind = 'marine' | 'land';
function myPier(): string { try { return window.laMyPier ? String(window.laMyPier() || '') : ''; } catch { return ''; } }

export const useCancellations = defineStore('cancellations', {
  state: () => ({
    report: { marine: null, land: null } as Record<Kind, CancelReport | null>,
    reportError: { marine: '', land: '' } as Record<Kind, string>,
    reportLoading: { marine: false, land: false } as Record<Kind, boolean>,
    cxw: null as CxwList | null,
    cxwError: '',
    /** the booking (server id) a reason is on its way for */
    saving: '',
  }),
  actions: {
    async loadReport(kind: Kind): Promise<void> {
      this.reportLoading[kind] = true;
      try {
        this.report[kind] = await api.get<CancelReport>('/v1/reports/cancellations', { all: 'true', land: kind === 'land' ? 'true' : 'false' });
        this.reportError[kind] = '';
      } catch (e) {
        this.reportError[kind] = (e as Error)?.message || String(e);
      } finally {
        this.reportLoading[kind] = false;
      }
    },
    /** §pierScope: a pier login sends its pier, as legacy */
    async loadCxw(): Promise<void> {
      try {
        const p = myPier();
        const j = await api.get<CxwList>('/v1/bookings/cancelled-without-reason', p ? { pier: p } : undefined);
        this.cxw = { ...(j || {}), count: j?.count ?? 0, pax: j?.pax ?? 0, b2c_count: j?.b2c_count ?? 0, bookings: (j && j.bookings) || [] };
        this.cxwError = '';
      } catch (e) {
        this.cxwError = (e as Error)?.message || String(e);   // the bar keeps the last answer (none: no bar), as legacy
      }
    },
    /** POST /cancel-reason · true once the server said yes; a refusal is the server's red toast and changes nothing */
    async saveReason(r: CxwRow, body: { category: string; note?: string }): Promise<boolean> {
      if (this.saving) return false;
      this.saving = r.serverId;
      try {
        const bk = { opsId: r.serverId, opsVersion: r.version ?? undefined };
        await api.queue(() => api.bookingWrite('POST', '/v1/bookings/' + encodeURIComponent(r.serverId) + '/cancel-reason', bk, body));
        if (this.cxw) {
          const left = this.cxw.bookings.filter((b) => b.id !== r.serverId);
          this.cxw = { ...this.cxw, bookings: left, count: left.length, pax: left.reduce((s, b) => s + (+b.pax || 0), 0), b2c_count: left.filter((b) => b.b2c).length };
        }
        api.wrote('booking');
        return true;
      } catch (e) {
        api.fail('The cancellation reason was not saved', e);
        return false;
      } finally {
        this.saving = '';
      }
    },
  },
});
