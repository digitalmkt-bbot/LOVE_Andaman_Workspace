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
    const s = src ?? (typeof window.bookingV2RenderTab2 === 'function' ? Function.prototype.toString.call(window.bookingV2RenderTab2) : '');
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
