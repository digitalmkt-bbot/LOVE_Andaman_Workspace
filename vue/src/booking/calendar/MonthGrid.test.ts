import { describe, expect, it } from 'vitest';
import { createApp, h, nextTick } from 'vue';
import MonthGrid from './MonthGrid.vue';
import type { CalendarDay, DayFamily, RouteAvg } from './types';

const z = { total: 0, ad: 0, chd: 0, inf: 0, foc: 0, pk: 0, kl: 0, nt: 0 };
const fam = (id: string, over: Partial<DayFamily> = {}): DayFamily => ({
  ...z, family_id: id, open: true, orphan: false, weather_closed: false, closed_routes: [], cut: { ...z }, all_closed: false,
  reason: null, reason_label: '', foc_pending: false, ...over,
});
const avg = (id: string, name: string): RouteAvg => ({ family_id: id, name, color: '#123456', pax: 0, bookings: 0, days_ran: 0, variants: 1, per_week: 0, per_day: 0 });
const day = (date: string, families: DayFamily[], over: Partial<CalendarDay> = {}): CalendarDay => ({
  ...z, date, foc_pending: false, revenue: 0, bookings: 0, trips: 0, locked_exact: 0, badge_total: 0, has_orphan: false, families, ...over,
});

function draw(days: CalendarDay[], filter: string[] = []) {
  const el = document.createElement('div');
  const app = createApp({ render: () => h(MonthGrid, { month: '2026-12', days, families: [avg('a', 'Alpha'), avg('b', 'Beta'), avg('c', 'Gamma')], filter, selected: null, today: '2026-12-01', loading: false }) });
  app.mount(el);
  const cell = (d: string) => el.querySelector(`[data-date="2026-12-${d}"]`) as HTMLElement;
  return { el, cell, app };
}

describe('MonthGrid', () => {
  it('an orphan shows first, red, with ⚠, and stays out of the day badge', async () => {
    const { cell } = draw([day('2026-12-03', [fam('a', { total: 10, ad: 10 }), fam('b', { open: false, orphan: true, total: 4, ad: 4 })])]);
    await nextTick();
    const chips = [...cell('03').querySelectorAll('.bkv2-cal-chip')];
    expect(chips[0].classList.contains('orphan')).toBe(true);
    expect(chips[0].textContent).toContain('⚠ Beta');
    expect(cell('03').querySelector('.bkv2-cal-daytot')?.textContent).toBe('10');
  });
  it('the Programs filter never hides an orphan', async () => {
    const { cell } = draw([day('2026-12-03', [fam('a', { total: 10 }), fam('b', { open: false, orphan: true, total: 4 })])], ['c']);
    await nextTick();
    const names = [...cell('03').querySelectorAll('.bkv2-cal-chip-name')].map((n) => n.textContent);
    expect(names).toEqual(['⚠ Beta']);
    expect(cell('03').querySelector('.bkv2-cal-daytot')).toBeNull();
  });
  it('a fully cancelled programme is struck with its original pax and keeps its place by that pax', async () => {
    const { cell } = draw([day('2026-12-04', [fam('a', { total: 5 }), fam('b', { all_closed: true, reason: 'weather', reason_label: 'Cancelled (Weather)', total: 0, cut: { ...z, total: 9 } })])]);
    await nextTick();
    const chips = [...cell('04').querySelectorAll('.bkv2-cal-chip')];
    expect(chips[0].textContent).toContain('☁ Beta');
    expect((chips[0].querySelector('.bkv2-cal-chip-pax') as HTMLElement).style.textDecoration).toBe('line-through');
    expect(chips[0].querySelector('.bkv2-cal-chip-pax')?.textContent).toBe('9');
    expect(cell('04').querySelector('.bkv2-cal-daytot')?.textContent).toBe('5');
  });
  it('more than five programmes: five chips and "+N more"', async () => {
    const many = ['a', 'b', 'c', 'd', 'e', 'f', 'g'].map((id, i) => fam(id, { total: 10 - i }));
    const { cell } = draw([day('2026-12-05', many)]);
    await nextTick();
    expect(cell('05').querySelectorAll('.bkv2-cal-chip').length).toBe(5);
    expect(cell('05').querySelector('.bkv2-cal-more')?.textContent).toBe('+2 more');
  });
  it('starts on the right weekday (1 Dec 2026 is a Tuesday: two blank cells)', async () => {
    const { el } = draw([]);
    await nextTick();
    expect(el.querySelectorAll('.bkv2-cal-cell.empty').length).toBe(2);
    expect(el.querySelectorAll('.bkv2-cal-cell:not(.empty)').length).toBe(31);
  });
});
