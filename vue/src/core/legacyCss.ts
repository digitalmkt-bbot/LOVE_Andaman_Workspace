/* By trip's stylesheet is a static text inside legacy's bookingV2RenderTab2 (`<style id="bkv2-t2-style"> … </style>`, no ${…}).
   The Vue By trip tab draws with the very same rules, read out of that function's own source, so there is one copy and
   bookingV2RenderTab2.js stays exactly as lk-inbox has it (tools/sync-upstream.mjs replays upstream edits into it whole).
   The production build only strips whitespace and comments (tools/build-assets.mjs, esbuild minifyWhitespace), which keeps a
   template literal's text, so the markers survive. When legacy By trip is deleted, this text moves into css/01-base.css. */
const OPEN = '<style id="bkv2-t2-style">';
const CLOSE = '</style>';

let cached: string | null = null;

/** the stylesheet text of legacy By trip ('' when the legacy function is not loaded) */
export function byTripCss(src?: string): string {
  if (src === undefined && cached !== null) return cached;
  let text = '';
  try {
    // §vue7m · main moved the <style> out of bookingV2RenderTab2 into bookingV2Tab2Style (§pkFl): read that one first
    const fn = (f: unknown): string => (typeof f === 'function' ? Function.prototype.toString.call(f) : '');
    let s = src ?? fn(window.bookingV2Tab2Style);
    if (src === undefined && s.indexOf(OPEN) < 0) s = fn(window.bookingV2RenderTab2);
    const a = s.indexOf(OPEN);
    const b = a >= 0 ? s.indexOf(CLOSE, a + OPEN.length) : -1;
    if (a >= 0 && b > a) text = s.slice(a + OPEN.length, b);
  } catch { text = ''; }
  if (src === undefined) cached = text;
  return text;
}

/* §vue7b · the boat picker's stylesheet: the string list inside legacy's bookingV2BoatPickCSS (`st.textContent=[ '…', … ].join(…)`),
   read out of the function's own source the same way, its `#bkv2-boatpick` scope renamed to Vue's `#bkvue-boatpick` so the two
   pickers never share an id. Quotes may be ', " or ` (a whitespace-only minifier may pick another quote): each literal is read whole. */
let bpkCached: string | null = null;
export const BPK_ID = 'bkvue-boatpick';
export function boatPickCss(src?: string): string {
  if (src === undefined && bpkCached !== null) return bpkCached;
  let text = '';
  try {
    const s = src ?? (typeof window.bookingV2BoatPickCSS === 'function' ? Function.prototype.toString.call(window.bookingV2BoatPickCSS) : '');
    const a = s.indexOf('textContent');
    const open = a >= 0 ? s.indexOf('[', a) : -1;
    const close = open >= 0 ? s.indexOf('].join', open) : -1;
    if (open >= 0 && close > open) {
      const body = s.slice(open + 1, close).replace(/\/\*[\s\S]*?\*\//g, '');
      const lits: string[] = [];
      const re = /'((?:[^'\\]|\\.)*)'|"((?:[^"\\]|\\.)*)"|`((?:[^`\\]|\\.)*)`/g;
      let m: RegExpExecArray | null;
      while ((m = re.exec(body))) lits.push((m[1] ?? m[2] ?? m[3] ?? '').replace(/\\(.)/g, '$1'));
      text = lits.join('\n').split('#bkv2-boatpick').join('#' + BPK_ID);
    }
  } catch { text = ''; }
  if (src === undefined) bpkCached = text;
  return text;
}

/* §vue7k · By trip's Compact / Layer skin: legacy's rules live in 08-app.js §btCompact (a closure, not readable as a function), which
   puts them in the page as <style id="btc-css"> at boot. They are scoped `body.btc #view-booking …` / `body.btl #view-booking …` (and
   `#view-booking .btc-nt …` for the Notice table both views use); Vue's copy is the same text with those scopes renamed to Vue's host
   and its own view class, so the choice made on Vue's page drives Vue's page. The few Compact rules inside By trip's own stylesheet
   (bkv2-t2-style, `body.btc #view-booking td.t2-ag …`) are renamed the same way by rescopeBt. */
export const BT_SCOPE = '#bkvue-host .bkvue-bytrip';
export function rescopeBt(text: string): string {
  return text.split('body.btc #view-booking').join(BT_SCOPE + '.btc').split('body.btl #view-booking').join(BT_SCOPE + '.btl');
}
let btcCached = '';
/** legacy's Compact / Layer stylesheet, re-scoped to Vue's By trip ('' while legacy has not put it in the page) */
export function compactCss(src?: string): string {
  if (src === undefined && btcCached) return btcCached;
  let text = '';
  try {
    const s = src ?? (document.getElementById('btc-css')?.textContent || '');
    text = rescopeBt(s).split('#view-booking ').join(BT_SCOPE + ' ');
  } catch { text = ''; }
  if (src === undefined) btcCached = text;
  return text;
}

/* §vue7m · the sales-login header's stylesheet: legacy bookingV2SalesHeadCss() returns a static <style> text scoped to
   `#view-booking `; Vue reads it once and renames the scope to its own page (`#view-booking-vue `). */
let shCached: string | null = null;
export function salesHeadCss(src?: string): string {
  if (src === undefined && shCached !== null) return shCached;
  let text = '';
  try {
    const s = src ?? (typeof window.bookingV2SalesHeadCss === 'function' ? String(window.bookingV2SalesHeadCss()) : '');
    text = s.replace(/^\s*<style[^>]*>/, '').replace(/<\/style>\s*$/, '').split('#view-booking ').join('#view-booking-vue ');
  } catch { text = ''; }
  if (src === undefined) shCached = text;
  return text;
}

/* §vue7l · the invoice document's print rules: the one string legacy's _acctInjectPrintCSS puts in <style id="acct-print-style">
   (`st.textContent='…'`), read out of the function's own source, its ids / class renamed to Vue's document window (#bkvue-doc,
   #bkvue-doc-sheet, body.bkvue-printing) so the two windows never share them. */
let docCached: string | null = null;
export function docPrintCss(src?: string): string {
  if (src === undefined && docCached !== null) return docCached;
  let text = '';
  try {
    const s = src ?? (typeof window._acctInjectPrintCSS === 'function' ? Function.prototype.toString.call(window._acctInjectPrintCSS) : '');
    const a = s.indexOf('textContent');
    const m = a >= 0 ? /textContent\s*=\s*(['"`])((?:(?!\1)[^\\]|\\.)*)\1/.exec(s.slice(a)) : null;
    if (m) text = m[2].replace(/\\(.)/g, '$1').split('acct-doc-modal').join('bkvue-doc').split('acct-doc-sheet').join('bkvue-doc-sheet').split('acct-printing').join('bkvue-printing');
  } catch { text = ''; }
  if (src === undefined) docCached = text;
  return text;
}

/* §vueD1 · the Dashboard's stylesheet: legacy's DV_CSS (04-data-core.js), a static `<style> … </style>` text (no ${…}) that renderDash
   puts at the top of #dash-wrap. It is a top-level const of a classic script, so it is a global binding but not on window: read by
   name, guarded by typeof. The rules are .dv-* classes plus one `#dash-wrap *`, renamed to Vue's host so the Vue page draws with
   the very same rules (one copy; 04-data-core.js unchanged). When the legacy Dashboard is deleted, this text moves into a css file. */
export const DASH_HOST = 'dashvue-host';
let dvCached: string | null = null;
export function dashCss(src?: string): string {
  if (src === undefined && dvCached !== null) return dvCached;
  let text = '';
  try {
    const s = src ?? (typeof DV_CSS === 'string' ? DV_CSS : '');
    const a = s.indexOf('<style>'), b = s.lastIndexOf('</style>');
    text = (a >= 0 && b > a ? s.slice(a + 7, b) : s).split('#dash-wrap').join('#' + DASH_HOST);
  } catch { text = ''; }
  if (src === undefined && text) dvCached = text;
  return text;
}
