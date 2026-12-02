/* §vue7o · By trip · the Ranong immigration (ตม.) grid's server answers and writes (legacy 08-app.js §tmPax, ops/36-ops-day-actions.js).
     GET /v1/tm-pax?date=D                         the day's traveller rows (and a sibling day's, legacy tmLoadDay)
     GET /v1/bookings?voucher_ref=R                a Ranong booking's multi-day order (legacy tmSibs reads SB_BOOKINGS; no server view)
     GET /v1/nationalities                         the nationality select (legacy bookingV2AllNats)
     PUT /v1/bookings/{id}/tm-pax/{key}            one field (ops/36 tmSave, no If-Match) · answers { row }
     PUT /v1/bookings/{id}/insurance               a traveller's nationality, the insurer's field (ops/36 updateInsuranceServer, If-Match)
   Server first: the screen changes when the server has answered; a refusal is the red toast and changes nothing. */
import { defineStore } from 'pinia';
import { api } from '../../core/api';
import * as RN from '../bytrip/ranong';
import type { Nat, TmBooking, TmCtx, TmRow } from '../bytrip/ranong';

const enc = encodeURIComponent;

export const useRanong = defineStore('ranong', {
  state: () => ({
    date: '',
    /** the server's rows, by booking id and traveller key */
    rows: {} as Record<string, Record<string, TmRow>>,
    /** the day's bookings and the siblings read for them (by id); a booking answered by a nationality save replaces its copy */
    bks: {} as Record<string, TmBooking>,
    /** route id → on the Ranong pier */
    pier: {} as Record<string, boolean>,
    /** the voucher refs already read for siblings on this date */
    refs: {} as Record<string, boolean>,
    nats: [] as Nat[],
    natsAt: 0,
    /** legacy window._tmPaxOpen: the grids left open (booking id + route), kept across redraws */
    open: {} as Record<string, boolean>,
    /** bumps on every answer, so the views redraw */
    rev: 0,
    /** bumps once a read of the day is in (legacy draws the page again then: the boxes left after a save show the server's text) */
    loads: 0,
  }),
  getters: {
    ctx(s): TmCtx {
      void s.rev;
      const all = Object.values(s.bks);
      const memo: Record<string, string[]> = {};
      const ranong = (rid: string): boolean => !!s.pier[rid];
      return { rows: s.rows, bk: (id) => s.bks[id] || null, ranong, sibs: (id) => (memo[id] ??= RN.sibsOf(id, all, ranong)) };
    },
  },
  actions: {
    isRanong(rid: string): boolean { return !!this.pier[rid]; },
    /** after each read of the day: the day's bookings, the routes' piers, then the rows (the day's, the siblings' days) */
    async load(date: string, bookings: TmBooking[], routes: { id: string; pier?: string | null }[]): Promise<void> {
      routes.forEach((r) => { if (r && r.id) this.pier[r.id] = r.pier === 'ranong'; });
      if (date !== this.date) { this.date = date; this.refs = {}; }
      const day = bookings.filter((b) => (b.trips || []).some((t) => t.service_date === date && this.pier[t.route_id]));
      const keep: Record<string, TmBooking> = {};
      Object.values(this.bks).forEach((b) => { if (!(b.trips || []).some((t) => t.service_date === date)) keep[b.id] = b; });   // siblings of other days stay
      bookings.forEach((b) => { keep[b.id] = b; });
      this.bks = keep;
      if (!day.length) { this.rev++; this.loads++; return; }
      if (!this.natsAt) {
        this.natsAt = Date.now();
        void api.get<{ nationalities?: Nat[] }>('/v1/nationalities').then((j) => { this.nats = ((j && j.nationalities) || []).filter((x) => x && x.code); this.rev++; }, () => { this.natsAt = 0; });
      }
      // a multi-day order's other bookings (legacy tmSibs): one read per voucher, once per day shown
      const refs = [...new Set(day.map((b) => String(b.voucher_ref || '').trim()).filter((r) => r && !this.refs[r]))];
      const [mine, ...sib] = await Promise.all([
        api.get<{ rows?: TmRow[] }>('/v1/tm-pax', { date }).catch((e) => { api.fail('Immigration details did not load', e); return null; }),
        ...refs.map((r) => api.get<{ bookings?: TmBooking[] }>('/v1/bookings', { voucher_ref: r, limit: 50 }).catch(() => null)),
      ]);
      refs.forEach((r, i) => { if (sib[i]) this.refs[r] = true; ((sib[i] && sib[i]!.bookings) || []).forEach((b) => { if (b && b.id && !this.bks[b.id]) this.bks[b.id] = b; }); });
      const fill = (L: TmRow[] | undefined, ids: Set<string>): void => {
        ids.forEach((id) => { delete this.rows[id]; });
        (L || []).forEach((x) => { if (x && x.booking_id) (this.rows[x.booking_id] ??= {})[x.pax_key] = x; });
      };
      if (mine) fill(mine.rows, new Set(bookings.filter((b) => (b.trips || []).some((t) => t.service_date === date)).map((b) => b.id)));
      // a sibling's own day (legacy tmKnown → tmLoadDay of that day)
      const c = this.ctx, sdays = new Set<string>();
      day.forEach((b) => c.sibs(b.id).forEach((s) => { const t = (this.bks[s]?.trips || []).find((x) => this.pier[x.route_id]); if (t && t.service_date !== date) sdays.add(t.service_date); }));
      const other = await Promise.all([...sdays].map((d) => api.get<{ rows?: TmRow[] }>('/v1/tm-pax', { date: d }).then((j) => [d, j] as const).catch(() => [d, null] as const)));
      other.forEach(([d, j]) => { if (j) fill(j.rows, new Set(Object.values(this.bks).filter((b) => (b.trips || []).some((t) => t.service_date === d)).map((b) => b.id))); });
      this.rev++; this.loads++;
    },
    /** one field of one traveller (legacy tmSet → insSetField → ops/36 tmSave) · true once the server has it */
    async saveField(bkId: string, key: string, f: Exclude<RN.TmField, 'nat'>, value: string): Promise<boolean> {
      const v = RN.clean(f, value, this.nats);
      let r: { row?: TmRow | null } | null;
      try { r = await api.queue(() => api.call<{ row?: TmRow | null }>('PUT', '/v1/bookings/' + enc(bkId) + '/tm-pax/' + enc(key), RN.tmBody(f, v))); }
      catch (e) { api.fail('Immigration details not saved', e); return false; }
      const rows = (this.rows[bkId] ??= {});
      if (r && r.row) rows[key] = r.row; else delete rows[key];
      this.rev++;
      api.wrote('booking-tm-pax');
      return true;
    },
    /** a traveller's nationality: the insurer's field (ops/36 insSetField 'nat' → PUT /v1/bookings/{id}/insurance, If-Match) */
    async saveNat(bkId: string, key: string, value: string): Promise<boolean> {
      const b = this.bks[bkId]; if (!b) return false;
      const v = RN.clean('nat', value, this.nats);
      const ref = { opsId: b.id, opsVersion: (b as { version?: number | null }).version != null ? +((b as { version?: number | null }).version!) : undefined };
      let ob: TmBooking | null;
      try { ob = await api.queue(() => api.bookingWrite<TmBooking>('PUT', '/v1/bookings/' + enc(bkId) + '/insurance', ref, RN.natBody(key, v))); }
      catch (e) { api.fail('Could not save insurance details', e); return false; }
      if (ob && ob.id) this.bks[ob.id] = ob;
      // a padded traveller's nationality sits on its tm-pax row (ops/36 parity M3)
      const pi = parseInt(key, 10);
      if (key !== 'lead' && Number.isFinite(pi) && !(b.passengers || [])[pi]) { const rows = (this.rows[bkId] ??= {}); rows[key] = { ...(rows[key] || { booking_id: bkId, pax_key: key }), nationality: v || null }; }
      this.rev++;
      api.wrote('booking-insurance');
      return true;
    },
    /** legacy tmQrToggle: one traveller's QR issued on / off */
    async qrToggle(bkId: string, key: string): Promise<boolean> {
      const b = this.bks[bkId]; if (!b) return false;
      const p = RN.paxList(b, this.ctx).find((x) => String(x.key) === String(key)); if (!p) return false;
      return this.saveField(bkId, p.key, 'qr', RN.qrOn(this.ctx, bkId, p) ? '0' : '1');
    },
    /** legacy tmQrAll: every traveller of the booking, one save each, in order */
    async qrAll(bkId: string): Promise<void> {
      const b = this.bks[bkId]; if (!b) return;
      for (const x of RN.qrAllTo(this.ctx, b)) await this.saveField(bkId, x.key, 'qr', x.qr);
    },
  },
});
