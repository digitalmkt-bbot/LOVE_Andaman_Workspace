/* The UI's own words in the staff's language: legacy's laT / laTp (04-data-core.js, Thai → English table when the UI is in
   English). Vue screens use the same table so both tabs read the same; without it the Thai text is shown as written. */
export function t(th: string): string {
  try { return window.laT ? String(window.laT(th)) : th; } catch { return th; }
}
export function tp(th: string, ...args: unknown[]): string {
  try { if (window.laTp) return String(window.laTp(th, ...args)); } catch { /* fall through */ }
  return t(th).replace(/\{(\d+)\}/g, (_, i) => (args[+i] == null ? '' : String(args[+i])));
}
