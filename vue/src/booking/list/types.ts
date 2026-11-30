/* GET /v1/bookings (list page), /v1/bookings/stats, /v1/bookings/month-counts · operation-backend todo/booking-list-model.md.
   Only the fields the All-bookings screen shows. Every flag (is_new, is_soon, duplicates, last_activity) is the server's. */

export type BookingStatus = 'quote' | 'pending' | 'pending_foc' | 'pending_approval' | 'confirmed' | 'completed' | 'cancelled' | 'cancelled_weather' | 'rejected' | string;

export interface ListTrip { route_id: string; service_date?: string | null; pax?: Record<string, number> }

export interface ListRow {
  id: string;
  /** the legacy id (BK-… / b2c_…) the legacy screens key bookings by */
  external_id?: string | null;
  code?: string;
  display_code?: string | null;
  status: BookingStatus;
  created_at?: string;
  agent_id?: string | null;
  rate_type_ref?: string | null;
  b2c_channel?: string | null;
  voucher_ref?: string | null;
  lead_pax?: string | null;
  total?: number | null;
  trips?: ListTrip[];
  last_activity?: { at?: string; kind?: string; text?: string; by?: string } | null;
  is_new?: boolean;
  is_soon?: boolean;
  is_today?: boolean;
  possible_duplicate?: boolean;
  duplicates?: { booking_id?: string; code?: string; voucher_ref?: string; reasons?: string[] }[];
  pending_foc?: boolean;
}

export interface ListPage { bookings: ListRow[]; total: number }

export interface ListStats {
  total: number;
  by_status?: Record<string, number>;
  confirmed_revenue?: number;
  b2c_count?: number;
  pending_foc_count?: number;
}

export interface MonthCounts { months: { month: string; count: number }[] }

export type ListFilter = 'all' | 'b2c' | 'quote' | 'pending_foc' | 'confirmed' | 'completed' | 'rejected';
export type ListSort = 'activity' | 'travel' | 'created';
export type PageSize = 50 | 100 | 200 | 'all';
