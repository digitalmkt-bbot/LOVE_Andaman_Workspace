import { describe, expect, it } from 'vitest';
import * as S from './sales';

const sale = (o: Partial<S.SaleRow> = {}): S.SaleRow => ({ id: 's1', service: 'Snorkel gear', qty: 2, unit_price: 150, total: 300, to_company: 100, commission: 200, seller: 'Nok', method: 'cash', fee_pct: 0, settle: 'done', slips: [], ...o });

describe('the pay block (legacy _bkExtraPay)', () => {
  it('a new block, an edited sale, a split sale, an upgrade', () => {
    expect(S.payReset(null, true)).toEqual({ m: 'cash', feePct: '3', slips: [], split: false, amts: { cash: '', transfer: '', card: '' }, cot: true });
    expect(S.salePay(sale({ method: 'card', fee_pct: 3, slips: [{ id: 'f1', name: 'a.pdf', mime: 'application/pdf' }] }))).toMatchObject({ m: 'card', feePct: '3', slips: [{ id: 'f1' }], split: false });
    const sp = S.salePay(sale({ method: 'split', split: [{ method: 'cash', amount: 200 }, { method: 'card', amount: 100 }] }));
    expect(sp).toMatchObject({ m: 'cash', split: true, amts: { cash: '200', transfer: '', card: '100' } });
    expect(S.upPay({ method: 'cot' })).toMatchObject({ m: 'cash', cot: false });
  });
  it('ways, split, fee, fill the rest, the % box', () => {
    let P = S.payReset(null, true);
    expect(S.payWays(P).map((w) => w[0])).toEqual(['cash', 'transfer', 'card', 'cot']);
    expect(S.payWays(S.payReset(null, false)).map((w) => w[0])).toEqual(['cash', 'transfer', 'card']);
    P = S.setSplit(S.setWay(P, 'card'), true, 650);
    expect([S.splitOn(P), P.amts, S.payWays(P)]).toEqual([true, { cash: '', transfer: '', card: '650' }, []]);
    P = S.setAmt(P, 'card', '250');
    expect(S.splitSum(P)).toBe(250);
    P = S.fillRest(P, 'cash', 650);
    expect(P.amts.cash).toBe('400');
    expect(S.payFee(P, 650)).toBe(7.5);
    expect(S.setPct(P, '7').feePct).toBe('5');
    expect(S.setPct(P, '2.555x').feePct).toBe('2.55');
    expect(S.anyNonCash(P)).toBe(true);
    expect(S.payFee(S.setWay(S.payReset(null, false), 'card'), 1000)).toBe(30);
  });
});

describe('the Extra window (ops/36 bookingV2ExtraSave → toTourSaleBody)', () => {
  it('a new cash sale on the day on screen', () => {
    const f = { ...S.newExtraForm(), qty: '2', company: '500', seller: ' Nok ' };
    expect(S.extraBase(f)).toBe(1300);
    expect(S.extraComm(f)).toBe(800);
    expect(S.extraSaveBody(f, S.payReset(null, true), '2026-12-07')).toEqual({ ask: null, body: { service: 'Longtail Join', qty: 2, unit_price: 650, to_company: 500, seller: 'Nok', method: 'cash', fee_pct: 0, slip_ids: [], trip_date: '2026-12-07' } });
  });
  it('a card sale with no slip asks first; a split must add up; cash on tour sends no slips', () => {
    const f = S.newExtraForm();
    const card = S.extraSaveBody(f, S.setWay(S.payReset(null, true), 'card'), '');
    expect(card).toMatchObject({ ask: 'ยังไม่ได้แนบสลิป\n\nบันทึกก่อนแล้วแนบทีหลังได้ · กด OK เพื่อบันทึกเลย', body: { method: 'card', fee_pct: 3 } });
    expect('trip_date' in (card as { body: object }).body).toBe(false);
    let P = S.setAmt(S.setSplit(S.payReset(null, true), true, 650), 'cash', '400');
    expect(S.extraSaveBody(f, P, '')).toEqual({ alert: 'ยอดที่ใส่รวม ฿400 ไม่เท่ายอดขาย ฿650\n\nยังขาด ฿250 · กด "ใส่ที่เหลือ" ที่บรรทัดวิธีที่ต้องการ' });
    P = S.fillRest(P, 'card', 650);
    expect(S.extraSaveBody(f, { ...P, slips: [{ id: 'f9', name: 'x', mime: 'image/jpeg' }] }, '')).toMatchObject({ ask: null, body: { method: 'split', fee_pct: 3, slip_ids: ['f9'], split: [{ method: 'cash', amount: 400 }, { method: 'card', amount: 250 }] } });
    expect(S.extraSaveBody(f, { ...S.setWay(S.payReset(null, true), 'cot'), slips: [{ id: 'f1', name: 'x', mime: 'x' }] }, '')).toMatchObject({ ask: null, body: { method: 'cot', slip_ids: [] } });
    expect(S.extraSaveBody({ ...f, price: '0' }, S.payReset(null, true), '')).toEqual({ alert: 'ใส่ราคา' });
  });
  it('edit form, preset, the day, got', () => {
    expect(S.editExtraForm(sale())).toEqual({ editId: 's1', preset: 4, qty: '2', name: 'Snorkel gear', price: '150', company: '100', seller: 'Nok' });
    expect(S.extraPreset(S.newExtraForm(), 1)).toMatchObject({ preset: 1, name: 'Longtail (Private)', price: '4500' });
    expect(S.extraDay(['2026-12-01', '2026-12-03'], '2026-12-03')).toBe('2026-12-03');
    expect(S.extraDay(['2026-12-01', '2026-12-03'], '2026-12-09')).toBe('2026-12-01');
    expect(S.saleGot(sale({ method: 'cot', settle: 'pending' }))).toBe(false);
    expect(S.saleGot(sale({ method: 'cot', settle: 'pending', covered_by_pier: true }))).toBe(true);
  });
});

describe('the upgrade-sale window (legacy bookingV2UpgradeSave → ops/40 toServer · planEdit)', () => {
  const up: S.UpRow = { id: 'up_1', label: 'Boat upgrade (speedboat)', sell_price: 1500, to_company: 1000, commission: 500, seller: null, note: null, collected: false, settle: 'pending', method: 'cash', fee_pct: 0, slips: [] };
  it('a new sale is the whole item', () => {
    const f = { ...S.newUpForm(), sell: '1200', company: '800', seller: 'Nok' };
    expect(S.upSaveItem(f, S.payReset(null, false), null, 'up_9')).toEqual({ item: { id: 'up_9', label: 'Longtail · Join → เหมา (Charter)', sell_price: 1200, to_company: 800, seller: 'Nok', note: null, collected: false, settle: null, method: 'cash', fee_pct: 0, slips: [] } });
    expect(S.upSaveItem(S.newUpForm(), S.payReset(null, false), null, 'x')).toEqual({ alert: 'ใส่ราคาขาย' });
  });
  it('an edit sends only what changed', () => {
    const f = { ...S.editUpForm(up), coll: true };
    const P = { ...S.setWay(S.upPay(up), 'card'), slips: [{ id: 'f2', name: 's.pdf', mime: 'application/pdf' }] };
    const r = S.upSaveItem(f, P, up, 'unused') as { item: S.UpItem };
    // the upgrade's fee % was 0, so switching to card keeps fee_pct 0 (legacy _bkxPayReset takes the sale's own %)
    expect(S.upDiff(S.upItemOf(up), r.item)).toEqual({ collected: true, method: 'card', slips: [{ id: 'f2' }] });
    expect(S.upDiff(S.upItemOf(up), (S.upSaveItem(S.editUpForm(up), S.upPay(up), up, '') as { item: S.UpItem }).item)).toBeNull();
    expect(S.upTotals([up, { ...up, sell_price: 500, commission: 100 }])).toEqual({ sell: 2000, comm: 600 });
  });
});

describe('the writes', () => {
  const io = (answer: (m: string, p: string, b: unknown) => unknown) => {
    const log: string[] = [], toasts: string[] = []; let yes = true;
    const o: S.SaleIO & { log: string[]; toasts: string[]; no: () => void } = {
      log, toasts, no: () => { yes = false; },
      get: async (p) => { log.push('GET ' + p); return answer('GET', p, null); },
      post: async (p, b) => { log.push('POST ' + p); return answer('POST', p, b); },
      bookingWrite: async (m, p, bk, b) => { log.push(m + ' ' + p + ' "' + bk.opsVersion + '" ' + JSON.stringify(b ?? null)); const r = answer(m, p, b); if (r instanceof Error) throw r; return r; },
      queue: (fn) => fn(), fail: (t) => { toasts.push('fail ' + t); }, wrote: (k) => { log.push('wrote ' + k); },
      confirm: (m) => { log.push('ask ' + m); return yes; }, alert: (m) => { log.push('alert ' + m); },
    };
    return o;
  };
  const err = (status: number, code: string, message: string) => Object.assign(new Error(message), { status, code });
  const B = { id: 'srv-1', version: 4 };
  it('tour sales: save, delete, collect, a refusal', async () => {
    const a = io((m) => (m === 'DELETE' ? null : sale({ id: 's7' })));
    expect((await S.saveSale(a, B, null, { service: 'x', qty: 1, unit_price: 5, to_company: 0, seller: null, method: 'cash', fee_pct: 0, slip_ids: [] }))?.id).toBe('s7');
    expect(await S.deleteSale(a, B, 's7')).toBe(true);
    expect((await S.collectSale(a, B, sale({ id: 's7', total: 650.4 })))?.id).toBe('s7');
    expect(a.log).toEqual(['POST /v1/bookings/srv-1/tour-sales "4" {"service":"x","qty":1,"unit_price":5,"to_company":0,"seller":null,"method":"cash","fee_pct":0,"slip_ids":[]}', 'wrote booking-tour-sale',
      'DELETE /v1/bookings/srv-1/tour-sales/s7 "4" null', 'wrote booking-tour-sale-delete',
      'ask ยืนยันว่าเก็บเงิน "Snorkel gear" ฿650 เป็นเงินสดแล้ว', 'POST /v1/bookings/srv-1/tour-sales/s7/collect "4" {"method":"cash"}', 'wrote booking-tour-sale-collect']);
    const r = io(() => err(409, 'cancelled', 'No'));
    expect(await S.saveSale(r, B, 's1', { service: 'x', qty: 1, unit_price: 5, to_company: 0, seller: null, method: 'cash', fee_pct: 0, slip_ids: [] })).toBeNull();
    expect(r.toasts).toEqual(['fail Could not save on-tour sale']);
  });
  it('upgrade sales: POST the item, PATCH the change, DELETE, booking_closed asks', async () => {
    const up: S.UpRow = { id: 'up_1', label: 'L', sell_price: 100, to_company: 0, collected: false, method: 'cash', fee_pct: 0, slips: [] };
    const a = io(() => ({ id: 'srv-1', version: 5 }));
    const item = (S.upSaveItem({ ...S.editUpForm(up), sell: '150' }, S.upPay(up), up, '') as { item: S.UpItem }).item;
    expect(await S.saveUp(a, B, item, up)).toEqual({ id: 'srv-1', version: 5 });
    expect(await S.saveUp(a, B, S.upItemOf(up), up)).toBe('same');
    await S.deleteUp(a, B, 'up_1');
    expect(a.log).toEqual(['PATCH /v1/bookings/srv-1/upgrades/up_1 "4" {"sell_price":150}', 'wrote booking', 'DELETE /v1/bookings/srv-1/upgrades/up_1 "4" {}', 'wrote booking']);
    const c = io((m, p, b) => ((b as { edit_anyway?: boolean }).edit_anyway ? { id: 'srv-1' } : err(409, 'booking_closed', 'Closed. Edit anyway?')));
    expect(await S.saveUp(c, B, item, null)).toEqual({ id: 'srv-1' });
    expect(c.log[1]).toBe('ask Closed. Edit anyway?');
    expect(c.log[2]).toContain('"edit_anyway":true');
    const d = io(() => err(409, 'booking_closed', 'Closed.')); d.no();
    expect(await S.saveUp(d, B, item, null)).toBeNull();
    expect(d.toasts).toEqual([]);
  });
});
