/* §dashDeck · helpers of the Dashboard's deck look (deckCss.ts): brighter chart colours and the sidebar's light / dark choice. */

/** A programme's colour made vivid for chart bars: same hue, strong saturation, mid lightness (grey stays grey). */
export function vivid(hex: string | null | undefined, fallback = '#1F6BFF'): string {
  let m = String(hex || '').trim().replace('#', '');
  if (m.length === 3) m = m[0] + m[0] + m[1] + m[1] + m[2] + m[2];
  if (!/^[0-9a-fA-F]{6}$/.test(m)) return fallback;
  const r = parseInt(m.slice(0, 2), 16) / 255, g = parseInt(m.slice(2, 4), 16) / 255, b = parseInt(m.slice(4, 6), 16) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
  let h = 0; const l0 = (max + min) / 2;
  const s0 = d === 0 ? 0 : d / (1 - Math.abs(2 * l0 - 1));
  if (d !== 0) h = max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  h *= 60;
  if (s0 < 0.12) return '#' + m.toUpperCase();
  // yellows and cyans read bright already, blues and purples need more light
  const s = Math.max(s0, 0.86), l = h > 40 && h < 200 ? 0.46 : 0.56;
  const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs((h / 60) % 2 - 1)), k = l - c / 2;
  const [R, G, B] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  const to = (v: number): string => ('0' + Math.round((v + k) * 255).toString(16)).slice(-2);
  return ('#' + to(R) + to(G) + to(B)).toUpperCase();
}

/** Bars with no programme colour take these in turn. */
export const VIVID_PAL = ['#1F6BFF', '#FF4B3E', '#10C27A', '#FFA41B', '#00B8D9', '#8B5CF6', '#F0429B', '#7CB518', '#FF7A1A'];
export const CHARTER_VIVID = '#8B5CF6';
