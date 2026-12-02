import { describe, expect, it } from 'vitest';
import type { BodyItem, RowVM } from './bytrip';
import { boatChip, boatsLine, colW, freeTh, layerPlan, mkBar, noPickupAfter, pierShort, progTime, zoneKey } from './compact';

const row = (o: { none?: boolean; first?: boolean; people?: number }): BodyItem => ({ kind: 'row', row: {
  pickup: { kind: o.none ? 'none' : 'hotel', text: o.none ? 'No pickup' : 'Hotel' }, first: o.first !== false,
  people: Array.from({ length: o.people || 0 }, (_, i) => ({ name: 'P' + i, nat: '' })) } as unknown as RowVM });
const zb = (label: string, charter = false): BodyItem => ({ kind: 'zband', z: label, label, color: '', bookings: 1, pax: 2, charter, cbd: '', boats: [] });
const grp = (g: number, vanName: string): BodyItem => ({ kind: 'grp', g, vanName, color: '', retName: '', plate: '', driver: '', phone: '', count: '', head: '', sid: '', vid: '', stopN: 0, stopSeats: 0, gpax: 0, gtime: '', plateOv: false, drvOv: false });

describe('Compact (legacy §btCompact): the words and figures it re-lays out', () => {
  it('free chips in Thai, short piers, time · pier', () => {
    expect([freeTh('12 free'), freeTh('full'), freeTh('closed')]).toEqual(['ว่าง 12', 'เต็ม', 'closed']);
    expect([pierShort('Tub Lamu'), pierShort('Visit Panwa'), pierShort('Ranong'), pierShort('Other')]).toEqual(['TL', 'VP', 'RN', 'Other']);
    expect(progTime('08:30', 'Tub Lamu')).toEqual({ full: '08:30 · Tub Lamu', b: '08:30', rest: ' · TL' });
    expect(progTime('08:30', '')).toEqual({ full: '08:30', b: '08:30', rest: '' });
  });
  it('seat bars: booked solid, held striped, nothing without a capacity', () => {
    expect(mkBar(5, 2, 10, '#f00').map((s) => s.cls + ':' + s.style.width)).toEqual([':50%', 'l:20%']);
    expect(mkBar(12, 3, 10, '#f00').map((s) => s.style.width)).toEqual(['100%']);
    expect(mkBar(1, 0, 0, '#f00')).toEqual([]);
  });
  it('narrower columns by header text, never wider', () => {
    expect([colW('Agency', 196, true), colW('Agency ▲', 196, true), colW('AD', 40, true), colW('Room', 50, true), colW('Agency', 196, false)]).toEqual([150, 196, 38, 50, 196]);
  });
  it('the Boats running table: a trip line and a boat line', () => {
    expect(boatsLine({ dep: '08:30', pier: 'Tub Lamu', booked: 11, cap: 129, label: '118 free' }, 4)).toEqual({ t0: '08:30', pier: 'Tub Lamu', pierS: 'TL', booked: '11', cap: '129', lk: 4, em: 'ว่าง 118' });
    expect(boatChip({ name: 'Achilles', pax: 7, cap: 60, over: false })).toMatchObject({ bn: 'Achilles', n: '7', s: '60', ovn: false });
    expect(boatChip({ name: 'Achilles', charter: true, pax: 10, cap: 0, over: false })).toMatchObject({ bn: 'Achilles⛵ เหมาลำ', n: '10', s: null });
    expect(boatChip({ name: 'Achilles', ovnTo: '12/12', pax: 0, cap: 0, over: false })).toMatchObject({ ovn: true, n: '', s: null, st: 'ค้างเกาะ · กลับ 12/12' });
  });
  it('a group header counts its rows with no pickup up to the passenger list (legacy groupNoPickup)', () => {
    const body: BodyItem[] = [grp(1, 'Van 1'), row({ none: true }), row({ none: true, people: 2 }), row({ none: true }), grp(2, '')];
    expect(noPickupAfter(body, 0)).toBe(2);
    expect(noPickupAfter([grp(1, ''), row({}), row({ none: true }), grp(2, '')], 0)).toBe(1);
  });
});

describe('Layer (legacy §btLayer): each pickup zone as a card', () => {
  it('zone keys and colours', () => {
    expect(['Phuket', 'Khao Lak', 'Ranong', 'Own transportation', '🚤 CHARTER', 'Krabi'].map(zoneKey)).toEqual(['pk', 'kl', 'rn', 'own', 'ch', 'oth']);
  });
  it('a card per zone band: its rows, the last one, the spacers, the column heads and the summary chips', () => {
    const body: BodyItem[] = [zb('Phuket'), grp(1, 'Van 1'), row({}), grp(2, ''), row({}), { kind: 'sp' }, { kind: 'unhd', n: 2, pax: 4 }, row({}), zb('Own transportation'), { kind: 'ownhd', n: 1, pax: 2 }, row({})];
    const p = layerPlan({ body } as never);
    expect(p[0]).toMatchObject({ cls: ['ly-zh', 'ly-z-pk'], cols: true, spBefore: false, zr: [{ t: '2 กรุ๊ป', w: false }, { t: 'รถ 1/2 คัน', w: false }, { t: 'ยังไม่เลือกรถ 1', w: true }, { t: 'ยังไม่จัดรถ 2 ใบ', w: true }] });
    expect(p[0].style).toEqual({ '--lyc': '#1E3A8A', '--lyb': '#AFC0E6', '--lybg': '#E9EEF8' });
    expect(p[1].cls).toEqual(['ly-in', 'ly-z-pk']);
    expect(p[7]).toMatchObject({ cls: ['ly-in', 'ly-z-pk', 'ly-last'], spAfter: true });
    expect(p[8]).toMatchObject({ cls: ['ly-zh', 'ly-z-own'], spBefore: true, zr: [{ t: 'ไม่ต้องจัดรถ', w: false }, { t: 'เช็คที่ท่า', w: false }] });
    expect(p[10]).toMatchObject({ cls: ['ly-in', 'ly-z-own', 'ly-last'], spAfter: true });
    expect(layerPlan({ body: [zb('CHARTER', true), row({})] } as never)[0].cls).toEqual(['ly-zh', 'ly-z-ch']);
  });
});
