// §pkLotAuto · "Auto ลำที่เหลือ": one set per boat for the people in no set yet, all into the next lot, made one after another.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const DATE = '2026-12-28';
function runtime(failAt) {
  const calls = [], alerts = [];
  const w = {
    _poPier: 'tublamu', _poDate: DATE,
    laOps: {
      enabled: () => true, queue: (fn) => Promise.resolve().then(fn), wrote() {}, fail() {},
      park: { load: async () => { calls.push(['DAY']); return true; } },
      get: async () => ({ sets: [], pool: [] }),
      post: async (p, b) => { calls.push(['POST', p, b]); if (calls.filter((c) => c[0] === 'POST').length === failAt) throw new Error('person_taken'); return { id: 'x' }; },
    },
    renderPierPark() {}, poGuard: () => true, alert: (m) => alerts.push(m), console, setTimeout,
    pkLotAuto() { calls.push(['ASK']); }, pkLotAutoRun() { throw new Error('legacy must not run'); },
    _pkSetD: { bid: 'b1', picks: [] },
  };
  w.window = w;
  vm.runInContext(fs.readFileSync('allotment_v2/js/ops/54-ops-park-sets.js', 'utf8'), vm.createContext(w));
  return { w, calls, alerts };
}
const plan = (lot) => ({ lot, tot: 3, items: [
  { bid: 'b1', rid: 'r5', nm: 'Zeus', cnt: { adFR: 2 }, keys: ['k1', 'k2'] },
  { bid: 'b2', rid: 'r5', nm: 'Hera', cnt: { chTH: 1 }, keys: ['k3'] },
] });
const path = `/v1/pier-office/tublamu/days/${DATE}/park-sets`;

test('the day is read again before the list is shown', async () => {
  const { w, calls } = runtime();
  await w.pkLotAuto();
  assert.equal(JSON.stringify(calls), JSON.stringify([['DAY'], ['ASK']]));
});

test('one set per boat, in order, each with the lot; the open new draft is dropped', async () => {
  const { w, calls, alerts } = runtime();
  await w.pkLotAutoRun(plan(2));
  assert.equal(JSON.stringify(calls), JSON.stringify([
    ['POST', path, { boat_id: 'b1', counts: { adFR: 2 }, picks: ['k1', 'k2'], lot: 2 }],
    ['POST', path, { boat_id: 'b2', counts: { chTH: 1 }, picks: ['k3'], lot: 2 }],
  ]));
  assert.equal(w._pkSetD, null);
  assert.equal(alerts.length, 0);
});

test('a day with no sets yet: lot 1 is not sent', async () => {
  const { w, calls } = runtime();
  await w.pkLotAutoRun(plan(1));
  assert.equal(calls.every((c) => !('lot' in c[2])), true);
});

test('a refused set stops the rest and says how many were made', async () => {
  const { w, calls, alerts } = runtime(2);
  await w.pkLotAutoRun(plan(2));
  assert.equal(calls.length, 2);
  assert.match(alerts[0], /สร้างได้ 1 จาก 2 ชุด/);
  assert.notEqual(w._pkSetD, null);
});
