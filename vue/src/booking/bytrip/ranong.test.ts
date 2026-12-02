import { describe, expect, it } from 'vitest';
import * as RN from './ranong';
import type { TmBooking, TmCtx, TmRow } from './ranong';

const idv = (s12: string): string => { let sum = 0; for (let i = 0; i < 12; i++) sum += (+s12[i]) * (13 - i); return s12 + ((11 - (sum % 11)) % 10); };
const ID = idv('110170023070');
const RAN = (rid: string): boolean => rid === 'rn';
const ctxOf = (bks: TmBooking[], rows: TmRow[] = []): TmCtx => {
  const R: Record<string, Record<string, TmRow>> = {};
  rows.forEach((r) => { (R[r.booking_id] ??= {})[r.pax_key] = r; });
  return { rows: R, bk: (id) => bks.find((b) => b.id === id) || null, ranong: RAN, sibs: (id) => RN.sibsOf(id, bks, RAN) };
};
const row = (b: string, k: string, o: Partial<TmRow>): TmRow => ({ booking_id: b, pax_key: k, ...o });

describe('the ID card (legacy tmIdOk / tmIdFmt / tmIdSpaced)', () => {
  it('checks the 13th digit', () => {
    expect(RN.idOk(ID)).toBe(true);
    expect(RN.idOk(ID.slice(0, 12) + ((+ID[12] + 1) % 10))).toBe(false);
    expect(RN.idOk('1-1017-00230-70-' + ID[12])).toBe(true);
    expect(RN.idOk('123')).toBe(false);
  });
  it('formats 13 digits only', () => {
    expect(RN.idFmt(ID)).toBe('1-1017-00230-70-' + ID[12]);
    expect(RN.idSpaced(ID)).toBe('1 1017 00230 70 ' + ID[12]);
    expect(RN.idFmt('12a3')).toBe('123');
    expect(RN.idDigits('1'.repeat(20))).toHaveLength(13);
  });
});

describe('the date of birth (legacy tmDobNorm / tmDobOk / tmDobIso)', () => {
  it('reads the shapes legacy reads', () => {
    expect(RN.dobNorm('12/5/1990')).toBe('12/05/1990');
    expect(RN.dobNorm('12-05-1990')).toBe('12/05/1990');
    expect(RN.dobNorm('12051990')).toBe('12/05/1990');
    expect(RN.dobNorm('1990-05-12')).toBe('12/05/1990');
    expect(RN.dobNorm('3/4/2533')).toBe('03/04/1990');
    expect(RN.dobNorm('31/02/1990')).toBe('31/02/1990');   // no such day: kept as typed
    expect(RN.dobNorm(' abc ')).toBe('abc');
    expect(RN.dobNorm('')).toBe('');
  });
  it('is valid only for a real day from 1900', () => {
    expect(RN.dobOk('12/05/1990')).toBe(true);
    expect(RN.dobOk('31/02/1990')).toBe(false);
    expect(RN.dobOk('01/01/1899')).toBe(false);
    expect(RN.dobIso('3/4/2533')).toBe('1990-04-03');
  });
});

describe('nationality (legacy bookingV2AllNats / tmNatNorm)', () => {
  const L = [{ code: 'TH', name: 'Thai' }, { code: 'OTHER', name: 'Other' }, { code: 'XX', name: 'Custom', custom: true }, { code: 'CN', name: 'Chinese' }];
  it('lists the built-ins, the added ones, then Other', () => {
    expect(RN.allNats(L).map((x) => x.code)).toEqual(['TH', 'CN', 'XX', 'OTHER']);
  });
  it('takes a code, a name or the start of a name', () => {
    expect(RN.natNorm('th', L)).toBe('TH');
    expect(RN.natNorm('Chinese', L)).toBe('CN');
    expect(RN.natNorm('chi', L)).toBe('CN');
    expect(RN.natNorm('ZZ', L)).toBe('ZZ');
    expect(RN.natNorm('zzzz', L)).toBe('');
    expect(RN.natLabel('CN', L)).toBe('Chinese · CN');
  });
});

describe('the travellers and their figures (legacy tmPaxList / tmPaxOk / tmBkStatus / tmMissHtml / tmQr*)', () => {
  const thai: TmBooking = { id: 'a', lead_pax: 'สมชาย ใจดี', lead_nationality: 'TH', passengers: [{ name: 'สมหญิง', nationality: 'TH' }], trips: [{ route_id: 'rn', service_date: 'D', pax: { ad_th: 3 } }] };
  it('pads the heads the trip carries past the names', () => {
    const L = RN.paxList(thai, { ranong: RAN });
    expect(L.map((p) => [p.key, !!p.lead, !!p.pad])).toEqual([['lead', true, false], ['0', false, false], ['1', false, true]]);
    expect(RN.paxList({ ...thai, trips: [{ route_id: 'x', service_date: 'D', pax: { ad: 5 } }] }, { ranong: RAN })).toHaveLength(2);
  });
  it('takes the Thai / English name and nationality from the booking', () => {
    const c = ctxOf([thai]);
    const [lead, , pad] = RN.paxList(thai, c);
    expect(RN.thDef(c, 'a', lead)).toBe('สมชาย ใจดี');
    expect(RN.enDef(c, 'a', lead)).toBe('');
    expect(RN.natDef(c, thai, pad)).toBe('TH');
    expect(RN.natDef(c, { ...thai, lead_insurance_nationality: 'MM' }, lead)).toBe('TH');   // ctx.bk is the booking read: the insurer's field from there
    const c2 = ctxOf([{ ...thai, lead_insurance_nationality: 'MM' }]);
    expect(RN.natDef(c2, thai, lead)).toBe('MM');
  });
  it('counts a traveller complete with all six, marks each column', () => {
    const c = ctxOf([thai], [row('a', 'lead', { en_name: 'Somchai', id_no: ID, id_laser: 'J1', dob: '12/05/1990', qr: '1' }), row('a', '0', { remark: 'ส่งแล้ว ออกแล้ว', id_no: '1234567890123' })]);
    expect(RN.bkStatus(c, thai)).toEqual({ n: 3, ok: 1, miss: 2 });
    expect(RN.btnState(RN.bkStatus(c, thai))).toBe('miss');
    expect(RN.chipBare(RN.bkStatus(c, thai))).toEqual({ icon: '🪪', text: 'ตม.', count: '1/3' });
    expect(RN.missMarks(c, thai).map((m) => m.cls)).toEqual(['pt', 'pt', 'ok', 'pt', 'pt', 'pt']);
    expect(RN.missMarks(c, thai)[1].title).toBe('ชื่ออังกฤษ · มี 1 จาก 3 คน');
    expect(RN.missText(c, thai)).toBe('ชื่ออังกฤษ 2 · เลขบัตร 2 · วันเกิด 2');
    expect(RN.qrStatus(c, thai)).toEqual({ n: 3, on: 2 });
    expect(RN.qrChip(RN.qrStatus(c, thai))).toEqual({ cls: 'pt', text: '2/3', title: 'QR ออกแล้ว 2 จาก 3 คน · ขาด 1' });
    expect(RN.qrAllTo(c, thai)).toEqual([{ key: 'lead', qr: '1' }, { key: '0', qr: '1' }, { key: '1', qr: '1' }]);
    expect(RN.qrSum(0, 2)).toEqual({ cls: 'no', text: 'QR 0/2', title: 'QR ออกแล้ว 0 จาก 2 คน ในโซนนี้' });
    expect(RN.btnState({ n: 2, ok: 0, miss: 2 })).toBe('zero');
    expect(RN.chipBare({ n: 2, ok: 2, miss: 0 })).toEqual({ icon: '✓', text: 'ตม. ครบ', count: '2' });
  });
  it('fills a box from the other day of a multi-day order (same voucher, same heads, another day)', () => {
    const d1: TmBooking = { id: 'x1', voucher_ref: 'V', lead_pax: 'A', trips: [{ route_id: 'rn', service_date: '2026-12-08', pax: { ad: 2 } }] };
    const d2: TmBooking = { id: 'x2', voucher_ref: 'V', lead_pax: 'A', trips: [{ route_id: 'rn', service_date: '2026-12-07', pax: { ad: 2 } }] };
    const same: TmBooking = { id: 'x3', voucher_ref: 'V', lead_pax: 'B', trips: [{ route_id: 'rn', service_date: '2026-12-08', pax: { ad: 2 } }] };
    const c = ctxOf([d1, d2, same], [row('x2', 'lead', { id_no: ID }), row('x3', 'lead', { dob: '01/01/1980' })]);
    expect(c.sibs('x1')).toEqual(['x2']);
    expect(RN.get(c, 'x1', 'lead', 'idNo')).toBe(ID);
    expect(RN.get(c, 'x1', 'lead', 'dob')).toBe('');
    expect(RN.qrOn(ctxOf([d1, d2], [row('x2', 'lead', { qr: '1' })]), 'x1', { key: 'lead', name: 'A', natCode: '' })).toBe(false);   // QR never from a sibling
  });
  it('draws the grid\'s boxes as legacy does', () => {
    const c = ctxOf([thai], [row('a', 'lead', { id_no: ID.slice(0, 12) + ((+ID[12] + 1) % 10), dob: '31/02/1990' })]);
    const g = RN.gridRows(c, thai);
    const id = g[0].cells.find((x) => x.f === 'idNo')!, dob = g[0].cells.find((x) => x.f === 'dob')!;
    expect([id.need, id.bad, RN.drawnStyle(id)]).toEqual([true, true, { borderColor: '#D92D20', background: '#FFF5F5' }]);
    expect([dob.value, dob.bad, dob.ph]).toEqual(['31/02/1990', true, 'วว/ดด/ปปปป']);
    expect(g.map((r) => r.title)).toEqual(['Lead · สมชาย ใจดี', 'คนที่ 2 · สมหญิง', 'คนที่ 3 · (ยังไม่มีชื่อในใบจอง)']);
    expect(RN.liveStyle('idNo', ID)).toEqual({ borderColor: '#0F766E', background: '#F0FDF9', title: '' });
    expect(RN.liveStyle('dob', '31/02/1990')!.title).toBe('รูปแบบ วว/ดด/ปปปป เช่น 12/05/1990');
    expect(RN.liveStyle('remark', 'x')).toBeNull();
  });
  it('cleans and sends as ops/36 does', () => {
    expect(RN.clean('idLaser', 'jt-12 ab', [])).toBe('JT12AB');
    expect(RN.clean('idNo', '1-1017-00230-70-1', [])).toBe('1101700230701');
    expect(RN.tmBody('dob', '')).toEqual({ dob: null });
    expect(RN.tmBody('qr', '1')).toEqual({ qr: '1' });
    expect(RN.natBody('lead', 'FR')).toEqual({ passengers: [{ passenger: 'lead', nationality: 'FR' }] });
    expect(RN.natBody('2', '')).toEqual({ passengers: [{ passenger: 2, nationality: null }] });
    expect(RN.shownAfter('idNo', ID)).toBe(RN.idFmt(ID));
  });
});
