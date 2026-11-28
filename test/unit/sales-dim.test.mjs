// §salesDim (2026-11-28) · a sales login's desktop By trip table fades other salespeople's bookings.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const SRC = fs.readFileSync('allotment_v2/js/booking/bookingV2RenderTab2.js', 'utf8');
function ctx({ scoped, my, editOps }) {
  const agents = { a1: { id: 'a1', sales: 's1' }, a2: { id: 'a2', sales: 's2' } };
  const c = { laSalesScoped: () => scoped, laMySalesId: () => my, sbGetAgent: id => agents[id] || null, laCanEditArea: a => a === 'operations' && editOps };
  c.window = c; vm.createContext(c); vm.runInContext(SRC, c); return c;
}
test('a view-only sales login: own agent normal, another salesperson\'s agent faded', () => {
  const c = ctx({ scoped: true, my: 's1', editOps: false });
  assert.equal(c.bookingV2OtherSales({ agentId: 'a1' }), false);
  assert.equal(c.bookingV2OtherSales({ agentId: 'a2' }), true);
  assert.equal(c.bookingV2OtherSales({ agentId: 'nope' }), true, 'an agent with no salesperson is not theirs');
  assert.equal(c.bookingV2OtherSales({}), false, 'no agent: nothing to hide');
});
test('admin, non-sales and logins that edit operations see every row as today', () => {
  assert.equal(ctx({ scoped: false, my: null, editOps: false }).bookingV2OtherSales({ agentId: 'a2' }), false);
  assert.equal(ctx({ scoped: true, my: 's1', editOps: true }).bookingV2OtherSales({ agentId: 'a2' }), false);
});
