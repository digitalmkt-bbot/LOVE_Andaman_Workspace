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
  /** one request with extra headers (a seat-lock write's If-Match, as ops/30-ops-locks.js W() sends it) */
  call(method: string, path: string, body?: unknown, headers?: Record<string, string>): Promise<unknown>;
  queue<T>(fn: () => Promise<T>): Promise<T>;
  fail(title: string, err: unknown): void;
  /** the app's save toast (laSaveToast) */
  toast(o: { kind: 'success' | 'error' | 'pending' | 'neutral'; title: string; id?: string; status?: string; sub?: string; dur?: number }): void;
  /** tell every screen (legacy and Vue) that this window saved something */
  wrote(kind: string): void;
  onWrite(fn: (kind: string) => void): void;
  onChange(fn: (change: LaChange) => void): void;
  touches(change: LaChange, kinds?: Record<string, 1> | null, date?: string): boolean;
  ownWrite(kind: string): boolean;
  /** the service dates a remote save touched, or null = any */
  writeDays(kind: string): string[] | null;
  /** 00-ops-pickup.js · the one reader of a typed pickup: a time, a window or "Before 08:30 at pier" as the server's three fields; {} empty; null half typed (§vue7c) */
  pickupWindow?(text: string): { pickupTime?: string; pickupTimeEnd?: string; pickupAtPier?: boolean } | null;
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
  /** 05-fleet.js · legacy's slip viewer overlay (laSlipClickAttr's onclick) · §vue7h: a slip name in the Extra / upgrade-sale pay block opens it,
      as legacy's does; it shows the files through laOpsAttachments (no data read from the browser's stores) */
  laSlipView?: (list: { id: string; name: string; mime: string }[], title: string, i: number) => void;
  /** 04-data-core.js · the UI's Thai → current-language text (a word the voucher prints in the staff's language) */
  laT?: (th: string, ctx?: string) => string;
  /** 01-auth-sync.js · the pier a pier login is tied to ('' = none) · §pierScope, sent as ?pier= where legacy filters by it */
  laMyPier?: () => string;
  /** js/booking/bookingV2RenderTab2.js · legacy By trip; Vue only reads its stylesheet text from it (core/legacyCss.ts, §vue7a) */
  bookingV2RenderTab2?: (...args: unknown[]) => unknown;
  /** js/booking/bookingV2RenderTab2.js · legacy By trip's stylesheet (§pkFl moved it out of bookingV2RenderTab2); read as text only (§vue7m) */
  bookingV2Tab2Style?: () => string;
  /** §vue7m · legacy §salesHead (js/booking/bookingV2SalesHead.js, 09-login): a sales login's own scope; Vue reads these as legacy does */
  laSalesScoped?: () => boolean;
  laMySalesId?: () => string;
  laSeeOtherAgents?: () => boolean;
  bookingV2SalesHeadCss?: () => string;
  /** js/booking/bookingV2BoatPickCSS.js · legacy boat picker; Vue only reads its stylesheet text from it (core/legacyCss.ts, §vue7b) */
  bookingV2BoatPickCSS?: (...args: unknown[]) => unknown;
  /** 08-app.js · the user may raise a boat's capacity for a day (act-capunlock) · legacy asks for the raise only then; the server checks again */
  boatCapMayRaise?: () => boolean;
  /** 08-app.js · the user may edit bookings · legacy draws the boat picker only then (bookingV2BoatPickWrap); the server checks again */
  acctCanEditBookings?: () => boolean;
  /** 08-app.js · the sidebar's page switch · §vue7e: By trip's check-in buttons open the van / pier check-in pages with it, as legacy's do */
  nav?: (el: Element | null) => void;
  /** 08-app.js · the check-in screens' edit guard (shows legacy's "no permission" note when it says no) · §vue7e: the turn-back dialog opens only past it, as tbOpen */
  ckGuard?: () => boolean;
  /** 01-auth-sync.js · the user may edit that area · §vue7e: Notify agent asks it for 'operations', as ops/27 does; the server checks again */
  laCanEditArea?: (area: string) => boolean;
  /** 01-auth-sync.js · a limit the admin ticked for this login · §vue7e: 'lim-bkpay' (no payment details) keeps the pay window shut, as legacy */
  laLimited?: (key: string) => boolean;
  /** 04-data-core.js · laT with {0} {1} … filled in */
  laTp?: (th: string, ...args: unknown[]) => string;
  /** 08-app.js · legacy's app question sheet (yes / no / cancel) · §vue7c asks the self-arrive question of a van group with it, as ops/34 does */
  /** 04-data-core.js · a pier's name in the staff's language · §vue7g: the Upgrade dialogs name the piers with it, as legacy's do */
  laPierName?: (p: string) => string;
  /** 01-auth-sync.js · laCanEditArea + legacy's "view only" toast · §vue7g: ⤴ Upgrade and the whole-van upgrade open only past it, as legacy's */
  laGuardEdit?: (area: string) => boolean;
  /** 08-app.js · the Love Andaman tab logo (a data URL) · §vue7i: a b2c_ booking's Agency cell draws legacy's tab with it (laAgencyTabInner) */
  LA_LOGO_TAB?: string;
  /** 08-app.js · the full Love Andaman logo (a data URL) · §vue7l: the invoice document draws it in its head and Stamp box, as acctInvoiceDocHtml */
  LA_LOGO_FULL?: string;
  /** 08-app.js · each route's code on the van bills (PP / PB / MT / SM / SR) · §vueD4: the day-detail popup's Copy for LINE text names the routes by it, as legacy _ddLineCode */
  VB_CODE?: Record<string, { c: string; col?: string }>;
  /** legacy's small toast, when a page defines it (04-data-core.js only calls it if it exists) · §vueD4: Copy for LINE says it copied, as legacy's does */
  flShowToast?: (msg: string) => void;
  /** 08-app.js · legacy's invoice print rules; Vue only reads its stylesheet text from it (core/legacyCss.ts docPrintCss, §vue7l) */
  _acctInjectPrintCSS?: (...args: unknown[]) => unknown;
  laAskSheet?: (o: { title: string; body: string; okLabel: string; color?: string; noLabel?: string; cancelLabel?: string; onYes: () => void; onNo?: () => void; onCancel?: () => void }) => void;
}
