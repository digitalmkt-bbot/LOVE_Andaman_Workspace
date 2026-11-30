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
   Server first: the form stays as typed until the server answers yes. */
import { defineStore } from 'pinia';
import { api } from '../../core/api';
import { anywayQuestion, withAnyway } from '../detail/actions';
import { createBody, focNeedNote, focTotal, incompleteAlert, missing, missingAlert, moneyOf, newDraft, newTrip, pickupCellText, PickupTextError, quoteBody, saveQuestion, savedToast, syncPassengers, type Intent } from '../form/body';
import type { Attachment, Created, FormAgent, FormAvail, FormDraft, FormMarket, FormRoute, Nationality, PickupArea, Quote, Ranking, RateType } from '../form/types';

const QUOTE_MS = 300;
let quoteTimer: ReturnType<typeof setTimeout> | null = null;
let quoteSeq = 0;

export type SaveResult = { ok: true; answer: Created } | { ok: false; error?: unknown; reason?: string };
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
  },
  actions: {
    /** "+ New booking": a fresh draft (legacy bookingV2NewBooking), the pickers' lists, a reserved code, "Confirmed by" = the login */
    open() {
      this.draft = newDraft();
      this.quote = null; this.quoteError = ''; this.saving = false; this.allergyTyped = '';
      void this.loadCatalogue();
      const d = this.draft;
      api.post<{ code?: string }>('/v1/bookings/reserve-code').then((r) => { if (r?.code && this.draft === d) d.code = r.code; },
        (e) => console.warn('[laVue] booking code not reserved, the server will number the booking · ' + ((e as Error)?.message || e)));
      api.get<{ name?: string; username?: string }>('/v1/me').then((u) => { if (this.draft === d && !d.confirmedBy) d.confirmedBy = String(u?.name || u?.username || ''); }, () => {});
    },
    close() { this.draft = null; this.quote = null; if (quoteTimer) clearTimeout(quoteTimer); quoteTimer = null; },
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
      if (changed && d.agentId !== null) for (const t of d.trips) { t.routeId = ''; t.zone = 'PK'; }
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
      try { const j = await api.get<{ days?: FormAvail[] }>('/v1/availability', { from: date, to: date }); this.avail[date] = j?.days ?? []; }
      catch (e) { console.warn('[laVue] availability ' + date + ' · ' + ((e as Error)?.message || e)); }
      finally { delete this.availBusy[date]; }
    },
    forgetAvail() { this.avail = {}; },
    /** ask POST /v1/quote for the draft as it is now, 300 ms after the last change; an older answer never replaces a newer one */
    askQuote() {
      if (quoteTimer) clearTimeout(quoteTimer);
      quoteTimer = setTimeout(() => { quoteTimer = null; void this.runQuote(); }, QUOTE_MS);
    },
    async runQuote() {
      const d = this.draft; if (!d) return;
      const req = quoteBody(d);
      if (!req) { this.quote = null; this.quoteError = ''; return; }
      const key = JSON.stringify(req.body);
      if (this.quote?.key === key) return;
      const mine = ++quoteSeq;
      try {
        const q = await api.post<Quote>('/v1/quote', req.body);
        if (mine !== quoteSeq || this.draft !== d) return;
        this.quote = { key, q, map: req.map }; this.quoteError = '';
      } catch (e) {
        if (mine !== quoteSeq) return;
        this.quote = null; this.quoteError = (e as Error)?.message || String(e);
        console.warn('[laVue] quote refused · ' + this.quoteError);
      }
    },
    /* ── §vue6b · trips: the route, date and zone also move the pickup (legacy bookingV2SetTripField) ── */
    setTripRoute(i: number, id: string) {
      const t = this.draft?.trips[i]; if (!t) return;
      t.routeId = id;
      if (!t.pickupTimeEdited) t.pickupTime = '';
      this.refreshPickupTimes(); this.askQuote();
    },
    setTripDate(i: number, v: string) {
      const t = this.draft?.trips[i]; if (!t) return;
      t.date = v;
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
    refreshPickupTimes() {
      const d = this.draft; if (!d) return;
      const area = d.pickupAreaId; if (!area) return;
      for (const t of d.trips) {
        if (!t.routeId || !t.date || t.pickupTimeEdited) continue;
        const k = t.routeId + '|' + area + '|' + t.date;
        if (k in this.pickupTimes) { t.pickupTime = this.pickupTimes[k] || ''; continue; }
        const { routeId, date } = t;
        api.get<{ pickup_time?: string; pickup_time_end?: string; pickup_at_pier?: boolean }>('/v1/pickup-time', { route_id: routeId, area_id: area, date })
          .then((r) => pickupCellText(r), (e) => ((e as LaOpsError)?.status === 404 ? '' : null))
          .then((text) => {
            if (text === null) return;
            this.pickupTimes[k] = text;
            if (this.draft !== d || d.pickupAreaId !== area) return;
            for (const x of d.trips) if (!x.pickupTimeEdited && x.routeId === routeId && x.date === date) x.pickupTime = text;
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
        syncPassengers(d);
        await this.hotelNearAsk(d);
        const miss = missing(d);
        if (miss.length) { window.alert(missingAlert(miss)); return { ok: false, reason: 'missing' }; }
        let body: Record<string, unknown>;
        try { body = createBody(d, this.agent, intent, (id) => this.areaOf(id)); }
        catch (e) { if (e instanceof PickupTextError) { window.alert(e.message); return { ok: false, reason: 'pickup' }; } throw e; }
        if (!(await this.dupAsk(body))) return { ok: false, reason: 'declined' };
        // legacy's soft questions (bookingV2CommitBooking): a self-arrive with a hotel, a booking with no pickup yet
        if (d.pickupSelf && d.hotelName.trim() && !window.confirm('⚠ ติ๊ก "ลูกค้ามาเอง (self-arrive)" แต่กรอกโรงแรม "' + d.hotelName.trim() + '" ไว้\n\nขาไป: ลูกค้ามาเองที่ท่า ไม่มีรถไปรับ (ไม่ขึ้นในใบงานรถขาไป)\nขากลับ: รถยังส่งที่โรงแรมนี้\nถ้าต้องให้รถไปรับที่โรงแรม กด Cancel แล้วเอาติ๊กออก\n\nยืนยันเป็น self-arrive ต่อไปหรือไม่?')) return { ok: false, reason: 'declined' };
        if (!d.pickupAreaId && !d.hotelName.trim() && !window.confirm('ยังไม่ได้ระบุจุดรับ (pickup)\nบันทึกต่อโดยติดธง ⚠ ให้ตามเก็บภายหลังไหม?')) return { ok: false, reason: 'declined' };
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
