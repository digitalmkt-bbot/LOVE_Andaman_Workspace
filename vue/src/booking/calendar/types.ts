/* GET /v1/bookings/calendar?month=YYYY-MM&kind=marine|land · operation-backend src/domain/booking-calendar-report.ts.
   Every figure is the server's (legacy bkV2Aggregate / bkV2FamilyAggregate / §bkCalOrphan / §calCxlSplit / bkV2RenderStats /
   bkV2RenderRouteAvgs, worked out over every live booking). Vue only draws it. */

export type CancelReason = 'weather' | 'minpax' | 'boat' | 'other';

export interface PaxSplit { total: number; ad: number; chd: number; inf: number; foc: number; pk: number; kl: number; nt: number }

/** One programme (family) on one day, as the calendar cell and the Selected Day card show it. */
export interface DayFamily extends PaxSplit {
  family_id: string;
  /** a route of the family runs that day */
  open: boolean;
  /** closed that day but live pax still booked on it (shown first, red, not in the day badge) */
  orphan: boolean;
  weather_closed: boolean;
  closed_routes: string[];
  /** pax of the family's cancelled trips that day, already taken out of the figures above */
  cut: PaxSplit;
  /** every counted trip of the family that day is cancelled: the chip is struck */
  all_closed: boolean;
  reason: CancelReason | null;
  reason_label: string;
  foc_pending: boolean;
}

export interface CalendarDay extends PaxSplit {
  date: string;
  foc_pending: boolean;
  revenue: number;
  bookings: number;
  trips: number;
  /** seats locked that day (the 🔒 badge) */
  locked_exact: number;
  /** the number beside the day: open families only */
  badge_total: number;
  has_orphan: boolean;
  /** orphans first, then by pax (server order) */
  families: DayFamily[];
}

export interface MonthStats {
  pax: number;
  bookings: number;
  confirmed: number;
  confirmed_pax: number;
  unconfirmed: number;
  unconfirmed_pax: number;
  foc_waiting_bookings: number;
  avg_per_day: number;
  avg_per_week: number;
  weeks_in_month: number;
  busiest: { date: string; pax: number } | null;
  quietest: { date: string; pax: number } | null;
  revenue: number;
  today: { date: string; pax: number; bookings: number; trips: number } | null;
}

/** One programme's "Avg pax · per program" card; also the list of programmes of this page (marine or land). */
export interface RouteAvg {
  family_id: string;
  name: string;
  color: string;
  pax: number;
  bookings: number;
  days_ran: number;
  variants: number;
  per_week: number;
  per_day: number;
}

export interface CalendarAnswer {
  days: CalendarDay[];
  stats: MonthStats;
  route_avgs: RouteAvg[];
  matrix?: unknown;
}
