import { describe, expect, it } from 'vitest';
import { decidedRows, impactText, latestOf, pendingCard, pendLabel } from './approvals';

const name = (id: string) => ({ a1: 'Klook', r1: 'Similan' } as Record<string, string>)[id] ?? id;

describe('pendingCard', () => {
  it('over capacity: the days over, the registered seats left, the total over', () => {
    const c = pendingCard({ id: 's1', external_id: 'BK-1', version: 3, status: 'pending_approval', agent_id: 'a1', lead_pax: 'Ann',
      approvals: [{ kind: 'approval', status: 'pending', over_capacity: true, over_total: 4, requested_by: 'x', requested_at: '2026-12-01T10:00:00Z',
        days: [{ route_id: 'r1', service_date: '2026-12-05', need: 6, over_by: 4, licensed_free: 10 }] }] }, name, name);
    expect(c).toMatchObject({ key: 'BK-1', serverId: 's1', version: 3, agent: 'Klook', hasCap: true, totOver: 4, reason: 'over_capacity', requestedAt: '2026-12-01' });
    expect(c.over).toEqual([{ name: 'Similan', date: '2026-12-05', need: 6, overBy: 4, licFree: '10' }]);
  });
  it("not over capacity: the server's reason (closed_day / b2c_hold), discount wins", () => {
    const ap = (x: object) => ({ id: 's', status: 'pending_approval', approvals: [{ kind: 'approval', status: 'pending', ...x }] });
    expect(pendingCard(ap({ reason: 'closed_day' }), name, name).reason).toBe('closed_day');
    expect(pendingCard(ap({ reason: 'discount', discount: 500 }), name, name)).toMatchObject({ reason: 'discount', discount: 500, hasCap: false });
  });
});

it('latestOf: the pending one, else the newest', () => {
  expect(latestOf([{ kind: 'approval', status: 'pending', note: 'a' }, { kind: 'approval', status: 'replaced', note: 'b' }], 'approval')?.note).toBe('a');
  expect(latestOf([{ kind: 'foc', status: 'pending' }], 'approval')).toBeNull();
});
it('decidedRows: newest decision first', () => {
  const d = (id: string, st: string, at: string) => ({ id, status: 'x', approvals: [{ kind: 'approval', status: st, decided_by: 'b', decided_at: at }] });
  expect(decidedRows([d('a', 'approved', '2026-11-01'), d('b', 'rejected', '2026-11-03'), d('c', 'pending', '2026-11-04')]).map((r) => [r.key, r.ok])).toEqual([['b', false], ['a', true]]);
});
it('labels and impact text', () => {
  expect(pendLabel('b2c_hold')).toBe('B2C · ระบบพักไว้');
  expect(impactText([{ route_id: 'r1', service_date: 'd', need: 6, sellable: 2, over_cap: 4, over_licence: 0 }])).toMatch(/over the company quota by 4/);
});
