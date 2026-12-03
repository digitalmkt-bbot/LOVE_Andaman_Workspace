import { describe, expect, it } from 'vitest';
import { boatRows, dateParts, dayKpi, moneyShort, pierRows, shiftDay, todo, type DashAnswer, type DashSummary } from './dashboard';
import { dashCss } from '../core/legacyCss';

const summary = (o: Partial<DashSummary> = {}): DashSummary => ({
  total_capacity: 740, booked_pax: 130, pending_approval_pax: 0, pending_approval_count: 0, free_seats: null, fill_percent: 17.6,
  active_boats: 9, available_boats: 8, fixing_boats: 1, unavailable_boats: 0, operating_percent: 88.9, ready_boats: 13, seats_left: 610, ...o,
});
const route = (id: string, cap: number, booked: number, state: 'open' | 'closed' = 'open') =>
  ({ route_id: id, name: id.toUpperCase(), capacity: cap, booked_pax: booked, pending_approval_pax: 0, locked_pax: 0, free_seats: cap - booked, fill_percent: 0, state, charter_pax: 0, unlimited: false });
const boat = (id: string, rid: string | null, cap: number, booked: number, status: 'available' | 'fixing' = 'available') =>
  ({ boat_id: id, name: id, status, route_id: rid, capacity: cap, booked_pax: booked });
const answer = (o: Partial<DashAnswer> = {}): DashAnswer => ({ version: 1, date: '2026-12-03', mode: 'day', generated_at: '', summary: summary(), routes: [], boats: [], ...o });
const cat = [
  { id: 'pp', pier: 'panwa', color: '#123' }, { id: 'sm', pier: 'tublamu', color: '#456' },
  { id: 'rn', pier: 'ranong' }, { id: 'xx', pier: 'mars' },
];

describe('dayKpi', () => {
  it('reads the fields legacy reads (ops/60 mapping)', () => {
    expect(dayKpi(summary())).toEqual({ pax: 130, cap: 740, fill: 18, free: 610, operating: 8, ready: 13 });
  });
  it('falls back when the newer fields are absent', () => {
    expect(dayKpi(summary({ seats_left: undefined, free_seats: 5, ready_boats: undefined, fill_percent: null }))).toMatchObject({ free: 5, ready: 8, fill: 0 });
    expect(dayKpi(summary({ seats_left: undefined, free_seats: null })).free).toBe(0);
  });
});

describe('todo', () => {
  it('adds pending, weather and cancelled; carries unbilled and over-credit', () => {
    const t = todo(answer({
      needs_action: { pending_approval: 3, weather_to_resolve: 2, weather_first_date: '2026-12-09', cancelled_today: 1,
        over_credit: { count: 2, baht: 1234.6, agents: [{ agent_id: 'a1', name: 'Alpha', over: 1000 }, { agent_id: 'a2', name: '', over: 234 }] } },
      unbilled: { count: 4, baht: 9999.5, agents: 2 },
    }), '2026-12-03');
    expect(t).toMatchObject({ total: 6, pend: 3, wx: 2, wxDate: '2026-12-09', cxl: 1, unN: 4, unB: 10000, unAg: 2, crN: 2, crB: 1235, crNames: ['Alpha', 'a2'] });
  });
  it('is zero with no answer, the weather jump on today', () => {
    expect(todo(null, '2026-12-03')).toMatchObject({ total: 0, wxDate: '2026-12-03', crNames: [] });
  });
});

describe('pierRows', () => {
  it('adds route rows by pier, skips closed routes and unknown piers, counts ready boats out', () => {
    const a = answer({
      routes: [route('pp', 100, 40), route('sm', 200, 150), route('rn', 50, 0, 'closed'), route('xx', 30, 10)],
      boats: [boat('b1', 'pp', 50, 20), boat('b2', 'pp', 50, 20), boat('b3', 'sm', 200, 150), boat('b4', 'sm', 40, 0, 'fixing'), boat('b5', 'rn', 50, 0)],
    });
    expect(pierRows(a, cat).map((p) => [p.id, p.boats, p.cap, p.booked, p.free, p.pct])).toEqual([
      ['tublamu', 1, 200, 150, 50, 75],
      ['panwa', 2, 100, 40, 60, 40],
    ]);
  });
});

describe('boatRows', () => {
  it('lists ready boats out, fullest first, with route colour and pier', () => {
    const a = answer({ routes: [route('pp', 100, 80), route('rn', 50, 0, 'closed')],
      boats: [boat('Alpha', 'pp', 50, 20), boat('Bravo', 'pp', 50, 49), boat('Cee', 'rn', 50, 0), boat('Dee', null, 0, 0)] });
    const rows = boatRows(a, cat);
    expect(rows.map((r) => [r.name, r.free, r.pct, r.tone, r.pier, r.color, r.route, r.badge])).toEqual([
      ['Bravo', 1, 98, '#A32D2D', 'VP', '#123', 'PP', 'BR'],
      ['Alpha', 30, 40, '#0C6B47', 'VP', '#123', 'PP', 'AL'],
    ]);
  });
});

describe('labels', () => {
  it('moneyShort as legacy', () => {
    expect([moneyShort(950), moneyShort(12345), moneyShort(2_500_000), moneyShort(250_000_000)]).toEqual(['฿950', '฿12K', '฿2.5M', '฿250M']);
  });
  it('shiftDay crosses months and years', () => {
    expect([shiftDay('2026-12-31', 1), shiftDay('2026-03-01', -1)]).toEqual(['2027-01-01', '2026-02-28']);
  });
  it('dateParts', () => {
    expect(dateParts('2026-12-03')).toEqual({ day: 3, weekday: 'Thursday', month: 'DECEMBER 2026', monthIdx: 11 });
  });
});

describe('dashCss', () => {
  it('takes the text between the style tags and renames the legacy host', () => {
    expect(dashCss('<style>\n  #dash-wrap *{box-sizing:border-box}\n  .dv-fr{a:b}\n</style>')).toBe('\n  #dashvue-host *{box-sizing:border-box}\n  .dv-fr{a:b}\n');
  });
});
