/* §vue7a · By trip · date in Vue: the server answers this tab reads (operation-backend, origin/main):
     GET /operations/by-trip?date=&land=   src/domain/by-trip.ts ByTripDay (counts, prep, boats, rows, warnings)
     GET /v1/bookings?from=D&to=D           the day's bookings (the same read legacy's By trip makes, bookingV2OpsEnsureDay)
     GET /operations/van-board?date=        return van not arranged (routes[].return_unarranged)
     GET /v1/availability?from=D&to=D       seats per route-day (legacy getAllotment's server figures, ops/50)
     GET /v1/routes?from=D&to=D · /v1/route-families · /v1/agents · /v1/boats · /v1/pickup-areas · /operations/vans   names
     GET /v1/manifest?date=&route_id=       rescheduled_away (legacy's "Rescheduled away" ghost rows)
   Only the fields this tab draws. */

export interface Heads { ad: number; chd: number; inf: number; foc: number; total: number }

export interface ByTripBoat {
  boat_id: string; boat_name?: string; pax: number;
  pax_by_type?: { ad: number; chd: number; inf: number; foc: number } | null;
  capacity: number; over: boolean; over_by?: number;
  ovn_hold?: { booking_id: string; from: string; to: string; day: number; days: number } | null;
  charter?: boolean;
}
export interface OtherTrip { date: string; route_id: string; booking_id?: string; code?: string | null; voucher_ref?: string | null }
export interface ByTripRow {
  booking_id: string; code?: string | null; lead_pax?: string | null; trip_id: string; booking_mode?: string;
  pax: Heads; lt_join_pax?: number; lt_charter_boats?: number; transfer_pax?: number;
  other_trips?: OtherTrip[]; other_trips_pick?: number | null;
  amount?: number;
  pickup_time?: string | null; pickup_time_end?: string | null; pickup_at_pier?: boolean; pickup_text?: string;
  vehicle_line?: string; special_request?: string; payment_status?: string;
}
export interface Prep {
  languages: Record<string, number>;
  veg: number; vegan: number; halal: number; allergy: number; large_luggage?: number;
  longtail_join: number; longtail_charter: number; transfer_pax?: number;
}
export interface ByTripRoute {
  route_id: string; route_name?: string; family_id?: string | null; pier?: string | null; departs?: string | null;
  bookings: number; pax: Heads; seat_pax?: number; charter_pax?: number;
  pending_approval?: { bookings: number; pax: number };
  prep?: Prep; rows?: ByTripRow[];
  unassigned?: { boat: { bookings: number; pax: number }; van: { bookings: number; pax: number } };
  boats?: ByTripBoat[];
  /** the closure on the trip (src/domain/weather.ts TripClosure) · §vue7e: its id reads the follow-up list (GET /v1/weather-closures/{id}) */
  cancelled?: { closure_id?: string; reason?: string | null; note?: string | null } | null;
  cancelled_trip?: { bookings: number; pax: Heads; pending: number };
  checkin_lost?: Heads & { bookings: number; booked: number };
}
export interface ByRoutePax { route_id: string; pax: number }
export interface ByTripDay {
  date: string; land?: boolean;
  day: { bookings: number; pax: Heads; pending_approval?: { bookings: number; pax: number } };
  routes: ByTripRoute[];
  warnings?: {
    boat?: { bookings: number; pax: number; by_route: ByRoutePax[] };
    van?: { bookings: number; pax: number; by_route: ByRoutePax[] };
    reconfirm?: { bookings: number; pax: number; by_route: ByRoutePax[] };
  };
  ovn_holds?: { booking_id: string; code?: string | null; lead_pax?: string | null; route_id: string; charter_boat_id?: string | null; from: string; to: string; day: number; days: number; island_pax: number; status?: string }[];
  cancelled_trip?: { bookings: number; pax: number; pending: number; by_route: ByRoutePax[] };
}

/** GET /operations/van-board · the return-van chip's figures, and (§vue7c) each route's van pools (pool.outbound: the vans the
    month plan gives the route that day; return_by_zone: the return pool) and the day's vans */
export interface VanBoard {
  routes?: { route_id: string; return_unarranged?: { booking_id: string; pax: number }[]; pool?: { outbound?: string[]; return_by_zone?: Record<string, string[]> } }[];
  vans?: { id: string; name?: string; plate?: string | null; capacity?: number; ownership?: string | null; driver?: string | null; driver_phone?: string | null }[];
}

/** §vue7c · GET /operations/van-groups/day?service_date= · every route's van groups (operation-backend src/domain/van-groups.ts
    VanGroupView, in the board's order) and each zone's order version · only what By trip's Van mode uses */
export interface VanGroupMember { trip_id: string; booking_id: string; idx: number; sequence?: number | null; return_van_id?: string | null }
export interface VanGroupView {
  id: string; route_id: string; zone: string; number: number; van_id: string | null; return_van_id: string | null;
  pickup_time?: string | null; pickup_time_end?: string | null; pickup_at_pier?: boolean; display_order?: number | null;
  pax?: number; customer_pax?: number; stop_seats?: number; capacity?: number | null; over_capacity?: boolean;
  members?: VanGroupMember[]; stops?: unknown[];
}
export interface VanDay { service_date?: string; routes?: { route_id: string; groups?: VanGroupView[]; order_versions?: Record<string, number> }[] }

/** a van part of a booking's trip (operations.van_parts[]) · the server's split of a booking into pickups */
export interface VanPart {
  idx?: number; source?: string; ad?: number; chd?: number; inf?: number; foc?: number; sequence?: number;
  return_van_id?: string | null;
  group?: { id?: string; number?: number; van_id?: string | null; return_van_id?: string | null } | null;
  alt?: { alt_who?: string; pick_area_id?: string; pick_hotel?: string; pick_zone?: string; pick_text?: string; pick_time?: string | null; pick_time_end?: string | null; pick_at_pier?: boolean } | null;
}
export interface TripOps {
  boat_id?: string | null;
  boat_splits?: { boat_id: string; ad?: number; chd?: number; inf?: number; foc?: number }[];
  boat_pulled?: boolean;
  pickup_final_text?: string | null;
  /** §vue7c · the final pickup as the server keeps it (the row's time box writes these) */
  pickup_time_final?: string | null; pickup_time_final_end?: string | null; pickup_final_at_pier?: boolean;
  van_parts_version?: number | null;
  return_same_van?: boolean;
  van_parts?: VanPart[];
  /** the route upgrade in force (ops/40 §opsUpgrade → legacy trip.upg) · kind promise = a guaranteed boat */
  upgrade?: { from_route_id?: string; to_route_id?: string; to_date?: string | null; kind?: string; promised_boat_id?: string | null;
    /** §vue7d · the Pay column's upgrade chip (legacy bkUpgPayChip / bkUpgNote over ops/40's trip.upg) */ reason?: string | null; charge?: number | null; upgrade_id?: string | null;
    /** §vue7g · a whole-van upgrade (operation-backend UpgradeVan, legacy trip.upg.van): the group bar's ↩ ยกเลิก Upgrade reads it */
    van?: { key?: string; group_id?: string; from_number?: number; to_number?: number; van_id?: string | null; pickup_changed?: boolean } | null } | null;
  /** §vue7e · the check-in records (POST /operations/trip-ops/{trip}/checkins/…; legacy ops.vanCheckin / pierCheckin, slot 0 = the main part) */
  checkins?: { van?: CheckinRec[]; pier?: CheckinRec[] } | null;
  /** §vue7e · turn-back after departure (PUT / DELETE /operations/trip-ops/{trip}/turn-back; legacy ops.turnBack) */
  turn_back?: TurnBack | null;
}
export interface CheckinRec { slot: number; checked_in_at?: string | null; actual_pax?: number | null; expected?: number | null }
export interface TurnBack {
  reason?: string; note?: string | null; pax?: number; at?: string; hm?: string; by?: string | null; edited_at?: string | null;
  money?: { kind?: string; pct?: number | null; amt?: number | null; note?: string | null; by?: string | null; at?: string } | null;
}
/** §vue7e · the server's check-in figures on a trip (src/domain/aboard-block.ts TripAboard: only what By trip reads; legacy ckSummary / ckLostByType) */
export interface Aboard {
  lost?: { total?: number } | null;
  /** the trip's own heads and those still travelling (legacy ckPaxLeft: only when the caller's heads are the trip's) */
  booked?: { ad?: number; chd?: number; inf?: number; foc?: number } | null; left?: { ad?: number; chd?: number; inf?: number; foc?: number } | null;
  summary?: { booked?: number; van_no_show?: number; pier_no_show?: number; no_show?: number; stage?: string; at?: string; reason_text?: string } | null;
}
export interface SrvTrip {
  id: string; route_id: string; service_date: string; booking_mode?: string;
  pax?: Record<string, number>; pax_total?: number;
  charter_boat_id?: string | null; zone?: string | null; pickup_text?: string | null;
  ovn?: string | null; ovn_return_date?: string | null; ovn_leg?: boolean;
  subtotal?: number | null;
  operations?: TripOps | null;
  /** §vue7e · the check-in figures the server computes on every trip it sends */
  aboard?: Aboard | null;
}
export interface SrvAddOn { type: string; label?: string | null; qty?: number | null; note?: string | null; fee?: boolean }
export interface SrvBooking {
  id: string; external_id?: string | null; code?: string | null; display_code?: string | null; status: string;
  agent_id?: string | null; voucher_ref?: string | null; lead_pax?: string | null;
  hotel_name?: string | null; room_number?: string | null; pickup_area_id?: string | null; pickup_area?: string | null; pickup_zone?: string | null;
  pickup_self?: boolean | null; dropoff_hotel_name?: string | null; dropoff_area_id?: string | null;
  notes?: string | null; large_luggage?: number | null;
  guide_english?: boolean | null; guide_russian?: boolean | null; guide_chinese?: boolean | null; guide_other_lang?: string | null;
  special_meals_veg?: number | null; special_meals_vegan?: number | null; special_meals_halal?: number | null; special_meals_allergies?: string | null;
  total?: number | null; payment_state?: string | null; payment_method?: string | null;
  passengers?: { name?: string; nationality?: string }[];
  add_ons?: SrvAddOn[];
  trips?: SrvTrip[];
  /** §vue7d · the re-confirm record (PUT / DELETE /v1/bookings/{id}/reconfirm; legacy bk.ops.reconfirm) */
  reconfirm?: { status?: string; via?: string; at?: string; by?: string } | null;
  reschedule?: { from_date?: string; to_date?: string; reason?: string } | null;
  reschedules?: { from_date?: string; to_date?: string; reason?: string | null; charge_type?: string; charge_amount?: number; collect?: string | null }[];
  /** §vue7d · the money on the booking (README Money "On the booking"; ops/40 → opsInvoice / srvFlags / feeItems / cashOnTour / upgrades) */
  version?: number | null;
  invoice?: SrvInvoice | null;
  owed?: number | null; internal_free?: boolean | null;
  purpose?: string | null; staff_id?: string | null; staff_purpose?: string | null;
  fee_items?: { type?: string; label?: string | null; amount?: number }[];
  cash_on_tour_amount?: number | null; cash_on_tour_currency?: string | null;
  payment_paid_status?: string | null; payment_paid?: number | null;
  upgrades?: { id?: string; label?: string | null; sell_price?: number; to_company?: number; commission?: number; collected?: boolean }[];
  cancellation?: { category?: string; note?: string; charge_type?: string; charge_amount?: number } | null;
  /** legacy's cancellation.reason: the cancel label and note as the server keeps it (ops/40 parity G1) */
  cancellation_reason?: string | null;
  /** the approvals the server asked for, oldest first (ops/40 §opsApprovals) */
  approvals?: { kind?: string; status?: string; over_capacity?: boolean; over_total?: number | null; discount?: number | null; days?: { over_by?: number }[] }[];
  drop?: { separate?: boolean; name?: string; self_return?: boolean } | null;
}

/** §vue7d · the booking's live invoice as the booking read carries it (ops/83 stand-in: status issued / partial / paid / void) */
export interface SrvInvoice { id: string; number?: string | null; kind?: string | null; status?: string | null; total?: number; paid?: number; balance?: number; received?: number }
/** §vue7d · GET /v1/pfm?date= · a Daily PFM row (only what the Pay chip reads: legacy 94-ops-money-w6 pfmOf) */
export interface PfmRow { booking_id: string; kind?: string; status?: string | null; past_cutoff?: boolean }
/** §vue7d · GET /v1/tour-sales?date= · an on-tour sale (legacy SB_EXTRAS through ops/36 fromServerTourSale) */
export interface TourSale {
  id: string; booking_id: string; service?: string | null; qty?: number; total?: number; unit_price?: number;
  method?: string | null; split?: { method: string; amount: number }[] | null; settle?: string | null; covered_by_pier?: boolean;
}

/** GET /v1/routes?from=D&to=D · the catalogue with that day's calendar */
export interface RouteInfo {
  id: string; name: string; kind?: string | null; pier?: string | null; family_id?: string | null; color?: string | null;
  sort?: number | null; times?: string[] | null;
  /** the day's calendar: the server answers an object keyed by date ({open, source}); a list is read too */
  days?: { date?: string; service_date?: string; open: boolean; source?: string }[] | Record<string, { open: boolean; source?: string }>;
}
export interface FamilyInfo { id: string; name: string; color?: string | null; sort?: number }

/** GET /v1/availability?from=D&to=D · one route-day's seats */
export interface AvailRow {
  route_id: string; service_date: string; booked_pax: number; locked_pax: number; available_seats: number | null;
  unlimited?: boolean; deployed_capacity?: number;
  deployments?: { boat_id: string; capacity: number; chartered: boolean }[];
}

export interface Named { name: string; color?: string | null; /** a boat's home pier (GET /v1/boats pier) */ pier?: string | null; /** an agent's billing term (invoice / proforma / cot / bt …) */ payType?: string | null; /** §vue7m · an agent's salesperson (GET /v1/agents sales_id) */ sales?: string | null }
export interface VanInfo { name: string; plate?: string | null; driver?: string | null; phone?: string | null; /** §vue7c · seats, owner (partner) */ capacity?: number; ownership?: string | null }
export interface AreaInfo { name: string; zone?: string | null; /** §vue7g · the zone picker's grey suffix (GET /v1/pickup-areas region) */ region?: string | null }

/** the names the tab draws with, keyed by id */
export interface ByTripNames {
  agents: Record<string, Named>;
  boats: Record<string, Named>;
  areas: Record<string, AreaInfo>;
  vans: Record<string, VanInfo>;
}

/** the filters on the tab (legacy _bkV2T2Pier, _bkV2T2Family, _bkV2.filterRoute, _bkV2T2Q) */
export interface ByTripFilter { pier: string; family: string; route: string | null; q: string }

/** §vue7f · GET /operations/van-stops?service_date= · a stop on a group's van (operation-backend src/domain/van-stops.ts stopView):
    a guide riding along or something to pick up; `seats` is the server's count of the seats it takes */
export interface VanStop {
  id: string; service_date: string; route_id: string; group_id: string | null;
  kind: 'staff' | 'cargo' | string; label?: string | null; pax?: number; time?: string | null; place?: string | null;
  area_id?: string | null; area?: string | null; leg?: 'out' | 'ret' | 'both' | string; phone?: string | null; note?: string | null;
  seats?: number; sequence?: number | null;
  pay?: { amount?: number; who?: string; method?: string; got_at?: string | null } | null;
}
/** §vue7f · GET /operations/van-days?from=D&to=D · the driver / phone / plate a van has that day (legacy VANJOB_DRIVER, ops/35) */
export interface VanDayCell { van_id: string; service_date: string; driver?: string | null; driver_phone?: string | null; plate?: string | null }
export interface DriverDay { driver: string; phone: string; plate: string }

/** §vue7e · GET /v1/weather-closures/{id} · a closed trip's follow-up list (src/domain/weather.ts ClosureView, FollowUp): only what the Manage column reads */
export interface FollowUp {
  booking_id: string; status: 'awaiting' | 'notified' | 'resolved' | string; outcome?: string | null; new_date?: string | null; new_route_id?: string | null;
  partner?: { name?: string; cost?: number | null; van?: string; drop_point?: string | null; drop_time?: string | null; partner_id?: string | null;
    emailed_at?: string | null; emailed_to?: string | null; email_error?: string | null } | null;
  /** §vue7i · the panel's row and the dialog's money (refundable: only on a single closure's read) */
  voucher_ref?: string | null; lead_pax?: string | null; pax?: number; on_trip?: boolean; refundable?: number; payment_state?: string | null; notified_at?: string | null;
}
/** §vue7i · the banner reads the reason, note, counts and the snapshot the server took on close (legacy tcxByTripBanner) */
export interface ClosureView {
  id: string; route_id: string; service_date: string; bookings?: FollowUp[];
  reason?: string | null; note?: string | null;
  counts?: { awaiting: number; notified: number; resolved: number } | null;
  snapshot?: { pax?: number; break_even?: number | null; by?: string | null; at?: string | null } | null;
}
