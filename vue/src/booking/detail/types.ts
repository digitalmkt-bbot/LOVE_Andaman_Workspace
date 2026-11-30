/* GET /v1/bookings/{id} (operation-backend operations.ts, openapi booking schema). Only the fields the detail page shows.
   The id asked may be the server id or the client's (external_id: legacy BK-… / b2c_…). */

export interface DetailTrip {
  id?: string;
  route_id: string;
  service_date?: string | null;
  booking_mode?: string;
  pax?: Record<string, number>;
  zone?: string | null;
  pickup_text?: string | null;
  pickup_time?: string | null;
  pickup_time_end?: string | null;
  pickup_at_pier?: boolean | null;
  subtotal?: number | null;
  operations?: {
    pickup_final_text?: string | null;
    pickup_time_final?: string | null;
    pickup_time_final_end?: string | null;
    pickup_final_at_pier?: boolean | null;
    upgrade?: { from_route_id?: string; to_route_id?: string; to_date?: string | null; reason?: string | null; charge?: number | null; kind?: string | null } | null;
  } | null;
}

export interface DetailApproval {
  kind: 'approval' | 'foc' | string;
  status: 'pending' | 'approved' | 'rejected' | 'replaced' | string;
  foc_count?: number | null;
  requested_by?: string | null;
  requested_at?: string | null;
  decided_by?: string | null;
  decided_at?: string | null;
  note?: string | null;
}

export interface DetailBooking {
  id: string;
  external_id?: string | null;
  code?: string;
  display_code?: string | null;
  version?: number;
  status: string;
  agent_id?: string | null;
  rate_type_ref?: string | null;
  market?: string | null;
  market_sub?: string | null;
  is_b2c_legacy?: boolean;
  voucher_ref?: string | null;
  lead_pax?: string | null;
  lead_nationality?: string | null;
  lead_phone?: string | null;
  lead_email?: string | null;
  hotel_name?: string | null;
  room_number?: string | null;
  pickup_area_id?: string | null;
  pickup_area?: string | null;
  pickup_zone?: string | null;
  pickup_self?: boolean | null;
  dropoff_same?: boolean | null;
  dropoff_area?: string | null;
  dropoff_hotel_name?: string | null;
  notes?: string | null;
  booking_date?: string | null;
  created_at?: string | null;
  booked_at?: string | null;
  /** the history's Created line (legacy reads it before /history answers) */
  made_at?: string | null;
  created_by?: string | null;
  confirmed_at?: string | null;
  confirmed_by?: string | null;
  guide_english?: boolean | null;
  guide_russian?: boolean | null;
  guide_chinese?: boolean | null;
  guide_other_lang?: string | null;
  special_meals_veg?: number | null;
  special_meals_vegan?: number | null;
  special_meals_halal?: number | null;
  special_meals_allergies?: string | null;
  allergy_list?: { name?: string; qty?: number }[] | null;
  cash_on_tour_amount?: number | null;
  cash_on_tour_currency?: string | null;
  cash_on_tour_handling?: string | null;
  cash_on_tour_note?: string | null;
  price_seat?: number | null;
  price_addon?: number | null;
  price_foc_discount?: number | null;
  payment_method?: string | null;
  payment_net_days?: number | null;
  payment_paid_status?: string | null;
  payment_source?: string | null;
  payment_contract_version?: string | null;
  payment_paid?: number | null;
  payment_balance?: number | null;
  payment_deposit?: number | null;
  total?: number | null;
  owed?: number | null;
  foc_reason?: string | null;
  trips?: DetailTrip[];
  passengers?: { name?: string; type?: string | null; nationality?: string | null }[];
  add_ons?: { type?: string; label?: string | null; qty?: number | null; amount?: number | null; fee?: boolean }[];
  adjustments?: { kind?: string; mode?: string; value?: number; label?: string | null; note?: string | null }[];
  fee_items?: { type?: string; label?: string | null; amount?: number }[];
  alt_pickups?: { ad?: number; chd?: number; inf?: number; foc?: number; place?: string | null; area_id?: string | null; drop_same?: boolean | null; drop_area_id?: string | null; drop_place?: string | null }[];
  addon_summary?: string[];
  approvals?: DetailApproval[];
  cancellation?: { category?: string | null; charge_type?: string; charge_amount?: number; note?: string | null; at?: string | null; by?: string | null } | null;
  cancellation_reason?: string | null;
}

/* the names and route facts the sheet prints (GET /v1/routes, /v1/agents, /v1/pickup-areas) */
export interface DetailRoute { id: string; name?: string; color?: string | null; times?: string[] | null; pier?: string | null; ext_id?: string | null }
export interface DetailNames {
  route: Map<string, DetailRoute>;
  agent: Map<string, string>;
  area: Map<string, { name?: string; zone?: string | null }>;
  /** agent id → name and code (staff card) */
  agentInfo?: Map<string, { name: string; code: string; house?: boolean }>;
  rate?: Map<string, { code?: string; name?: string }>;
  market?: Map<string, string>;
}
