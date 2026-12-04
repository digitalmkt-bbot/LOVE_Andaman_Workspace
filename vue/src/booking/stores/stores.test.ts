import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { shiftMonth, useBookingUi } from './useBookingUi';
import { useBookings } from './useBookings';
import { _resetChangesForTest, onDataChange, touchesMonth } from '../../core/changes';

function fakeOps(over: Partial<LaOps> = {}): LaOps & { fire: (k: string) => void } {
  const writers: ((k: string) => void)[] = [];
  return {
    enabled: () => true,
    get: vi.fn(async () => ({ stats: { pax: 120, bookings: 9 } })),
    post: vi.fn(), patch: vi.fn(), del: vi.fn(), bookingWrite: vi.fn(),
    queue: (fn) => fn(), fail: vi.fn(),
    onWrite: (fn) => { writers.push(fn); },
    onChange: vi.fn(),
    touches: () => true,
    ownWrite: (k) => !k.startsWith('remote:'),
    writeDays: (k) => (k === 'remote:booking' ? ['2026-12-03'] : null),
    fire: (k) => writers.forEach((w) => w(k)),
    ...over,
  } as LaOps & { fire: (k: string) => void };
}

beforeEach(() => { setActivePinia(createPinia()); _resetChangesForTest(); });

describe('useBookingUi', () => {
  it('steps months across a year end', () => {
    expect(shiftMonth('2026-12', 1)).toBe('2027-01');
    expect(shiftMonth('2026-01', -1)).toBe('2025-12');
    const ui = useBookingUi();
    ui.setMonth('2026-12'); ui.stepMonth(1);
    expect(ui.month).toBe('2027-01');
  });
  it('ignores a malformed month', () => {
    const ui = useBookingUi(); const was = ui.month;
    ui.setMonth('2026-1'); expect(ui.month).toBe(was);
  });
});

describe('useBookings', () => {
  it('reads the month from /v1/bookings/calendar through laOps', async () => {
    const o = fakeOps(); window.laOps = o;
    const s = useBookings();
    await s.loadMonth('marine', '2026-12');
    expect(o.get).toHaveBeenCalledWith('/v1/bookings/calendar', { month: '2026-12', kind: 'marine' });
    expect(s.monthStats('marine', '2026-12')?.pax).toBe(120);
    expect(s.isLoading('marine', '2026-12')).toBe(false);
  });
  it('keeps the server refusal as the error and the old figures', async () => {
    const o = fakeOps(); window.laOps = o;
    const s = useBookings();
    await s.loadMonth('marine', '2026-12');
    (o.get as ReturnType<typeof vi.fn>).mockRejectedValueOnce(new Error('Forbidden'));
    await s.loadMonth('marine', '2026-12');
    expect(s.errorOf('marine', '2026-12')).toBe('Forbidden');
    expect(s.monthStats('marine', '2026-12')?.pax).toBe(120);
  });
});

describe('changes', () => {
  it('passes own and remote saves with their days, and unsubscribes', () => {
    const o = fakeOps(); window.laOps = o;
    const got: unknown[] = [];
    const stop = onDataChange((c) => got.push(c));
    o.fire('booking'); o.fire('remote:booking');
    expect(got).toEqual([
      { kind: 'booking', own: true, days: null },
      { kind: 'remote:booking', own: false, days: ['2026-12-03'] },
    ]);
    stop(); o.fire('booking');
    expect(got).toHaveLength(2);
  });
  it('treats unknown days as touching every month', () => {
    expect(touchesMonth({ kind: 'x', own: true, days: null }, '2026-12')).toBe(true);
    expect(touchesMonth({ kind: 'x', own: false, days: ['2026-11-30'] }, '2026-12')).toBe(false);
    expect(touchesMonth({ kind: 'x', own: false, days: ['2026-12-01'] }, '2026-12')).toBe(true);
  });
});

describe('useBookingList (§vueListLite)', () => {
  it('asks the booking list for lite rows and keeps the page parameters as they were', async () => {
    const o = fakeOps({ get: vi.fn(async () => ({ bookings: [{ id: 'booking_1', status: 'confirmed', view: 'lite' }], total: 1 })) }); window.laOps = o;
    const { useBookingList, pageParams } = await import('./useBookingList');
    const s = useBookingList();
    await s.loadPage('2026-12');
    const want = pageParams({ month: '2026-12', land: false, status: 'all', q: '', sort: s.sort, page: 1, size: 200 });
    expect(o.get).toHaveBeenCalledWith('/v1/bookings', { ...want, view: 'lite' });
    expect(s.rows?.map((r) => r.id)).toEqual(['booking_1']);
    expect(s.total).toBe(1);
    expect(s.rowsKey).toBe(JSON.stringify(want));
  });
});
