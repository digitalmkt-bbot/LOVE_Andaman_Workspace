import { describe, expect, it } from 'vitest';
import { addDays, bars, createdBars, ddRows, execHtml, execX, lineText, listRow, presets, rgLabel, rgOf, type DdAnswer, type LiteBookingDd } from './dayDetail';

const tp = (s: string, ...a: unknown[]): string => s.replace(/\{(\d)\}/g, (_, i) => String(a[+i]));

describe('ranges', () => {
  it('rgOf swaps a reversed range and counts its days', () => { expect(rgOf('2026-12-04', '2026-11-28')).toEqual({ from: '2026-11-28', to: '2026-12-04', days: 7 }); });
  it('presets count from the real today', () => {
    expect(presets('2026-12-04').map((p) => [p.k, p.from, p.to])).toEqual([['d1', '2026-12-04', '2026-12-04'], ['d7', '2026-11-28', '2026-12-04'], ['d30', '2026-11-05', '2026-12-04'], ['mtd', '2026-12-01', '2026-12-04']]);
  });
  it('the big date: one day, a range in one month, across months, across years', () => {
    expect(rgLabel(rgOf('2026-12-04', '2026-12-04'), tp)).toEqual({ num: '4', wk: 'Friday', mo: 'DECEMBER 2026', wide: false });
    expect(rgLabel(rgOf('2026-12-01', '2026-12-04'), tp).num).toBe('1–4');
    expect(rgLabel(rgOf('2026-11-28', '2026-12-04'), tp)).toEqual({ num: '28 Nov – 4 Dec', wk: '7 วัน', mo: '2026', wide: true });
    expect(rgLabel(rgOf('2026-12-30', '2027-01-02'), tp).num).toBe('30 Dec 26 – 2 Jan 27');
  });
  it('addDays across a month', () => { expect(addDays('2026-11-30', 1)).toBe('2026-12-01'); });
});

describe('the list', () => {
  const B: LiteBookingDd[] = [
    { id: 'a', voucher_ref: 'VC-A', status: 'confirmed', agent_id: 'ag', made_at: '2026-12-04T02:00:00Z', is_b2c_legacy: false, owed: 4500, lead_pax: 'Ann', lead_nationality: 'DE', hotel_name: 'Hotel X',
      trips: [{ route_id: 'r1', service_date: '2026-12-06', pax_total: 3, booking_mode: 'charter' }, { route_id: 'r1', service_date: '2026-12-07', pax_total: 3 }] },
    { id: 'b', code: 'BK-B', status: 'cancelled', made_at: '2026-12-04T04:00:00Z', is_b2c_legacy: true, b2c_channel: 'Website', owed: 1200, pickup_area: 'Patong', trips: [{ route_id: 'r9', service_date: '2026-12-05', pax_total: 2 }] },
    { id: 'c', status: 'confirmed', made_at: '2026-12-04T05:00:00Z', is_b2c_legacy: true, internal_free: true, purpose: 'pr_foc', owed: 0, trips: [] },
    { id: 'd', status: 'confirmed', made_at: '2026-12-02T05:00:00Z', owed: 1, trips: [] },
    { id: 'a', status: 'confirmed', made_at: '2026-12-04T02:00:00Z', owed: 1, trips: [] },
  ];
  const rows = ddRows(B, rgOf('2026-12-04', '2026-12-04'), { ag: { name: 'Klook', color: '#1B6AA6' } }, [{ id: 'r1', name: 'Similan', color: '#378ADD' }]);
  it('made in the range, once each, newest first, cancelled kept', () => {
    expect(rows.map((r) => [r.id, r.side, r.cxl])).toEqual([['c', 'b2c', false], ['b', 'b2c', true], ['a', 'b2b', false]]);
  });
  it('a row: the agent / channel chip, the first trip and +N, the company-free label', () => {
    const a = listRow(rows[2], () => '#fff'), b = listRow(rows[1], () => '#fff'), c = listRow(rows[0], () => '#fff');
    expect([a.chip.text, a.chip.bg, a.route, a.charter, a.dt, a.pax, a.sub, a.money]).toEqual(['Klook', '#1B6AA6', 'Similan', true, '6 Dec +1', 6, 'Ann · DE · Hotel X', '฿4,500']);
    expect([b.chip.text, b.chip.bg, b.route, b.vc, b.sub]).toEqual(['Website', '#FDE6EE', 'r9', 'BK-B', '— · Patong']);
    expect([c.intFree, c.intLbl, c.chip.text, c.route]).toEqual([true, 'PR / Influencer', 'B2C', '—']);
  });
});

describe('bars', () => {
  it('money-ranked widths, the top 9, the agent colour else the side colour', () => {
    const b = bars([{ k: 'A', n: 2, pax: 5, val: 20000, col: '#111111' }, { k: 'B', n: 1, pax: 2, val: 5000, col: '' }], '#999', (k) => k + '!', tp);
    expect(b.map((x) => [x.label, x.w, x.c, x.money])).toEqual([['A!', 100, '#111111', '฿20K'], ['B!', 25, '#999', '฿5,000']]);
    expect(b[0].title).toBe('A · 2 ใบ · 5 pax · ฿20,000');
  });
  it('keyed bars: hours 06–23 for one day, every day for a range', () => {
    const one = createdBars({ summary: {} as never, by_created: [{ key: '09', n: 2 }, { key: '13', n: 4 }] }, rgOf('2026-12-04', '2026-12-04'), tp);
    expect(one.length).toBe(18);
    expect([one[3].h, one[7].h, one[0].h, one[0].z, one[0].u, one[1].u, one[3].title]).toEqual([50, 100, 2, true, '06', '', '09:00 · 2 ใบ']);
    const wk = createdBars({ summary: {} as never, by_created: [{ key: '2026-11-30', n: 1 }] }, rgOf('2026-11-28', '2026-12-04'), tp);
    expect(wk.map((x) => x.u)).toEqual(['28', '29', '30', '01', '02', '03', '04']);
  });
});

describe('the Executive Summary and its LINE text', () => {
  const s = { bookings: 3, pax: 9, value: 12000, average: 4000, internal_free: 0, agents: 2, cancelled: 0 };
  const cell = (date: string, route_id: string, o: object) => ({ date, route_id, capacity: 40, booked: 20, available: 20, fill_percent: 50, break_even: 25, need: 5, boats: 1, keyed: 0, state: 'warn', price: 1500, ...o });
  const j: DdAnswer = {
    from: '2026-12-04', to: '2026-12-04', days: 1, b2c: { summary: { ...s, bookings: 1 } }, b2b: { summary: s },
    totals: { bookings: 4, pax: 12, value: 15000, internal_free: 0, cancelled: 0 },
    top_agents: [{ key: 'Klook', n: 2, pax: 6, value: 9000 }], top_route: { key: 'Similan', n: 3, pax: 9, value: 12000 },
    travel: { groups: [{ kind: 'by_end', key: '2026-12-04', n: 1, pax: 2, b2b: 1, b2c: 0, top_routes: [] }, { kind: 'day', key: '2026-12-05', n: 2, pax: 6, b2b: 2, b2c: 0, top_routes: [{ route: 'Similan', n: 2 }] },
      { kind: 'month', key: '2027-01', n: 1, pax: 4, b2b: 0, b2c: 1, top_routes: [{ route: 'Surin', n: 1 }] }], next7: { bookings: 3, pax: 8 }, peak: '2026-12-05', later_bookings: 1 },
    executive: { days: ['2026-12-05', '2026-12-06'], cells: [cell('2026-12-05', 'r1', {}), cell('2026-12-06', 'r1', { available: 0, booked: 40, need: 0, state: 'ok' }), cell('2026-12-05', 'r2', { booked: 0, available: 40, state: 'idle', need: null })],
      totals: { capacity: 80, booked: 60, available: 20, need: 5, short: [cell('2026-12-05', 'r1', {})], idle: [cell('2026-12-05', 'r2', { state: 'idle' })] },
      routes: [{ route_id: 'r1', name: 'Similan Islands', pier: 'tublamu' }, { route_id: 'r2', name: 'Surin', pier: 'tublamu' }], good_routes: ['r1'] },
  };
  const rg = rgOf('2026-12-04', '2026-12-04');
  it('nothing without the server\'s executive block (a range)', () => { expect(execX({ ...j, executive: null }, rg)).toBeNull(); });
  it('the travel months: by-end and the days under their month, later months folded', () => {
    const X = execX(j, rg)!;
    expect(X.travelM.map((m) => [m.k, m.lbl, m.n, m.open, m.days.map((d) => d.lbl)])).toEqual([['<', 'By Fri 4 Dec', 1, true, ['today or earlier']], ['2026-12', 'Dec 2026', 2, true, ['Sat 5 Dec']], ['2027-01', 'Jan 2027', 1, false, []]]);
    expect([X.peak?.lbl, X.later.months, X.good.map((g) => g.name)]).toEqual(['Sat 5 Dec', ['Jan 2027'], ['Similan Islands']]);
  });
  it('the HTML escapes what it is given', () => {
    const X = execX({ ...j, top_agents: [{ key: '<b>x</b>', n: 1, pax: 1, value: 1 }] }, rg)!;
    const html = execHtml(X, rg, (id) => id);
    expect(html).toContain('&lt;b&gt;x&lt;/b&gt;');
    expect(html).not.toContain('<b>x</b>');
  });
  it('the LINE text: keyed, travelling, the 7 days and the to-do list with its codes', () => {
    const t = lineText(execX(j, rg)!, rg, (rid) => (rid === 'r1' ? 'SIM' : 'SUR')).split('\n');
    expect(t[0]).toBe('📋 Booking summary · Fri 4 Dec · LOVE Andaman');
    expect(t).toContain('• 4 bookings · 12 pax · ฿15K');
    expect(t).toContain('  🥇 Klook · ฿9,000 · 2 bk');
    expect(t).toContain('• 🔥 Peak: Sat 5 Dec · 6 pax');
    expect(t).toContain('• ⚪ No bookings yet: 1 departures (not counted)');
    expect(t).toContain('• 🟠 SIM sell 5 more · 20 open · 20/40');
    expect(t).toContain('• ✅ SIM FULL');
    expect(t).toContain('SIM = Similan Islands');
    expect(t).not.toContain('SUR = Surin');
  });
});
