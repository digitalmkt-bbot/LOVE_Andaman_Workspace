import { describe, expect, it } from 'vitest';
import {
  allocsOf, dayParts, dayRows, dayVM, noticeTable, paxOf, payChip, pendOverCap, pendWhy, rcColor, rcLead, routeOrdCmp, seatsOf, selfTag, shiftDay, splitsOf, subName, zoneLabel,
  type Catalogue, type DayInput, type WarnChip,
} from './bytrip';
import type { AvailRow, ByTripDay, SrvBooking } from './types';

const D = '2026-12-06';
const cat: Catalogue = {
  routes: [
    { id: 'r3', name: 'Similan Islands - PG', pier: 'tublamu', family_id: 'similan', times: ['08:00'], kind: 'marine' },
    { id: 'r5', name: 'Similan Islands by Speedboat', pier: 'tublamu', family_id: 'similan', times: ['08:30'], kind: 'marine' },
    { id: 'r10', name: 'Phi Phi Bamboo by Speedboat', pier: 'panwa', family_id: 'phiphi', times: ['09:00'], kind: 'marine' },
    { id: 'city', name: 'City Tour', pier: null, family_id: 'citytour', times: ['09:00'], kind: 'land' },
    { id: 'shut', name: 'Similan Closed', pier: 'tublamu', family_id: 'similan', times: ['07:00'], kind: 'marine', days: [{ date: D, open: false }] },
  ],
  families: [{ id: 'similan', name: 'Similan Islands', color: '#185fa5' }, { id: 'phiphi', name: 'Phi Phi Bamboo', color: '#c0392b' }],
};
const H = (ad: number, chd = 0, inf = 0, foc = 0) => ({ ad, chd, inf, foc, total: ad + chd + inf + foc });
const trip = (rid: string, pax: Record<string, number>, ops: object = {}, x: object = {}) => ({ id: 't-' + rid, route_id: rid, service_date: D, booking_mode: 'seat', pax, zone: 'PK', pickup_text: '07:15-07:30', operations: { boat_id: null, van_parts: [], ...ops }, ...x });
const bk = (id: string, o: Partial<SrvBooking>): SrvBooking => ({ id, external_id: 'BK-' + id, status: 'confirmed', voucher_ref: 'VC' + id, lead_pax: 'Lead ' + id, hotel_name: 'Hotel ' + id, agent_id: 'a1', total: 1000, trips: [], ...o });
const names = { agents: { a1: { name: 'Klook', color: '#123456', payType: 'invoice' } }, boats: { b1: { name: 'Aluminous1' }, b2: { name: 'Artemis' } }, areas: { ar1: { name: 'Patong', zone: 'PK' }, own: { name: 'Tub Lamu Pier (self-arrive)', zone: 'NoTransfer' } }, vans: { v1: { name: 'Love3', plate: '30-1' } } };
const av = (rid: string, booked: number, deps: { boat_id: string; capacity: number; chartered: boolean }[], locked = 0): AvailRow => ({ route_id: rid, service_date: D, booked_pax: booked, locked_pax: locked, available_seats: deps.filter((x) => !x.chartered).reduce((s, x) => s + x.capacity, 0) - booked, deployments: deps });

describe('small readings', () => {
  it('pax by type whatever the residency', () => {
    expect(paxOf({ ad_fr: 2, ad_th: 1, chd_fr: 1, foc: 1, bogus: 4 })).toEqual({ ad: 3, chd: 1, inf: 0, foc: 1 });
  });
  it('the day as legacy writes it, and the arrows', () => {
    expect(dayParts('2026-12-06')).toEqual({ dnum: '6', weekday: 'Sunday', monthYear: 'December 2026' });
    expect(shiftDay('2026-12-31', 1)).toBe('2027-01-01');
    expect(shiftDay('2026-03-01', -1)).toBe('2026-02-28');
  });
  it('zones and variant names', () => {
    expect(zoneLabel('NT')).toBe('Own transportation');
    expect(subName(cat, null, 'r5')).toBe('Speedboat');
    expect(subName(cat, null, 'r3')).toBe('PG');
  });
  it('route order: pier, then sort, then catalogue position', () => {
    expect(routeOrdCmp(cat, 'r10', 'r5')).toBeGreaterThan(0);   // Panwa after Tub Lamu
    expect(routeOrdCmp(cat, 'r3', 'r5')).toBeLessThan(0);
  });
});

describe('seats (legacy getAllotment on the server\'s availability)', () => {
  it('a boat day: booked / capacity of the boats no charter takes / free', () => {
    expect(seatsOf(av('r5', 9, [{ boat_id: 'b1', capacity: 64, chartered: false }, { boat_id: 'b8', capacity: 38, chartered: true }]))).toEqual({ has: true, booked: 9, sold: 9, cap: 64, free: 55, locked: 0 });
  });
  it('a marine day with no boat: no seat quota, nothing consumed (parity F4), the sold count kept apart', () => {
    expect(seatsOf(av('r10', 3, []))).toEqual({ has: false, booked: 0, sold: 3, cap: 0, free: 0, locked: 0 });
  });
});

describe('rows of a booking trip (legacy _allocsOf, read mode)', () => {
  it('a trip split into a main part and an alt pickup gives one row per part', () => {
    const b = bk('2', { trips: [trip('r5', { ad_fr: 4 }, { van_parts: [
      { idx: 0, source: 'main', ad: 2, group: { number: 1, van_id: 'v1', return_van_id: null }, sequence: 1 },
      { idx: 1, source: 'alt_pickup', ad: 2, group: { number: 2, van_id: null }, alt: { alt_who: 'Olga', pick_hotel: 'Seaview', pick_zone: 'KL', pick_text: '07:40' } }] })] });
    const rows = dayRows(D, false, cat, [b], null);
    expect(splitsOf(rows[0].t)).toHaveLength(2);
    const a = allocsOf(rows[0]);
    expect(a.map((x) => [x.key, x.head, x.g, x.vanId, x.first, x.pick?.who, x.pick?.main])).toEqual([['2@0', 2, 1, 'v1', true, '', true], ['2@1', 2, 2, null, false, 'Olga', false]]);
  });
  it('one main part is not a split · a boat split wins over van parts', () => {
    const one = dayRows(D, false, cat, [bk('1', { trips: [trip('r5', { ad_fr: 2 }, { van_parts: [{ idx: 0, source: 'main', ad: 2, group: { number: 3, van_id: 'v1' } }] })] })], null)[0];
    expect(allocsOf(one).map((x) => [x.key, x.split, x.g])).toEqual([['1', false, 3]]);
    const bs = dayRows(D, false, cat, [bk('9', { trips: [trip('r5', { ad_fr: 70 }, { boat_splits: [{ boat_id: 'b1', ad: 40 }, { boat_id: 'b2', ad: 30 }] })] })], null)[0];
    expect(allocsOf(bs).map((x) => [x.key, x.boatId, x.head, x.bsplit])).toEqual([['9#0', 'b1', 40, true], ['9#1', 'b2', 30, true]]);
  });
  it('a land trip stays off the marine page', () => {
    expect(dayRows(D, false, cat, [bk('7', { trips: [trip('city', { ad_fr: 2 })] })], null)).toHaveLength(0);
  });
});

describe('the Notice table (legacy noticeTable, §ntClassic)', () => {
  it('a row per programme in the order the chips name them, a column per kind (Van, Boat, return van, Re-confirm order), totals with 2+ rows', () => {
    const chips: WarnChip[] = [
      { kind: 'van', label: 'Van', text: '', bg: '', title: 'v', by: [{ name: 'Similan', pax: 2 }] },
      { kind: 'rc', label: 'Re-confirm', text: '', bg: '', title: 'r', by: [{ name: 'Similan', pax: 19 }, { name: 'Phi Phi', pax: 3 }] },
    ];
    expect(noticeTable(chips)).toEqual({
      cols: [{ kind: 'van', head: 'รถ', bg: '#FFF1DE', fg: '#9A4A06', title: 'v' }, { kind: 'rc', head: 'Re-confirm', bg: '#EAF0FF', fg: '#1D4ED8', title: 'r' }],
      rows: [{ name: 'Similan', cells: [2, 19] }, { name: 'Phi Phi', cells: [0, 3] }], tot: [2, 22] });
    expect(noticeTable([])).toBeNull();
  });
});

describe('waiting rows and the pay chip', () => {
  it("the server's approval first, else legacy's reading of the booking", () => {
    expect(pendWhy(bk('w', { approvals: [{ kind: 'approval', status: 'pending', over_capacity: true, over_total: 2, days: [{ over_by: 2 }] }] }), cat)).toEqual({ th: 'เกิน cap +{0} ที่', n: 2 });
    expect(pendWhy(bk('w', { approvals: [{ kind: 'approval', status: 'pending', discount: 500 }] }), cat)).toEqual({ th: 'ส่วนลด', amt: 500 });
    expect(pendWhy(bk('w', { trips: [trip('shut', { ad_fr: 1 })] }), cat)).toEqual({ th: 'ทริปไม่ออกวันนั้น' });
    expect(pendWhy(bk('w', { external_id: 'b2c_LOV-1_1' }), cat)).toEqual({ th: 'B2C · ระบบพักไว้' });
    expect(pendWhy(bk('w', {}), cat)).toEqual({ th: 'เกิน capacity' });
  });
  it('the invoice state, a proforma agent, else the billing term', () => {
    expect(payChip('partial', 'invoice', null, false).text).toBe('Partial');
    expect(payChip('none', 'proforma', null, false).text).toBe('Pro Forma');
    expect(payChip('invoiced', 'proforma', null, false).text).toBe('Awaiting');
    expect(payChip('none', 'cot', null, false).text).toBe('COT');
    expect(payChip('none', 'cot', 'bt', true).text).toBe('Bank transfer');
    expect(payChip('none', null, null, false).text).toBe('—');
  });
});

describe('the day (dayVM)', () => {
  const srv: ByTripDay = {
    date: D, day: { bookings: 3, pax: H(14, 1), pending_approval: { bookings: 1, pax: 2 } },
    routes: [
      { route_id: 'r5', family_id: 'similan', bookings: 2, pax: H(4, 1), boats: [{ boat_id: 'b1', pax: 5, capacity: 64, over: false, pax_by_type: { ad: 4, chd: 1, inf: 0, foc: 0 } }],
        rows: [{ booking_id: 's1', trip_id: 't-r5', pax: H(3, 1), amount: 4500 }, { booking_id: 's2', trip_id: 't-r5', pax: H(1), amount: 1000 }] },
      { route_id: 'r10', family_id: 'phiphi', bookings: 1, pax: H(10), pending_approval: { bookings: 1, pax: 2 }, boats: [], rows: [] },
    ],
    warnings: { boat: { bookings: 1, pax: 10, by_route: [{ route_id: 'r10', pax: 10 }] }, van: { bookings: 1, pax: 1, by_route: [{ route_id: 'r5', pax: 1 }] }, reconfirm: { bookings: 0, pax: 0, by_route: [] } },
    ovn_holds: [], cancelled_trip: { bookings: 0, pax: 0, pending: 0, by_route: [] },
  };
  const bookings = [
    bk('s1', { room_number: '101', trips: [trip('r5', { ad_fr: 3, chd_fr: 1 }, { boat_id: 'b1', pickup_final_text: '07:20', van_parts: [{ idx: 0, source: 'main', ad: 3, chd: 1, group: { number: 1, van_id: 'v1' } }] })] }),
    bk('s2', { pickup_self: true, hotel_name: '', trips: [trip('r5', { ad_fr: 1 }, { boat_id: 'b1' }, { zone: 'NoTransfer', pickup_text: '' })] }),
    bk('s3', { status: 'cancelled', trips: [trip('r5', { ad_fr: 5 })] }),
    bk('s4', { trips: [trip('r10', { ad_fr: 10 })] }),
    bk('s5', { status: 'pending_approval', trips: [trip('r10', { ad_fr: 2 })] }),
  ];
  const inp = (filter = {}): DayInput => ({
    date: D, today: '2026-12-01', land: false, srv, bookings, board: { routes: [] }, cat, names, ghosts: [],
    avail: [av('r5', 5, [{ boat_id: 'b1', capacity: 64, chartered: false }]), av('r10', 10, [], 0)],
    filter: { pier: 'all', family: '', route: null, q: '', ...filter },
  });
  it('trips in legacy order, the day header and the Programmes card from the server', () => {
    const v = dayVM(inp());
    expect(v.trips.map((t) => t.rid)).toEqual(['r5', 'r10']);
    expect(v.prog.bookings).toBe(3);
    expect(v.prog.families.map((f) => [f.name, f.pax, f.variants.map((x) => [x.name, x.kind, x.booked, x.cap, x.free])])).toEqual([
      ['Similan Islands', 5, [['Speedboat', 'run', 5, 64, 59]]],
      ['Phi Phi Bamboo', 10, [['Speedboat', 'run', 10, 0, 0]]],
    ]);
    expect(v.notice.modes).toEqual({ van: 1, boat: 1, rc: 0 });
    expect(v.notice.table?.rows).toEqual([{ name: 'Phi Phi Bamboo', cells: [0, 10] }, { name: 'Similan Islands', cells: [1, 0] }]);
  });
  it('a trip table: band, zone bands, van-group header, rows, the waiting and cancelled bookings apart', () => {
    const t = dayVM(inp()).trips[0];
    expect(t.band).toMatchObject({ ad: 4, chd: 1, booked: 5, cap: 64, free: 59, nBoats: 1 });
    const kinds = t.body.map((x) => x.kind === 'row' ? 'row:' + x.row.lead : x.kind === 'zband' ? 'zone:' + x.label : x.kind === 'grp' ? 'grp:' + x.g + ' ' + x.vanName + ' ' + x.count : x.kind);
    expect(kinds).toEqual(['zone:Phuket', 'grp:1 Love3 1 ราย · 4 pax · 07:20', 'row:Lead s1', 'zone:Own transportation', 'row:Lead s2']);
    const r1 = t.body.find((x) => x.kind === 'row')!;
    if (r1.kind !== 'row') throw new Error('row');
    expect(r1.row).toMatchObject({ bkKey: 'BK-s1', room: '101', total: 4500, time: { kind: 'final', text: '07:20', orig: '07:15-07:30' }, boat: { name: 'Aluminous1', initials: 'A1' } });
    expect(t.cancelled.map((c) => c.lead)).toEqual(['Lead s3']);
    const pp = dayVM(inp()).trips[1];
    expect(pp.pend.rows.map((p) => p.lead)).toEqual(['Lead s5']);
    expect(pp.band).toMatchObject({ booked: 0, cap: 0 });   // no boat: nothing consumed, as legacy
  });
  it('a programme picked: its trip only and its own Boats running card', () => {
    const v = dayVM(inp({ route: 'r5' }));
    expect(v.trips.map((t) => t.rid)).toEqual(['r5']);
    expect(v.boats.sel).toMatchObject({ rid: 'r5', booked: 5, cap: 64, free: 59 });
    expect(v.brand).toBe('Similan Islands');
  });
  it('the search keeps the rows it finds and leaves out the empty deployed trips', () => {
    const v = dayVM(inp({ q: 'lead s4' }));
    expect(v.trips.map((t) => t.rid)).toEqual(['r10']);
    expect(v.hits).toBe(1);
  });
});

describe('§vue7n · the re-confirm lead, the 🚶 tag, a waiting row\'s seat', () => {
  const b = (x: object) => ({ id: 'x', status: 'confirmed', trips: [], ...x }) as unknown as SrvBooking;
  it('rcLead: the status colour (staff\'s first), its ink and label; none without a status', () => {
    expect(rcLead(b({ reconfirm: { status: '' } }))).toBeNull();
    expect(rcLead(b({ reconfirm: { status: 'done' } }))).toMatchObject({ c: '#0F6E56', label: 'Confirmed' });
    expect(rcLead(b({ reconfirm: { status: 'wa' } }), { wa: '#FFD400' })).toMatchObject({ c: '#FFD400', label: 'WhatsApp sent · awaiting' });
    expect(rcColor('nope')).toBe('#8A8880');
  });
  it('selfTag: self-arrive outside No-Transfer; กลับเอง only with the server\'s separate self-return drop', () => {
    expect(selfTag(b({ pickup_self: false }), 'PK')).toBeNull();
    expect(selfTag(b({ pickup_self: true }), 'NoTransfer')).toBeNull();
    expect(selfTag(b({ pickup_self: true }), 'PK')?.text).toBe('มาเอง · ส่งกลับ');
    expect(selfTag(b({ pickup_self: true, drop: { separate: true, self_return: true } }), 'KL')?.text).toBe('มาเอง · กลับเอง');
    expect(selfTag(b({ pickup_self: true, drop: { separate: false, self_return: true } }), 'KL')?.text).toBe('มาเอง · ส่งกลับ');
  });
  it('pendOverCap: the pending approval over the cap holds no seat', () => {
    const ap = (x: object) => b({ status: 'pending_approval', approvals: [{ kind: 'approval', status: 'pending', ...x }] });
    expect(pendOverCap(ap({ over_capacity: true, over_total: 2, days: [] }))).toBe(true);
    expect(pendOverCap(ap({ over_capacity: true, over_total: 0, days: [{ over_by: 1 }] }))).toBe(true);
    expect(pendOverCap(ap({ over_capacity: false, discount: 500 }))).toBe(false);
    expect(pendOverCap(b({ status: 'pending_approval' }))).toBe(false);
  });
});
