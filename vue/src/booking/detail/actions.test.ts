import { describe, expect, it } from 'vitest';
import {
  anywayFlagOf, anywayQuestion, blockedReason, cancelBody, cancelProblem, cancelToastSub, isHeld, partialBody, partialProblem, partialSplit,
  previewBody, removedPax, rescheduleBody, rescheduleProblem, restoreToasts, topActions, tripDates, withAnyway, type PartialForm,
} from './actions';

describe('topActions (legacy detail top bar)', () => {
  it('a live booking: Edit, Reschedule, Reduce pax, Cancel', () => {
    expect(topActions('confirmed')).toEqual(['edit', 'reschedule', 'partial', 'cancel']);
    expect(topActions('pending_approval')).toEqual(['edit', 'reschedule', 'partial', 'cancel']);
  });
  it('cancelled / rejected: Restore only · cancelled for weather keeps legacy\'s full row · completed: Edit', () => {
    expect(topActions('cancelled')).toEqual(['restore']);
    expect(topActions('rejected')).toEqual(['restore']);
    expect(topActions('cancelled_weather')).toEqual(['edit', 'reschedule', 'partial', 'cancel', 'restore']);
    expect(topActions('completed')).toEqual(['edit']);
  });
  it('the alerts legacy gives on a click that cannot go on', () => {
    expect(blockedReason('reschedule', { status: 'cancelled_weather', trips: [] })).toBe('Cannot reschedule a cancelled_weather booking');
    expect(blockedReason('reschedule', { status: 'confirmed', trips: [{ route_id: 'r', service_date: null }] })).toBe('This booking has no trip date to reschedule');
    expect(blockedReason('partial', { status: 'confirmed', trips: [] })).toBe('This booking has no trips');
    expect(blockedReason('restore', { status: 'confirmed' })).toBe('Booking is not cancelled');
    expect(blockedReason('cancel', { status: 'confirmed' })).toBe('');
  });
});

describe('cancel', () => {
  const f = { category: 'guest', charge: 'partial' as const, amount: '1500', note: ' sick ' };
  it('checks as legacy, then sends category, note, charge', () => {
    expect(cancelProblem({ ...f, category: '' })).toMatch(/reason/);
    expect(cancelProblem({ ...f, category: 'other', note: '' })).toMatch(/Other/);
    expect(cancelProblem({ ...f, amount: '0' })).toMatch(/partial charge/);
    expect(cancelProblem(f)).toBe('');
    expect(cancelBody(f)).toEqual({ category: 'guest', note: 'sick', charge_type: 'partial', charge_amount: 1500 });
    expect(cancelToastSub(f)).toBe('คิดค่าปรับบางส่วน · sick');
  });
});

describe('reduce pax', () => {
  const f: PartialForm = { tripId: 't1', tripPax: { ad_fr: 3, chd_fr: 1 }, remove: { ad_fr: 5, chd_fr: '1' }, category: 'guest', note: '', chargedCount: 9, chargedAmount: '500', waivedAmount: 1200 };
  it('clamps the heads to the trip and the charged count to the heads', () => {
    expect(removedPax(f)).toEqual({ ad_fr: 3, chd_fr: 1 });
    expect(partialSplit(f)).toEqual({ total: 4, charged: 4, waived: 0 });
    expect(partialSplit({ ...f, chargedCount: 1 })).toEqual({ total: 4, charged: 1, waived: 3 });
  });
  it('the command body: trip, pax, reason, the split with the typed amounts', () => {
    expect(partialBody({ ...f, chargedCount: 1 })).toEqual({ trip_id: 't1', pax: { ad_fr: 3, chd_fr: 1 }, category: 'guest', note: '', charged: { count: 1, amount: 500 }, waived: { count: 3, amount: 1200 } });
    expect(partialProblem({ ...f, remove: {} })).toMatch(/how many/);
    expect(partialProblem({ ...f, category: '' })).toMatch(/reason/);
  });
  it('the preview asks without amounts (the server proposes them) and with a usable reason', () => {
    const cats = [{ code: 'other', en: 'Other', th: 'อื่นๆ' }, { code: 'guest', en: 'Guest', th: 'ลูกค้า' }];
    expect(previewBody({ ...f, chargedCount: 1, category: '' }, cats)).toEqual({ trip_id: 't1', pax: { ad_fr: 3, chd_fr: 1 }, category: 'guest', charged: { count: 1 }, waived: { count: 3 } });
    expect(previewBody({ ...f, category: 'other', note: 'x' }, cats).category).toBe('other');
  });
});

describe('reschedule', () => {
  const f = { from: '2026-12-05', to: '2026-12-09', charge: 'none' as const, amount: '', collect: 'invoice' as const, reason: 'guest asked' };
  it('checks as legacy, then sends dates, fee, reason', () => {
    expect(rescheduleProblem({ ...f, to: '' })).toMatch(/new date/);
    expect(rescheduleProblem({ ...f, to: f.from })).toMatch(/same/);
    expect(rescheduleProblem({ ...f, reason: ' ' })).toMatch(/reason/);
    expect(rescheduleBody(f)).toEqual({ from_date: '2026-12-05', to_date: '2026-12-09', reason: 'guest asked', charge_type: 'none', charge_amount: 0, collect: 'invoice' });
    expect(tripDates({ trips: [{ route_id: 'a', service_date: '2026-12-06' }, { route_id: 'b', service_date: '2026-12-05' }, { route_id: 'c', service_date: '2026-12-06' }] })).toEqual(['2026-12-05', '2026-12-06']);
  });
});

describe('restore warnings', () => {
  it('the restored toast, and the seat-lock shortfalls as legacy', () => {
    const t = restoreToasts('BK-1', [{ code: 'lock_short', lock_id: 'lk1', got: 1, wanted: 3 }, { code: 'charter_boat_taken', boat_id: 'b1' }]);
    expect(t[0]).toMatchObject({ kind: 'success', status: 'RESTORED' });
    expect(t[0]!.sub).toMatch(/^⚠ เรือเหมา 1 วัน/);
    expect(t[1]).toMatchObject({ title: 'Restored with seat-lock shortfalls', sub: 'lk1 1/3' });
    expect(restoreToasts('BK-1', undefined)).toHaveLength(1);
  });
});

describe('*_anyway and held', () => {
  it('reads the flag from the code or the message', () => {
    expect(anywayFlagOf({ status: 409, code: 'move_anyway', message: '' })).toBe('move_anyway');
    expect(anywayFlagOf({ status: 409, code: 'not_enough_seats', message: 'Only 2 seat(s) free. Send move_anyway: true to move anyway.' })).toBe('move_anyway');
    expect(anywayFlagOf({ status: 409, code: 'x', message: 'no' })).toBeNull();
    expect(anywayFlagOf({ status: 400, code: 'move_anyway' })).toBeNull();
    expect(anywayQuestion({ message: 'Only 2 seat(s) free. Send move_anyway: true to move anyway.' })).toBe('Only 2 seat(s) free\n\nConfirm anyway?');
  });
  it('asks, then sends once more with the flag; a second refusal goes on', async () => {
    const sent: Record<string, boolean>[] = [];
    const r = await withAnyway(async (f) => { sent.push(f); if (!f.move_anyway) throw Object.assign(new Error('Send move_anyway'), { status: 409, code: 'not_enough_seats' }); return 'ok'; }, () => true);
    expect(r).toBe('ok'); expect(sent).toEqual([{}, { move_anyway: true }]);
    await expect(withAnyway(async () => { throw Object.assign(new Error('Send move_anyway'), { status: 409, code: 'c' }); }, () => true)).rejects.toThrow();
    const no = await withAnyway(async () => { throw Object.assign(new Error('Send move_anyway'), { status: 409, code: 'c' }); }, () => false).catch((e) => e);
    expect(no.declined).toBe(true);
  });
  it('a 202 held answer', () => {
    expect(isHeld({ code: 'held_for_review', message: 'Not booked' })).toBe(true);
    expect(isHeld({ id: 'x', status: 'cancelled' })).toBe(false);
  });
});
