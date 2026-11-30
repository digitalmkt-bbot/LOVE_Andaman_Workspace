/* §vue6a · the New booking form's shapes: the draft the form edits (a subset of legacy's _bkV2.newBooking, bookingV2NewBooking)
   and the server answers it reads. Nothing here is computed: prices, seats and statuses are the server's. */

/** the pax grid's keys, as legacy's trip.pax (bookingV2NewTrip) */
export const PAX_GRID = ['ad_fr', 'chd_fr', 'inf_fr', 'foc_fr', 'ad_th', 'chd_th', 'inf_th', 'foc_th'] as const;
export type PaxKey = (typeof PAX_GRID)[number];
export type Pax = Record<PaxKey, number>;

/** one trip of the draft (seat trips only) */
export interface FormTrip {
  routeId: string;
  date: string;
  /** pricing zone, legacy's trip.zone: PK | KL | RN | NoTransfer */
  zone: string;
  pax: Pax;
  /** §vue6b · the pickup time as shown: the server's answer for the area (GET /v1/pickup-time) or what was typed over it */
  pickupTime: string;
  /** typed over the server's time (legacy pickupTimeEdited): a new area or route leaves it alone */
  pickupTimeEdited: boolean;
  /** §thaiPax · the really-Thai heads (park tickets only, no price); absent = nobody checked */
  nat?: ThaiHeads;
  /* §vue6c · an edited booking's trip: the server's trip id (a PATCH names it, so the server keeps its operations) and the price fields
     the server holds for it, sent back as legacy's commit sends them */
  opsTripId?: string;
  charterPriceMode?: string;
  charterPriceManual?: number;
  charterPriceNote?: string;
}
export interface ThaiHeads { ad: number; chd: number; inf: number; foc: number }
/** a named guest after the lead (legacy d.passengers[]); type and foc follow the trips' pax (syncPassengers) */
export interface Passenger { name: string; nationality: string; type: string; foc?: boolean }
export interface Adjustment { kind: 'discount' | 'extra'; mode: 'amount' | 'percent'; value: number; label: string; note: string }
export interface Allergy { name: string; qty: number }
export interface SpecialMeals { veg: number; vegan: number; halal: number; allergies: string; allergyList: Allergy[] }
export interface CashOnTour { amount: number; currency: string; handling: 'deduct' | 'separate'; note: string }
/** a file the server holds (POST /v1/attachments answer) named by the draft */
export interface Attachment { id: string; name: string; mime: string; size: number; kind: 'upload' | 'paste' | 'capture' | '' }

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
  /* §vue6b */
  leadFoc: boolean;
  /** AD | CHD | INF | FOC: the lead's seat (syncPassengers) */
  leadType: string;
  passengers: Passenger[];
  pickupAreaId: string | null;
  /** the zone the area list is filtered by (legacy pickupZoneFilter): the trips' zone */
  pickupZoneFilter: string;
  pickupSelf: boolean;
  hotelName: string;
  roomNumber: string;
  dropoffSame: boolean;
  dropoffAreaId: string | null;
  dropoffHotelName: string;
  /** a hotel name the near-name question was answered for (legacy hotelConfirmedNew) */
  hotelConfirmedNew: string;
  specialMeals: SpecialMeals;
  largeLuggage: number;
  cashOnTour: CashOnTour | null;
  focType: string;
  focReason: string;
  adjustments: Adjustment[];
  attachments: Attachment[];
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
  /** §vue6b · the Payment card (legacy creditBalance = credit_balance.available, ops/16 mapAgent) */
  credit_balance?: { available?: number } | null;
}
export interface FormMarket { id: string; name?: string }
export interface FormRoute { id: string; name?: string; color?: string | null; pier?: string | null; kind?: string | null; active?: boolean }
export interface Nationality { code: string; name: string; custom?: boolean }
/** GET /v1/pickup-areas row (legacy SB_PICKUP_AREAS): uses = the bookings that picked it (rank=usage) */
export interface PickupArea { id: string; name: string; zone: string; region?: string | null; time_group?: string | null; active?: boolean; uses?: number }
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
export interface QuoteWarning { code: string; trip?: number; message?: string; foreigners?: number; heads?: number; thai_priced?: number }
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
