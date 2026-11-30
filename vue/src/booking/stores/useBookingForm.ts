/* §vue6a · the New booking form (legacy _bkV2.newBooking + bookingV2NewBooking / bookingV2CommitBooking / ops/40 save).
   The draft lives here while the form is open; everything it shows besides what was typed is the server's:
     GET  /v1/agents · /v1/markets · /v1/routes · /v1/nationalities · /v1/agents/ranking · /v1/me   the pickers
     GET  /v1/rate-types/{id}                 the agent's rate type (its routes, which zones it prices)
     POST /v1/bookings/reserve-code           the code, when the form opens (Q45)
     POST /v1/quote                           the price, asked again (debounced) after every change
     GET  /v1/availability?from=D&to=D        the seats of each trip's day
     POST /v1/bookings                        Create, through the write queue; *_anyway 409s ask and resend
   Server first: the form stays as typed until the server answers yes. */
import { defineStore } from 'pinia';
import { api } from '../../core/api';
import { anywayQuestion, withAnyway } from '../detail/actions';
import { createBody, incompleteAlert, missing, missingAlert, newDraft, newTrip, quoteBody, saveQuestion, savedToast, type Intent } from '../form/body';
import type { Created, FormAgent, FormAvail, FormDraft, FormMarket, FormRoute, Nationality, Quote, Ranking, RateType } from '../form/types';

const QUOTE_MS = 300;
let quoteTimer: ReturnType<typeof setTimeout> | null = null;
let quoteSeq = 0;

export type SaveResult = { ok: true; answer: Created } | { ok: false; error?: unknown; reason?: string };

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
  }),
  getters: {
    agent: (s): FormAgent | null => (s.draft?.agentId ? s.agents.find((a) => a.id === s.draft!.agentId) ?? null : null),
    rateType: (s): RateType | null => (s.draft?.rateTypeRef ? s.rateTypes[s.draft.rateTypeRef] ?? null : null),
    marketName: (s) => (id: string | null | undefined) => (id ? s.markets.find((m) => m.id === id)?.name || id : ''),
    route: (s) => (id: string) => s.routes.find((r) => r.id === id) ?? null,
    natLabel: (s) => (code: string) => { const n = s.nationalities.find((x) => x.code === code); return n ? n.name + ' · ' + n.code : ''; },
    availOf: (s) => (routeId: string, date: string) => s.avail[date]?.find((a) => a.route_id === routeId),
  },
  actions: {
    /** "+ New booking": a fresh draft (legacy bookingV2NewBooking), the pickers' lists, a reserved code, "Confirmed by" = the login */
    open() {
      this.draft = newDraft();
      this.quote = null; this.quoteError = ''; this.saving = false;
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
    /** Confirm (intent confirm) or Save Draft (intent quote): plain checks, then POST /v1/bookings through the write queue */
    async save(intent: Intent): Promise<SaveResult> {
      const d = this.draft;
      if (!d || this.saving) return { ok: false, reason: 'busy' };
      if (intent === 'quote' && !d.agentId) { window.alert('Please pick an agent first'); return { ok: false, reason: 'agent' }; }
      const miss = missing(d);
      if (miss.length) { window.alert(missingAlert(miss)); return { ok: false, reason: 'missing' }; }
      const body = createBody(d, this.agent, intent);
      this.saving = true;
      try {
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
