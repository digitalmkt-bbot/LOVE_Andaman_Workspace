import { describe, expect, it } from 'vitest';
import { monthLabel, monthShift, rowView, statusLabel } from './format';
import { pageParams } from '../stores/useBookingList';

const names = { agent: new Map([['a1', 'Klook']]), rate: new Map([['rt1', 'RT-STD']]), route: new Map([['r1', 'Similan Islands Early'], ['r2', 'Surin Trip']]) };

describe('rowView', () => {
  it('an agent booking: its legacy id, agent and rate names, pax split, total', () => {
    const v = rowView({ id: 's1', external_id: 'BK-1', status: 'confirmed', agent_id: 'a1', rate_type_ref: 'rt1', total: 4500,
      trips: [{ route_id: 'r1', service_date: '2026-12-03', pax: { ad_fr: 2, ad_th: 1, chd: 1, foc: 1 } }] }, names);
    expect(v).toMatchObject({ key: 'BK-1', code: 'BK-1', agentName: 'Klook', agentSub: 'RT-STD', tripSummary: 'Similan Islands Early',
      travelDate: '2026-12-03', paxTotal: 5, paxBreak: '3A · 1C · 0I · 1 FOC', focCount: 1, total: 4500 });
  });
  it('a B2C booking shows its display code and B2C as the agent', () => {
    const v = rowView({ id: 's2', external_id: 'b2c_LOV-1_1', display_code: 'LOV-1-1', status: 'quote', trips: [] }, names);
    expect(v).toMatchObject({ isB2C: true, code: 'LOV-1-1', agentName: 'B2C', agentSub: 'B2C · Direct' });
  });
  it('several trips: "N trips · first words"', () => {
    const v = rowView({ id: 's3', status: 'confirmed', trips: [{ route_id: 'r1' }, { route_id: 'r2' }] }, names);
    expect(v.tripSummary).toBe('2 trips · Similan + Surin');
  });
});

describe('pageParams (legacy 75-ops-booking-list.js)', () => {
  const base = { month: '2026-12', land: false, status: 'all' as const, q: '', sort: 'activity' as const, page: 1, size: 200 as const };
  it('a month page', () => expect(pageParams(base)).toEqual({ limit: 200, offset: 0, travel_month: '2026-12', land: 'false', sort: 'activity' }));
  it('a search reaches every month', () => expect(pageParams({ ...base, q: 'guest' })).toEqual({ limit: 200, offset: 0, q: 'guest', land: 'false', sort: 'activity' }));
  it('pills and created order', () => {
    expect(pageParams({ ...base, status: 'b2c' }).b2c).toBe('true');
    expect(pageParams({ ...base, status: 'pending_foc' }).pending_foc).toBe('true');
    expect(pageParams({ ...base, status: 'confirmed' }).status).toBe('confirmed');
    expect(pageParams({ ...base, sort: 'created' })).toMatchObject({ order: 'desc' });
  });
  it('page 3 of 50', () => expect(pageParams({ ...base, page: 3, size: 50 })).toMatchObject({ limit: 50, offset: 100 }));
});

describe('labels', () => {
  it('months and statuses', () => {
    expect(monthLabel('2026-12')).toBe('December 2026');
    expect(monthLabel('2026-12', true)).toBe('Dec 26');
    expect(monthLabel('all')).toBe('All time');
    expect(monthShift('2026-01', -1)).toBe('2025-12');
    expect(statusLabel('pending_foc')).toBe('Pending FOC');
  });
});
