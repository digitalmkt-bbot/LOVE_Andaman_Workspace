import { describe, expect, it } from 'vitest';
import { driverInfo, editStopForm, newStopForm, splitPool, splitSet, splitView, stopBody, stopFormCheck, stopRowVM, stopSeatsOut, stopsOf } from './editors';
import type { ByTripNames, SrvBooking, VanStop } from './types';

const names: ByTripNames = { agents: {}, boats: {}, vans: {}, areas: { 'pk-a': { name: 'Patong', zone: 'PK' }, 'kl-b': { name: 'Bang Niang', zone: 'KL' } } };
const stop = (o: Partial<VanStop>): VanStop => ({ id: 'vs1', service_date: '2026-12-06', route_id: 'r5', group_id: 'g1', kind: 'staff', label: 'Guide', pax: 2, leg: 'out', seats: 2, ...o });

describe('van stops (legacy §vanStop, ops/35)', () => {
  it('the rows of a group, the seats on the way out, the area name', () => {
    const all = [stop({}), stop({ id: 'vs2', leg: 'ret', seats: 3 }), stop({ id: 'vs3', group_id: 'g2' }), stop({ id: 'vs4', kind: 'cargo', pax: 0, seats: 0, area_id: 'gone', area: 'Old area' })];
    expect(stopsOf(all, 'g1').map((s) => s.id)).toEqual(['vs1', 'vs2', 'vs4']);
    expect(stopsOf(all, '')).toEqual([]);
    expect(stopSeatsOut(stopsOf(all, 'g1'))).toBe(2);
    expect(stopRowVM(all[3], names)).toMatchObject({ kindTxt: 'ของ', area: 'Old area', leg: null, seats: 0 });
    expect(stopRowVM(stop({ leg: 'both', area_id: 'pk-a' }), names)).toMatchObject({ area: 'Patong', leg: { t: 'ไป-กลับ' } });
  });
  it('the form\'s checks and the body ops/35 stopBody sends', () => {
    const f = newStopForm('2026-12-06', 'r5', 'Similan', 'g1');
    expect(stopFormCheck(f)).toBe('Type what this stop is for');
    f.label = ' Guide Nok '; expect(stopFormCheck(f)).toBe('Type where the van stops');
    f.place = 'Office'; f.pax = '0'; expect(stopFormCheck(f)).toBe('How many people ride along? Enter at least 1');
    f.pax = '3'; f.payOn = true; expect(stopFormCheck(f)).toBe('Enter the amount to collect, or choose No charge');
    f.payAmt = '250.555'; f.payWho = 'office'; f.payMethod = 'transfer'; f.areaId = 'kl-b'; f.leg = 'both';
    expect(stopFormCheck(f)).toBe('');
    expect(stopBody(f, names)).toEqual({ kind: 'staff', label: 'Guide Nok', pax: 3, time: null, place: 'Office', area_id: 'kl-b', area: 'Bang Niang', leg: 'both', phone: null, note: null,
      pay: { amount: 250.56, who: 'office', method: 'transfer' }, group_id: 'g1' });
    f.kind = 'cargo'; f.payOn = false;
    expect(stopBody(f, names)).toMatchObject({ kind: 'cargo', pax: 0, pay: null });
  });
  it('an edit keeps an area the catalogue no longer has by its name', () => {
    const f = editStopForm(stop({ kind: 'cargo', area_id: 'gone', area: 'Old area', pay: { amount: 300, who: 'driver', method: 'cash' } }), 'Similan', names);
    expect(f).toMatchObject({ id: 'vs1', areaId: '', zone: 'Old area', payOn: true, payAmt: '300', payWho: 'driver', kind: 'cargo' });
    expect(stopBody(f, names)).toMatchObject({ area_id: null, area: 'Old area', pay: { amount: 300, who: 'driver', method: 'cash' } });
  });
});

describe('the driver of the day (vanJobsDriverInfo)', () => {
  it('the day\'s override over the van\'s own, and which pin', () => {
    const van = { driver: 'Prasert', phone: '089', plate: 'AB' };
    expect(driverInfo(van, null)).toEqual({ driver: 'Prasert', phone: '089', plate: 'AB', override: false, plateOverride: false });
    expect(driverInfo(van, { driver: 'Som', phone: ' ', plate: '' })).toEqual({ driver: 'Som', phone: '089', plate: 'AB', override: true, plateOverride: false });
    expect(driverInfo(van, { driver: '', phone: '', plate: '1กข' })).toMatchObject({ plate: '1กข', override: true, plateOverride: true });
  });
});

describe('✂ van split (bookingV2VanSplit / SplitRender / SplitApply)', () => {
  const bk = (parts: unknown[]): SrvBooking => ({ id: 'b1', status: 'confirmed', trips: [
    { id: 't1', route_id: 'r5', service_date: '2026-12-06', pax: { ad_fr: 2, chd_th: 1 }, operations: { van_parts: parts as never } },
    { id: 't2', route_id: 'r5', service_date: '2026-12-07', pax: { ad_fr: 1 } }] });
  it('the pool: the biggest trip, or the first part once split', () => {
    const b = bk([]);
    expect(splitPool(b, b.trips![0])).toEqual({ pool: { ad: 2, chd: 1, inf: 0, foc: 0 }, again: false });
    const s = bk([{ idx: 0, source: 'main', ad: 1 }, { idx: 1, source: 'split', ad: 1, chd: 1 }]);
    expect(splitPool(s, s.trips![0])).toEqual({ pool: { ad: 1, chd: 0, inf: 0, foc: 0 }, again: true });
  });
  it('the figures, the clamp and the warnings', () => {
    let m = { bkId: 'b1', tripId: 't1', lead: 'X', pool: { ad: 2, chd: 1, inf: 0, foc: 0 }, again: false, mv: { ad: 0, chd: 0, inf: 0, foc: 0 } };
    expect(splitView(m)).toMatchObject({ n: 0, tot: 3, can: false, warn: '' });
    m = splitSet(m, 'chd', 5);
    expect(m.mv.chd).toBe(1);
    expect(splitView(m)).toMatchObject({ n: 1, can: true, warn: 'คันใหม่' });
    m = splitSet(m, 'ad', 2);
    expect(splitView(m)).toMatchObject({ n: 3, can: false, warn: '' });
    m = splitSet(splitSet(m, 'ad', 0), 'chd', 0); m = splitSet(m, 'ad', 2);
    expect(splitView(m)).toMatchObject({ warn: 'คันเดิม', can: true });
    expect(splitView(m).line(splitView(m).keep)).toBe('1 CHD');
  });
});
