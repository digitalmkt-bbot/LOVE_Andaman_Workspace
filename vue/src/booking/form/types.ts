/* §vue6a · the New booking form's shapes: the draft the form edits (a subset of legacy's _bkV2.newBooking, bookingV2NewBooking)
   and the server answers it reads. Nothing here is computed: prices, seats and statuses are the server's. */

/** the pax grid's keys, as legacy's trip.pax (bookingV2NewTrip) */
export const PAX_GRID = ['ad_fr', 'chd_fr', 'inf_fr', 'foc_fr', 'ad_th', 'chd_th', 'inf_th', 'foc_th'] as const;
export type PaxKey = (typeof PAX_GRID)[number];
export type Pax = Record<PaxKey, number>;

/** one trip of the draft (seat trips only in 6a) */
export interface FormTrip {
  routeId: string;
  date: string;
  /** pricing zone, legacy's trip.zone: PK | KL | RN | NoTransfer */
  zone: string;
  pax: Pax;
}

export interface Guides { english: boolean; russian: boolean; chinese: boolean; otherLang: string }

export interface FormDraft {
  /** the code the server reserved for this form (POST /v1/bookings/reserve-code), '' until it answered */
  code: string;
  bookingDate: string;
  createdBy: string;
  confirmedBy: string;
  voucherRef: string;
  agentId: string | null;
  rateTypeRef: string | null;
  leadPax: string;
  leadPhone: string;
  leadEmail: string;
  leadNationality: string;
  guides: Guides;
  notes: string;
  trips: FormTrip[];
}

/** GET /v1/agents list row (the parts the form reads) */
export interface FormAgent {
  id: string;
  code?: string | null;
  name?: string;
  active?: boolean;
  house?: boolean;
  market_id?: string | null;
  rate_type_id?: string | null;
  pay_type?: string | null;
  credit_days?: number | null;
  credit_limit?: number | null;
  contract_version?: string | null;
  program_route_ids?: string[];
}
export interface FormMarket { id: string; name?: string }
export interface FormRoute { id: string; name?: string; color?: string | null; pier?: string | null; kind?: string | null; active?: boolean }
export interface Nationality { code: string; name: string }
/** GET /v1/agents/ranking */
export interface Ranking { recent?: { agent_id: string; at: string }[]; top?: { agent_id: string; count: number }[] }

/** GET /v1/rate-types/{id} (the parts the form reads) */
export interface RateZonePrices { net?: Partial<Record<string, number>> }
export interface RateRoute { route_id: string; zones: Record<string, RateZonePrices>; longtail_bundle?: { mode: string; adult: number | null; child: number | null; applies_to?: string | null } | null }
export interface RateType { id: string; code?: string; name?: string; valid_from?: string | null; valid_to?: string | null; routes?: RateRoute[] }

/** GET /v1/availability · one route-day (adds the fields the form reads to the calendar's AvailDay) */
export interface FormAvail {
  route_id: string;
  service_date: string;
  open?: boolean;
  booked_pax: number;
  locked_pax: number;
  charter_pax?: number;
  available_seats: number | null;
  unlimited?: boolean;
  unplaced_pax?: number;
  licensed_free?: number | null;
  deployments?: { boat_id: string; capacity: number; license_pax?: number | null; chartered: boolean }[];
}

/** POST /v1/quote answer (the parts the form reads) */
export interface QuoteWarning { code: string; trip?: number; message?: string }
export interface Quote {
  seat: number;
  add_on: number;
  foc_discount: number;
  discount: number;
  extra: number;
  total: number;
  price_mode?: string;
  trips?: { subtotal?: number }[];
  warnings?: QuoteWarning[];
}

/** POST /v1/bookings answer (the parts the form reads) */
export interface Created {
  id: string;
  external_id?: string | null;
  code?: string | null;
  status?: string;
  approvals?: { kind?: string; reason?: string | null; status?: string }[];
  price_warnings?: { code?: string; message?: string }[];
}
