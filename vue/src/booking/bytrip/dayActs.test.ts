import { describe, expect, it } from 'vitest';
import * as DA from './dayActs';
import { ckBar, dayVM, tbLine, type Catalogue, type DayInput, type RowVM } from './bytrip';
import type { Aboard, ByTripDay, ByTripNames, SrvBooking, SrvTrip, TurnBack } from './types';

const D = '2026-12-06';
const T = D + 'T01:10:00Z';
const names: ByTripNames = { agents: {}, boats: {}, areas: {}, vans: {} };
const cat: Catalogue = { routes: [{ id: 'r1', name: 'Similan SB', pier: 'tublamu', family_id: 'f', times: ['08:30'], kind: 'marine' }, { id: 'r2', name: 'Phi Phi', pier: 'panwa', family_id: 'g', times: ['08:00'], kind: 'marine' }],
  families: [{ id: 'f', name: 'Similan', color: '#185fa5' }, { id: 'g', name: 'Phi Phi', color: '#0F6E56' }] };
const ab = (n: number, o: Partial<Aboard> = {}): Aboard => ({ booked: { ad: n, chd: 0, inf: 0, foc: 0 }, left: { ad: n, chd: 0, inf: 0, foc: 0 }, lost: { total: 0 },
  summary: { booked: n, van_no_show: 0, pier_no_show: 0, no_show: 0, stage: '', at: '', reason_text: '' }, ...o });
const trip = (id: string, rid: string, n: number, ops: SrvTrip['operations'] = {}, o: Partial<SrvTrip> = {}): SrvTrip => ({ id, route_id: rid, service_date: D, booking_mode: 'seat', pax: { ad_fr: n }, pax_total: n, zone: 'PK', operations: ops, aboard: ab(n), ...o });
const bk = (id: string, t: SrvTrip, o: Partial<SrvBooking> = {}): SrvBooking => ({ id, external_id: 'BK-' + id, status: 'confirmed', lead_pax: 'Guest ' + id, trips: [t], ...o });
const ck = (at: string | null, actual: number | null) => ({ slot: 0, checked_in_at: at, actual_pax: actual });
const vp = [{ idx: 0, source: 'main', ad: 2, group: { number: 1, van_id: 'v1' } }];
const inp = (B: SrvBooking[], srv: ByTripDay | null = null): DayInput => ({ date: D, today: D, land: false, srv, bookings: B, board: null, avail: [], cat, names, ghosts: [],
  filter: { pier: 'all', family: '', route: null, q: '' } });
const rowsOf = (i: DayInput): RowVM[] => dayVM(i).trips.flatMap((t) => t.body.filter((x) => x.kind === 'row').map((x) => (x as Extract<typeof x, { kind: 'row' }>).row));

describe('check-in on By trip (legacy ckNoShowBadge / ckLostByType / ckPaxLeft / _ckBar from the server\'s aboard block)', () => {
  it('the badge after the lead', () => {
    expect(DA.ckBadge(trip('t', 'r1', 2))).toBeNull();
    expect(DA.ckBadge(trip('t', 'r1', 2, { checkins: { van: [ck(T, 2)], pier: [ck(T, 2)] } }))).toEqual({ cls: 't2-ckok', text: '✓ ขึ้นเรือ', title: 'เช็คอินขึ้นเรือครบแล้ว 2 คน' });
    expect(DA.ckBadge(trip('t', 'r1', 2, { checkins: { van: [ck(T, 2)] } }))?.text).toBe('✓ ขึ้นรถ');
    const ns = trip('t', 'r1', 3, {}, { aboard: ab(3, { summary: { booked: 3, no_show: 1, pier_no_show: 1, stage: 'pier', at: '08:10', reason_text: 'late' } }) });
    expect(DA.ckBadge(ns)).toEqual({ cls: 't2-ckns', text: '⚠ NS 1',
      title: 'No-show 1/3 คน (ท่าเรือ) · 08:10 · late — บันทึกจากหน้าเช็คอิน · ไม่ได้แก้ยอดจอง/ราคา (สรุปที่ Travel Summary)' });
    const all = trip('t', 'r1', 2, {}, { aboard: ab(2, { summary: { booked: 2, no_show: 2, stage: 'van' } }) });
    expect(DA.ckBadge(all)).toMatchObject({ cls: 't2-ckns t2-ckns-full', text: '⚠ NS 2' });
    expect(DA.ckBadge(all)!.title).toMatch(/^No-show 2\/2 คน \(รถรับ\) — /);
  });
  it('the red row and the travelling heads', () => {
    const t = trip('t', 'r1', 3, {}, { aboard: ab(3, { lost: { total: 1 }, left: { ad: 2, chd: 0, inf: 0, foc: 0 } }) });
    expect(DA.ckLost(t)).toBe(true);
    expect(DA.ckLeft(t, { ad: 3, chd: 0, inf: 0, foc: 0 })).toEqual({ ad: 2, chd: null, inf: null, foc: null });
    expect(DA.ckLeft(t, { ad: 2, chd: 0, inf: 0, foc: 0 })).toBeNull();   // the heads asked about are not the trip's: legacy's own rule (not drawn)
    expect(DA.ckLeft(trip('t', 'r1', 3), { ad: 3, chd: 0, inf: 0, foc: 0 })).toBeNull();
    const B = [bk('1', t), bk('2', trip('t2', 'r1', 2)), bk('3', t, { status: 'cancelled' })];
    const r = rowsOf(inp(B));
    expect(r.map((x) => [x.bkId, /t2-cklost/.test(x.cls), x.ckLeft?.ad ?? null])).toEqual([['1', true, 2], ['2', false, null]]);
  });
  it('the Notice\'s check-in bar: bookings with a van / a boat, checked in, the no-show heads', () => {
    const B = [
      bk('1', trip('t1', 'r1', 2, { boat_id: 'b1', van_parts: vp, checkins: { van: [ck(T, 2)], pier: [ck(T, 2)] } })),
      bk('2', trip('t2', 'r1', 3, { boat_id: 'b1', van_parts: vp, checkins: { van: [ck(T, 3)], pier: [ck(T, 2)] } }, { aboard: ab(3, { summary: { booked: 3, van_no_show: 0, pier_no_show: 1, no_show: 1 } }) })),
      bk('3', trip('t3', 'r1', 2, { boat_id: 'b1' })),
      bk('4', trip('t4', 'r1', 2, { boat_id: 'b1', checkins: { pier: [ck(T, 2)] } }), { status: 'cancelled' }),
    ];
    expect(ckBar(inp(B))).toEqual({ vD: 2, vT: 2, vN: 0, pD: 2, pT: 3, pN: 1 });
    expect(ckBar(inp([B[2]]))).toBeNull();
    expect(dayVM(inp(B)).notice.ck).toEqual({ vD: 2, vT: 2, vN: 0, pD: 2, pT: 3, pN: 1 });
  });
});

describe('turn-back (legacy §turnBack tbOf / tbMoneyLbl / tbOpen / tbSave / tbRemove as ops/36 sends them)', () => {
  const tb = (o: Partial<TurnBack> = {}): TurnBack => ({ reason: 'weather', note: 'คลื่นสูง', pax: 2, money: { kind: 'pending', pct: null, amt: null, note: null }, at: T, hm: '09:15', by: 'Nok', ...o });
  it('the money label', () => {
    expect(DA.tbMoneyLbl(tb())).toBe('รอตกลง');
    expect(DA.tbMoneyLbl(tb({ money: { kind: 'full' } }))).toBe('เก็บเต็ม 100%');
    expect(DA.tbMoneyLbl(tb({ money: { kind: 'refund', pct: 50 } }))).toBe('คืน 50%');
    expect(DA.tbMoneyLbl(tb({ money: { kind: 'refund', pct: 30, amt: 1500 } }))).toBe('คืน 30% ฿1,500');
    expect(DA.tbMoneyLbl(tb({ money: { kind: 'refund' } }))).toBe('คืนเงินบางส่วน');
    expect(DA.tbMoneyLbl(tb({ money: null }))).toBe('รอตกลง');
  });
  it('the row badge and the Notice line', () => {
    const t1 = trip('t1', 'r2', 2, { turn_back: tb() }), t2 = trip('t2', 'r2', 4, { turn_back: tb({ reason: 'boat', note: null, money: { kind: 'refund', pct: 50 } }) });
    expect(DA.tbBadge(t1)).toEqual({ text: '⛵ กลับเข้าท่า · รอตกลง', title: 'ออกเรือแล้วกลับเข้าท่า · อากาศ · คลื่นลม · คลื่นสูง · เงิน: รอตกลง' });
    expect(DA.tbBadge(t2)).toEqual({ text: '⛵ กลับเข้าท่า · คืน 50%', title: 'ออกเรือแล้วกลับเข้าท่า · เรือขัดข้อง · เงิน: คืน 50%' });
    expect(DA.tbBadge(trip('t', 'r2', 2))).toBeNull();
    const B = [bk('1', t1), bk('2', t2), bk('3', trip('t3', 'r1', 2))];
    expect(tbLine(inp(B))).toEqual({ n: 2, pax: 6, text: 'Phi Phi 6 pax', pend: 1 });
    expect(tbLine(inp([B[2]]))).toBeNull();
    expect(rowsOf(inp(B)).map((r) => r.bkId + ' ' + (r.req.tb?.text || '')).sort()).toEqual(['1 ⛵ กลับเข้าท่า · รอตกลง', '2 ⛵ กลับเข้าท่า · คืน 50%', '3 ']);
  });
  it('the dialog\'s form, head and body', () => {
    expect(DA.tbForm(null)).toEqual({ reason: 'weather', money: 'pending', note: '', pct: '', amt: '', mnote: '' });
    expect(DA.tbForm(tb({ money: { kind: 'refund', pct: 30, amt: null, note: 'ok' } }))).toEqual({ reason: 'weather', money: 'refund', note: 'คลื่นสูง', pct: '30', amt: '', mnote: 'ok' });
    expect(DA.tbHead(trip('t', 'r1', 3, { checkins: { pier: [ck(T, 2)] } }))).toEqual({ booked: 3, on: 2 });
    expect(DA.tbHead(trip('t', 'r1', 3, { checkins: { pier: [ck(T, null)] } }))).toEqual({ booked: 3, on: 3 });
    expect(DA.tbHead(trip('t', 'r1', 3))).toEqual({ booked: 3, on: 0 });
    const f = { reason: 'boat', money: 'refund', note: ' late ', pct: '', amt: '', mnote: '' };
    expect(DA.tbBody(f)).toEqual({ alert: 'Enter the refund as a % or an amount' });
    expect(DA.tbBody({ ...f, pct: 30 as unknown as string, amt: '500' })).toEqual({ body: { reason: 'boat', note: 'late', money: { kind: 'refund', pct: 30, amt: 500, note: null } } });
    expect(DA.tbBody({ ...f, money: 'full', pct: '30' })).toEqual({ body: { reason: 'boat', note: 'late', money: { kind: 'full', pct: null, amt: null, note: null } } });
    expect(DA.tbPath('t 1')).toBe('/operations/trip-ops/t%201/turn-back');
  });
});

describe('a closed trip\'s Manage cell (legacy bookingV2WeatherInlineCell / tcxPtCell from GET /v1/weather-closures/{id})', () => {
  const rn = (id: string) => (id === 'r2' ? 'Phi Phi' : id);
  it('each follow-up step', () => {
    expect(DA.wxCell(null, rn)).toEqual({ kind: 'none' });
    expect(DA.wxCell({ booking_id: '1', status: 'awaiting' }, rn)).toEqual({ kind: 'awaiting' });
    expect(DA.wxCell({ booking_id: '1', status: 'notified' }, rn)).toEqual({ kind: 'notified' });
    expect(DA.wxCell({ booking_id: '1', status: 'resolved', outcome: 'reschedule', new_date: '2026-12-09' }, rn)).toEqual({ kind: 'done', text: '✓ Rescheduled → 12-09' });
    expect(DA.wxCell({ booking_id: '1', status: 'resolved', outcome: 'move', new_route_id: 'r2', new_date: '2026-12-06' }, rn)).toEqual({ kind: 'done', text: '✓ Moved → Phi Phi 12-06' });
    expect(DA.wxCell({ booking_id: '1', status: 'resolved', outcome: 'credit' }, rn)).toEqual({ kind: 'done', text: '✓ Credit' });
    expect(DA.wxCell({ booking_id: '1', status: 'resolved', outcome: 'partner', partner: { name: 'Sea Star', cost: 2400, van: 'ours', drop_point: 'Chalong', drop_time: '08:00' } }, rn))
      .toEqual({ kind: 'partner', name: '→ Sea Star', line: '฿2,400 · our van → Chalong 08:00' });
    expect(DA.wxCell({ booking_id: '1', status: 'resolved', outcome: 'partner', partner: { van: 'partner' } }, rn)).toEqual({ kind: 'partner', name: '→ Partner', line: 'partner picks up' });
  });
  it('the column is on the closed trip\'s rows only', () => {
    const srv = { date: D, day: { bookings: 0, pax: { ad: 0, chd: 0, inf: 0, foc: 0, total: 0 } }, routes: [
      { route_id: 'r1', bookings: 1, pax: { ad: 2, chd: 0, inf: 0, foc: 0, total: 2 }, cancelled: { closure_id: 'wx1', reason: 'weather' } },
      { route_id: 'r2', bookings: 1, pax: { ad: 2, chd: 0, inf: 0, foc: 0, total: 2 } }] } as ByTripDay;
    const B = [bk('1', trip('t1', 'r1', 2)), bk('2', trip('t2', 'r2', 2))];
    const i = { ...inp(B, srv), follow: { 1: { booking_id: '1', status: 'notified' } } };
    const vm = dayVM(i);
    expect(vm.trips.map((t) => t.rid + ' ' + t.wx).sort()).toEqual(['r1 true', 'r2 false']);
    expect(rowsOf(i).map((r) => r.bkId + ' ' + JSON.stringify(r.wx)).sort()).toEqual(['1 {"kind":"notified"}', '2 null']);
    expect(DA.notifyPath('wx1', 'srv-1')).toBe('/v1/weather-closures/wx1/bookings/srv-1/notify');
  });
});

describe('the writes (ops/36 tbSave / tbRemove, ops/27 notify)', () => {
  const io = () => {
    const log: string[] = [], toasts: string[] = []; let refuse = ''; let yes = true;
    const o: DA.ActIO & { log: string[]; toasts: string[]; refuse: (p: string) => void; no: () => void } = {
      log, toasts, refuse: (p) => { refuse = p; }, no: () => { yes = false; },
      call: async (m, p, b) => { if (refuse && p.includes(refuse)) throw new Error('No'); log.push(m + ' ' + p + (b === undefined ? '' : ' ' + JSON.stringify(b))); return {}; },
      post: async (p, b) => { if (refuse && p.includes(refuse)) throw new Error('No'); log.push('POST ' + p + ' ' + JSON.stringify(b)); return {}; },
      queue: (fn) => fn(), fail: (t) => { toasts.push('fail ' + t); }, wrote: (k) => { log.push('wrote ' + k); },
      confirm: (m) => { log.push('ask ' + m); return yes; }, alert: (m) => { log.push('alert ' + m); },
    };
    return o;
  };
  const f = { reason: 'weather', money: 'full', note: 'x', pct: '', amt: '', mnote: '' };
  it('save, the alert before sending, a refusal', async () => {
    const a = io();
    expect(await DA.tbSave(a, 't1', f)).toBe(true);
    expect(a.log).toEqual(['PUT /operations/trip-ops/t1/turn-back {"reason":"weather","note":"x","money":{"kind":"full","pct":null,"amt":null,"note":null}}', 'wrote trip-ops']);
    const b = io();
    expect(await DA.tbSave(b, 't1', { ...f, money: 'refund' })).toBe(false);
    expect(b.log).toEqual(['alert Enter the refund as a % or an amount']);
    const c = io(); c.refuse('turn-back');
    expect(await DA.tbSave(c, 't1', f)).toBe(false);
    expect([c.log, c.toasts]).toEqual([[], ['fail Turn-back not saved']]);
  });
  it('withdraw: the question, DELETE · Cancel sends nothing', async () => {
    const a = io();
    expect(await DA.tbRemove(a, 't1')).toBe(true);
    expect(a.log).toEqual(['ask Remove the turn-back record from this booking?', 'DELETE /operations/trip-ops/t1/turn-back', 'wrote trip-ops']);
    const b = io(); b.no();
    expect(await DA.tbRemove(b, 't1')).toBeNull();
    expect(b.log).toEqual(['ask Remove the turn-back record from this booking?']);
    const c = io(); c.refuse('turn-back');
    expect(await DA.tbRemove(c, 't1')).toBe(false);
    expect(c.toasts).toEqual(['fail Turn-back not removed']);
  });
  it('Notify agent', async () => {
    const a = io();
    expect(await DA.wxNotify(a, 'wx1', 'srv-1')).toBe(true);
    expect(a.log).toEqual(['POST /v1/weather-closures/wx1/bookings/srv-1/notify {}', 'wrote weather']);
    const b = io(); b.refuse('notify');
    expect(await DA.wxNotify(b, 'wx1', 'srv-1')).toBe(false);
    expect([b.log, b.toasts]).toEqual([[], ['fail Notify agent failed']]);
  });
  it('§vue7h · a partner booking\'s undo: the question, POST …/undo-partner {} · Cancel · a refusal', async () => {
    const q = 'ask Undo "sent to partner" for VC1?\nIt goes back to awaiting a decision. Boat/van assignments are not restored.';
    const a = io();
    expect(await DA.wxUndoPartner(a, 'wx1', 'srv-1', 'VC1', 'Sea Star')).toBe(true);
    expect(a.log).toEqual([q, 'POST /v1/weather-closures/wx1/bookings/srv-1/undo-partner {}', 'wrote weather']);
    const b = io(); b.no();
    expect(await DA.wxUndoPartner(b, 'wx1', 'srv-1', 'VC1', 'Sea Star')).toBe(false);
    expect(b.log).toEqual([q]);
    const c = io(); c.refuse('undo-partner');
    expect(await DA.wxUndoPartner(c, 'wx1', 'srv-1', 'VC1', 'Sea Star')).toBe(false);
    expect(c.toasts).toEqual(['fail Undo refused (Sea Star) · nothing changed']);
  });
});

describe('the Agency / Zone header sort (legacy _bkV2T2Sort / _rowCmp)', () => {
  it('orders the rows of a zone by agent name, or by the pickup area as typed, and turns round', () => {
    const nm: ByTripNames = { agents: { a1: { name: 'Zeta Tours' }, a2: { name: 'alpha travel' } }, boats: {}, areas: {}, vans: {} };
    const B = [bk('1', trip('t1', 'r1', 2), { agent_id: 'a1', pickup_area: 'Kata' }), bk('2', trip('t2', 'r1', 2), { agent_id: 'a2', pickup_area: 'patong' }),
      bk('3', trip('t3', 'r1', 2), { agent_id: 'a3', pickup_area: 'Bangtao' })];
    const ord = (sort: DayInput['sort']) => rowsOf({ ...inp(B), names: nm, sort }).map((r) => r.bkId).join(',');
    expect(ord({ col: 'agency', dir: 'asc' })).toBe('3,2,1');   // 'a3' (no name: the id) < 'alpha travel' < 'zeta tours'
    expect(ord({ col: 'agency', dir: 'desc' })).toBe('1,2,3');
    expect(ord({ col: 'zone', dir: 'asc' })).toBe('3,1,2');
    expect(ord({ col: 'zone', dir: 'desc' })).toBe('2,1,3');
  });
});
