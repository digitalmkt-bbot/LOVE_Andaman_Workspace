import test from 'node:test';
import assert from 'node:assert/strict';
import { runtime } from './fe-harness.mjs';

// §lateCalm (2026-12-27): "asked again at once" (§ntFast) counted every desk's save. With saves every few seconds and a slow
// server every answer was late, so every open window read By trip and the van board again without a pause.
const ans = (n) => ({ date: '2026-12-27', routes: [], warnings: { reconfirm: { bookings: n, pax: n, by_route: [] } } });
function rig(files, path){
  let n = 0, release = null; const waits = [];
  const r = runtime({ files, handlers: { ['GET ' + path]: () => { const k = ++n; return new Promise((res) => { release = () => res({ body: Object.assign(ans(k), { k }) }); }); } } });
  r.ctx.setTimeout = (fn, ms) => { waits.push({ fn, ms }); return waits.length; };
  return { r, waits, count: () => n, release: () => release() };
}

test('By trip: another desk\'s save during a read does not ask again at once; it waits, then asks once', async () => {
  const x = rig(['72-ops-by-trip.js'], '/operations/by-trip');
  const get = () => x.r.ctx.laOpsByTripFor('2026-12-27', false);
  get(); await x.r.settle();
  x.r.O.wrote('remote:booking'); x.r.O.wrote('remote:booking');
  x.release(); await x.r.settle();
  assert.equal(x.count(), 1, 'no second read at once');
  get(); get(); await x.r.settle();
  assert.equal(x.count(), 1, 'the page drawing again does not ask either');
  assert.equal(x.waits.length, 1, 'one wait');
  assert.ok(x.waits[0].ms >= 3000 && x.waits[0].ms <= 30000, 'between 3 and 30 s');
  x.waits[0].fn(); await x.r.settle();
  assert.equal(x.count(), 2, 'asked once after the wait');
  x.release(); await x.r.settle();
  assert.equal(get().k, 2);
  assert.equal(x.count(), 2, 'fresh: nothing more');
});

test('By trip: this window\'s own save still asks again at once, also during a wait', async () => {
  const x = rig(['72-ops-by-trip.js'], '/operations/by-trip');
  const get = () => x.r.ctx.laOpsByTripFor('2026-12-27', false);
  get(); await x.r.settle(); x.release(); await x.r.settle();           // figures on screen
  x.r.O.wrote('remote:booking'); get(); await x.r.settle();              // read 2
  x.r.O.wrote('remote:booking'); x.release(); await x.r.settle();        // late by another desk: waiting
  assert.equal(x.count(), 2);
  x.r.O.wrote('trip-boat'); get(); await x.r.settle();                   // own save: no waiting
  assert.equal(x.count(), 3, 'own save reads at once');
});

test('the wait grows with a slow server and stops at 30 s', () => {
  const r = runtime({ files: ['72-ops-by-trip.js'], handlers: {} });
  assert.equal(r.ctx.laOpsLateWait(200), 3000);
  assert.equal(r.ctx.laOpsLateWait(6000), 12000);
  assert.equal(r.ctx.laOpsLateWait(60000), 30000);
});

test('Van board: another desk\'s save during a read waits; own save asks at once', async () => {
  const x = rig(['72-ops-by-trip.js', '75-ops-by-trip-extras.js'], '/operations/van-board');
  const get = () => x.r.ctx.laOpsVanBoardFor('2026-12-27');
  get(); await x.r.settle();
  x.r.O.wrote('remote:van-group'); x.release(); await x.r.settle();
  get(); await x.r.settle();
  assert.equal(x.count(), 1, 'waits');
  assert.equal(x.waits.length, 1);
  x.r.O.wrote('van-group'); get(); await x.r.settle();
  assert.equal(x.count(), 2, 'own save reads at once');
});
