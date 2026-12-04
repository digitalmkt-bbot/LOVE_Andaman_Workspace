/** Reuse the staff UI's existing translation table. */
export function t(th: string): string {
  try { return window.laT ? String(window.laT(th)) : th; } catch { return th; }
}
export function tp(th: string, ...args: unknown[]): string {
  try { if (window.laTp) return String(window.laTp(th, ...args)); } catch { /* fall through */ }
  return t(th).replace(/\{(\d+)\}/g, (_, i) => (args[+i] == null ? '' : String(args[+i])));
}
