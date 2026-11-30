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
  /** §vue6d · the seats staff picked from each seat lock (legacy t.lockDrawSel), keyed by the server's lock id (POST /v1/quote/lock-draws
      sources[].lock_id); sent as the trip's lockDraws. Absent / {} = none drawn */
  lockDrawSel?: Record<string, number>;
  /** §vue6e · legacy t.bookingMode: a seat trip (absent = seat) or a charter of a whole boat */
  bookingMode?: 'seat' | 'charter';
  /** §vue6e · the boat a charter takes (legacy t.charterBoatId): one of the boats Boat Operation put on the route that day */
  charterBoatId?: string | null;
  /** §vue6e · legacy t.charterDisplacementAck: the person said "Confirm anyway · Notify dispatcher" to the server's charter_displaces_seats
      warning (the save then sends displace_anyway). Never sent as a field */
  charterDisplacementAck?: boolean;
  /* §vue6e · an overnight trip as the server holds it (kept as it is: the Vue form shows it and sends it back, it does not make one) */
  /** 'return' (we bring them back on ovnReturnDate) | 'self' (one way) | null = a day trip */
  ovn?: string | null;
  ovnReturnDate?: string;
  /** the return leg the outbound made (legacy t.ovnLeg) */
  ovnLeg?: boolean;
  /** a return leg: the outbound's index; an outbound charter: 'boatback' (the boat goes back between the days) */
  ovnOf?: number | string | null;
  /** the overnight charge (legacy t.ovnCharge) */
  ovnCharge?: number;
}
/** §vue6d · an add-on ticked on the draft (legacy d.addOns[]): what the person picked. A new one is {type, qty, jAd?, jChd?} (legacy
    bookingV2ToggleAddOn); one read from the server also carries the label and amount it was saved with */
export interface AddOn {
  type: string;
  qty: number;
  /** the longtail join's heads (legacy §ltJoinQty); null / absent = every head */
  jAd?: number | null;
  jChd?: number | null;
  note?: string;
  label?: string;
  amount?: number | null;
}
/** §vue6d · a split pickup row (legacy d.altPickups[], §altPickups / §altDrop): some of the group picked up (and dropped) elsewhere */
export interface AltPickup {
  who: string;
  qty: number;
  ad: number;
  chd: number;
  inf: number;
  foc: number;
  areaId: string;
  /** the area's name as the booking keeps it (a row read from the server) */
  area?: string;
  zone: string;
  place: string;
  dropSame: boolean;
  dropAreaId: string;
  dropArea?: string;
  dropZone: string;
  dropPlace: string;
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
  /* §vue6d */
  addOns: AddOn[];
  altPickups: AltPickup[];
  /* §vue6e · the price mode and the house accounts' fields (legacy bookingV2NewBooking) */
  /** 'rate' (the server prices from the rate type) | 'manual' (the total typed: a walk-in, a company booking, a staff inspection) */
  priceMode: 'rate' | 'manual';
  /** the total typed while priceMode is manual (legacy manualTotal) */
  manualTotal: number;
  /** walk-in: the salesperson credited (GET /v1/sales id), '' = none */
  soldBy: string;
  /** staff account: the staff member (GET /v1/staff id), '' = none */
  staffId: string;
  /** staff account: welfare (uses the year's quota) | inspection (free, no quota) */
  staffPurpose: string;
  /** company account: company_guest | pr_foc | company_special, '' = not chosen */
  companyPurpose: string;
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
/** §vue6e · a boat type's charter price (the rate card, shown only: the server prices the charter) */
export interface CharterRate { starter_price?: number | null; starter_includes?: number | null; extra_per_pax?: number | null }
export interface RateRoute { route_id: string; zones: Record<string, RateZonePrices>; charter?: Record<string, CharterRate>; longtail_bundle?: { mode: string; adult: number | null; child: number | null; applies_to?: string | null } | null }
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

/** §vue6e · GET /v1/boats row (the parts the charter picker reads) */
export interface FormBoat { id: string; name: string; type?: string | null; capacity?: number | null; license_pax?: number | null }
/** §vue6e · GET /operations/deployments row: a boat Boat Operation put on a route that day, and the charter that takes it */
export interface FormDeployment { boat_id: string; route_id: string; service_date: string; charter_booking_id?: string | null; charter_taken_by?: string | null; chartered?: boolean }
/** §vue6e · GET /v1/sales row · GET /v1/staff?year= row (the house accounts' pickers) */
export interface SalesPerson { id: string; name?: string; full_name?: string | null; code?: string | null; active?: boolean }
export interface StaffRow { id: string; code?: string | null; name?: string | null; active?: boolean; quota?: number; used?: number; remaining?: number }

/** POST /v1/quote answer (the parts the form reads) */
export interface QuoteWarning { code: string; trip?: number; message?: string; foreigners?: number; heads?: number; thai_priced?: number;
  /** §vue6e · charter_displaces_seats: the figures of legacy's charter confirmation */
  boat_ids?: string[]; seats_sold?: number; available_after?: number; oversold_by?: number }
export interface Quote {
  seat: number;
  add_on: number;
  foc_discount: number;
  discount: number;
  extra: number;
  total: number;
  price_mode?: string;
  /** each priced trip's subtotal and §vue6d the zone it was priced in (NoTransfer for a seat a private van carries, Q44) */
  trips?: { subtotal?: number; zone?: string | null }[];
  warnings?: QuoteWarning[];
  /** §vue6d · each requested add-on's money (same order as the request's addOns[]) */
  add_ons?: { amount: number; counted?: boolean }[];
  /** §vue6d · the add-ons this draft is offered (legacy bookingV2RenderAddOnsSection, server add-on-offers.ts) */
  add_on_offers?: AddOnOffer[];
  /** §vue6d · the longtail routes among the trips and their adults / children (a join's ceiling); null = no add-on rate */
  longtail?: { routes: string[]; max_adults: number; max_children: number } | null;
}
export interface AddOnOffer {
  type: string;
  kind: 'join' | 'charter' | 'private-van';
  label: string;
  amount: number;
  locked?: boolean;
  locked_by?: string[];
  routes?: { route_id: string; adult?: number; child?: number; price?: number; capacity?: number }[];
  route_id?: string;
  zone?: string;
  vehicle?: string;
  price?: number;
}

/** §vue6d · POST /v1/quote/lock-draws, one seat trip (server lock-draw-proposal.ts TripLockDraws) */
export interface LockSource { lock_id: string; label: string; remaining: number; holder_type?: string; kind?: string; kept?: boolean }
export interface LockWarning { code: string; free: number; would_draw: number; message: string; save_line: string }
export interface TripLockDraws {
  pax: number;
  sources: LockSource[];
  free_total: number;
  proposed: { lock_id: string; qty: number }[];
  warning: LockWarning | null;
}
export interface LockDrawsAnswer { trips?: { route_id: string; service_date: string; lock_draws: TripLockDraws | null }[] }

/** POST /v1/bookings answer (the parts the form reads) */
export interface Created {
  id: string;
  external_id?: string | null;
  code?: string | null;
  status?: string;
  approvals?: { kind?: string; reason?: string | null; status?: string }[];
  price_warnings?: { code?: string; message?: string }[];
}
