import { describe, expect, it } from 'vitest';
import { ago, bkDay, bkTs, dateShort, dvInk, feedHead, feedRows, mShort, type LiteBooking } from './live';

const NOW = Date.parse('2026-12-04T05:00:00Z');   // 12:00 in Bangkok
const bk = (i: number, o: Partial<LiteBooking> = {}): LiteBooking => ({
  id: 'b' + i, voucher_ref: 'VC' + i, status: 'confirmed', agent_id: 'a1', made_at: new Date(NOW - i * 60000 - 30000).toISOString(),
  is_b2c_legacy: false, owed: 1000 * i, trips: [{ route_id: 'r1', service_date: '2026-12-06', pax: { ad_fr: 2, chd_fr: 1 } as never }], ...o,
});
const agents = { a1: { name: 'Klook', color: '#1B6AA6' }, a2: { name: '', code: 'GYG', color: null } };
const routes = [{ id: 'r1', name: 'Similan by Speedboat', color: '#378ADD' }];

describe('time and money helpers', () => {
  it('bkTs: made_at, else created_at, else booked_at, else the booking date at noon', () => {
    expect(bkTs({ id: 'x', made_at: '2026-12-04T01:00:00Z', created_at: '2026-12-01T00:00:00Z' })).toBe(Date.parse('2026-12-04T01:00:00Z'));
    expect(bkTs({ id: 'x', booked_at: '2026-12-02T00:00:00Z' })).toBe(Date.parse('2026-12-02T00:00:00Z'));
    expect(bkTs({ id: 'x', booking_date: '2026-12-03' })).toBe(Date.parse('2026-12-03T12:00:00'));
    expect(bkTs({ id: 'x' })).toBe(0);
  });
  it('bkDay is the Bangkok day', () => {
    expect(bkDay({ id: 'x', made_at: '2026-12-03T18:30:00Z' })).toBe('2026-12-04');
    expect(bkDay({ id: 'x', made_at: '2026-12-03T16:30:00Z' })).toBe('2026-12-03');
  });
  it('ago / mShort / dateShort / dvInk', () => {
    expect([ago(NOW - 30000, NOW), ago(NOW - 150000, NOW), ago(NOW - 3 * 3600e3, NOW), ago(NOW - 50 * 3600e3, NOW), ago(0, NOW)]).toEqual(['30s', '2m', '3h', '2d', '']);
    expect([mShort(850), mShort(61500), mShort(1250000)]).toEqual(['฿850', '฿62k', '฿1.3M']);
    expect(dateShort('2026-12-06')).toBe('6 Dec');
    expect(dvInk('#F6C445')).toBe('#b59032');   // darkened twice until it reads on white
    expect(dvInk('#1B6AA6')).toBe('#1b6aa6');
    expect(dvInk('')).toBe('#2c2c2a');
  });
});

describe('feedRows', () => {
  it('the side\'s newest 12, rejected left out, cancelled struck, every head of every trip', () => {
    const all = Array.from({ length: 15 }, (_, i) => bk(i + 1));
    all.push(bk(0, { status: 'rejected' }), bk(16, { status: 'cancelled' }), bk(17, { is_b2c_legacy: true }));
    const rows = feedRows(all, 'b2b', agents, routes, [], () => '#fff', NOW);
    expect(rows.length).toBe(12);
    expect(rows.map((r) => r.id).slice(0, 3)).toEqual(['b1', 'b2', 'b3']);
    expect(rows.some((r) => r.id === 'b0' || r.id === 'b17')).toBe(false);
    expect([rows[0].pax, rows[0].money, rows[0].isNew, rows[0].ago, rows[0].date, rows[0].route]).toEqual([3, '฿1,000', true, '1m', '6 Dec', 'Similan by Speedboat']);
    const cx = feedRows([bk(16, { status: 'cancelled' })], 'b2b', agents, routes, [], () => '#fff', NOW)[0];
    expect(cx.cx).toBe(true);
  });
  it('chips: an agent\'s own colour, a neutral one without, the B2C chip', () => {
    const [a] = feedRows([bk(1)], 'b2b', agents, routes, [], () => '#ffffff', NOW);
    expect(a.mark).toEqual({ text: 'Klook', bg: '#1B6AA6', ink: '#ffffff', title: 'Klook' });
    const [b] = feedRows([bk(1, { agent_id: 'a2' })], 'b2b', agents, routes, [], () => '#ffffff', NOW);
    expect(b.mark).toEqual({ text: 'GYG', bg: '#F2EFEA', ink: '#5f5c56', title: 'GYG' });
    const [c] = feedRows([bk(1, { is_b2c_legacy: true, agent_id: null })], 'b2c', agents, routes, [], () => '#ffffff', NOW);
    expect(c.mark).toEqual({ text: 'B2C / Walk-in', bg: '#FDE6EE', ink: '#8C2D52', title: null });
  });
  it('a long voucher is cut at 18; the other trips counted as +N', () => {
    const [r] = feedRows([bk(1, { voucher_ref: 'LONGVOUCHER-1234567890', trips: [{ route_id: 'r1', service_date: '2026-12-06', pax_total: 4 }, { route_id: 'r1', service_date: '2026-12-07', pax_total: 4 }] })],
      'b2b', agents, routes, [], () => '#fff', NOW);
    expect([r.vc, r.vcFull, r.more, r.pax]).toEqual(['LONGVOUCHER-12345…', 'LONGVOUCHER-1234567890', 1, 8]);
  });
  it('uses the LOVE logo for synced identities only, matching the legacy feed', () => {
    const all = [
      bk(1, { id: 'booking_uuid', external_id: 'b2c_LOV-123_1', is_b2c_legacy: true }),
      bk(2, { id: 'lg_b2c_LOV-456_1', external_id: 'b2c_LOV-456_1', is_b2c_legacy: true }),
      bk(3, { id: 'b2c_LOV-789_1', is_b2c_legacy: true }),
      bk(4, { agent_id: null, is_b2c_legacy: true }),
      bk(5, { id: 'b2c_old', external_id: 'manual_booking', is_b2c_legacy: true }),
    ];
    expect(feedRows(all, 'b2c', agents, routes, [], () => '#fff', NOW).map(r => r.loveAndaman)).toEqual([true, true, true, false, false]);
    expect(feedRows([bk(1)], 'b2b', agents, routes, [], () => '#fff', NOW)[0].loveAndaman).toBe(false);
  });
});

describe('feedHead', () => {
  it('the figures are the server\'s; the titles list the day\'s counted bookings (not cancelled, not company-free, not the other side)', () => {
    const day = [bk(1), bk(2, { status: 'cancelled' }), bk(3, { internal_free: true }), bk(4, { is_b2c_legacy: true }), bk(5, { made_at: '2026-12-02T05:00:00Z' })];
    const h = feedHead({ bookings: 7, pax: 37, value: 61500, average: 8786, agents: 5, internal_free: 1 }, day, 'b2b', '2026-12-04', (x) => x);
    expect([h.n, h.pax, h.money, h.free, h.last]).toEqual([7, 37, '฿62k', 1, '5']);
    expect(h.countTitle).toBe('นับตามเวลาที่ใบเข้าระบบ · VC1 1,000 บาท');
    expect(h.moneyTitle).toBe('1,000 บาท = VC1 1,000');
    expect(feedHead({ bookings: 2, pax: 4, value: 5000, average: 2500, agents: 0, internal_free: 0 }, [], 'b2c', '2026-12-04', (x) => x).last).toBe('฿3k');
    expect(feedHead(null, [], 'b2c', '2026-12-04', (x) => x).countTitle).toBe('นับตามเวลาที่ใบเข้าระบบ · ยังไม่มีใบเข้ามา');
  });
});
