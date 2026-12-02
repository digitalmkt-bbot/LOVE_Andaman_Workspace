/* §vue7m · the Transfer / City Tour page's "other programmes" section (legacy 08-app.js _btOtherSection, §btOther): the programmes that
   need no boat, below the boards, one block per route (earliest departure first) with a small table. Only the web's (B2C) bookings
   show unless "แสดงทั้งหมด" is on (legacy window._btOtherShowAll). Read from the day's bookings and the catalogue, as the trip tables. */
import type { Rows } from './bytrip';
import { availOf, familyOf, routeOf, type DayInput, type DayRow } from './bytrip';
import { agentColour, agentInk } from './agColor';

const CXL = ['cancelled', 'rejected', 'cancelled_weather'];
const paxOf = (r: DayRow): number => r.pax.ad + r.pax.chd + r.pax.inf + r.pax.foc;
/** legacy laIsB2C as ops/66 wraps it: the server's is_b2c_legacy flag on the booking; without it, legacy's own reading (a b2c_ booking,
    the house account a_b2c, a B2C channel) */
export function isB2C(r: DayRow): boolean {
  const b = r.bk as DayRow['bk'] & { channel_type?: string | null; b2c_channel?: string | null; is_b2c_legacy?: boolean | null };
  if (b.is_b2c_legacy != null) return !!b.is_b2c_legacy;
  return /^b2c_/.test(String(b.external_id || b.id || '')) || b.channel_type === 'b2c' || !!b.b2c_channel || b.agent_id === 'a_b2c';
}
export interface OtherRow {
  bkKey: string; voucher: string; b2c: boolean; agent: { name: string; color: string; ink: string } | null; agentText: string; agentId: string;
  lead: string; pend: boolean; pax: { ad: number; chd: number; inf: number; foc: number }; time: string; pickup: string; zone: string; veh: string; sreq: string; pay: string; total: string;
}
export interface OtherBlock { rid: string; name: string; color: string; time: string; cap: string | null; pax: number; rows: OtherRow[]; hidden: { n: number; pax: number } | null }
export interface OtherVM { title: string; n: number; b2cPax: number; otherPax: number; nOther: number; showAll: boolean; blocks: OtherBlock[] }

export function otherSection(inp: DayInput, rows: Rows, showAll: boolean): OtherVM | null {
  const { cat, names } = inp;
  const land = (rid: string): boolean => routeOf(cat, rid)?.kind === 'land';
  const live = rows.shown.filter((r) => land(r.routeId) && !CXL.includes(r.bk.status) && !r.ovnHold);
  if (!live.length) return null;
  let b2cPax = 0, otherPax = 0, nOther = 0;
  live.forEach((r) => { const p = paxOf(r); if (isB2C(r)) b2cPax += p; else { otherPax += p; nOther++; } });
  const by: Record<string, DayRow[]> = {};
  live.forEach((r) => { (by[r.routeId] = by[r.routeId] || []).push(r); });
  const time = (rid: string): string => (routeOf(cat, rid)?.times || [])[0] || '';
  const rids = Object.keys(by).sort((a, b) => (time(a) || '99:99').localeCompare(time(b) || '99:99') || a.localeCompare(b));
  const row = (r: DayRow): OtherRow => {
    const b = r.bk, b2c = isB2C(r), ag = b.agent_id ? names.agents[b.agent_id] : undefined;
    const lines = String(b.notes || '').split('\n').map((s) => s.trim()).filter(Boolean);
    const veh = lines.length && /×\s*\d/.test(lines[0]) ? lines[0] : '';
    const c = b.agent_id ? agentColour(b.agent_id, ag?.color) : '';
    const tot = Number(r.t?.subtotal || b.total || 0);
    return {
      bkKey: b.external_id || b.id, voucher: b.voucher_ref || b.external_id || b.id, b2c, agentId: b.agent_id || '',
      agent: !b2c && b.agent_id ? { name: ag?.name || '—', color: c, ink: agentInk(c) } : null, agentText: b2c ? 'B2C' : (ag?.name || '—'),
      lead: b.lead_pax || '—', pend: b.status === 'pending_approval', pax: r.pax, time: r.pickupTime || '', pickup: b.hotel_name || '',
      zone: b.pickup_area || b.pickup_zone || '', veh, sreq: (veh ? lines.slice(1) : lines).join(' · '),
      // legacy's Pay cell reads bk.paymentStatus, which operation-backend never sets (ops/30-ops-money.js): empty on both
      pay: '', total: tot ? '฿' + tot.toLocaleString() : '',
    };
  };
  const blocks = rids.map((rid): OtherBlock => {
    const list = by[rid], rt = routeOf(cat, rid), oth = list.filter((r) => !isB2C(r)), shown = showAll ? list : list.filter(isB2C);
    const a = availOf(inp, rid);
    const capped = !!a && !a.unlimited && +(a.deployed_capacity || 0) > 0;
    return {
      rid, name: rt?.name || rid, color: rt?.color || '#5B289A', time: time(rid), cap: capped ? (+a!.booked_pax || 0) + (+a!.locked_pax || 0) + '/' + (+a!.deployed_capacity! || 0) : null,
      pax: list.reduce((s, r) => s + paxOf(r), 0), rows: shown.map(row),
      hidden: !showAll && oth.length ? { n: oth.length, pax: oth.reduce((s, r) => s + paxOf(r), 0) } : null,
    };
  });
  const fams = [...new Set(rids.map((rid) => familyOf(cat, inp.srv, rid)?.name || '').filter(Boolean))];
  return { title: fams.length ? fams.join(' / ').toUpperCase() : 'OTHER', n: rids.length, b2cPax, otherPax, nOther, showAll, blocks };
}
