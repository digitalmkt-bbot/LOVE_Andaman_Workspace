import { describe, expect, it } from 'vitest';
import { cotLabel, moneyChips, moneyOf, owedOf, paidSplit, payChips, reschCash, upgChip, upgNote } from './money';
import * as DW from './dayWrites';
import { dayVM, type Catalogue, type DayInput } from './bytrip';
import type { ByTripNames, SrvBooking } from './types';

const D = '2026-12-06';
const bk = (id: string, o: Partial<SrvBooking> = {}): SrvBooking => ({ id, external_id: 'BK-' + id, status: 'confirmed', agent_id: 'a1', total: 3000, trips: [], ...o });
const inv = (o: object = {}) => ({ id: 'inv1', number: 'INV-1', status: 'issued', total: 3000, paid: 0, balance: 3000, ...o });
const names: ByTripNames = { agents: { a1: { name: 'Agent', payType: 'invoice' }, pf: { name: 'PF', payType: 'proforma' }, a_b2c: { name: 'B2C', payType: 'cot' } }, boats: {}, areas: {}, vans: {} };
const rn = (id: string) => ({ r1: 'Similan SB', r2: 'Similan Cat' } as Record<string, string>)[id] || id;

describe('the Pay chip (legacy bookingV2PayChip as ops/94 and ops/83 feed it)', () => {
  it('the invoice state, from the booking\'s own invoice', () => {
    expect(payChips(bk('1', { invoice: inv() }), 'invoice', null)[0].text).toBe('Awaiting');
    expect(payChips(bk('1', { invoice: inv({ status: 'partial' }) }), 'invoice', null)[0].text).toBe('Partial');
    expect(payChips(bk('1', { invoice: inv({ status: 'paid' }) }), 'invoice', null)[0].text).toBe('Paid');
    expect(payChips(bk('1', { invoice: inv({ status: 'void' }) }), 'invoice', null)[0].text).toBe('Invoice');   // a void invoice is none
    expect(payChips(bk('1'), 'cot', null)[0].text).toBe('COT');
  });
  it('a staff trip with nothing owed: FREE by its purpose (internal_free)', () => {
    expect(payChips(bk('1', { purpose: 'staff_welfare', internal_free: true }), 'invoice', null)[0].text).toBe('FOC · Welfare');
    expect(payChips(bk('1', { purpose: 'staff_inspection', internal_free: true }), 'invoice', null)[0].text).toBe('Inspection · FREE');
    expect(payChips(bk('1', { staff_id: 's1', internal_free: false }), 'invoice', null)[0].text).toBe('Invoice');
    expect(payChips(bk('1', { purpose: 'staff_welfare', internal_free: true, invoice: inv() }), 'invoice', null)[0].text).toBe('Awaiting');
  });
  it('a proforma booking: the server\'s Daily PFM status', () => {
    const p = (status: string) => ({ booking_id: '1', kind: 'proforma', status });
    expect(payChips(bk('1'), 'proforma', p('hold'))[0].text).toBe('On hold');
    expect(payChips(bk('1'), 'proforma', p('approved'))[0].text).toBe('Extended');
    expect(payChips(bk('1'), 'proforma', p('alert'))[0].text).toBe('⚠ เลย cutoff');
    expect(payChips(bk('1'), 'proforma', p('awaiting'))[0].text).toBe('Awaiting');
    expect(payChips(bk('1'), 'proforma', p('no_invoice'))[0].text).toBe('Pro Forma');
    expect(payChips(bk('1'), 'proforma', p('paid'))[0].text).toBe('Paid');
    // no row from the server: legacy's reading without the cutoff
    expect(payChips(bk('1'), 'proforma', null)[0].text).toBe('Pro Forma');
    expect(payChips(bk('1', { invoice: inv({ balance: 0, paid: 3000, status: 'paid' }) }), 'proforma', null)[0].text).toBe('Paid');
  });
  it('Love Kingdom: the order\'s paid chip beside the term, alone once paid', () => {
    const lk = (ps: string) => payChips(bk('1', { agent_id: 'a_b2c', payment_method: 'cot', payment_paid_status: ps, payment_paid: 500 }), 'cot', null);
    expect(lk('deposit').map((c) => c.text)).toEqual(['COT', 'Deposit']);
    expect(lk('unpaid').map((c) => c.text)).toEqual(['COT', 'Unpaid']);
    expect(lk('paid').map((c) => [c.text, c.click])).toEqual([['Paid', true]]);
    expect(lk('deposit')[1].title).toBe('B2C received THB 500 of the order total (payments + credits). Billing term is COT.');
  });
});

describe('the other Pay / Total cells', () => {
  it('COT, the cash reschedule, owed', () => {
    expect(cotLabel(bk('1', { cash_on_tour_amount: 1500 }))).toBe('COT ฿' + (1500).toLocaleString());
    expect(cotLabel(bk('1', { cash_on_tour_amount: 20, cash_on_tour_currency: 'USD' }))).toBe('COT USD 20');
    expect(cotLabel(bk('1'))).toBe('');
    expect(reschCash(bk('1', { reschedules: [{ from_date: '2026-12-01', to_date: D, collect: 'separate', charge_amount: 300, reason: 'sick' }] }))?.text).toBe('💵 เลื่อน · เก็บสด ฿' + (300).toLocaleString());
    expect(reschCash(bk('1', { reschedules: [{ collect: 'invoice', charge_amount: 300 }] }))).toBeNull();
    expect(owedOf(bk('1', { total: 1000, fee_items: [{ amount: 200 }] }))).toBe(1200);
    expect(owedOf(bk('1', { total: 1000, owed: 1500 }))).toBe(1500);
  });
  it('the upgrade chip (bkUpgPayChip fl) and its note', () => {
    const t = { id: 't1', route_id: 'r2', service_date: D, operations: { upgrade: { from_route_id: 'r1', to_route_id: 'r2', to_date: D, charge: 500, reason: 'full', upgrade_id: 'u1' } } };
    expect(upgChip(bk('1', { trips: [t] }), D, rn)).toEqual({ text: '⤴ ต้องเก็บ ฿' + (500).toLocaleString(), bg: '#B45309', title: '⤴ Upgrade จาก Similan SB · full · +฿' + (500).toLocaleString() });
    expect(upgChip(bk('1', { trips: [t], upgrades: [{ id: 'u1', collected: true }] }), D, rn)?.text).toBe('⤴ เก็บแล้ว ฿' + (500).toLocaleString());
    const free = { ...t, operations: { upgrade: { from_route_id: 'r1', to_route_id: 'r2', kind: 'promise' } } };
    expect(upgChip(bk('1', { trips: [free] }), D, rn)?.text).toBe('⤴ Free Upgrade');
    expect(upgNote(bk('1', { trips: [free] }), D, rn)).toBe('★ ⤴ Upgrade จาก Similan SB');
    expect(upgChip(bk('1', { trips: [{ ...t, route_id: 'r1' }] }), D, rn)).toBeNull();   // not on its new route: not in force
  });
  it('paid / balance (bookingV2PaidSplit)', () => {
    expect(paidSplit(bk('1', { invoice: inv({ paid: 1000, balance: 2000 }) }), 'invoice', [])).toEqual({ paid: 1000, bal: 2000 });
    // an invoice that covers other bookings too: the booking's owed when all or nothing is paid, the invoice's figures otherwise
    expect(paidSplit(bk('1', { invoice: inv({ total: 9000, paid: 0, balance: 9000 }) }), 'invoice', [])).toEqual({ paid: 0, bal: 3000 });
    expect(paidSplit(bk('1', { invoice: inv({ total: 9000, paid: 9000, balance: 0 }) }), 'invoice', [])).toEqual({ paid: 3000, bal: 0 });
    expect(paidSplit(bk('1', { invoice: inv({ total: 9000, paid: 4000, balance: 5000 }) }), 'invoice', [])).toEqual({ paid: 4000, bal: 5000, multi: 2, invNo: 'INV-1' });
    expect(paidSplit(bk('1'), 'proforma', [])).toEqual({ paid: 0, bal: 3000 });
    expect(paidSplit(bk('1'), 'invoice', [])).toBeNull();
    // a Love Kingdom order: its lines, the paid on the lowest line only
    const l1 = bk('x1', { external_id: 'b2c_LOV9_1', agent_id: 'a_b2c', total: 1000, payment_paid: 600 });
    const l2 = bk('x2', { external_id: 'b2c_LOV9_2', agent_id: 'a_b2c', total: 2000, payment_paid: 0 });
    expect(paidSplit(l1, 'cot', [l1, l2])).toEqual({ paid: 600, bal: 2400, order: 2 });
    expect(paidSplit(l2, 'cot', [l1, l2])).toBeNull();
  });
  it('extras, upgrade sales and fees in the add-on cell', () => {
    const b = bk('1', { upgrades: [{ id: 'u1', label: 'Speed', sell_price: 800, to_company: 600, commission: 200, collected: false }], fee_items: [{ type: 'reschedule', amount: 250 }, { amount: 0 }] });
    const sales = [{ id: 's1', booking_id: '1', service: 'Snorkel', qty: 2, total: 400, method: 'cot', settle: 'pending' }, { id: 's2', booking_id: '1', service: 'Photo', qty: 1, total: 100, method: 'cash' }, { id: 's3', booking_id: '9', service: 'X', total: 1 }];
    const c = moneyChips(b, sales);
    expect(c.map((x) => [x.kind, x.text])).toEqual([
      ['extra', 'Snorkel ×2 +฿' + (400).toLocaleString() + ' ⏳'], ['extra', 'Photo +฿' + (100).toLocaleString()],
      ['upgrade', '⬆ Speed ฿' + (800).toLocaleString() + ' ⚠'], ['fee', '↻ +฿' + (250).toLocaleString()],
    ]);
    expect(c[3].title).toBe('Reschedule fee · บน invoice');
    expect(moneyChips(b, [{ ...sales[0], covered_by_pier: true }])[0].got).toBe(true);
  });
  it('moneyOf reads the agent\'s term from the names', () => {
    expect(moneyOf(bk('1', { agent_id: 'pf' }), D, names, null, [], rn).chips[0].text).toBe('Pro Forma');
  });
});

describe('Re-confirm mode (as ops/39 sends it) and the rows it draws', () => {
  const io = () => {
    const log: string[] = [], toasts: string[] = []; let refuse = '';
    const x: DW.DayIO & { log: string[]; toasts: string[]; refuse: (p: string) => void; yes: boolean } = {
      log, toasts, yes: true, refuse: (p) => { refuse = p; },
      call: async (m, p, b) => { log.push(m + ' ' + p + (b ? ' ' + JSON.stringify(b) : '')); if (refuse && p.includes(refuse)) throw Object.assign(new Error('no'), { status: 409 }); return {}; },
      queue: (fn) => fn(), fail: (t) => { toasts.push('fail ' + t); }, wrote: (k) => { log.push('wrote ' + k); }, confirm: () => x.yes,
    };
    return x;
  };
  it('one row: List / โทร / ×', async () => {
    const a = io();
    expect(await DW.reconfirm(a, 'b 1', 'phone')).toBe(true);
    expect(await DW.reconfirm(a, 'b2', 'x')).toBe(true);
    expect(await DW.reconfirmClear(a, 'b2')).toBe(true);
    expect(a.log).toEqual(['PUT /v1/bookings/b%201/reconfirm {"status":"done","via":"phone"}', 'wrote booking-reconfirm',
      'PUT /v1/bookings/b2/reconfirm {"status":"done","via":"list"}', 'wrote booking-reconfirm', 'DELETE /v1/bookings/b2/reconfirm?all=true', 'wrote booking-reconfirm-clear']);
    const r = io(); r.refuse('b3');
    expect(await DW.reconfirm(r, 'b3', 'list')).toBe(false);
    expect(r.log.filter((x) => x.startsWith('wrote'))).toEqual([]);
    expect(r.toasts).toEqual(['fail Could not save re-confirm']);
  });
  it('all: the live, not yet done bookings of the route and day, one at a time; a refusal stops the rest', async () => {
    const tr = (rid: string, d = D) => ({ id: 't' + rid, route_id: rid, service_date: d });
    const L = [bk('1', { trips: [tr('r1')] }), bk('2', { trips: [tr('r1')], reconfirm: { status: 'done' } }), bk('3', { trips: [tr('r1')], status: 'cancelled' }),
      bk('4', { trips: [tr('r2')] }), bk('5', { trips: [tr('r1')], status: 'pending_approval' }), bk('6', { trips: [tr('r1', '2026-12-07')] })];
    const ids = DW.rcTargets(L, D, 'r1');
    expect(ids).toEqual(['1', '5']);
    const no = io(); no.yes = false;
    expect(await DW.reconfirmAll(no, ids, 'list')).toBeNull();
    expect(no.log).toEqual([]);
    const a = io();
    expect(await DW.reconfirmAll(a, ids, 'list')).toBe(2);
    expect(a.log).toEqual(['PUT /v1/bookings/1/reconfirm {"status":"done","via":"list"}', 'PUT /v1/bookings/5/reconfirm {"status":"done","via":"list"}', 'wrote booking-reconfirm-all']);
    const r = io(); r.refuse('/5/');
    expect(await DW.reconfirmAll(r, ids, 'list')).toBe(1);
    expect(r.log.slice(-1)).toEqual(['wrote booking-reconfirm-all']);
    expect(r.toasts).toEqual(['fail Could not re-confirm every booking (1 of 2 saved)']);
  });
  it('the Re-confirm column and strip on a trip', () => {
    const cat: Catalogue = { routes: [{ id: 'r1', name: 'Similan SB', pier: 'tublamu', family_id: 'f', times: ['08:30'], kind: 'marine' }], families: [{ id: 'f', name: 'Similan', color: '#185fa5' }] };
    const t = (id: string) => ({ id: 't' + id, route_id: 'r1', service_date: D, booking_mode: 'seat', pax: { ad_fr: 2 }, zone: 'PK', operations: {} });
    const B = [bk('1', { trips: [t('1')], reconfirm: { status: 'done', via: 'phone', at: '2026-12-05T03:04:00Z' } }), bk('2', { trips: [t('2')] }), bk('3', { trips: [t('3')], status: 'cancelled' })];
    const inp: DayInput = { date: D, today: D, land: false, srv: null, bookings: B, board: null, avail: [], cat, names, ghosts: [], filter: { pier: 'all', family: '', route: null, q: '' }, rc: true };
    const trip = dayVM(inp).trips[0];
    expect(trip.rcMode).toBe(true);
    expect(trip.rcStrip).toEqual({ done: 1, tot: 2 });
    const rows = trip.body.filter((x) => x.kind === 'row').map((x) => (x as Extract<typeof x, { kind: 'row' }>).row);
    expect(rows.map((r) => [r.bkId, r.rc?.done, r.rc?.via])).toEqual([['1', true, 'phone'], ['2', false, '']]);
    expect(dayVM({ ...inp, rc: false }).trips[0].rcStrip).toBeNull();
  });
});
