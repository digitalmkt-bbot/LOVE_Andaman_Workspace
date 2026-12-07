// §upgCollectCmd · ticking "เก็บเงินแล้ว" on an upgrade saves it uncollected, then collects it through POST …/collect
//   node --test test/unit/upgrade-save-collect.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const src = fs.readFileSync(new URL('../../allotment_v2/js/booking/bookingV2UpgradeSave.js', import.meta.url), 'utf8');
function run({ was, tick, ops = true, editId = 'u1' }){
  const calls = [];
  const bk = { id: 'b1', upgrades: [{ id: 'u1', label: 'Up', sellPrice: 2800, collected: was }] };
  const el = { 'bku-label': { value: 'Up' }, 'bku-sell': { value: '2800' }, 'bku-company': { value: '2800' }, 'bku-coll': { checked: tick }, 'bku-note': { value: '' }, 'bku-seller': { value: '' } };
  const ctx = { SB_BOOKINGS: [bk], document: { getElementById: (id) => el[id] || null }, pckN: (x) => +x || 0, pckNum: String, alert: () => calls.push(['alert']),
    _bkExtraPay: { m: 'card', feePct: 5, slips: [{ id: 's1' }] }, bookingV2ExtraFee: () => 140, _bkUpgEditId: editId,
    bookingV2Render(){}, bookingV2UpgradeRender(){}, bkxExNeed: () => 2800, pckPaidSum: () => 0, bookingV2ExtraDayOf: () => '2026-12-07',
    bookingV2SyncToOpsBackend: (b) => { calls.push(['patch', JSON.parse(JSON.stringify(b.upgrades))]); return Promise.resolve(); } };
  ctx.window = ctx;
  ctx.laOps = { enabled: () => ops, fail: (t) => calls.push(['fail', t]) };
  ctx.bookingV2UpgradeCollect = (id, bkId, opt) => { calls.push(['collect', id, bkId, opt]); return Promise.resolve(); };
  vm.createContext(ctx); vm.runInContext(src, ctx); vm.runInContext('bookingV2UpgradeSave("b1")', ctx);
  return new Promise((r) => setTimeout(() => r(calls), 10));
}

test('newly ticked: PATCH keeps collected false, then the collect command with method, fee and slips', async () => {
  const c = await run({ was: false, tick: true });
  assert.equal(c[0][0], 'patch'); assert.equal(c[0][1][0].collected, false);
  assert.deepEqual(JSON.parse(JSON.stringify(c[1])), ['collect', 'u1', 'b1', { method: 'card', feePct: 5, slips: [{ id: 's1' }] }]);
});
test('a new upgrade ticked collected: created uncollected, then collected', async () => {
  const c = await run({ was: false, tick: true, editId: null });
  const nu = c[0][1][1]; assert.equal(nu.collected, false);
  assert.equal(c[1][0], 'collect'); assert.equal(c[1][1], nu.id);
});
test('not ticked or already collected: PATCH only', async () => {
  assert.deepEqual((await run({ was: false, tick: false })).map((x) => x[0]), ['patch']);
  assert.deepEqual((await run({ was: true, tick: true })).map((x) => x[0]), ['patch']);
});
test('server off: legacy save keeps collected as ticked', async () => {
  const c = await run({ was: false, tick: true, ops: false });
  assert.equal(c[0][1][0].collected, true); assert.equal(c.length, 1);
});
