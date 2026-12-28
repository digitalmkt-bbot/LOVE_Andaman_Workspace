// §pkLot · a park ticket set belongs to a lot (the buying round): read from the server, sent on create, moved with a PATCH of the lot alone.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const DATE = '2026-12-28';
function runtime() {
  const calls = [];
  const srv = [
    { id: 's1', name: 'Zeus 1', boat_id: 'b6', route_id: 'r5', pier: 'tublamu', counts: { adFR: 1 }, people: [{ key: 'k1', booking_id: 'bk1', full: 'A', cat: 'adFR' }] },
    { id: 's2', name: 'Zeus 2', boat_id: 'b6', route_id: 'r5', pier: 'tublamu', lot: 2, bought: true, counts: { adFR: 1 }, people: [{ key: 'k2', booking_id: 'bk2', full: 'B', cat: 'adFR' }] },
  ];
  const w = {
    _poPier: 'tublamu', _poDate: DATE, lotCur: 1,
    laOps: {
      enabled: () => true, queue: (fn) => Promise.resolve().then(fn), wrote() {}, fail() {},
      get: async () => ({ sets: srv, pool: [] }),
      post: async (p, b) => { calls.push(['POST', p, b]); return p.endsWith('/draw') ? { picks: ['k3'] } : { id: 's3' }; },
      patch: async (p, b) => { calls.push(['PATCH', p, b]); Object.assign(srv.find((s) => p.endsWith(s.id)), b); return {}; },
    },
    renderPierPark() {}, poGuard: () => true, alert() {}, console, setTimeout,
    pk3Flat: () => [], pkSetPool: () => ({ x: {}, P: { k3: { p: { cat: 'adFR' } } } }), pkTkCat: () => ({}),
    pkSetDraft: () => w._pkSetD, pkLotCur: () => w.lotCur,
  };
  w.window = w;
  vm.runInContext(fs.readFileSync('allotment_v2/js/ops/54-ops-park-sets.js', 'utf8'), vm.createContext(w));
  return { w, calls };
}
const draft = (id) => ({ id, bid: 'b6', name: '', cnt: { adFR: 1 }, picks: ['k3'] });

test('the lot is read from the server; a set with none is lot 1', async () => {
  const { w } = runtime(); await w.laOps.parkSets.load();
  assert.equal(JSON.stringify(w.pkSets(DATE).map((s) => [s.lot, s.pier])), JSON.stringify([[1, 'tublamu'], [2, 'tublamu']]));
});

test('moving a set sends the lot alone and shows the server\'s answer', async () => {
  const { w, calls } = runtime(); await w.laOps.parkSets.load();
  await w.pkSetLot('s1', '2');
  assert.equal(JSON.stringify(calls), JSON.stringify([['PATCH', `/v1/pier-office/tublamu/days/${DATE}/park-sets/s1`, { lot: 2 }]]));
  assert.equal(w.pkSets(DATE)[0].lot, 2);
});

test('a new set carries the lot being filled; lot 1 is not sent; an edit never sends a lot', async () => {
  for (const [lot, id, sent] of [[1, null, undefined], [2, null, 2], [2, 's1', undefined]]) {
    const { w, calls } = runtime(); await w.laOps.parkSets.load();
    w.lotCur = lot; w._pkSetD = draft(id);
    await w.pkSetSave();
    assert.equal(calls.length, 1);
    assert.equal(calls[0][2].lot, sent);
  }
});
