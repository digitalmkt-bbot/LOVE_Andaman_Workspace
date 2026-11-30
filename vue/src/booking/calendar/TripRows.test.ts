import { describe, expect, it } from 'vitest';
import { createApp, h, nextTick } from 'vue';
import TripRows from './TripRows.vue';
import SeatLocks from './SeatLocks.vue';
import type { AvailDay, ClosureSummary, MatrixVariant } from './types';

const D = '2026-12-10';
const v = (id: string, name: string, total: number): MatrixVariant => ({ route_id: id, name, sum: total, cells: [{ date: D, total, open: true, state: total ? 'pax' : 'empty', foc_pending: false }] });
const av = (id: string, over: Partial<AvailDay> = {}): AvailDay => ({ route_id: id, service_date: D, booked_pax: 0, locked_pax: 0, available_seats: 10, deployments: [], ...over });

async function draw(comp: object, props: Record<string, unknown>) {
  const el = document.createElement('div');
  createApp({ render: () => h(comp as never, props) }).mount(el);
  await nextTick();
  return el;
}

describe('TripRows', () => {
  it('routes with pax that day, most first; empty routes left out', async () => {
    const el = await draw(TripRows, { variants: [v('r1', 'Early', 4), v('r2', 'Late', 9), v('r3', 'None', 0)], date: D, avail: new Map(), closures: new Map(), loading: false });
    expect([...el.querySelectorAll('[title]')].map((n) => n.getAttribute('title'))).toEqual(['Late', 'Early']);
  });
  it('a seats bar from the server: booked / sellable seats, chartered boats apart', async () => {
    const avail = new Map([['r1', av('r1', { booked_pax: 21, available_seats: 9, deployments: [{ boat_id: 'b1', capacity: 30, chartered: false }, { boat_id: 'b2', capacity: 10, chartered: true }] })]]);
    const el = await draw(TripRows, { variants: [v('r1', 'Early', 21)], date: D, avail, closures: new Map(), loading: false });
    expect(el.textContent).toContain('21/30 +10⚓');
  });
  it('no boat → "no boat assigned"; a land route → "no daily quota"', async () => {
    const avail = new Map([['r1', av('r1')], ['r2', av('r2', { unlimited: true, available_seats: null })]]);
    const el = await draw(TripRows, { variants: [v('r1', 'Sea', 3), v('r2', 'City', 2)], date: D, avail, closures: new Map(), loading: false });
    expect(el.textContent).toContain('⚠ no boat assigned');
    expect(el.textContent).toContain('• no daily quota · not limited');
  });
  it('a closed trip: struck total and what became of its pax', async () => {
    const closures = new Map<string, ClosureSummary>([['r1', { id: 'c1', route_id: 'r1', service_date: D, reason: 'minpax', pax: { pending: 2, cancelled: 3, rescheduled: 5, total: 10 } }]]);
    const el = await draw(TripRows, { variants: [v('r1', 'Early', 10)], date: D, avail: new Map(), closures, loading: false });
    expect(el.textContent).toContain('⊘ Cancelled (Below break-even) · ↻ 5 resched · ✕ 3 cxl · … 2 pending');
  });
});

describe('SeatLocks', () => {
  it('lists only routes with locked seats, with their names', async () => {
    const names = new Map([['r1', { name: 'Early', color: '#111' }]]);
    const el = await draw(SeatLocks, { avail: [av('r1', { locked_pax: 6 }), av('r2')], names, loading: false });
    expect(el.textContent).toContain('Early');
    expect(el.textContent).toContain('🔒 6');
    expect(el.textContent).not.toContain('No seat locks');
  });
  it('none → says so', async () => {
    const el = await draw(SeatLocks, { avail: [av('r1')], names: new Map(), loading: false });
    expect(el.textContent).toContain('No seat locks on this day');
  });
});
