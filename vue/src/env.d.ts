/* The legacy globals Vue code may touch. Anything not declared here is off limits:
   Vue reads data from operation-backend through core/api.ts, never from SB_BOOKINGS or _bkV2. */

/** A refusal from operation-backend, as ops/00-ops-core.js builds it. */
interface LaOpsError extends Error {
  status: number;
  code: string;
  path: string;
  body: unknown;
  declined?: boolean;
}

/** One /v1/changes event (someone else's save), as the feed hands it to laOps.changed(). */
interface LaChange {
  kind: string;
  route_days?: { service_date: string }[];
  [k: string]: unknown;
}

/** window.laOps · allotment_v2/js/ops/00-ops-core.js. Only the parts Vue uses. */
interface LaOps {
  enabled(): boolean;
  get(path: string, query?: Record<string, unknown>): Promise<unknown>;
  post(path: string, body?: unknown): Promise<unknown>;
  patch(path: string, body?: unknown): Promise<unknown>;
  del(path: string): Promise<unknown>;
  bookingWrite(method: string, path: string, bk: { opsId?: string; opsVersion?: number } | null, body?: unknown): Promise<unknown>;
  queue<T>(fn: () => Promise<T>): Promise<T>;
  fail(title: string, err: unknown): void;
  onWrite(fn: (kind: string) => void): void;
  onChange(fn: (change: LaChange) => void): void;
  touches(change: LaChange, kinds?: Record<string, 1> | null, date?: string): boolean;
  ownWrite(kind: string): boolean;
  /** the service dates a remote save touched, or null = any */
  writeDays(kind: string): string[] | null;
}

/** 04-data-core.js · the legacy Dashboard's stylesheet (a top-level const: a global binding, not on window) · §vueD1 reads it as text
    only (core/legacyCss.ts dashCss), guarded by typeof */
declare const DV_CSS: string | undefined;

interface Window {
  laOps?: LaOps;
  /** 04-data-core.js · the month abbreviations in the staff's language (Thai or English) · §vueD1: the Dashboard header's "ออก 3 ธ.ค." */
  laMonAbbr?: () => string[];
  /** js/shared/laOpenBooking.js · open legacy Booking at a tab / day / programme (until that sub-area runs in Vue) */
  laOpenBooking?: (o: { tab?: string; date?: string; route?: string | null; citytour?: boolean; detail?: string }) => boolean;
}
