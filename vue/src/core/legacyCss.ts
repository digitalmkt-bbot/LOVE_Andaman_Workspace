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
