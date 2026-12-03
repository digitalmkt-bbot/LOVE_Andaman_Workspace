/** Dashboard uses the existing DV_CSS rules, scoped to its Vue host. */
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
