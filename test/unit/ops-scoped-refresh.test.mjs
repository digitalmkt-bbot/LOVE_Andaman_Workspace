import test from 'node:test';
import assert from 'node:assert/strict';
import { runtime } from './fe-harness.mjs';

const a = '2026-12-27', b = '2026-12-28';
const day = (service_date, route_id) => ({ service_date, route_id });
function feed(r, ...route_days) {
  r.O.changed({ kind: 'booking', route_days });
  r.O.wrote('remote:booking');
}
const params = (r, key) => r.requests.splice(0).map(q => new URL(q.path, 'https://test.invalid').searchParams.get(key)).sort();

test('By Trip and Van Board ignore unrelated dates, including during a read', async () => {
  const r = runtime({
    files: ['72-ops-by-trip.js', '75-ops-by-trip-extras.js'],
    handlers: { 'GET /operations/by-trip': { body: { routes: [] } }, 'GET /operations/van-board': { body: {} } },
  });
  const draw = () => [a, b].forEach(d => { r.ctx.laOpsByTripFor(d, false); r.ctx.laOpsVanBoardFor(d); });
  draw();
  feed(r, day('2026-12-29', 'r1'));
  await r.settle();
  assert.ok(r.ctx.laOpsVanBoardFresh(a));
  assert.deepEqual(params(r, 'date'), [a, a, b, b]);
  feed(r, day(b, 'r1'));
  draw(); await r.settle();
  assert.deepEqual(params(r, 'date'), [b, b]);
  feed(r, day(a, 'r1'), day(b, 'r2'));
  draw(); await r.settle();
  assert.deepEqual(params(r, 'date'), [a, a, b, b]);
});

test('By Trip keeps linked dates live and skips unrelated payment changes', async () => {
  const r = runtime({
    files: ['72-ops-by-trip.js', '75-ops-by-trip-extras.js'],
    handlers: {
      'GET /operations/by-trip': { body: { routes: [{ rows: [{ other_trips: [day(b, 'r2')] }] }] } },
      'GET /operations/van-board': { body: {} },
    },
  });
  const draw = async () => {
    r.ctx.laOpsByTripFor(a, false); r.ctx.laOpsVanBoardFor(a);
    await r.settle();
    return r.requests.splice(0).map(q => q.path.split('?')[0]);
  };
  await draw();
  r.O.changed({ kind: 'invoice', route_days: null }); r.O.wrote('remote:invoice');
  assert.deepEqual(await draw(), []);
  feed(r, day(b, 'r2'));
  assert.deepEqual(await draw(), ['/operations/by-trip']);
  feed(r, day('2026-12-26', 'r1'), day('2026-12-29', 'r1'));
  assert.deepEqual(await draw(), ['/operations/by-trip']);
});

test('Transfer Fleet keeps historical days lazy, including while its hidden host is mounted', async () => {
  const r = runtime({ handlers: { 'GET /operations/van-jobs': { body: { jobs: [] } } } });
  r.O.vanJobs = {};
  r.ctx.document.getElementById = () => ({});
  r.O.activeView = () => 'vehicles';
  r.ctx.renderVehicles = () => r.O.fleetServer.jobs(b);
  r.load('83-ops-fleet-server.js');
  r.O.fleetServer.jobs(a); r.O.fleetServer.jobs(b);
  await r.settle();
  assert.deepEqual(params(r, 'date'), [a, b]);
  feed(r, day(a, 'r1'));
  await r.settle();
  assert.deepEqual(params(r, 'date'), []);
  feed(r);
  await r.settle();
  assert.deepEqual(params(r, 'date'), [b]);
  r.O.activeView = () => 'booking';
  feed(r, day(b, 'r1')); r.O.wrote('van-group');
  await r.settle();
  assert.deepEqual(params(r, 'date'), []);
  r.O.activeView = () => 'vehicles';
  r.ctx.renderVehicles(); await r.settle();
  assert.deepEqual(params(r, 'date'), [b]);
});

for (const charter of [false, true]) {
  test(`${charter ? 'Charter' : 'By Trip'} manifests reload only affected routes and fall back to the full day`, async () => {
    const r = runtime({
      globals: { bookingV2Render() {}, getBookingsForRouteDate: () => [], _bkV2: { tab: 'bytrip', filterDate: a },
        TRIPS: { [a]: { boat1: { route: 'r1' }, boat2: { route: 'r2' } } } },
      files: [charter ? '80-ops-w5a-reads.js' : '40-ops-bookings.js'],
      handlers: { 'GET /v1/manifest': { body: { bookings: [] } } },
    });
    r.O.state.loaded = true;
    const draw = async () => {
      if (charter) ['r1', 'r2'].forEach(id => r.ctx.getBookingsForRouteDate(id, a));
      else r.ctx.bookingV2Render();
      await r.settle();
      return params(r, 'route_id');
    };
    assert.deepEqual(await draw(), ['r1', 'r2']);
    feed(r, day(b, 'r1'));
    assert.deepEqual(await draw(), []);
    feed(r, day(a, 'r2'));
    assert.deepEqual(await draw(), ['r2']);
    feed(r, day(a));
    assert.deepEqual(await draw(), ['r1', 'r2']);
    feed(r);
    assert.deepEqual(await draw(), ['r1', 'r2']);
  });
}
