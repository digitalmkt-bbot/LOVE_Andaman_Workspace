import { describe, expect, it } from 'vitest';
import { activityOf, b2cActor, staffOf } from './side';
import { sheetFileName } from './exportSheet';
import type { DetailBooking, DetailNames } from './types';

const names: DetailNames = {
  route: new Map([['r1', { id: 'r1', name: 'Similan' }]]), agent: new Map([['a1', 'Klook']]), area: new Map(),
  agentInfo: new Map([['a1', { name: 'Klook', code: 'KLK' }]]), rate: new Map([['rt1', { code: 'RT-A', name: 'Standard' }]]), market: new Map([['m1', 'Europe']]),
};
const b: DetailBooking = {
  id: 's1', external_id: 'BK-1', status: 'confirmed', agent_id: 'a1', rate_type_ref: 'rt1', market: 'm1', market_sub: 'DE', voucher_ref: 'VC1',
  booking_date: '2026-12-01', created_by: 'mai', confirmed_by: 'mai', payment_method: 'invoice', payment_net_days: 15,
  price_seat: 1000, price_addon: 200, owed: 1200,
  trips: [{ route_id: 'r1', service_date: '2026-12-05', subtotal: 1000, pax: { ad_fr: 2, foc: 1 } }],
  add_ons: [{ type: 'x', label: 'Snorkel', qty: 2, amount: 200 }],
};

describe('staffOf', () => {
  it('the facts, the price lines and the total', () => {
    const c = staffOf(b, names);
    expect(c.rows.map((r) => [r.label, r.value, r.sub])).toEqual([
      ['Agent', 'Klook', 'KLK'], ['Rate type', 'RT-A', 'Standard'], ['Voucher ref', 'VC1', ''], ['Booked', '01 DEC 2026', '4 days ahead · Europe / DE'],
      ['Submitted by', 'mai', ''], ['Confirmed by', 'mai', ''], ['Payment', 'invoice · Net 15 days', ''],
    ]);
    expect(c.price.map((p) => [p.label, p.value])).toEqual([['Similan', '฿1,000'], ['Snorkel', '฿200'], ['Total', '฿1,200']]);
    expect(c.pax).toBe('3 pax · 2A · 0C · 0I · 1 FOC');
  });
  it('lines that do not add up say so (Not itemised)', () => {
    expect(staffOf({ ...b, owed: 1500 }, names).price.find((p) => p.label === 'Not itemised')?.value).toBe('+฿300');
  });
});

describe('activityOf', () => {
  it('the server history newest first, plus the FOC and cancel events it does not carry', () => {
    const e = activityOf({ ...b, created_at: '2026-12-01T08:00:00', approvals: [{ kind: 'foc', status: 'pending', foc_count: 1, requested_at: '2026-12-01T09:00:00', requested_by: 'nok' }] },
      [{ at: '2026-12-01T08:00:00', tag: 'Created', by: 'mai' }, { at: '2026-12-02T10:00:00', tag: 'Edited', text: 'Pickup', by: '—' }]);
    expect(e.map((x) => [x.title, x.detail, x.by])).toEqual([['Edited', 'Pickup', ''], ['FOC requested', '1 pax', 'nok'], ['Created', '', 'mai']]);
  });
  it('before the history answers: the booking Created line (made_at)', () => {
    expect(activityOf({ ...b, made_at: '2026-12-01T08:00:00' }, null).map((x) => x.title)).toEqual(['Created']);
  });
});

it('a B2C sync login reads as the person who submitted it', () => {
  expect(b2cActor({ ...b, external_id: 'b2c_X_1', created_by: 'Somchai' }, 'lk_service')).toBe('Somchai (B2C)');
  expect(b2cActor(b, 'lk_service')).toBe('lk_service');
});
it('sheet file name', () => { expect(sheetFileName('VC 1/2', 'agent', 'pdf')).toBe('VC-1-2-agent-copy.pdf'); });
