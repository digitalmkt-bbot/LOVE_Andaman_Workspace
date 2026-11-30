/* §vue6a · the New booking form (legacy _bkV2.newBooking + bookingV2NewBooking / bookingV2CommitBooking / ops/40 save).
   The draft lives here while the form is open; everything it shows besides what was typed is the server's:
     GET  /v1/agents · /v1/markets · /v1/routes · /v1/nationalities · /v1/agents/ranking · /v1/me   the pickers
     GET  /v1/rate-types/{id}                 the agent's rate type (its routes, which zones it prices)
     POST /v1/bookings/reserve-code           the code, when the form opens (Q45)
     POST /v1/quote                           the price, asked again (debounced) after every change
     GET  /v1/availability?from=D&to=D        the seats of each trip's day
     POST /v1/bookings                        Create, through the write queue; *_anyway 409s ask and resend
   §vue6b:
     GET  /v1/pickup-areas?active=true&rank=usage[&zone=]   the area dropdowns, most used first (legacy bookingV2AreaDDOpts)
     GET  /v1/pickup-areas/no-transfer?route_id=            the area a No-Transfer trip takes (legacy bookingV2SetTripField zone)
     GET  /v1/pickup-time?route_id&area_id&date             each trip's pickup time from the area (legacy bookingV2GetPickupTime, ops/84)
     GET  /v1/hotel-names?area_id= | ?near=                 the hotel suggestions, the near-name question (ops/94 §8)
     POST /v1/nationalities                                 "+ add" a nationality (ops/28 bookingV2NatDDAddNew)
     GET  /v1/bookings?voucher_ref=                         the voucher duplicate line (ops/40 bookingV2VoucherLiveCheck)
     POST /v1/attachments                                   Documents: a file as JSON {filename, mime, data_b64} (ops/38 upload)
     POST /v1/bookings/check                                the duplicate question before the save (ops/91)
   §vue6c · Edit (legacy bookingV2EditBooking → the same form → bookingV2CommitBooking → ops/40 saveNow):
     openEdit(the server's booking, as GET /v1/bookings/{id} answered the detail) fills the draft (form/edit.ts draftOf)
     POST /v1/quote with bookingId + rate 'kept' · GET /v1/availability?exclude_booking_id= (its own seats left out)
     PATCH /v1/bookings/{id} (or the one item's endpoint) with If-Match, only what changed (form/edit.ts planEdit)
     POST /v1/bookings/{id}/confirm | /unconfirm after it when the button asks for another status (the server decides it)
   §vue6d · trips' add-ons, split pickups and seat-lock draws:
     POST /v1/quote                           also answers the add-ons offered (add_on_offers), each ticked add-on's money (add_ons[]) and the
                                              longtail routes / heads (longtail): the Add-ons card and the review lines read them
     POST /v1/quote/lock-draws                the seat locks each seat trip may draw from, the proposal ("ใช้ lock ก่อน") and the
                                              "locks free, none drawn" warning (ops/71 Q43); what staff pick goes with the save as lockDraws
   Server first: the form stays as typed until the server answers yes. */
import { defineStore } from 'pinia';
import { api } from '../../core/api';
import { anywayFlagOf, anywayQuestion, withAnyway } from '../detail/actions';
import { ALT_K, altPax, altSum, createBody, focNeedNote, lockDrawsReq, paxAll, ltJoinMax, ltKind, ltRoutesApply, newAltPickup, setLockDraw, focTotal, incompleteAlert, missing, missingAlert, moneyOf, newDraft, newTrip, pickupCellText, PickupTextError, quoteBody, saveQuestion, savedToast, syncPassengers, type Intent } from '../form/body';
import type { Attachment, Created, FormAgent, FormAvail, FormDraft, FormMarket, FormRoute, LockDrawsAnswer, Nationality, PickupArea, Quote, Ranking, RateType, TripLockDraws } from '../form/types';
import { draftOf, editBody, editPlanOf, planEmpty, SAVE_FLAGS, statusCommand, type EditBooking, type EditPlan } from '../form/edit';

const QUOTE_MS = 300;
let quoteTimer: ReturnType<typeof setTimeout> | null = null;
let quoteSeq = 0;
let lockSeq = 0;
/** a route change asks the next quote answer to drop the longtail add-ons no route supports any more (legacy bookingV2PruneLtAddOns) */
let pruneLt = false;

export type SaveResult = { ok: true; answer: Created } | { ok: false; error?: unknown; reason?: string };
export interface EditState {
  id: string;
  ext: string;
  version: number | null;
  status: string;
  total: number;
  staffPurpose: string | null;
  orig: FormDraft;
  agreed: Record<string, boolean>;
  /** §rtKeep · the saved total against the quote at the kept rate of the untouched form (legacy _rtKeep.drift); null = they agree */
  drift: { was: number; now: number } | null;
  measured: boolean;
}
const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T;
/** a booking write's answer (the booking, or 202 held_for_review) */
type Saved = Created & { code?: string; message?: string };
/** GET /v1/bookings?voucher_ref= row (the parts the duplicate line reads) */
export interface VoucherHit { id: string; code?: string | null; voucher_ref?: string | null; lead_pax?: string | null; status?: string; trips?: { route_id?: string; service_date?: string }[] }
/** POST /v1/bookings/check warnings[] possible_duplicate */
interface DupWarning { code?: string; duplicates?: { booking_id: string; code?: string | null; voucher_ref?: string | null; lead_pax?: string | null; service_date?: string | null; route_id?: string | null; reasons?: string[] }[] }
const RELEASED = ['cancelled', 'cancelled_weather', 'rejected'];
const vkey = (v: string) => String(v ?? '').trim().toLowerCase().replace(/\s+/g, ' ');
const errMsg = (e: unknown) => (e as Error)?.message || String(e);
/** a file as legacy reads it for the upload (FileReader data URL → base64) */
function readB64(blob: Blob): Promise<string> {
  return new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => res(String(fr.result).split(',')[1] || ''); fr.onerror = () => rej(fr.error); fr.readAsDataURL(blob); });
}
/** legacy _bkV2DownscaleImage: an image at most 2400 px on its long side, as JPEG 0.92 (null when the browser cannot read it) */
function downscale(file: File, maxDim: number): Promise<Blob | null> {
  return new Promise((res) => {
    try {
      const img = new Image(); const url = URL.createObjectURL(file);
      img.onload = () => {
        const w = img.naturalWidth || img.width, h = img.naturalHeight || img.height, sc = Math.min(1, maxDim / Math.max(w, h || 1));
        const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * sc)); c.height = Math.max(1, Math.round(h * sc));
        const cx = c.getContext('2d'); if (!cx) { URL.revokeObjectURL(url); res(null); return; }
        cx.imageSmoothingEnabled = true; cx.imageSmoothingQuality = 'high'; cx.drawImage(img, 0, 0, c.width, c.height);
        c.toBlob((b) => { URL.revokeObjectURL(url); res(b); }, 'image/jpeg', 0.92);
      };
      img.onerror = () => { URL.revokeObjectURL(url); res(null); };
      img.src = url;
    } catch { res(null); }
  });
}

export const useBookingForm = defineStore('bookingForm', {
  state: () => ({
    draft: null as FormDraft | null,
    agents: [] as FormAgent[],
    markets: [] as FormMarket[],
    routes: [] as FormRoute[],
    nationalities: [] as Nationality[],
    ranking: null as Ranking | null,
    catalogue: false,
    rateTypes: {} as Record<string, RateType | null>,
    /** the last quote the server answered, with the request it answered (key) and its trip map */
    quote: null as { key: string; q: Quote; map: number[] } | null,
    quoteError: '',
    /** seats per day (GET /v1/availability), by date */
    avail: {} as Record<string, FormAvail[]>,
    availBusy: {} as Record<string, boolean>,
    saving: false,
    /* §vue6b */
    /** the area lists as the server ranked them, by zone ('' = every zone) */
    areaLists: {} as Record<string, PickupArea[]>,
    /** every area seen, by id */
    areaIndex: {} as Record<string, PickupArea>,
    /** the server's pickup time per route|area|date: text, '' = none for that day, absent = not asked */
    pickupTimes: {} as Record<string, string>,
    /** hotel names used in an area (GET /v1/hotel-names?area_id=) */
    hotelNames: {} as Record<string, string[]>,
    /** live bookings with the voucher typed (GET /v1/bookings?voucher_ref=), by the voucher as typed (trimmed, lower case) */
    voucherHits: {} as Record<string, VoucherHit[]>,
    /** the allergy name typed but not added yet (saved with the booking as legacy's §bkAlFlush does) */
    allergyTyped: '',
    uploading: 0,
    /** §vue6c · the booking being edited (null = a new booking): its server id and version (If-Match), the status and total it was read
        with, the draft as opened (the base of the PATCH and of the "what changed" lines), the "do it anyway" flags agreed when opening */
    editing: null as EditState | null,
    /** the login's name (GET /v1/me), legacy bookingV2LoginUser */
    login: '',
    /** §vue6d · POST /v1/quote/lock-draws for the draft as it is (key = the request), each seat trip's answer by 'route|date' */
    lockDraws: null as { key: string; by: Record<string, TripLockDraws> } | null,
  }),
  getters: {
    agent: (s): FormAgent | null => (s.draft?.agentId ? s.agents.find((a) => a.id === s.draft!.agentId) ?? null : null),
    rateType: (s): RateType | null => (s.draft?.rateTypeRef ? s.rateTypes[s.draft.rateTypeRef] ?? null : null),
    marketName: (s) => (id: string | null | undefined) => (id ? s.markets.find((m) => m.id === id)?.name || id : ''),
    route: (s) => (id: string) => s.routes.find((r) => r.id === id) ?? null,
    natLabel: (s) => (code: string) => { const n = s.nationalities.find((x) => x.code === code); return n ? n.name + ' · ' + n.code : ''; },
    availOf: (s) => (routeId: string, date: string) => s.avail[date]?.find((a) => a.route_id === routeId),
    areaOf: (s) => (id: string | null | undefined): PickupArea | null => (id ? s.areaIndex[id] ?? null : null),
    /** the live bookings already carrying this voucher (cancelled ones left out, as legacy bookingV2VoucherDupHtml) */
    voucherDups: (s) => (v: string) => (s.voucherHits[vkey(v)] ?? []).filter((b) => !RELEASED.includes(String(b.status || ''))),
    /** §vue6d · the server's seat-lock answer for a seat trip (null before it answered / none) */
    lockOf: (s) => (routeId: string, date: string): TripLockDraws | null => s.lockDraws?.by[routeId + '|' + date] ?? null,
  },
  actions: {
    /** "+ New booking": a fresh draft (legacy bookingV2NewBooking), the pickers' lists, a reserved code, "Confirmed by" = the login */
    open() {
      this.draft = newDraft(); this.editing = null; this.forgetAvail();
      this.quote = null; this.lockDraws = null; this.quoteError = ''; this.saving = false; this.allergyTyped = '';
      void this.loadCatalogue();
      const d = this.draft;
      api.post<{ code?: string }>('/v1/bookings/reserve-code').then((r) => { if (r?.code && this.draft === d) d.code = r.code; },
        (e) => console.warn('[laVue] booking code not reserved, the server will number the booking · ' + ((e as Error)?.message || e)));
      api.get<{ name?: string; username?: string }>('/v1/me').then((u) => { if (this.draft === d && !d.confirmedBy) d.confirmedBy = String(u?.name || u?.username || ''); }, () => {});
    },
    /** §vue6c · Edit: the form filled from the server's booking (the answer the detail holds), never from a browser copy.
        A completed booking asks legacy's "Edit anyway?" first; an OK goes with the save as edit_anyway (laOpsEditAgreed). */
    openEdit(ob: EditBooking): boolean {
      const agreed: Record<string, boolean> = {};
      const st = String(ob.status || '');
      if (['cancelled', 'completed', 'rejected'].includes(st)) {
        if (!window.confirm('This booking is ' + st + '. Edit anyway?')) return false;
        agreed.edit_anyway = true;
      }
      const d = draftOf(ob);
      this.draft = d;
      this.editing = { id: ob.id, ext: ob.external_id || ob.id, version: ob.version ?? null, status: st, total: +(ob.total || 0) || 0,
        staffPurpose: (ob as { staff_purpose?: string | null }).staff_purpose || null, orig: clone(d), agreed, drift: null, measured: false };
      this.quote = null; this.quoteError = ''; this.saving = false; this.allergyTyped = '';
      this.forgetAvail();
      // the booking's own areas are known before the lists answer (their names and zones as the booking keeps them)
      for (const [id, name, zone] of [[ob.pickup_area_id, ob.pickup_area, ob.pickup_zone], [ob.dropoff_area_id, ob.dropoff_area, null]] as const) {
        if (id && !this.areaIndex[id]) this.areaIndex[id] = { id, name: name || id, zone: zone || ob.pickup_zone || '' };
      }
      // §vue6d · and the split pickups' areas (pickup and drop)
      for (const a of ob.alt_pickups ?? []) for (const [id, name, zone] of [[a.area_id, a.area, a.zone], [a.drop_area_id, a.drop_area, a.drop_zone]] as const) {
        if (id && !this.areaIndex[id]) this.areaIndex[id] = { id, name: name || id, zone: zone || '' };
      }
      this.lockDraws = null;
      void this.loadCatalogue();
      void this.loadRateType(d.rateTypeRef);
      void this.loadAreas('');
      if (d.pickupAreaId) void this.loadHotelNames(d.pickupAreaId);
      api.get<{ name?: string; username?: string }>('/v1/me').then((u) => { this.login = String(u?.name || u?.username || ''); }, () => {});
      // a trip saved with no pickup time takes the area's (legacy's commit fills it the same way); a saved time stays as it is
      this.refreshPickupTimes(true);
      this.askQuote();
      return true;
    },
    /** legacy bookingV2SubmitBooking before the commit, editing: the FOC type, then §rtKeep "Save with the new total?" (true = go on) */
    editPreCheck(): boolean {
      const d = this.draft, ed = this.editing; if (!d || !ed) return false;
      if (focTotal(d) > 0) {
        if (!d.focType) { window.alert('เลือกประเภท FOC ก่อนบันทึก'); return false; }
        if (focNeedNote(d.focType) && !d.focReason.trim()) { window.alert('ประเภท FOC นี้ต้องระบุเหตุผลในหมายเหตุ'); return false; }
      }
      const now = this.quote?.q?.total;
      if (ed.drift && typeof now === 'number') {
        const was = Math.round(ed.total), n = Math.round(now);
        if (was !== n && !window.confirm('Saved total: THB ' + was.toLocaleString() + '\nTotal at current rates: THB ' + n.toLocaleString()
          + '\n\nPrices in this rate type changed after the booking was saved.\nSave with the new total?')) return false;
      }
      return true;
    },
    /** Update (intent confirm) / Save Draft (intent quote) of an edit · legacy bookingV2CommitBooking's checks, then ops/40 saveNow:
        the changed fields (or the one item) with If-Match, then /confirm or /unconfirm when the button asks for another status */
    async saveEdit(intent: Intent): Promise<SaveResult> {
      const d = this.draft, ed = this.editing;
      if (!d || !ed || this.saving) return { ok: false, reason: 'busy' };
      if (!d.agentId) { window.alert('Please pick an agent first'); return { ok: false, reason: 'agent' }; }
      if (intent === 'quote' && ed.status && ed.status !== 'quote' && ed.status !== 'draft') {
        if (!window.confirm('booking นี้สถานะ "' + ed.status + '" อยู่\n\nกด Save Draft จะเปลี่ยนกลับเป็นใบเสนอราคา (quote)\n'
          + 'ใบจะหลุดจากใบงานรถ ใบงานเรือ และยอดของทริป\n\n'
          + 'ถ้าแค่ต้องการบันทึกการแก้ไข ให้กด Cancel แล้วใช้ปุ่มบันทึกด้านบนแทน\n\nยืนยันลดสถานะเป็น quote?')) return { ok: false, reason: 'declined' };
      }
      this.saving = true;
      const bk = { opsId: ed.id, opsVersion: ed.version ?? undefined };
      const path = '/v1/bookings/' + encodeURIComponent(ed.id);
      let wrote = false;
      try {
        this.flushAllergy(d);
        await this.freshAnswers();
        syncPassengers(d);
        await this.hotelNearAsk(d);
        const miss = missing(d);
        if (miss.length) { window.alert(missingAlert(miss)); return { ok: false, reason: 'missing' }; }
        const ctx = { areaOf: (id: string | null | undefined) => this.areaOf(id), intent, origCreatedBy: ed.orig.createdBy, origConfirmedBy: ed.orig.confirmedBy, login: this.login, quote: this.quoteFor(d),
          agentOf: (id: string | null) => (id ? this.agents.find((a) => a.id === id) ?? null : null) };
        let plan: EditPlan, full: Record<string, unknown>;
        try { plan = editPlanOf(ed.orig, d, ctx); full = editBody(d, { ...ctx, agent: this.agent }); }
        catch (e) { if (e instanceof PickupTextError) { window.alert(e.message); return { ok: false, reason: 'pickup' }; } throw e; }
        const empty = planEmpty(plan);
        if (!empty) {
          // the duplicate question (ops/91): the save's body as an amendment of this booking
          if (!(await this.dupAsk({ ...full, booking_id: ed.id }))) return { ok: false, reason: 'declined' };
        }
        if (d.pickupSelf && d.hotelName.trim() && !window.confirm('⚠ ติ๊ก "ลูกค้ามาเอง (self-arrive)" แต่กรอกโรงแรม "' + d.hotelName.trim() + '" ไว้\n\nขาไป: ลูกค้ามาเองที่ท่า ไม่มีรถไปรับ (ไม่ขึ้นในใบงานรถขาไป)\nขากลับ: รถยังส่งที่โรงแรมนี้\nถ้าต้องให้รถไปรับที่โรงแรม กด Cancel แล้วเอาติ๊กออก\n\nยืนยันเป็น self-arrive ต่อไปหรือไม่?')) return { ok: false, reason: 'declined' };
        if (!d.pickupAreaId && !d.hotelName.trim() && !window.confirm('ยังไม่ได้ระบุจุดรับ (pickup)\nบันทึกต่อโดยติดธง ⚠ ให้ตามเก็บภายหลังไหม?')) return { ok: false, reason: 'declined' };
        if (!this.lockAsk(d)) return { ok: false, reason: 'declined' };
        const disc = Math.round(moneyOf(this.quote?.q ?? null, [], 0).discount);
        if (intent === 'confirm' && focTotal(d) === 0 && disc > 0) window.alert('⚠ บุคกิ้งนี้มีส่วนลด ฿' + disc.toLocaleString() + '\n\nจะ "ยังไม่คอนเฟิร์ม" — ต้องให้ เซลล์ที่ดูแล (เซลล์ที่ดูแล) ยืนยันส่วนลดก่อน\nระบบจะบันทึกเป็น "รออนุมัติ (ส่วนลด)"');
        let j: Saved | null = null;
        const cmd0 = statusCommand(intent, ed.status);
        if (empty && !cmd0) {
          api.toast({ kind: 'neutral', title: 'Nothing changed · nothing sent', id: ed.ext, status: 'NO CHANGE', dur: 2500 });
          this.close();
          return { ok: true, answer: { id: ed.id, external_id: ed.ext, status: ed.status } };
        }
        if (!empty) {
          const preset = { ...ed.agreed };
          const p = plan;
          j = await withAnyway((flags) => api.queue(() => ('item' in p
            ? api.bookingWrite<Saved>(p.item.method, path + p.item.path, bk, { ...p.item.body, ...preset, ...flags })
            : api.bookingWrite<Saved>('PATCH', path, bk, { ...p.patch, ...preset, ...flags }))), undefined,
          (e) => ((e as LaOpsError)?.code === 'booking_closed' ? String((e as Error).message || '') : saveQuestion(e, anywayQuestion)),
          (e) => { const r = e as LaOpsError; return r?.status === 409 ? SAVE_FLAGS[r.code] || anywayFlagOf(e) : null; });
          if (j && j.code === 'held_for_review') {
            api.toast({ kind: 'pending', title: 'Edit held for review · nothing saved', id: ed.ext, status: 'HELD', sub: j.message || '', dur: 9000 });
            return { ok: false, reason: 'held' };
          }
          wrote = true;
          // saved: the form's state is now the server's base (a refused /confirm next leaves nothing to send again)
          ed.version = bk.opsVersion ?? ed.version; ed.status = String(j?.status || ed.status); ed.orig = clone(d);
        }
        const cmd = statusCommand(intent, ed.status);
        if (cmd) {
          const c = await api.queue(() => api.bookingWrite<Saved>('POST', path + '/' + cmd, bk, {}));
          if (c) { j = c; ed.status = String(c.status || ed.status); ed.version = bk.opsVersion ?? ed.version; }
          wrote = true;
        }
        const st = String(j?.status || ed.status || '');
        const up = st.toUpperCase();
        api.toast({ kind: up.indexOf('PENDING') >= 0 ? 'pending' : up.indexOf('REJECT') >= 0 ? 'error' : 'success', title: 'อัปเดต booking แล้ว', id: ed.ext, status: up, sub: '' });
        if (j && Array.isArray(j.price_warnings) && j.price_warnings.length) {
          api.toast({ kind: 'pending', title: 'Server adjusted the booking price', id: ed.ext, status: 'PRICE', sub: j.price_warnings.map((w) => w.message || w.code || '').filter(Boolean).join(' · '), dur: 9000 });
        }
        this.forgetAvail();
        api.wrote('booking');
        const answer = { ...(j || {}), id: ed.id, external_id: ed.ext, status: st } as Created;
        this.close();
        return { ok: true, answer };
      } catch (e) {
        const r = e as LaOpsError;
        if (wrote) api.wrote('booking');
        const inc = incompleteAlert(e);
        if (inc) window.alert(inc);
        else if (r?.code === 'stale_version') {
          api.fail('Booking not saved · someone else changed it meanwhile · it is reloaded, make your change again', e);
          if (window.confirm('Someone else saved this booking after you opened it.\n\nOK = reload the form with the server\'s copy (your changes here are lost)\nCancel = keep the form as it is')) void this.reloadEdit();
        } else if (!r?.declined) api.fail('Booking not saved · the form is back as you left it', e);
        return { ok: false, error: e };
      } finally {
        this.saving = false;
      }
    },
    /** after 409 stale_version: the form again from the server's copy */
    async reloadEdit() {
      const ed = this.editing; if (!ed) return;
      try {
        const ob = await api.get<EditBooking>('/v1/bookings/' + encodeURIComponent(ed.id));
        if (this.editing === ed && ob && ob.id) { const agreed = ed.agreed; this.openEditFresh(ob, agreed); }
      } catch (e) { api.fail('Booking not read again', e); }
    },
    openEditFresh(ob: EditBooking, agreed: Record<string, boolean>) {
      const st = ob.status; ob.status = '';   // "Edit anyway?" was answered when the form first opened
      this.openEdit(ob);
      if (this.editing) { this.editing.status = String(st || ''); this.editing.agreed = agreed; }
    },
    close() { this.draft = null; this.editing = null; this.quote = null; this.lockDraws = null; if (quoteTimer) clearTimeout(quoteTimer); quoteTimer = null; },
    async loadCatalogue() {
      if (this.catalogue) return;
      const [a, m, r, n, k] = await Promise.all([
        api.get<{ agents?: FormAgent[] }>('/v1/agents').catch(() => null),
        api.get<{ markets?: FormMarket[] }>('/v1/markets').catch(() => null),
        api.get<{ routes?: FormRoute[] }>('/v1/routes').catch(() => null),
        api.get<{ nationalities?: Nationality[] }>('/v1/nationalities').catch(() => null),
        api.get<Ranking>('/v1/agents/ranking').catch(() => null),
      ]);
      this.agents = a?.agents ?? []; this.markets = m?.markets ?? []; this.routes = r?.routes ?? [];
      this.nationalities = (n?.nationalities ?? []).filter((x) => x && x.code); this.ranking = k;
      this.catalogue = !!a;
    },
    async loadRateType(id: string | null) {
      if (!id || id in this.rateTypes) return;
      this.rateTypes[id] = null;
      try { this.rateTypes[id] = await api.get<RateType>('/v1/rate-types/' + encodeURIComponent(id)); }
      catch (e) { delete this.rateTypes[id]; console.warn('[laVue] rate type ' + id + ' not read · ' + ((e as Error)?.message || e)); }
    },
    /** legacy bookingV2PickAgentByText + bookingV2ApplyAgentRules + bookingV2ResetAgentScopedData (6a: the trips' routes and zones) */
    pickAgent(id: string | null) {
      const d = this.draft; if (!d) return;
      const a = id ? this.agents.find((x) => x.id === id) ?? null : null;
      const changed = d.agentId !== (a?.id ?? null);
      d.agentId = a?.id ?? null;
      d.rateTypeRef = a?.rate_type_id || null;
      // legacy bookingV2ResetAgentScopedData: another agent's routes, add-ons and split pickups are not this one's
      if (changed && d.agentId !== null) { for (const t of d.trips) { t.routeId = ''; t.zone = 'PK'; t.lockDrawSel = {}; } d.addOns = []; d.altPickups = []; }
      void this.loadRateType(d.rateTypeRef);
      this.askQuote();
    },
    addTrip() { this.draft?.trips.push(newTrip()); },
    removeTrip(i: number) { const d = this.draft; if (!d) return; d.trips.splice(i, 1); if (!d.trips.length) d.trips.push(newTrip()); this.askQuote(); },
    bumpPax(i: number, key: keyof FormDraft['trips'][number]['pax'], by: number) {
      const t = this.draft?.trips[i]; if (!t) return;
      t.pax[key] = Math.max(0, (t.pax[key] || 0) + by);
      this.askQuote();
    },
    /** the seats of a day, once (again after a save: forgetAvail) */
    async loadAvail(date: string) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || this.avail[date] || this.availBusy[date]) return;
      this.availBusy[date] = true;
      try {
        // §vue6c · editing: the booking's own seats are left out (legacy getAllotment(route, date, editingId))
        const q: Record<string, unknown> = { from: date, to: date };
        if (this.editing) q.exclude_booking_id = this.editing.id;
        const j = await api.get<{ days?: FormAvail[] }>('/v1/availability', q); this.avail[date] = j?.days ?? [];
      }
      catch (e) { console.warn('[laVue] availability ' + date + ' · ' + ((e as Error)?.message || e)); }
      finally { delete this.availBusy[date]; }
    },
    forgetAvail() { this.avail = {}; },
    /** ask POST /v1/quote for the draft as it is now, 300 ms after the last change; an older answer never replaces a newer one */
    askQuote() {
      if (quoteTimer) clearTimeout(quoteTimer);
      quoteTimer = setTimeout(() => { quoteTimer = null; void this.runQuote(); void this.runLockDraws(); }, QUOTE_MS);
    },
    async runQuote() {
      const d = this.draft; if (!d) return;
      const ed = this.editing;
      const req = quoteBody(d, ed ? { bookingId: ed.id, staffPurpose: ed.staffPurpose } : undefined);
      if (!req) { this.quote = null; this.quoteError = ''; return; }
      const key = JSON.stringify(req.body);
      if (this.quote?.key === key) return;
      const mine = ++quoteSeq;
      try {
        const q = await api.post<Quote>('/v1/quote', req.body);
        if (mine !== quoteSeq || this.draft !== d) return;
        this.quote = { key, q, map: req.map }; this.quoteError = '';
        if (pruneLt) { pruneLt = false; this.pruneLongtail(q); }
        // §vue6d · the zone each trip was priced in is the server's (ops/94 applyQuotedZones: a private van's seat is NoTransfer)
        req.map.forEach((di, ri) => { const t = d.trips[di], z = q.trips?.[ri]?.zone; if (t && z && t.zone !== z) t.zone = z; });
        // §rtKeep · the first answer for the form as opened: the saved total against today's prices at the kept rate (legacy _rtKeep.drift)
        if (ed && this.editing === ed && !ed.measured && typeof q.total === 'number') {
          ed.measured = true;
          if (Math.round(q.total) !== Math.round(ed.total)) ed.drift = { was: ed.total, now: q.total };
        }
      } catch (e) {
        if (mine !== quoteSeq) return;
        this.quote = null; this.quoteError = (e as Error)?.message || String(e);
        console.warn('[laVue] quote refused · ' + this.quoteError);
      }
    },
    /** §vue6d · before a save: the quote and the lock answer for the draft exactly as it is (the add-on lines and the lock questions read them) */
    async freshAnswers() {
      if (quoteTimer) { clearTimeout(quoteTimer); quoteTimer = null; }
      await Promise.all([this.runQuote(), this.runLockDraws()]);
    },
    /** the quote answered for this draft as it is now (null when the last answer was for another request) */
    quoteFor(d: FormDraft): Quote | null {
      const ed = this.editing;
      const req = quoteBody(d, ed ? { bookingId: ed.id, staffPurpose: ed.staffPurpose } : undefined);
      return req && this.quote && this.quote.key === JSON.stringify(req.body) ? this.quote.q : null;
    },
    /** legacy bookingV2CommitBooking's seat-lock questions: the seats about to be drawn; a trip with free lock seats and none drawn
        (the server's warning.save_line) — true = go on */
    lockAsk(d: FormDraft): boolean {
      const drew = (t: FormDraft['trips'][number]) => Object.values(t.lockDrawSel || {}).reduce((a, b) => a + (Number(b) || 0), 0);
      const total = d.trips.reduce((s, t) => s + Math.min(drew(t), paxAll(t.pax)), 0);
      if (total > 0 && !window.confirm('Draw ' + total + ' locked seat(s) for this booking?\n\nThey will be taken from the held locks (own agent first, then office/global).')) return false;
      const missed: string[] = [];
      for (const t of d.trips) {
        if (paxAll(t.pax) <= 0 || drew(t) > 0 || !t.routeId) continue;
        const w = this.lockOf(t.routeId, t.date)?.warning;
        if (w) missed.push(w.save_line || '• ' + (this.route(t.routeId)?.name || t.routeId) + ' · ' + t.date + ' — มี lock ว่าง ' + w.free + ' ที่');
      }
      return !missed.length || window.confirm('⚠ เอเจนต์นี้มี seat lock ที่ยังไม่ได้ใช้:\n\n' + missed.join('\n') + '\n\nจะจองจาก pool ทั่วไปโดยไม่ใช้ lock ใช่ไหม?\n(กด Cancel เพื่อกลับไปกด "ใช้ lock ก่อน")');
    },
    /* ── §vue6d · seat-lock draws (ops/71 Q43) ── */
    /** POST /v1/quote/lock-draws for the draft as it is now (with the quote's debounce); an older answer never replaces a newer one */
    async runLockDraws() {
      const d = this.draft; if (!d) return;
      const req = lockDrawsReq(d, this.editing?.id);
      if (!req) { this.lockDraws = null; return; }
      if (this.lockDraws?.key === req.key) return;
      const mine = ++lockSeq;
      try {
        const r = await api.post<LockDrawsAnswer>('/v1/quote/lock-draws', req.body);
        if (mine !== lockSeq || this.draft !== d) return;
        const by: Record<string, TripLockDraws> = {};
        for (const t of r?.trips ?? []) if (t && t.lock_draws) by[t.route_id + '|' + t.service_date] = t.lock_draws;
        this.lockDraws = { key: req.key, by };
      } catch (e) {
        if (mine !== lockSeq) return;
        this.lockDraws = null;
        console.warn('[laVue] lock draws not answered · ' + errMsg(e));
      }
    },
    /** legacy bookingV2SetTripLockDraw: one source's draw, within what it may give (the server's remaining) and the trip's heads */
    setTripLockDraw(i: number, lockId: string, qty: number) {
      const t = this.draft?.trips[i]; if (!t) return;
      const src = this.lockOf(t.routeId, t.date)?.sources.find((x) => x.lock_id === lockId);
      setLockDraw(t, lockId, qty, src ? src.remaining : 0);
    },
    /** "⚡ ใช้ lock ก่อน": the trip's draw is the server's proposal (ops/71 bookingV2AutoDrawLocks) */
    autoDrawLocks(i: number) {
      const t = this.draft?.trips[i]; if (!t) return;
      const ans = this.lockOf(t.routeId, t.date); if (!ans) return;
      const sel: Record<string, number> = {};
      for (const p of ans.proposed || []) if (p && p.qty > 0) sel[p.lock_id] = (sel[p.lock_id] || 0) + p.qty;
      t.lockDrawSel = sel;
    },
    /* ── §vue6d · add-ons (legacy bookingV2ToggleAddOn / SetAddOnQty / SetAddOnJoin / SetAddOnNote) ── */
    toggleAddOn(type: string) {
      const d = this.draft; if (!d) return;
      const idx = d.addOns.findIndex((a) => a.type === type);
      if (idx >= 0) d.addOns.splice(idx, 1);
      else {
        const ent: FormDraft['addOns'][number] = { type, qty: 1 };
        // §ltJoinQty · the join starts with every head the trips have on longtail routes
        if (type === 'longtail-join') { const m = ltJoinMax(d, this.quote?.q ?? null); ent.jAd = m.A; ent.jChd = m.C; }
        d.addOns.push(ent);
        /* a private van replaces the shared transfer: the seat's zone is the server's (Q44: the trip goes without one, the quote answers
           NoTransfer and runQuote shows it, as ops/94 w6 does), and a self-arrive pier area is dropped (the van collects at a hotel) */
        if (type.indexOf('transfer-') === 0) {
          const ca = this.areaOf(d.pickupAreaId);
          if (ca && (ca.zone === 'NoTransfer' || ca.zone === 'NT')) { d.pickupAreaId = null; d.pickupZoneFilter = ''; }
        }
      }
      this.askQuote();
    },
    setAddOnQty(type: string, n: number) {
      const a = this.draft?.addOns.find((x) => x.type === type); if (!a) return;
      a.qty = Math.max(1, Math.floor(Number(n) || 1)); this.askQuote();
    },
    setAddOnJoin(which: 'ad' | 'chd', n: number) {
      const d = this.draft; const a = d?.addOns.find((x) => x.type === 'longtail-join'); if (!d || !a) return;
      const mx = ltJoinMax(d, this.quote?.q ?? null), cap = which === 'ad' ? mx.A : mx.C;
      const v = Math.max(0, Math.min(cap, Math.round(+n || 0)));
      if (which === 'ad') a.jAd = v; else a.jChd = v;
      this.askQuote();
    },
    setAddOnNote(type: string, v: string) { const a = this.draft?.addOns.find((x) => x.type === type); if (a) a.note = v; },
    /** legacy bookingV2PruneLtAddOns, on the answer after a route change: no route has longtail any more → the longtail lines go;
        a join's heads stay within the longtail routes' heads */
    pruneLongtail(q: Quote) {
      const d = this.draft; if (!d || !q) return;
      const ok = ltRoutesApply(q);
      const before = d.addOns.length;
      d.addOns = d.addOns.filter((a) => !ltKind(a.type) || ok);
      const m = ltJoinMax(d, q);
      for (const a of d.addOns) if (a.type === 'longtail-join') { if (a.jAd != null) a.jAd = Math.min(+a.jAd || 0, m.A); if (a.jChd != null) a.jChd = Math.min(+a.jChd || 0, m.C); }
      if (d.addOns.length !== before) { console.log('[laVue] dropped ' + (before - d.addOns.length) + ' longtail add-on(s): no trip route supports longtail'); this.askQuote(); }
    },
    /* ── §vue6d · split pickups (legacy bookingV2AddAltPickup … bookingV2ToggleAltDropSame) ── */
    addAltPickup() { this.draft?.altPickups.push(newAltPickup()); },
    removeAltPickup(i: number) { this.draft?.altPickups.splice(i, 1); },
    setAltPickupArea(i: number, id: string) {
      const a = this.draft?.altPickups[i]; if (!a) return;
      a.areaId = id || ''; const ar = this.areaOf(id); a.zone = ar ? ar.zone : '';
    },
    setAltDropArea(i: number, id: string) {
      const a = this.draft?.altPickups[i]; if (!a) return;
      a.dropAreaId = id || ''; const ar = this.areaOf(id); a.dropZone = ar ? ar.zone : '';
    },
    toggleAltDropSame(i: number) {
      const a = this.draft?.altPickups[i]; if (!a) return;
      a.dropSame = a.dropSame === false;
      if (a.dropSame) { a.dropAreaId = ''; a.dropZone = ''; a.dropPlace = ''; }
    },
    /** legacy bookingV2SetAltPickupPax: one kind's heads; qty is their sum */
    setAltPax(i: number, k: (typeof ALT_K)[number], v: number) {
      const a = this.draft?.altPickups[i]; if (!a) return;
      const p = altPax(a); Object.assign(a, p);
      a[k] = Math.max(0, parseInt(String(v)) || 0);
      a.qty = altSum(altPax(a));
    },
    /** legacy bookingV2AltWhoPicked (§altWhoType): a guest's name picked on a one-head row sets the row's kind to that guest's */
    altWhoPicked(i: number, v: string) {
      const d = this.draft; const a = d?.altPickups[i]; if (!d || !a) return;
      a.who = v;
      const n = String(v || '').trim().toLowerCase(); if (!n) return;
      let ty = '';
      if (String(d.leadPax || '').trim().toLowerCase() === n) ty = String(d.leadType || 'AD');
      else { const p = d.passengers.find((x) => x && String(x.name || '').trim().toLowerCase() === n); if (p) ty = String(p.type || (p.foc ? 'FOC' : 'AD')); }
      const k = ty.toLowerCase() as (typeof ALT_K)[number];
      if (!ALT_K.includes(k) || altSum(altPax(a)) > 1) return;
      for (const x of ALT_K) a[x] = x === k ? 1 : 0;
      a.qty = 1;
    },
    /* ── §vue6b · trips: the route, date and zone also move the pickup (legacy bookingV2SetTripField) ── */
    setTripRoute(i: number, id: string) {
      const t = this.draft?.trips[i]; if (!t) return;
      t.routeId = id;
      pruneLt = true;
      t.lockDrawSel = {};
      if (!t.pickupTimeEdited) t.pickupTime = '';
      this.refreshPickupTimes(); this.askQuote();
    },
    setTripDate(i: number, v: string) {
      const t = this.draft?.trips[i]; if (!t) return;
      t.date = v;
      t.lockDrawSel = {};
      if (!t.pickupTimeEdited) t.pickupTime = '';
      this.refreshPickupTimes(); this.askQuote();
    },
    /** the zone pill: the area list follows it, an area of another zone is dropped, No-Transfer takes the server's pier area for the route */
    setTripZone(i: number, z: string) {
      const d = this.draft, t = d?.trips[i]; if (!d || !t) return;
      t.zone = z;
      d.pickupZoneFilter = z;
      const cur = this.areaOf(d.pickupAreaId);
      if (cur && cur.zone !== z) this.setPickupArea(null, false);
      if (z === 'NoTransfer') void this.noTransferArea(t.routeId);
      this.askQuote();
    },
    async noTransferArea(routeId: string) {
      const d = this.draft; if (!d) return;
      try {
        const r = await api.get<{ area?: PickupArea | null }>('/v1/pickup-areas/no-transfer', routeId ? { route_id: routeId } : undefined);
        const a = r?.area;
        if (!a?.id || this.draft !== d || d.pickupZoneFilter !== 'NoTransfer' || d.pickupAreaId === a.id) return;
        this.areaIndex[a.id] = a;
        this.setPickupArea(a.id, false);
      } catch (e) { console.warn('[laVue] no-transfer area not read · ' + errMsg(e)); }
    },
    /* ── §vue6b · pickup ── */
    /** the areas of a zone ('' = all zones), most used first, once */
    async loadAreas(zone: string) {
      if (zone in this.areaLists) return;
      this.areaLists[zone] = [];
      try {
        const j = await api.get<{ areas?: PickupArea[] }>('/v1/pickup-areas', { active: 'true', rank: 'usage', ...(zone ? { zone } : {}) });
        const list = (j?.areas ?? []).filter((a) => a && a.id);
        this.areaLists[zone] = list;
        for (const a of list) this.areaIndex[a.id] = a;
      } catch (e) { delete this.areaLists[zone]; console.warn('[laVue] pickup areas not read · ' + errMsg(e)); }
    },
    /** legacy bookingV2SetPickupArea: the area, its zone on every trip (the server prices that zone), each trip's time from it */
    setPickupArea(id: string | null, zones = true) {
      const d = this.draft; if (!d) return;
      d.pickupAreaId = id || null;
      const a = this.areaOf(id);
      if (a && zones) { for (const t of d.trips) t.zone = a.zone; d.pickupZoneFilter = a.zone; }
      for (const t of d.trips) if (!t.pickupTimeEdited) t.pickupTime = '';
      if (a?.id) void this.loadHotelNames(a.id);
      this.refreshPickupTimes(); this.askQuote();
    },
    setDropoffArea(id: string | null) { const d = this.draft; if (d) d.dropoffAreaId = id || null; },
    toggleDropoffSame() { const d = this.draft; if (!d) return; d.dropoffSame = !d.dropoffSame; if (d.dropoffSame) d.dropoffAreaId = null; },
    /** each trip not typed over takes the server's time for the area on its day (GET /v1/pickup-time; 404 = no time that day) */
    refreshPickupTimes(onlyEmpty = false) {
      const d = this.draft; if (!d) return;
      const area = d.pickupAreaId; if (!area) return;
      for (const t of d.trips) {
        if (!t.routeId || !t.date || t.pickupTimeEdited || (onlyEmpty && t.pickupTime)) continue;
        const k = t.routeId + '|' + area + '|' + t.date;
        if (k in this.pickupTimes) { t.pickupTime = this.pickupTimes[k] || ''; continue; }
        const { routeId, date } = t;
        api.get<{ pickup_time?: string; pickup_time_end?: string; pickup_at_pier?: boolean }>('/v1/pickup-time', { route_id: routeId, area_id: area, date })
          .then((r) => pickupCellText(r), (e) => ((e as LaOpsError)?.status === 404 ? '' : null))
          .then((text) => {
            if (text === null) return;
            this.pickupTimes[k] = text;
            if (this.draft !== d || d.pickupAreaId !== area) return;
            for (const x of d.trips) if (!x.pickupTimeEdited && x.routeId === routeId && x.date === date && !(onlyEmpty && x.pickupTime)) x.pickupTime = text;
          });
      }
    },
    /** typed over: kept as typed (EDITED), sent as the server's fields + the text (ops/40 pickupSplit, pickup_text) */
    setTripPickupTime(i: number, v: string) { const t = this.draft?.trips[i]; if (!t) return; t.pickupTime = v; t.pickupTimeEdited = true; },
    resetTripPickupTime(i: number) { const t = this.draft?.trips[i]; if (!t) return; t.pickupTimeEdited = false; t.pickupTime = ''; this.refreshPickupTimes(); },
    async loadHotelNames(areaId: string) {
      if (!areaId || areaId in this.hotelNames) return;
      this.hotelNames[areaId] = [];
      try {
        const j = await api.get<{ names?: { name?: string }[] }>('/v1/hotel-names', { area_id: areaId });
        this.hotelNames[areaId] = (j?.names ?? []).map((n) => n && n.name).filter((n): n is string => !!n).sort((x, y) => x.localeCompare(y));
      } catch (e) { delete this.hotelNames[areaId]; console.warn('[laVue] hotel names not read · ' + errMsg(e)); }
    },
    /** legacy §hotelDedupe at save: a typed hotel close to a known one asks once (GET /v1/hotel-names?near= near_match) */
    async hotelNearAsk(d: FormDraft) {
      const typed = String(d.hotelName || '').replace(/\s+/g, ' ').trim();
      if (!typed || d.hotelConfirmedNew === d.hotelName) return;
      const q: Record<string, unknown> = { near: typed };
      const z = d.pickupZoneFilter;
      if (d.pickupAreaId) q.area_id = d.pickupAreaId; else if (z && z !== 'NoTransfer' && z !== 'NT') q.zone = z;
      let near: { name: string; score: number } | null = null;
      try { near = (await api.get<{ near_match?: { name: string; score: number } | null }>('/v1/hotel-names', q))?.near_match ?? null; }
      catch (e) { console.warn('[laVue] hotel near-name not read · ' + errMsg(e)); return; }
      if (!near) return;
      const pc = Math.round(near.score * 100);
      if (window.confirm('ชื่อโรงแรมที่พิมพ์คล้ายกับที่มีอยู่แล้ว (' + pc + '%)\n\nพิมพ์: ' + d.hotelName + '\nมีอยู่: ' + near.name + '\n\nกด OK = ใช้ชื่อเดิม "' + near.name + '"\nกด Cancel = เก็บชื่อที่พิมพ์ไว้เป็นโรงแรมใหม่')) d.hotelName = near.name;
      d.hotelConfirmedNew = d.hotelName;
    },
    /* ── §vue6b · guests ── */
    sync() { if (this.draft) syncPassengers(this.draft); },
    togglePassengerFoc(i: number) {
      const d = this.draft; const p = d?.passengers[i]; if (!d || !p) return;
      const tot = d.trips.reduce((s, t) => s + (+t.pax.foc_fr || 0) + (+t.pax.foc_th || 0), 0);
      if (tot <= 0) { window.alert('No FOC seats in this booking · add FOC count in the Trips section first'); return; }
      if (p.foc) p.foc = false;
      else { if (d.passengers.filter((x) => x.foc).length >= tot) { const first = d.passengers.find((x) => x.foc); if (first) first.foc = false; } p.foc = true; }
      syncPassengers(d); this.askQuote();
    },
    toggleLeadFoc() {
      const d = this.draft; if (!d) return;
      const tot = d.trips.reduce((s, t) => s + (+t.pax.foc_fr || 0) + (+t.pax.foc_th || 0), 0);
      if (tot <= 0) { window.alert('No FOC seats in this booking · add FOC count in the Trips section first'); return; }
      d.leadFoc = !d.leadFoc; syncPassengers(d); this.askQuote();
    },
    /** "+ add" a nationality: the server cleans the name, folds a known one into it, answers the row (ops/28 postNat) */
    async addNationality(name: string): Promise<Nationality | null> {
      try {
        const row = await api.queue(() => api.post<Nationality>('/v1/nationalities', { name }));
        if (row?.code && !this.nationalities.some((n) => n.code === row.code)) this.nationalities.push({ code: row.code, name: row.name, custom: row.custom });
        return row?.code ? row : null;
      } catch (e) {
        if ((e as LaOpsError)?.status === 400) window.alert('Nationality name too short - type at least 2 letters');
        else api.fail('Could not add nationality', e);
        return null;
      }
    },
    /** the voucher typed: the live bookings that carry it, from the server (ops/40 fetchHits) */
    async voucherCheck(v: string) {
      const k = vkey(v); if (!k || k in this.voucherHits) return;
      try {
        const j = await api.get<{ bookings?: VoucherHit[] }>('/v1/bookings', { voucher_ref: String(v).trim(), limit: 100 });
        this.voucherHits[k] = (j?.bookings ?? []).filter((b) => vkey(String(b.voucher_ref || b.code || '')) === k);
      } catch (e) { console.warn('[laVue] voucher check failed · ' + errMsg(e)); }
    },
    /** Documents: the file to the server (POST /v1/attachments, legacy's JSON body), then named by the draft. Images go as legacy
        sends them: at most 2400 px, JPEG. Over 6 MB is refused before sending, as legacy. */
    async attach(file: File, kind: Attachment['kind']) {
      const d = this.draft; if (!d || !file) return;
      let blob: Blob = file, mime = file.type || 'application/octet-stream', name = file.name || 'file';
      if (/^image\//.test(file.type || '')) {
        const b = await downscale(file, 2400);
        if (b) { blob = b; mime = 'image/jpeg'; name = (file.name || 'image').replace(/\.[^.]+$/, '') + '.jpg'; }
        else { mime = file.type; name = file.name || 'image'; }
      }
      if (blob.size > 6 * 1024 * 1024) { window.alert('ไฟล์ใหญ่เกิน 6MB · กรุณาย่อ/บีบอัดก่อน'); return; }
      this.uploading++;
      try {
        const j = await api.post<{ id: string; name?: string; filename?: string; mime?: string; size?: number }>('/v1/attachments', { filename: name, mime, data_b64: await readB64(blob) });
        if (this.draft === d && j?.id) d.attachments.push({ id: j.id, name: j.name || j.filename || name, mime: j.mime || mime, size: j.size || 0, kind });
      } catch (e) { window.alert('อัปโหลดไม่สำเร็จ: ' + errMsg(e)); }
      finally { this.uploading--; }
    },
    /** taken off the draft (the server's file is left: a file on no booking is not shown anywhere) */
    detach(id: string) { const d = this.draft; if (d) d.attachments = d.attachments.filter((a) => a.id !== id); },
    /** legacy §bkAlFlush: an allergy typed and not added goes with the save (short = a chip, a sentence = the kitchen note) */
    flushAllergy(d: FormDraft) {
      const was = this.allergyTyped.trim(); if (!was) return;
      const sm = d.specialMeals;
      if (was.length > 28 || was.includes('·') || /[.\n]/.test(was)) sm.allergies = [String(sm.allergies || '').trim(), was].filter(Boolean).join(' · ');
      else { const ex = sm.allergyList.find((a) => (a.name || '').toLowerCase() === was.toLowerCase()); if (ex) ex.qty = Math.floor(+ex.qty || 0) + 1; else sm.allergyList.push({ name: was, qty: 1 }); }
      this.allergyTyped = '';
    },
    /** the duplicate question before the save (ops/91): the server's possible_duplicate list in legacy's confirm; true = go on */
    async dupAsk(body: Record<string, unknown>): Promise<boolean> {
      let dup: DupWarning | undefined;
      try {
        const r = await api.post<{ warnings?: DupWarning[] }>('/v1/bookings/check', { ...body, programme_anyway: true, edit_anyway: true, free_anyway: true, displace_anyway: true });
        dup = (r?.warnings ?? []).find((w) => w && w.code === 'possible_duplicate');
      } catch (e) { console.warn('[laVue] duplicate check not answered · ' + errMsg(e)); return true; }
      const list = dup?.duplicates ?? [];
      if (!list.length) return true;
      const lines = list.slice(0, 6).map((x) => {
        const rn = x.route_id ? this.route(x.route_id)?.name || '' : '';
        return '• ' + (x.voucher_ref || x.code || x.booking_id) + ' · ' + (x.lead_pax || '-') + ' · ' + (x.service_date || '') + (rn ? ' · ' + rn : '') + '\n   (' + (x.reasons || []).join(' · ') + ')';
      }).join('\n');
      return window.confirm('⚠ พบ booking ที่อาจซ้ำ ' + list.length + ' รายการ:\n\n' + lines + (list.length > 6 ? '\n…' : '') + '\n\nบันทึกเป็น booking ใหม่ต่อไปหรือไม่?');
    },
    /** Confirm (intent confirm) or Save Draft (intent quote): plain checks, then POST /v1/bookings through the write queue */
    async save(intent: Intent): Promise<SaveResult> {
      if (this.editing) return this.saveEdit(intent);
      const d = this.draft;
      if (!d || this.saving) return { ok: false, reason: 'busy' };
      if (intent === 'quote' && !d.agentId) { window.alert('Please pick an agent first'); return { ok: false, reason: 'agent' }; }
      /* §vue6b · Submit with FOC heads needs the FOC type (and a note for comp / other), as legacy bookingV2SubmitBooking */
      if (intent === 'confirm' && focTotal(d) > 0) {
        if (!d.focType) { window.alert('เลือกประเภท FOC ก่อนบันทึก'); return { ok: false, reason: 'foc' }; }
        if (focNeedNote(d.focType) && !d.focReason.trim()) { window.alert('ประเภท FOC นี้ต้องระบุเหตุผลในหมายเหตุ'); return { ok: false, reason: 'foc' }; }
      }
      this.saving = true;
      try {
        this.flushAllergy(d);
        await this.freshAnswers();
        syncPassengers(d);
        await this.hotelNearAsk(d);
        const miss = missing(d);
        if (miss.length) { window.alert(missingAlert(miss)); return { ok: false, reason: 'missing' }; }
        let body: Record<string, unknown>;
        try { body = createBody(d, this.agent, intent, (id) => this.areaOf(id), this.quoteFor(d)); }
        catch (e) { if (e instanceof PickupTextError) { window.alert(e.message); return { ok: false, reason: 'pickup' }; } throw e; }
        if (!(await this.dupAsk(body))) return { ok: false, reason: 'declined' };
        // legacy's soft questions (bookingV2CommitBooking): a self-arrive with a hotel, a booking with no pickup yet
        if (d.pickupSelf && d.hotelName.trim() && !window.confirm('⚠ ติ๊ก "ลูกค้ามาเอง (self-arrive)" แต่กรอกโรงแรม "' + d.hotelName.trim() + '" ไว้\n\nขาไป: ลูกค้ามาเองที่ท่า ไม่มีรถไปรับ (ไม่ขึ้นในใบงานรถขาไป)\nขากลับ: รถยังส่งที่โรงแรมนี้\nถ้าต้องให้รถไปรับที่โรงแรม กด Cancel แล้วเอาติ๊กออก\n\nยืนยันเป็น self-arrive ต่อไปหรือไม่?')) return { ok: false, reason: 'declined' };
        if (!d.pickupAreaId && !d.hotelName.trim() && !window.confirm('ยังไม่ได้ระบุจุดรับ (pickup)\nบันทึกต่อโดยติดธง ⚠ ให้ตามเก็บภายหลังไหม?')) return { ok: false, reason: 'declined' };
        if (!this.lockAsk(d)) return { ok: false, reason: 'declined' };
        // legacy's notice: a confirmed booking with a discount waits for the salesperson (the server decides the status)
        const disc = Math.round(moneyOf(this.quote?.q ?? null, [], 0).discount);
        if (intent === 'confirm' && disc > 0) window.alert('⚠ บุคกิ้งนี้มีส่วนลด ฿' + disc.toLocaleString() + '\n\nจะ "ยังไม่คอนเฟิร์ม" — ต้องให้ เซลล์ที่ดูแล (เซลล์ที่ดูแล) ยืนยันส่วนลดก่อน\nระบบจะบันทึกเป็น "รออนุมัติ (ส่วนลด)"');
        // as legacy saveNow: bookingWrite with no booking yet (no If-Match; it notes the new version), one write at a time
        const j = await withAnyway((flags) => api.queue(() => api.bookingWrite<Created>('POST', '/v1/bookings', null, { ...body, ...flags })), undefined,
          (e) => saveQuestion(e, anywayQuestion));
        if (j && (j as { code?: string }).code === 'held_for_review') {
          api.toast({ kind: 'pending', title: 'Booking held for review · nothing saved', id: d.code || '', status: 'HELD', sub: (j as { message?: string }).message || '', dur: 9000 });
          return { ok: false, reason: 'held' };
        }
        const id = j.external_id || j.code || j.id;
        api.toast(savedToast(j, id));
        if (Array.isArray(j.price_warnings) && j.price_warnings.length) {
          api.toast({ kind: 'pending', title: 'Server adjusted the booking price', id, status: 'PRICE',
            sub: j.price_warnings.map((w) => w.message || w.code || '').filter(Boolean).join(' · '), dur: 9000 });
        }
        this.forgetAvail();
        api.wrote('booking');
        this.close();
        return { ok: true, answer: j };
      } catch (e) {
        const inc = incompleteAlert(e);
        if (inc) window.alert(inc);
        else if (!(e as { declined?: boolean })?.declined) api.fail('Booking not saved · the form is back as you left it', e);
        return { ok: false, error: e };
      } finally {
        this.saving = false;
      }
    },
  },
});
