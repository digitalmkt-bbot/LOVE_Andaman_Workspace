import { describe, expect, it } from 'vitest';
import { focOf, pickupText, tripPickup, vcDate, voucherOf } from './voucher';
import type { DetailBooking, DetailNames } from './types';

const names: DetailNames = {
  route: new Map([['r1', { id: 'r1', name: 'Similan Islands', color: '#123456', times: ['08:30'], pier: 'tublamu' }], ['r0', { id: 'r0', name: 'Surin', pier: 'tublamu' }]]),
  agent: new Map([['a1', 'Klook']]),
  area: new Map([['nt1', { name: 'Tub Lamu pier', zone: 'NoTransfer' }], ['k1', { name: 'Khao Lak', zone: 'KL' }]]),
};
const base: DetailBooking = {
  id: 'srv1', external_id: 'BK-1', status: 'confirmed', agent_id: 'a1', voucher_ref: 'VC9', lead_pax: 'Ann', lead_phone: '081',
  hotel_name: 'JW', pickup_area_id: 'k1', pickup_area: 'Khao Lak', pickup_zone: 'KL', confirmed_at: '2026-12-01T09:05:00', confirmed_by: 'mai',
  price_seat: 3000, price_addon: 500, owed: 3500, payment_method: 'invoice', payment_net_days: 15,
  trips: [{ id: 't1', route_id: 'r1', service_date: '2026-12-05', booking_mode: 'seat', pax: { ad_fr: 2, chd_th: 1 }, pickup_time: '07:15', pickup_time_end: '07:30' }],
  passengers: [{ name: 'Bob', type: 'AD', nationality: 'DE' }], addon_summary: ['Longtail Join'],
};

describe('voucherOf', () => {
  it('the agent copy: codes, agent, lead, trip, pickup, billing that adds up', () => {
    const v = voucherOf(base, names, 'agent');
    expect(v).toMatchObject({ code: 'BK-1', vref: 'VC9', status: 'Confirmed', when: '01 DEC 2026', whenTime: '09:05', by: 'mai', agentName: 'Klook', lead: 'Ann', paxAll: 3, services: ['Longtail Join'] });
    expect(v.leadBits).toEqual(['081', '3 guests']);
    expect(v.trips[0]).toMatchObject({ routeName: 'Similan Islands', color: '#123456', date: '05 DEC 2026', dow: 'Saturday', pier: 'Tub Lamu', departs: '08:30', self: false, time: '07:15-07:30' });
    expect(v.trips[0].pax).toEqual({ ad: 2, chd: 1, inf: 0, foc: 0, total: 3 });
    expect(v.billing).toEqual({ rows: [{ label: 'Seat rates', amount: '฿3,000', tone: '' }, { label: 'Add-ons', amount: '฿500', tone: '' }], total: '฿3,500', pill: 'INVOICE · NET 15' });
    expect(v.guests.map((g) => g.name + g.tag)).toEqual(['Ann(lead)', 'Bob']);
  });
  it('lines that do not add up to the total are left out (legacy)', () => {
    expect(voucherOf({ ...base, owed: 9999 }, names, 'agent').billing?.rows).toEqual([]);
  });
  it('the guest copy has no billing', () => {
    expect(voucherOf(base, names, 'guest').billing).toBeNull();
  });
  it('a self-arrive trip with no time asks the pickup-area table, and prints what it answered', () => {
    const b = { ...base, pickup_area_id: 'nt1', pickup_zone: 'NoTransfer', hotel_name: '', trips: [{ ...base.trips![0], pickup_time: null, pickup_time_end: null }] };
    let v = voucherOf(b, names, 'agent');
    expect(v.trips[0]).toMatchObject({ self: true, time: '', askTime: { route_id: 'r1', area_id: 'nt1', date: '2026-12-05' } });
    v = voucherOf(b, names, 'agent', { 'r1|nt1|2026-12-05': 'Before 08:00 at pier' });
    expect(v.trips[0].time).toBe('Before 08:00');
  });
  it('a private van on a No-Transfer seat is a pickup, not self-arrive', () => {
    const b = { ...base, add_ons: [{ type: 'transfer-r1-KL-van', qty: 1 }], trips: [{ ...base.trips![0], zone: 'NoTransfer' }] };
    expect(voucherOf(b, names, 'agent').trips[0].self).toBe(false);
  });
  it('the final pickup ops set wins over the booked one', () => {
    expect(tripPickup({ route_id: 'r1', pickup_time: '07:00', operations: { pickup_time_final: '06:45' } })).toBe('06:45');
    expect(pickupText(null, '08:30', true)).toBe('Before 08:30 at pier');
  });
  it('a route upgrade in force is noted on the trip', () => {
    const t = { ...base.trips![0], operations: { upgrade: { from_route_id: 'r0', to_route_id: 'r1', to_date: '2026-12-05', reason: 'boat change', charge: 200, kind: 'fill' } } };
    expect(voucherOf({ ...base, trips: [t] }, names, 'agent').trips[0].upgrade).toBe('⤴ Upgrade จาก Surin · boat change · +฿200');
  });
  it('B2C: booked by Direct booking, the paid status as the pill', () => {
    const v = voucherOf({ ...base, external_id: 'b2c_LOV-1_1', display_code: 'LOV-1', agent_id: 'a_b2c', voucher_ref: '', payment_paid_status: 'paid' }, names, 'agent');
    expect(v).toMatchObject({ code: 'LOV-1', isB2C: true, agentName: 'Direct booking' });
    expect(v.billing?.pill).toBe('PREPAID');
  });
});

describe('focOf', () => {
  it('the pending FOC approval, else the last one decided', () => {
    const b = { ...base, foc_reason: 'guide', approvals: [{ kind: 'foc', status: 'rejected', foc_count: 1, note: 'no' }, { kind: 'foc', status: 'pending', foc_count: 2, requested_by: 'x' }] };
    expect(focOf(b)).toMatchObject({ status: 'pending', count: 2, reason: 'guide', requestedBy: 'x' });
    expect(focOf({ ...b, approvals: [b.approvals[0]] })).toMatchObject({ status: 'rejected', rejectReason: 'no' });
    expect(focOf(base)).toBeNull();
  });
  it('a pending_foc booking with no entry (imported) counts its FOC seats', () => {
    expect(focOf({ ...base, status: 'pending_foc', trips: [{ route_id: 'r1', pax: { foc: 2, foc_th: 1 } }] })?.count).toBe(3);
  });
});

it('vcDate', () => { expect(vcDate('2026-01-09')).toBe('09 JAN 2026'); expect(vcDate('')).toBe(''); });
