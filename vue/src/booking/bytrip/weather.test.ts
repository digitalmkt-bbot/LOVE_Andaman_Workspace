import { describe, expect, it } from 'vitest';
import * as WX from './weather';
import type { ClosureView, SrvBooking } from './types';

const D = '2026-12-06';
const bk = (id: string, o: Partial<SrvBooking> = {}): SrvBooking => ({ id, external_id: 'BK-' + id, status: 'confirmed', voucher_ref: 'VC' + id, lead_pax: 'Guest ' + id, version: 3, hotel_name: 'Hotel ' + id,
  trips: [{ id: 't' + id, route_id: 'rW', service_date: D, pax: { ad_fr: 2, chd_th: 1 }, pickup_text: '07:15-07:30', operations: {} }], ...o });
const ft = (): string => '';
const C: ClosureView = { id: 'c1', route_id: 'rW', service_date: D, reason: 'minpax', note: 'few', counts: { awaiting: 1, notified: 2, resolved: 1 },
  snapshot: { pax: 10, break_even: 12, by: 'Nok', at: D + 'T00:30:00Z' },
  bookings: [{ booking_id: 'a', status: 'awaiting', pax: 2, on_trip: true, voucher_ref: 'VCa', lead_pax: 'A', refundable: 0 },
    { booking_id: 'b', status: 'notified', pax: 3, on_trip: true, voucher_ref: 'VCb', lead_pax: 'B', refundable: 400, notified_at: D + 'T02:00:00Z', payment_state: 'partial' },
    { booking_id: 'c', status: 'notified', pax: 4, on_trip: false },
    { booking_id: 'd', status: 'resolved', outcome: 'partner', pax: 2, on_trip: true, partner: { name: 'Sea Star', cost: 2400, partner_id: 'pc1', emailed_at: D + 'T03:01:00Z', emailed_to: 'x@y' } }] };

describe('the closed trip (legacy tcxByTripBanner / tcxDlg / tcxPartner over ops/27)', () => {
  it('the banner: reason words, note, snapshot, counts', () => {
    expect(WX.bannerVM(C, 'few')).toEqual({ r: WX.TCX_R.minpax, sub: 'few · 10 / 12 pax · Nok 12-06 00:30 · resolve booking by booking', open: 3, total: 4 });
    expect(WX.bannerVM(null, '').sub).toBe('resolve booking by booking');
    expect(WX.reasonKey({ reason: 'strike' })).toBe('other');
    expect(WX.reasonKey(null)).toBe('weather');
  });
  it('a booking of the trip: pax, types, the reschedule guard', () => {
    const b = WX.wxBk(bk('1', { special_meals_allergies: 'peanut' }), 'rW', D, 'Agent', 1000, { booking_id: '1', status: 'notified' }, ft);
    expect(b).toMatchObject({ ref: 'VC1', agent: 'Agent', pax: 3, ad: 2, chd: 1, inf: 0, pk: '07:15-07:30', allergies: ['peanut'], others: false, resolved: false, tripId: 't1', version: 3 });
    const two = bk('2'); two.trips!.push({ id: 'x', route_id: 'rA', service_date: D, pax: { ad_fr: 1 } });
    expect(WX.wxBk(two, 'rW', D, null, 0, null, ft)).toMatchObject({ agent: 'B2C', others: true });
  });
  it('the dialog: opens on Reschedule the day after (Move program when below break-even), the bulk one on the open bookings still on the trip', () => {
    expect(WX.dlgOne('c1', 'rW', D, 'b', 'weather')).toMatchObject({ out: 'reschedule', rsDs: '2026-12-07', toDs: D, bulk: false });
    expect(WX.dlgOne('c1', 'rW', D, 'b', 'minpax').out).toBe('move');
    expect(WX.dlgBulk(C)).toMatchObject({ ids: ['a', 'b'], n: 2, bulkPax: 5, out: 'move', bulk: true });
    const d = WX.dlgSet({ ...WX.dlgOne('c1', 'rW', D, 'b', ''), nr: 'rA' }, 'toDs', '2026-12-08');
    expect(d.nr).toBe('');
    expect(WX.targetsQuery(d)).toEqual({ to_date: '2026-12-08', all_piers: '', booking_id: 'b' });
  });
  it('the dialog text: Credit off with nothing paid, the money words, the bulk segment', () => {
    const one = WX.dlgOne('c1', 'rW', D, 'b', 'weather');
    const bkx = WX.wxBk(bk('b'), 'rW', D, 'Agent', 1000, null, ft);
    const v = WX.dlgVM({ ...one, out: 'refund' }, { routeName: 'PG', bk: bkx, paid: 0, reason: 'weather', targets: null });
    expect(v.head).toBe('☁ TRIP CANCELLED · WEATHER · PG · ' + D);
    expect(v.title).toBe('VCb · Agent · 3 pax');
    expect(v.seg.find((s) => s.k === 'credit')!.dis).toBe(true);
    expect(v.text).toBe('Booking is cancelled and nothing has been paid.');
    expect(WX.dlgVM({ ...one, out: 'credit' }, { routeName: 'PG', bk: bkx, paid: 1234.4, reason: 'weather', targets: null }).text).toBe('Booking is cancelled and ฿1,234 stays as agent credit.');
    const b = WX.dlgVM({ ...WX.dlgBulk(C)!, out: 'partner' }, { routeName: 'PG', bk: null, paid: 0, reason: 'minpax', targets: null });
    expect(b.title).toBe('Send all 2 bookings · 5 pax');
    expect(b.seg.map((s) => s.label + (s.on ? '*' + s.bg : ''))).toEqual(['Move program', '→ Send to partner*#0F6E56']);
    expect(b.apply).toBe('Apply to 2');
  });
  it('the programme to move to: the one picked, else the server\'s suggestion, else the first', () => {
    const a = { suggested_route_id: 'rB', targets: [{ route_id: 'rA', name: 'A' }, { route_id: 'rB', name: 'B', fits: false, free: 1 }] };
    const d = WX.dlgOne('c1', 'rW', D, 'b', 'minpax');
    expect(WX.pickedTarget(d, a)).toBe('rB');
    expect(WX.pickedTarget({ ...d, nr: 'rA' }, a)).toBe('rA');
    expect(WX.pickedTarget(d, { targets: [{ route_id: 'rA', name: 'A' }] })).toBe('rA');
    expect(WX.pickedTarget(d, null)).toBe('');
    expect(WX.mapTargets(a)[1]).toEqual({ id: 'rB', name: 'B', pier: '', free: 1, time: '', fits: false });
  });
  it('the partner form: names, the money boxes, the message, the email line, the request', () => {
    const co: WX.Company[] = [{ id: 'pc1', name: 'Sea Star', email: 'x@y', price_per_head: 1200, active: true }, { id: 'pc2', name: 'Blue', active: false }];
    const used = WX.usedNames({ partners: [{ name: 'sea star', uses: 3, last_at: 'z', price_per_head: 900 }, { name: 'Old', uses: 1, price_per_head: 700 }] });
    expect(WX.ptNames(co, used)).toEqual([{ name: 'Sea Star', n: 3, last: 'z', ppx: 1200 }, { name: 'Old', n: 1, last: '', ppx: 700 }]);
    expect(WX.ptMoney(2000, 3, '').map((m) => m.v)).toEqual(['฿2,000', '—', '—']);
    expect(WX.ptMoney(2000, 3, '800').map((m) => m.v + '/' + m.sub)).toEqual(['฿2,000/existing invoice · not touched', '฿2,400/800 × 3 pax', '฿-400/-20% before van cost']);
    const b1 = WX.wxBk(bk('1', { special_meals_allergies: 'peanut' }), 'rW', D, 'A', 1000, null, ft);
    const P = { ...WX.ptInit(['1']), drop: 'Chalong', time: '07:30', ppx: '500' };
    expect(WX.ptMsg(P, 'rW', D, 'PG', [b1])).toBe('Guests for partner · PG · 06/12/2026\n\nVC1 · Guest 1 · 2 AD 1 CHD\nOur van: Hotel 1 07:15-07:30 → Chalong by 07:30\n⚠ Allergy: peanut\n\nPrice 500/head × 3 = 1,500 THB · bill to Love Andaman');
    expect(WX.mailRow(co, { ...P, name: 'sea star' })).toMatchObject({ kind: 'mail', email: 'x@y', btn: 'Edit partner', arg: 'pc1' });
    expect(WX.mailRow(co, { ...P, name: 'Blue' })).toMatchObject({ kind: 'noemail', btn: 'Add email', arg: 'pc2' });
    expect(WX.mailRow(co, { ...P, name: 'Sun' })).toMatchObject({ kind: 'notlisted', btn: 'Add to list', arg: '+Sun' });
    expect(WX.mailRow(co, { ...P, name: '' })).toMatchObject({ kind: 'none', btn: 'Partners', arg: '' });
    expect(WX.ptPick({ ...P, ppx: '' }, 'SEA STAR', WX.ptNames(co, used))).toMatchObject({ name: 'Sea Star', ppx: '1200' });
    const d = { ...WX.dlgOne('c1', 'rW', D, '1', ''), out: 'partner' as const, pt: { ...P, name: 'Sea Star', ref: ' R1 ', noEmail: true } };
    expect(WX.partnerReq(d, [b1], co)).toEqual({ ask: null, body: { name: 'Sea Star', price_per_head: 500, booking_ids: ['1'], vans: { 1: 'ours' }, ref: 'R1', drop_point: 'Chalong', drop_time: '07:30', partner_id: 'pc1', email: false } });
    expect(WX.partnerReq({ ...d, pt: { ...d.pt, name: ' ' } }, [b1], co)).toEqual({ alert: 'Enter the partner company.' });
    expect(WX.partnerReq({ ...d, pt: { ...d.pt, ppx: '' } }, [b1], co)).toEqual({ alert: 'Enter the partner price per head (0 if there is no charge).' });
    expect(WX.partnerReq(d, [{ ...b1, resolved: true }], co)).toEqual({ alert: 'Nothing left to send on this trip.' });
    const b2 = { ...b1, id: '2', pax: 2 };
    const two = WX.partnerReq({ ...d, ids: ['1', '2'], pt: { ...d.pt, van: { 1: 'ours', 2: 'partner' } } }, [b1, b2], null) as { ask: string; body: Record<string, unknown> };
    expect(two.ask).toBe('Send 2 booking(s) · 5 guest(s) to Sea Star?\nPrice 500/head · total 2,500 THB.');
    expect(two.body.vans).toEqual({ 1: 'ours', 2: 'partner' });
    expect(two.body.partner_id).toBeUndefined();
  });
  it('the partner list editor body', () => {
    expect(WX.companyBody('', { name: ' Sun ', email: '', price_per_head: '650' }, true)).toEqual({ body: { name: 'Sun', price_per_head: 650, active: true } });
    expect(WX.companyBody('pc1', { name: 'Sea', email: '', price_per_head: '', contact_name: 'M' }, false)).toEqual({ body: { name: 'Sea', contact_name: 'M', email: null, phone: null, line_id: null, price_per_head: null, note: null, active: false } });
    expect(WX.companyBody('', { name: '' }, true)).toEqual({ alert: 'Enter the partner company name.' });
  });
  it('the panel rows', () => {
    const R = WX.panelRows(C, (id) => id.toUpperCase());
    expect(R.map((r) => r.badge.text)).toEqual(['To notify', 'Notified · 2026-12-06 · awaiting', 'Notified · awaiting', 'Resolved']);
    expect(R[1]).toMatchObject({ head: 'VCb · B ', money: 'Refundable ฿400', payment: 'partial', pax: 3 });
    expect(R[3]).toMatchObject({ done: '✓ Sent to partner · Sea Star · ฿2,400', mail: { label: 'Resend', line: 'Emailed 2026-12-06 03:01 · x@y' } });
  });
});

describe('the writes, as ops/27 sends them', () => {
  const io = () => {
    const log: string[] = []; let refuse: { p: string; status?: number; code?: string; message?: string } | null = null; let yes = true;
    const o: WX.WxIO & { log: string[]; refuse: (r: typeof refuse) => void; no: () => void } = {
      log, refuse: (r) => { refuse = r; }, no: () => { yes = false; },
      get: async () => ({}),
      post: async (p, b) => { if (refuse && p.includes(refuse.p) && !(b as Record<string, unknown>)?.move_anyway) throw Object.assign(new Error(refuse.message || 'No'), refuse); log.push('POST ' + p + ' ' + JSON.stringify(b)); return { skipped: [{ booking_id: 'x', code: 'charter' }] }; },
      patch: async (p, b) => { log.push('PATCH ' + p + ' ' + JSON.stringify(b)); return { partner_company: { id: 'pc1', name: 'S' } }; },
      bookingWrite: async (m, p, bk, b) => { if (refuse && p.includes(refuse.p) && !(b as Record<string, unknown>)?.move_anyway) throw Object.assign(new Error(refuse.message || 'No'), refuse); log.push(m + ' ' + p + ' ' + bk.opsVersion + ' ' + JSON.stringify(b)); return { refunds: [{ kind: 'refund', amount: 400 }] }; },
      queue: (fn) => fn(), fail: (t, e) => { log.push('fail ' + t + ' · ' + (e as Error).message); }, toast: (t) => { log.push('toast ' + t.title + ' · ' + t.sub); },
      wrote: (k) => { log.push('wrote ' + k); }, confirm: (m) => { log.push('ask ' + m); return yes; }, alert: (m) => { log.push('alert ' + m); },
    };
    return o;
  };
  const b = WX.wxBk(bk('1'), 'rW', D, 'A', 1000, null, ft);
  it('move one, its seats question, Cancel', async () => {
    const x = io();
    expect(await WX.moveOne(x, b, 'rW', D, 'rA', D)).toBe(true);
    expect(x.log).toEqual(['POST /v1/bookings/1/move-program 3 {"trip_id":"t1","to_route_id":"rA","to_date":"2026-12-06"}', 'wrote weather']);
    const y = io(); y.refuse({ p: 'move-program', status: 409, code: 'not_enough_seats', message: 'Only 1 seat. Send move_anyway: true to move anyway.' });
    expect(await WX.moveOne(y, b, 'rW', D, 'rA', D)).toBe(true);
    expect(y.log).toEqual(['ask Only 1 seat.\nMove anyway?', 'POST /v1/bookings/1/move-program 3 {"trip_id":"t1","to_route_id":"rA","to_date":"2026-12-06","move_anyway":true}', 'wrote weather']);
    const z = io(); z.no(); z.refuse({ p: 'move-program', status: 409, code: 'not_enough_seats', message: 'Only 1 seat.' });
    expect(await WX.moveOne(z, b, 'rW', D, 'rA', D)).toBe(false);
    expect(z.log).toEqual(['ask Only 1 seat.\nMove anyway?']);
    const w = io();
    expect(await WX.moveOne(w, b, 'rW', D, '', D)).toBe(false);
    expect(w.log).toEqual(['alert Pick the program to move this booking to.']);
  });
  it('move all: the skipped toast', async () => {
    const x = io();
    expect(await WX.moveAll(x, 'c1', 'rA', D)).toBe(true);
    expect(x.log).toEqual(['POST /v1/weather-closures/c1/move-program {"to_route_id":"rA","to_date":"2026-12-06"}', 'toast 1 booking(s) not moved · x · charter', 'wrote weather']);
  });
  it('reschedule, cancel-weather, the guards, a refusal', async () => {
    const x = io();
    expect(await WX.resolveOne(x, b, D, 'reschedule', '2026-12-07')).toBe(true);
    expect(await WX.resolveOne(x, b, D, 'refund', '')).toBe(true);
    expect(x.log).toEqual(['POST /v1/bookings/1/reschedule 3 {"from_date":"2026-12-06","to_date":"2026-12-07","reason":"weather"}', 'wrote weather',
      'POST /v1/bookings/1/cancel-weather 3 {"outcome":"refund"}', 'toast Weather cancel saved · refund · refund ฿400', 'wrote weather']);
    const y = io();
    expect(await WX.resolveOne(y, { ...b, others: true }, D, 'reschedule', '2026-12-07')).toBe(false);
    expect(await WX.resolveOne(y, b, D, 'reschedule', D)).toBe(false);
    y.refuse({ p: 'cancel-weather', message: 'Booking has travelled' });
    expect(await WX.resolveOne(y, b, D, 'cancel', '')).toBe(false);
    expect(y.log).toEqual(['fail Reschedule refused · booking has other trips that day · move the other trip(s) on 2026-12-06 in Booking first, then reschedule this one',
      'fail Reschedule needs a different day · choose a day other than 2026-12-06', 'fail Resolve refused · nothing changed · Booking has travelled']);
  });
  it('send to partner, email again, save a company', async () => {
    const x = io();
    expect(await WX.sendPartner(x, 'c1', { name: 'S' })).toBe(true);
    expect(await WX.emailAgain(x, 'c1', 'b')).toBe(true);
    expect(await WX.saveCompany(x, 'pc1', { phone: '1' })).toEqual({ id: 'pc1', name: 'S' });
    expect(x.log).toEqual(['POST /v1/weather-closures/c1/send-to-partner {"name":"S"}', 'wrote weather', 'POST /v1/weather-closures/c1/email-partner {"booking_ids":["b"]}',
      'PATCH /v1/partner-companies/pc1 {"phone":"1"}', 'toast Partner saved · S · undefined']);
    const y = io(); y.refuse({ p: 'send-to-partner', message: 'No' });
    expect(await WX.sendPartner(y, 'c1', {})).toBe(false);
    expect(y.log).toEqual(['fail Send to partner refused · nothing changed · No']);
  });
});
