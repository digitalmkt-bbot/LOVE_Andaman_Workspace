import { describe, expect, it } from 'vitest';
import { cxwBanner, cxwIsB2cKey, cxwNeed, cxwRowOf, cxwRowOfDetail, reasonBody, reasonProblem, reportView, swapNotices, type CancelReport, type CxwBooking, type CxwDetail } from './cancellations';

const report = (o: Partial<CancelReport> = {}): CancelReport => ({
  from: null, to: null, all_time: true, empty: false, bookings_in_period: 40, cancellations: 5, partial_cancels: 2, cancel_rate_pct: 12.5,
  no_shows: 1, no_show_rate_pct: 2.5, pax_cancelled: 17, pax_full: 14, pax_partial: 3, fees: 4500.4,
  by_reason: [
    { code: 'weather', label: 'Weather (สภาพอากาศ)', group: 'operator', count: 1, pax: 2, fee: 0 },
    { code: 'guest', label: 'Guest request (ลูกค้าขอยกเลิก)', group: 'customer', count: 4, pax: 12, fee: 4500.4 },
  ],
  fault: { customer: 4, operator: 1, other: 0, total: 5, customer_pct: 80, operator_pct: 20, other_pct: 0 },
  by_month: [{ month: '2026-10', count: 2 }, { month: '2026-11', count: 4 }, { month: '—', count: 1 }],
  by_agent: [{ agent_id: null, name: 'B2C', count: 3 }, { agent_id: 'a1', name: 'Klook', count: 2 }, { agent_id: 'a2', name: '', count: 1 }],
  ...o,
});

describe('reportView (legacy ops/73 cards from the server answer)', () => {
  it('draws the four KPIs with legacy words', () => {
    const v = reportView(report());
    expect(v.kpis.map((k) => [k.label, k.value, k.sub])).toEqual([
      ['Cancellations', '5', '12.5% of 40 · +2 partial'], ['Pax cancelled', '17', '14 full · 3 partial'],
      ['No-show rate', '2.5%', '1 no-show'], ['Fees collected', '฿4,500', 'cancellation charges'],
    ]);
    const plain = reportView(report({ partial_cancels: 0, pax_partial: 0 }));
    expect(plain.kpis[0].sub).toBe('12.5% of 40');
    expect(plain.kpis[1].sub).toBe('seats released');
  });
  it('sorts reasons by count, bars against the biggest, colours by fault side', () => {
    const v = reportView(report());
    expect(v.reasons.map((r) => [r.code, r.width, r.color, r.figures])).toEqual([
      ['guest', 100, '#A32D2D', '4 · 12 pax · ฿4,500'], ['weather', 25, '#185FA5', '1 · 2 pax · ฿0'],
    ]);
  });
  it('names B2C / Walk-in, falls back to the id, keeps 8 agents; months bar against the biggest', () => {
    const v = reportView(report({ by_agent: Array.from({ length: 10 }, (_, i) => ({ agent_id: 'a' + i, name: 'A' + i, count: 10 - i })) }));
    expect(v.agents.length).toBe(8);
    expect(reportView(report()).agents.map((a) => a.name)).toEqual(['B2C / Walk-in', 'Klook', 'a2']);
    expect(reportView(report()).months.map((m) => m.width)).toEqual([50, 100, 25]);
  });
});

const row = (o: Partial<CxwBooking> = {}): CxwBooking => ({ id: 'srv-1', external_id: 'b2c_LOV-1_1', version: 3, code: 'b2c_LOV-1_1', voucher_ref: null, lead_pax: 'Ann',
  agent_id: 'a_b2c', b2c: true, last_date: '2026-11-20', route_id: 'r1', route_name: 'Similan', pax: 4, cancelled_at: '2026-11-10T03:00:00Z', ...o });

describe('§cxWhy', () => {
  it('cxwNeed: cancelled with no category only', () => {
    expect(cxwNeed({ status: 'cancelled', cancellation: null })).toBe(true);
    expect(cxwNeed({ status: 'cancelled', cancellation: { category: null } })).toBe(true);
    expect(cxwNeed({ status: 'cancelled', cancellation: { category: 'guest' } })).toBe(false);
    expect(cxwNeed({ status: 'cancelled_weather', cancellation: null })).toBe(false);
    expect(cxwNeed({ status: 'rejected' })).toBe(false);
  });
  it('the bar: count, pax, B2C count; none when the list is empty', () => {
    expect(cxwBanner({ count: 0, pax: 0, b2c_count: 0, bookings: [] })).toBeNull();
    expect(cxwBanner({ count: 2, pax: 6, b2c_count: 1, bookings: [row(), row({ id: 'srv-2', b2c: false, pax: 2 })] })).toEqual({
      title: '2 ใบ (6 คน) ถูกยกเลิกแต่ยังไม่ระบุเหตุผล', sub: '1 ใบยกเลิกจาก B2C · ต้องระบุให้ครบ รายงานยกเลิกจึงจะอ่านได้' });
    expect(cxwBanner({ count: 1, pax: 2, b2c_count: 0, bookings: [row({ b2c: false, pax: 2 })] })?.sub).toBe('ต้องระบุให้ครบ รายงานยกเลิกจึงจะอ่านได้');
  });
  it('dialog rows from the list and from the open booking', () => {
    expect(cxwRowOf(row())).toEqual({ serverId: 'srv-1', version: 3, key: 'b2c_LOV-1_1', ref: 'b2c_LOV-1_1', lead: 'Ann', b2c: true, lastDate: '2026-11-20', route: 'Similan', pax: 4, when: '2026-11-10' });
    const b: CxwDetail = { id: 'srv-9', external_id: 'BK-9', version: 7, code: 'BK-9', voucher_ref: 'VC-9', lead_pax: 'Bo', status: 'cancelled',
      trips: [{ route_id: 'r1', service_date: '2026-11-02', pax: { ad_fr: 2, chd_fr: 1 } }, { route_id: 'r2', service_date: '2026-11-03', pax: { ad_fr: 2 } }], cancellation: { at: '2026-10-30T01:00:00Z' } };
    expect(cxwRowOfDetail(b, undefined, (id) => (id === 'r1' ? 'Similan' : id))).toEqual({ serverId: 'srv-9', version: 7, key: 'BK-9', ref: 'VC-9', lead: 'Bo', b2c: false, lastDate: '2026-11-03', route: 'Similan', pax: 5, when: '2026-10-30' });
    expect(cxwRowOfDetail(b, row(), () => '')).toEqual(cxwRowOf(row()));
    expect(cxwIsB2cKey({ id: 'srv', external_id: 'b2c_X' })).toBe(true);
    expect(cxwIsB2cKey({ id: 'srv', external_id: 'BK-1' })).toBe(false);
  });
  it('the checks and the body legacy cxwSave sends', () => {
    expect(reasonProblem('', '')).toBe('Please choose a cancellation reason.');
    expect(reasonProblem('other', '  ')).toBe('Please add a note for "Other".');
    expect(reasonProblem('other', 'x')).toBe('');
    expect(reasonBody('guest', '  ')).toEqual({ category: 'guest' });
    expect(reasonBody('other', ' late ')).toEqual({ category: 'other', note: 'late' });
  });
});

describe('swapNotices (legacy bkSwBanner)', () => {
  const nm = (id: string) => ({ b1: 'Andaman 1', b2: 'Andaman 2' } as Record<string, string>)[id] || id || '-';
  const rows = [
    { boat_id: 'b3', service_date: '2026-11-05', mid_trip_swap: null },
    { boat_id: 'b1', service_date: '2026-11-05', mid_trip_swap: { to: 'b2', moved: { 'BK-1': 3 }, stay: { 'BK-2': 2 }, cause: 'engine', t1: '13:10', t2: '13:55', note: 'calm sea' } },
  ];
  it('a moved booking: back with the rescue boat, the wait, the note', () => {
    expect(swapNotices(['2026-11-05', '2026-11-06'], rows, ['BK-1', 'srv-1'], nm)).toEqual([
      { date: '2026-11-05', from: 'b1', text: 'Andaman 1 เสียกลางทาง (engine) · ลูกค้ากลับด้วย Andaman 2 3 คน · รอเรือ 45 นาที · calm sea' }]);
  });
  it('a booking that stayed; a booking the record does not name', () => {
    expect(swapNotices(['2026-11-05'], rows, ['BK-2'], nm)[0].text).toBe('Andaman 1 เสียกลางทาง (engine) · ลูกค้าอยู่กับ Andaman 1 · รอเรือ 45 นาที · calm sea');
    expect(swapNotices(['2026-11-05'], rows, ['BK-3'], nm)).toEqual([]);
  });
});
