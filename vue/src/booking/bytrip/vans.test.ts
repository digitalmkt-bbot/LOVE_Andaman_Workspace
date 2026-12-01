import { describe, expect, it } from 'vitest';
import pickupSrc from '../../../../allotment_v2/js/ops/00-ops-pickup.js?raw';
import {
  addMembersBody, clearRouteBody, clearSeqBody, dragOrder, finalBody, groupPath, groupTimeBody, moveGroup, newGroupBody, orderMembers, outPool,
  partsBody, partTime, retOptions, retPool, returnBody, sameVanBody, tripPath, typedWindow, vanBody, vanOptions, zoneOrderBody, type PickupWin,
} from './vans';
import * as VW from './vanWrites';
import { dayVM, savePlan, tickedPlan, vannedCount, type Catalogue, type DayInput } from './bytrip';
import type { SrvBooking, VanBoard, VanDay } from './types';

/* the one pickup reader legacy's adapter uses (allotment_v2/js/ops/00-ops-pickup.js), loaded as the page loads it */
const box: { window: { laOpsPickup?: { pickupWindow(t: string): PickupWin | null } } } = { window: {} };
new Function('window', pickupSrc)(box.window);
const pw = (t: string): PickupWin | null => box.window.laOpsPickup!.pickupWindow(t);

const D = '2026-12-06';
const cat: Catalogue = { routes: [{ id: 'r5', name: 'Similan Islands by Speedboat', pier: 'tublamu', family_id: 'similan', times: ['08:30'], kind: 'marine' }], families: [{ id: 'similan', name: 'Similan Islands', color: '#185fa5' }] };
const names = { agents: {}, boats: {}, areas: { a1: { name: 'Patong', zone: 'PK' } },
  vans: { v1: { name: 'Love3', plate: '30-1', capacity: 10 }, v2: { name: 'Love7', plate: '-', capacity: 4 }, v3: { name: 'Go1', capacity: 12 } } };
const board: VanBoard = { routes: [{ route_id: 'r5', pool: { outbound: ['v1', 'v2'], return_by_zone: { PK: ['v2', 'v3'], KL: [] } } }] };
const grp = (id: string, n: number, van: string | null) => ({ id, number: n, van_id: van, return_van_id: null });
const trip = (id: string, ops: object = {}, x: object = {}) => ({ id, route_id: 'r5', service_date: D, booking_mode: 'seat', pax: { ad_fr: 2 }, zone: 'PK', pickup_text: '07:15-07:30', operations: { van_parts: [], ...ops }, ...x });
const bk = (id: string, o: Partial<SrvBooking>): SrvBooking => ({ id, external_id: 'BK-' + id, status: 'confirmed', voucher_ref: 'VC' + id, lead_pax: 'Lead ' + id, agent_id: 'a1', hotel_name: 'Hotel ' + id, trips: [], ...o });
const B = [
  bk('1', { trips: [trip('t1', { van_parts: [{ idx: 0, source: 'main', ad: 2, sequence: 2, group: grp('g1', 1, 'v1') }], pickup_final_text: '07:20' })] }),
  bk('2', { trips: [trip('t2', { van_parts: [{ idx: 0, source: 'main', ad: 1, sequence: 1, group: grp('g1', 1, 'v1') }, { idx: 3, source: 'alt_pickup', ad: 1, group: grp('g2', 2, null), alt: { pick_hotel: 'Sea', pick_time: '06:50' } }] })] }),
  bk('3', { pickup_self: true, trips: [trip('t3')] }),
  bk('4', { trips: [trip('t4', { van_parts: [{ idx: 0, source: 'main', ad: 2, group: grp('g2', 2, null) }] })] }),
];
const vd: VanDay = { routes: [{ route_id: 'r5', order_versions: { PK: 77 }, groups: [
  { id: 'g2', route_id: 'r5', zone: 'PK', number: 2, van_id: null, return_van_id: null, display_order: 1, members: [{ trip_id: 't4', booking_id: '4', idx: 0 }, { trip_id: 't2', booking_id: '2', idx: 3 }] },
  { id: 'g1', route_id: 'r5', zone: 'PK', number: 1, van_id: 'v1', return_van_id: null, display_order: null, members: [{ trip_id: 't2', booking_id: '2', idx: 0 }, { trip_id: 't1', booking_id: '1', idx: 0 }] },
] }] };
const input = (o: Partial<DayInput> = {}): DayInput => ({ date: D, today: D, land: false, srv: null, bookings: B, board, avail: [], cat, names, ghosts: [], filter: { pier: 'all', family: '', route: null, q: '' }, ...o });

describe('request bodies (as ops/34-ops-vans.js and ops/36 bookingV2SetPickupFinal send them)', () => {
  it('paths and group bodies', () => {
    expect(groupPath('g 1')).toBe('/operations/van-groups/g%201');
    expect(tripPath('t/1')).toBe('/operations/trip-ops/t%2F1');
    const m = [{ trip_id: 't1', idx: 0 }];
    expect(newGroupBody(D, 'r5', 'PK', m)).toEqual({ service_date: D, route_id: 'r5', zone: 'PK', members: m });
    expect(newGroupBody(D, 'r5', 'PK', m, 'return_only')).toEqual({ service_date: D, route_id: 'r5', zone: 'PK', members: m, self_arrive: 'return_only' });
    expect(addMembersBody(m, 'clear')).toEqual({ members: m, self_arrive: 'clear' });
    expect(vanBody('')).toEqual({ van_id: null });
    expect(returnBody('v2')).toEqual({ return_van_id: 'v2' });
    expect(clearSeqBody()).toEqual({ clear: true });
    expect(clearRouteBody(D, 'r5')).toEqual({ service_date: D, route_id: 'r5' });
    expect(sameVanBody(true)).toEqual({ return_same_van: true });
  });
  it('a typed pickup through legacy\'s own reader: whole ones are sent, half-typed ones are not', () => {
    expect(typedWindow(pw('7:30'))).toEqual({ start: '07:30', end: null, pier: false });
    expect(groupTimeBody(typedWindow(pw('07:15-07:30'))!)).toEqual({ pickup_time: '07:15', pickup_time_end: '07:30', pickup_at_pier: false });
    expect(groupTimeBody(typedWindow(pw('Before 08:30 at pier'))!)).toEqual({ pickup_time: null, pickup_time_end: '08:30', pickup_at_pier: true });
    expect(typedWindow(pw('07:'))).toBeNull();
    expect(typedWindow(pw('07:15-0'))).toBeNull();
    expect(groupTimeBody(typedWindow(pw(''))!)).toEqual({ pickup_time: null, pickup_time_end: null, pickup_at_pier: false });
    expect(finalBody(typedWindow(pw('08.00 a.m.'))!, ' 08.00 a.m. ')).toEqual({ pickup_time_final: '08:00', pickup_time_final_end: null, pickup_final_at_pier: false, pickup_final_text: '08.00 a.m.' });
  });
  it('Save: the ticked members first, then the rest in the server\'s order', () => {
    expect(orderMembers([{ trip_id: 't1', idx: 0 }], [{ trip_id: 't2', idx: 0 }, { trip_id: 't1', idx: 0 }])).toEqual([{ trip_id: 't1', idx: 0 }, { trip_id: 't2', idx: 0 }]);
  });
  it('the drag order (bookingV2GrpMove + bookingV2GrpOrderSet)', () => {
    expect(moveGroup([1, 2, 3], 1, 3)).toEqual([2, 3, 1]);
    expect(moveGroup([1, 2, 3], 3, 1)).toEqual([3, 1, 2]);
    expect(moveGroup([1, 2, 3], 2, 2)).toBeNull();
    expect(zoneOrderBody(D, 'r5', 'PK', ['g3', 'g1'], 77)).toEqual({ service_date: D, route_id: 'r5', zone: 'PK', group_ids: ['g3', 'g1'], version: 77 });
    expect(zoneOrderBody(D, 'r5', 'PK', [], null)).toEqual({ service_date: D, route_id: 'r5', zone: 'PK', clear: true });
  });
  it('a part\'s return van / own time: the whole part list back, with its version; a van set takes กลับคันเดิม off', () => {
    const parts = [{ idx: 0, ad: 2, chd: 0, inf: 0, foc: 0, group: { id: 'g1' }, sequence: 2, return_van_id: null }, { idx: 3, ad: 1, group: null, sequence: null, return_van_id: 'v9' }];
    expect(partsBody(parts, 5, { idx: 0, van: 'v2' }, null)).toEqual({ van_parts: [
      { idx: 0, ad: 2, chd: 0, inf: 0, foc: 0, group_id: 'g1', sequence: 2, return_van_id: 'v2' },
      { idx: 3, ad: 1, chd: undefined, inf: undefined, foc: undefined, group_id: null, sequence: null, return_van_id: 'v9' }], van_parts_version: 5, return_same_van: false });
    expect(partsBody(parts, null, { idx: 0, van: null }, null)).toEqual({ van_parts: expect.any(Array) });
    const p = partsBody(parts, 1, null, { idx: 3, w: { start: '06:50', end: null, pier: false }, text: '6.50' });
    expect(p !== 'part_missing' && p.van_parts[1]).toEqual({ idx: 3, ad: 1, chd: undefined, inf: undefined, foc: undefined, group_id: null, sequence: null, return_van_id: 'v9', pick_time: '06:50', pick_time_end: null, pick_at_pier: false, pick_text: '6.50' });
    expect(partsBody(parts, 1, { idx: 7, van: 'v1' }, null)).toBe('part_missing');
  });
});

describe('what Van mode shows (legacy vanMode, bookingV2VanCellHTML, §btVanCard)', () => {
  it('the pools of the van board: outbound, then the zone\'s return vans', () => {
    expect(outPool(board, 'r5')).toEqual(['v1', 'v2']);
    expect(retPool(board, 'r5', 'PK')).toEqual(['v1', 'v2', 'v3']);
    expect(retPool(null, 'r5', 'PK')).toEqual([]);
  });
  it('the van select: seats, plate, too few seats disabled, another group\'s van is a next round', () => {
    const o = vanOptions(names, board, 'r5', '', 6, { v1: { g: 1, tm: '07:20' } });
    expect(o.map((x) => [x.value, x.text, x.disabled])).toEqual([['', 'เลือกรถ', false], ['v1', 'Love3 · 10 ที่นั่ง · 30-1 · ↻ รอบถัดไป (อยู่กรุ๊ป 1 · 07:20)', false], ['v2', 'Love7 · 4 ที่นั่ง · ที่นั่งไม่พอ', true]]);
    expect(vanOptions(names, { routes: [] }, 'r5', 'v3', 1, {}).map((x) => x.text)).toEqual(['ยังไม่มีรถจัดให้โปรแกรมนี้', 'Go1']);
    expect(retOptions(names, board, ['v2'], 'v1', 'กลับคันเดิม', 'กลับ: ').map((x) => x.text + (x.selected ? '*' : ''))).toEqual(['กลับคันเดิม', 'กลับ: Love7', 'กลับ: Love3*']);
  });
  it('a part\'s own pickup time', () => {
    expect(partTime({ idx: 1, source: 'alt_pickup', alt: { pick_hotel: 'Sea', pick_time: '06:50', pick_time_end: '07:00' } })).toBe('06:50-07:00');
    expect(partTime({ idx: 1, source: 'alt_pickup', alt: { pick_hotel: 'Sea', pick_text: '6.50 am' } })).toBe('6.50 am');
    expect(partTime({ idx: 0, source: 'main' })).toBe('');
  });
  it('the dragged order of a zone, its groups and their bars', () => {
    expect(dragOrder(vd, 'r5', 'PK')).toEqual([2]);
    const v = dayVM(input(), { on: false, sel: {}, van: { on: true, sel: { '2@1': 2, '1': 1 }, vd } });
    const t = v.trips[0];
    expect(t.vanMode).toBe(true);
    const bars = t.body.filter((x) => x.kind === 'vgb').map((x) => (x.kind === 'vgb' ? [x.vg.g, x.vg.sid, x.vg.vid, x.vg.gseat, x.vg.cap, x.vg.ctime, x.vg.hasSeq] : null));
    // group 2 was dragged to the top · its time is the part's own (06:50) · group 1 has van Love3 (10 seats) and a pickup order
    expect(bars).toEqual([[2, 'g2', '', 3, 0, '06:50', false], [1, 'g1', 'v1', 3, 10, '07:20', true]]);
    const rows = t.body.filter((x) => x.kind === 'row').map((x) => (x.kind === 'row' ? [x.row.key, x.row.vm?.cell.kind === 'cell' ? [x.row.vm.cell.sel, x.row.vm.cell.chip, x.row.vm.cell.split] : 'nt', x.row.vm?.time?.value ?? null] : null));
    expect(rows).toEqual([['3', [false, '', 'one'], null], ['2@1', [true, '2', ''], '06:50'], ['4', [false, '2', 'one'], '07:15-07:30'], ['2@0', [false, '1 · Love3', 'first'], '07:15-07:30'], ['1', [true, '1 · Love3', 'one'], '07:20']]);
    expect(t.body.some((x) => x.kind === 'unhd' && x.hint)).toBe(true);
    expect(v.vans!.trips[0].cards.map((c) => [c.name, c.badge, c.text + c.paxTxt])).toEqual([['Love3', '1', '2 booking · 3/10 pax']]);
    expect(v.vans!.trips[0].grp).toEqual({ zone: 'PK', pax: 3, n: 2, existing: [1, 2] });
  });
});

describe('what the writes send (ticked rows, Save, ล้าง)', () => {
  it('ticked rows in tick order, the self-arrive booking named for legacy\'s question; another zone is legacy\'s refusal', () => {
    expect(tickedPlan(input(), 'r5', 'PK', { '1': 2, '2@1': 1, '3': 3 })).toEqual({ members: [{ trip_id: 't2', idx: 3 }, { trip_id: 't1', idx: 0 }, { trip_id: 't3', idx: 0 }], selfLines: ['• Lead 3 (VC3) · Hotel 3'] });
    expect(tickedPlan(input(), 'r5', 'KL', { '1': 1 })).toBe('Tick rows of one zone and one route, then group them');
    expect(tickedPlan(input(), 'r5', 'PK', { '2@5': 1 })).toBe('This split part no longer exists · reload the day');
  });
  it('Save: per group, the server\'s id and its members; a row in no group is legacy\'s refusal', () => {
    expect(savePlan(input(), { '1': 1 }, vd)).toEqual([{ sid: 'g1', ticked: [{ trip_id: 't1', idx: 0 }], current: [{ trip_id: 't2', idx: 0 }, { trip_id: 't1', idx: 0 }] }]);
    expect(savePlan(input(), { '3': 1 }, vd)).toBe('Pick the rows of a van group that is saved to operation-backend');
  });
  it('ล้าง counts the seat bookings with a van', () => { expect(vannedCount(input(), 'r5')).toBe(2); });
});

describe('the writes (vanWrites.ts): server first, legacy\'s words', () => {
  const io = (reply: (m: string, p: string, b: unknown) => unknown = () => ({})) => {
    const log = { sent: [] as string[], fails: [] as string[], toasts: [] as string[], wrote: [] as string[], asked: [] as string[] };
    const ans = (m: string, p: string, b?: unknown) => { log.sent.push(m + ' ' + p + ' ' + JSON.stringify(b ?? null)); const r = reply(m, p, b); return r instanceof Error ? Promise.reject(r) : Promise.resolve(r); };
    const x: VW.VanIO = {
      call: (m, p, b) => ans(m, p, b), post: (p, b) => ans('POST', p, b), patch: (p, b) => ans('PATCH', p, b), del: (p) => ans('DELETE', p),
      get: () => Promise.resolve({ trips: [{ id: 't2', operations: { van_parts_version: 4, van_parts: [{ idx: 0, ad: 1, group: { id: 'g1' }, sequence: 1 }, { idx: 3, ad: 1, group: { id: 'g2' }, sequence: null }] } }] }),
      queue: (fn) => fn(), fail: (t) => { log.fails.push(t); }, toast: (o) => { log.toasts.push(o.title + ' · ' + (o.sub || '')); }, wrote: (k) => { log.wrote.push(k); },
      confirm: (m) => { log.asked.push(m); return true; }, ask: async (o) => { log.asked.push(o.title); return 'yes'; }, pickupWindow: pw,
    };
    return { x, log };
  };
  const err = (code: string) => Object.assign(new Error(code), { code, status: 409 });
  it('a new group asks the self-arrive question, then sends return_only; a refusal is the toast, nothing written', async () => {
    const a = io();
    expect(await VW.groupSelected(a.x, { date: D, rid: 'r5', zone: 'PK', target: 'new', members: [{ trip_id: 't3', idx: 0 }], selfLines: ['• x'] })).toBe(true);
    expect(a.log.asked).toEqual(['มีลูกค้าติ๊ก "มาเอง" 1 ราย']);
    expect(a.log.sent).toEqual(['POST /operations/van-groups {"service_date":"2026-12-06","route_id":"r5","zone":"PK","members":[{"trip_id":"t3","idx":0}],"self_arrive":"return_only"}']);
    expect(a.log.wrote).toEqual(['van-group']);
    const b = io(() => err('member_cancelled'));
    expect(await VW.groupSelected(b.x, { date: D, rid: 'r5', zone: 'PK', target: 'g1', members: [{ trip_id: 't1', idx: 0 }], selfLines: [] })).toBe(false);
    expect(b.log.sent[0]).toBe('POST /operations/van-groups/g1/members {"members":[{"trip_id":"t1","idx":0}]}');
    expect(b.log.fails).toEqual(['Group not created · member_cancelled']);
    expect(b.log.wrote).toEqual([]);
  });
  it('the van, a warning as an info toast; the time box only sends a whole pickup', async () => {
    const a = io(() => ({ warnings: [{ code: 'van_in_other_group', message: 'Love3 also runs group 1' }] }));
    expect(await VW.setVan(a.x, 'g2', 'v1')).toBe(true);
    expect(a.log.sent).toEqual(['PATCH /operations/van-groups/g2 {"van_id":"v1"}']);
    expect(a.log.toasts).toEqual(['Van is on another round · Love3 also runs group 1']);
    expect(await VW.setGroupTime(a.x, 'g2', '07:')).toBeNull();
    expect(await VW.setGroupTime(a.x, 'g2', '07:30')).toBe(true);
    expect(a.log.sent[1]).toBe('PATCH /operations/van-groups/g2 {"pickup_time":"07:30","pickup_time_end":null,"pickup_at_pier":false}');
  });
  it('disband, by time, return van, Save, the order (stale_version), ล้าง', async () => {
    const a = io();
    await VW.disband(a.x, 'g1'); await VW.clearSeq(a.x, 'g1'); await VW.setGroupReturn(a.x, 'g1', '');
    await VW.saveOrder(a.x, [{ sid: 'g1', ticked: [{ trip_id: 't1', idx: 0 }], current: [{ trip_id: 't2', idx: 0 }, { trip_id: 't1', idx: 0 }] }]);
    await VW.clearRoute(a.x, D, 'r5', 2);
    expect(a.log.sent).toEqual(['DELETE /operations/van-groups/g1 null', 'PUT /operations/van-groups/g1/order {"clear":true}', 'PATCH /operations/van-groups/g1 {"return_van_id":null}',
      'PUT /operations/van-groups/g1/order {"members":[{"trip_id":"t1","idx":0},{"trip_id":"t2","idx":0}]}', 'POST /operations/van-groups/clear {"service_date":"2026-12-06","route_id":"r5"}']);
    expect(a.log.asked).toEqual(['Clear van assignments for this program on 2026-12-06? (2 booking(s))']);
    const s = io(() => err('stale_version'));
    expect(await VW.zoneOrder(s.x, D, 'r5', 'PK', ['g1', 'g2'], 77)).toBe('stale');
    expect(s.log.sent).toEqual(['PUT /operations/van-groups/order {"service_date":"2026-12-06","route_id":"r5","zone":"PK","group_ids":["g1","g2"],"version":77}']);
    expect(s.log.fails).toEqual(['Group order not saved: it was changed by someone else, the saved order is shown']);
    expect(await VW.saveOrder(s.x, 'Pick the rows of a van group that is saved to operation-backend')).toBe(false);
    expect(s.log.toasts).toEqual(['Pickup order not saved · Pick the rows of a van group that is saved to operation-backend']);
  });
  it('a row: its time, its part\'s return van (the parts read first), กลับคันเดิม, รวม', async () => {
    const a = io();
    expect(await VW.setFinal(a.x, 't1', '7:45')).toBe(true);
    expect(await VW.setRowReturn(a.x, '2', 't2', 3, 'v3', '')).toBe(true);
    expect(await VW.setPartTime(a.x, '2', 't2', 3, '06:40', '')).toBe(true);
    expect(await VW.setSameVan(a.x, 't1', true, '')).toBe(true);
    expect(await VW.vanUnsplit(a.x, 't2')).toBe(true);
    expect(a.log.sent).toEqual([
      'PATCH /operations/trip-ops/t1 {"pickup_time_final":"07:45","pickup_time_final_end":null,"pickup_final_at_pier":false,"pickup_final_text":"7:45"}',
      'PATCH /operations/trip-ops/t2 {"van_parts":[{"idx":0,"ad":1,"group_id":"g1","sequence":1,"return_van_id":null},{"idx":3,"ad":1,"group_id":"g2","sequence":null,"return_van_id":"v3"}],"van_parts_version":4,"return_same_van":false}',
      'PATCH /operations/trip-ops/t2 {"van_parts":[{"idx":0,"ad":1,"group_id":"g1","sequence":1,"return_van_id":null},{"idx":3,"ad":1,"group_id":"g2","sequence":null,"return_van_id":null,"pick_time":"06:40","pick_time_end":null,"pick_at_pier":false,"pick_text":"06:40"}],"van_parts_version":4}',
      'PATCH /operations/trip-ops/t1 {"return_same_van":true}',
      'POST /operations/trip-ops/t2/van-unsplit {}']);
    expect(a.log.wrote).toEqual(['trip-ops', 'trip-ops', 'trip-ops']);
    const m = io();
    expect(await VW.setRowReturn(m.x, '2', 't2', 9, 'v3', '')).toBe(false);
    expect(m.log.sent).toEqual([]);
    expect(m.log.toasts).toEqual(['Return van not set · The selected split part no longer exists']);
  });
});
