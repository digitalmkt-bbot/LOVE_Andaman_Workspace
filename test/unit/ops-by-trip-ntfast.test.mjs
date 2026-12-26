import test from 'node:test';
import assert from 'node:assert/strict';
import { runtime } from './fe-harness.mjs';

// §ntFast (2026-12-10): owner on the By trip NOTICE card "อันนี้ แอบดีเลย์". A save made while a by-trip read was already on its way
// was lost: that read's answer (counted before the save) set the entry back to fresh, so the card kept the old figure until the next save.
const ans = (rc) => ({ date: '2026-12-11', routes: [], warnings: { reconfirm: { bookings: rc, pax: rc, by_route: [{ route_id: 'sim', pax: rc }] } } });

test('By trip: an answer read before a save is asked again, and the newer answer wins', async () => {
  let server = 7, release = null;
  const r = runtime({
    files: ['72-ops-by-trip.js'],
    handlers: { 'GET /operations/by-trip': () => {
      const snap = ans(server);                       // the server counts when the read arrives
      return new Promise((res) => { release = () => res({ body: snap }); });
    } },
  });
  r.ctx.laOpsByTripFor('2026-12-11', false);          // read 1 on its way (counts 7)
  await r.settle();
  server = 6; r.O.wrote('booking-reconfirm');          // a re-confirm saved meanwhile
  release(); await r.settle();                          // read 1 answers 7 (before the save)
  assert.equal(r.requests.filter((q) => q.path.startsWith('/operations/by-trip')).length, 2, 'asked again at once');
  release(); await r.settle();                          // read 2 answers 6
  assert.equal(r.ctx.laOpsByTripFor('2026-12-11', false).warnings.reconfirm.bookings, 6);
  assert.equal(r.requests.filter((q) => q.path.startsWith('/operations/by-trip')).length, 2, 'no third read once fresh');
});

test('Van board: an answer read before a save is asked again', async () => {
  let n = 0, release = null;
  const r = runtime({
    files: ['72-ops-by-trip.js', '75-ops-by-trip-extras.js'],
    handlers: { 'GET /operations/van-board': () => { const k = ++n; return new Promise((res) => { release = () => res({ body: { routes: [], k } }); }); } },
  });
  r.ctx.laOpsVanBoardFor('2026-12-11');
  await r.settle();
  r.O.wrote('van-group');
  release(); await r.settle();
  assert.equal(n, 2, 'asked again at once');
  release(); await r.settle();
  assert.equal(r.ctx.laOpsVanBoardFor('2026-12-11').k, 2);
  assert.equal(n, 2);
});

test('§boatNow: with figures on screen, an answer read before this window\'s own save is not drawn; the newer one is', async () => {
  let server = 7, release = null, n = 0;
  const r = runtime({ files: ['72-ops-by-trip.js'], handlers: { 'GET /operations/by-trip': () => { const snap = ans(server); n++; return new Promise((res) => { release = () => res({ body: snap }); }); } } });
  const get = () => r.ctx.laOpsByTripFor('2026-12-11', false);
  get(); await r.settle(); release(); await r.settle();
  const first = get();
  server = 9; r.O.wrote('remote:booking'); get(); await r.settle();     // somebody else's change: read 2 on its way
  server = 8; r.O.wrote('trip-boat');                                    // our own save meanwhile
  release(); await r.settle();
  assert.equal(get(), first, 'the held answer stays');
  assert.equal(n, 3);
  release(); await r.settle();
  assert.equal(get().warnings.reconfirm.bookings, 8);
});
