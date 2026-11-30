/* Matrix cell colour (legacy bookingV2MxHeat / bookingV2Mix, §mxRead): a cell is shaded against its own row's lowest and
   highest day, not a fixed scale, so a quiet day of a big programme looks quiet. Display only. */

/** the programme colour mixed with white · t=0 white, t=1 the full colour */
export function mix(hex: string, t: number): string {
  let h = String(hex || '#5B6670').replace('#', '');
  if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
  if (!/^[0-9a-f]{6}$/i.test(h)) h = '5B6670';
  const f = (i: number) => Math.round(255 + (parseInt(h.substr(i * 2, 2), 16) - 255) * t);
  return `rgb(${f(0)},${f(1)},${f(2)})`;
}

export function heat(v: number, lo: number, hi: number, color: string, fade = false): { background: string; color: string } {
  let t = hi <= lo ? 0.55 : 0.14 + 0.72 * ((v - lo) / (hi - lo));
  if (fade) t *= 0.45;
  return { background: mix(color, t), color: t > 0.55 && !fade ? '#fff' : '#26313B' };
}
