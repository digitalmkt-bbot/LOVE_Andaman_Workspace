import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const SOURCE = fs.readFileSync('allotment_v2/js/ops/22-ops-fleet-boats.js', 'utf8');

/* §bsRetire · bsRetireRun: deployments checked first, chosen jobs closed as decommission one by one, then the boat retired */
function runtime({ deployments = [], failClose = null, failRetire = false } = {}){
  const calls = [];
  const BOATS = [{ id: 'b14', name: 'Juliet', log: [] }];
  const window = {};
  const O = {
    enabled: () => true, today: () => '2026-12-11',
    get: async (path, q) => {
      calls.push({ method: 'GET', path, q });
      if(path === '/operations/deployments') return { deployments };
      if(path === '/v1/boats/b14') return { id: 'b14', name: 'Juliet', retired: true, status_log: [] };
      return {};
    },
    post: async (path, body) => {
      calls.push({ method: 'POST', path, body });
      if(failClose && path === '/v1/fleet/jobs/' + failClose + '/close') throw Object.assign(new Error('job refused'), { code: 'x' });
      if(failRetire && path.endsWith('/retire')) throw new Error('b14 is deployed');
      return {};
    },
    queue: fn => Promise.resolve().then(fn),
    fail: (title, e) => calls.push({ fail: title, message: e && e.message }),
    wrote: kind => calls.push({ wrote: kind }),
    onChange: () => {},
    fleetJobs: { refetchAll: async () => { calls.push({ refetch: true }); } }
  };
  window.laOps = O;
  window.bsRetireRun = () => 'legacy';
  vm.runInNewContext(SOURCE, { window, BOATS, document: { getElementById: () => null, querySelectorAll: () => [] }, console, Number, String, Object, Array, JSON, Date, Promise, encodeURIComponent, parseFloat, parseInt, setTimeout });
  return { window, calls };
}
const writes = (calls) => calls.filter(c => c.method === 'POST').map(c => c.path);

test('closes the chosen open jobs as decommission, then retires the boat', async () => {
  const rt = runtime({ deployments: [{ boat_id: 'b7', service_date: '2026-12-12', route_id: 'r5' }] });
  const r = await rt.window.bsRetireRun('b14', 'เรือไฟไหม้', ['mj_012', 'mj_013']);
  assert.equal(r.ok, true);
  assert.equal(r.closed, 2);
  assert.deepEqual(writes(rt.calls), ['/v1/fleet/jobs/mj_012/close', '/v1/fleet/jobs/mj_013/close', '/v1/boats/b14/retire']);
  const close = rt.calls.find(c => c.method === 'POST');
  assert.deepEqual(JSON.parse(JSON.stringify(close.body)), { outcome: 'decommission', note: 'เรือไฟไหม้' });
  const retire = rt.calls.find(c => c.method === 'POST' && c.path.endsWith('/retire'));
  assert.equal(retire.body.reason, 'เรือไฟไหม้');
  const dep = rt.calls.find(c => c.path === '/operations/deployments');
  assert.equal(dep.q.from, '2026-12-11');
  assert.ok(rt.calls.some(c => c.wrote === 'boat-retire'));
  assert.ok(rt.calls.some(c => c.refetch));
});

test('a boat still deployed from today writes nothing', async () => {
  const rt = runtime({ deployments: [{ boat_id: 'b14', service_date: '2026-12-20', route_id: 'r1' }] });
  const r = await rt.window.bsRetireRun('b14', '', ['mj_012']);
  assert.equal(r.ok, false);
  assert.match(r.message, /2026-12-20/);
  assert.deepEqual(writes(rt.calls), []);
});

test('a job the server refuses stops before the boat is retired', async () => {
  const rt = runtime({ failClose: 'mj_013' });
  const r = await rt.window.bsRetireRun('b14', '', ['mj_012', 'mj_013', 'mj_014']);
  assert.equal(r.ok, false);
  assert.equal(r.closed, 1);
  assert.deepEqual(writes(rt.calls), ['/v1/fleet/jobs/mj_012/close', '/v1/fleet/jobs/mj_013/close']);
  const close = rt.calls.find(c => c.method === 'POST');
  assert.equal(close.body.note, 'ปลดระวางเรือทั้งลำ', 'no reason → a default note');
  assert.ok(rt.calls.some(c => c.fail === 'Could not retire boat'));
});

test('no jobs chosen: only the retire call', async () => {
  const rt = runtime();
  const r = await rt.window.bsRetireRun('b14', '', []);
  assert.equal(r.ok, true);
  assert.deepEqual(writes(rt.calls), ['/v1/boats/b14/retire']);
  assert.equal(rt.calls.find(c => c.method === 'POST').body.reason, null);
});
