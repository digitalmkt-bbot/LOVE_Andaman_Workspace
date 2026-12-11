import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const SOURCE = fs.readFileSync('allotment_v2/js/ops/24-ops-fleet-jobs.js', 'utf8');

/* §mjMove · flMaintMoveRun: memos re-pointed, parts returned then withdrawn onto the other job (last index first), logs on both */
function runtime({ failAddFor } = {}){
  const calls = [];
  const jobs = {
    mj_a: { id: 'mj_a', no: 'MJ-529', boat_id: 'b12', status: 'inprogress', title: 'wrong', parts: [
      { inv_id: 'inv1', name: 'Plug', qty: 6, unit: 'ชิ้น', location: 'คลัง Visit Panwa', date: '2026-12-10' },
      { inv_id: null, name: 'Free text', qty: 1, unit: 'ชิ้น', location: null, date: '2026-12-10' },
      { inv_id: 'inv3', name: 'Ring', qty: 6, unit: 'ชิ้น', location: 'คลัง Tub Lamu', date: '2026-12-10' }
    ], progress_log: [], assets: [] },
    mj_b: { id: 'mj_b', no: 'MJ-053', boat_id: 'b12', status: 'inprogress', title: 'right', parts: [], progress_log: [], assets: [] }
  };
  const memos = [
    { id: 'm1', no: 'MO-814', job_id: 'mj_a', status: 'received' },
    { id: 'm2', no: 'MO-815', job_id: 'mj_a', status: 'approved' },
    { id: 'm3', no: 'MO-700', job_id: 'mj_a', status: 'paid' },
    { id: 'm4', no: 'MO-701', job_id: 'mj_a', status: 'cancelled' }
  ];
  const window = {};
  const O = {
    enabled: () => true, today: () => '2026-12-11',
    get: async (path) => {
      calls.push({ method: 'GET', path });
      if(path === '/v1/fleet/jobs/mj_a') return jobs.mj_a;
      if(path === '/v1/fleet/jobs/mj_b') return jobs.mj_b;
      if(path === '/v1/fleet/memos?job_id=mj_a') return { memos };
      if(path === '/v1/fleet/jobs') return { jobs: [jobs.mj_a, jobs.mj_b] };
      if(path === '/v1/fleet/incidents') return { incidents: [] };
      return {};
    },
    post: async (path, body) => {
      calls.push({ method: 'POST', path, body });
      if(failAddFor && path.endsWith('/parts') && body.item_id === failAddFor) throw new Error('not enough stock');
      return {};
    },
    patch: async (path, body) => { calls.push({ method: 'PATCH', path, body }); return {}; },
    del: async (path) => { calls.push({ method: 'DELETE', path }); return {}; },
    queue: fn => Promise.resolve().then(fn),
    fail: (title, e) => calls.push({ fail: title, message: e && e.message }),
    wrote: kind => calls.push({ wrote: kind }),
    onChange: () => {}
  };
  window.laOps = O;
  window.__laOpsFleetStockCompat = { normalizeWarehouse: (s) => /Panwa/.test(s) ? 'panwa' : 'tublamu' };
  window.flMaintMoveRun = () => 'legacy';
  vm.runInNewContext(SOURCE, { window, document: { getElementById: () => null, querySelectorAll: () => [] }, console, Number, String, Object, Array, JSON, Date, Promise, encodeURIComponent, parseInt, setTimeout, FL_INCIDENTS: [], FL_MAINT: [] });
  return { window, calls };
}

test('moves unpaid memos and stock parts to the other job, last part first, keeping the withdraw date', async () => {
  const rt = runtime();
  const r = await rt.window.flMaintMoveRun('mj_a', 'mj_b');
  assert.equal(r.memos, 2);
  assert.equal(r.parts, 2);
  assert.equal(r.skipped.length, 2, 'paid memo and the free-text part are skipped');
  assert.equal(r.failed.length, 0);
  const w = rt.calls.filter(c => c.method && c.method !== 'GET').map(c => c.method + ' ' + c.path);
  assert.deepEqual(w, [
    'PATCH /v1/fleet/memos/m1', 'PATCH /v1/fleet/memos/m2',
    'DELETE /v1/fleet/jobs/mj_a/parts/2', 'POST /v1/fleet/jobs/mj_b/parts',
    'DELETE /v1/fleet/jobs/mj_a/parts/0', 'POST /v1/fleet/jobs/mj_b/parts',
    'POST /v1/fleet/jobs/mj_a/log', 'POST /v1/fleet/jobs/mj_b/log'
  ]);
  const patch = rt.calls.find(c => c.method === 'PATCH');
  assert.equal(patch.body.job_id, 'mj_b');
  const adds = rt.calls.filter(c => c.method === 'POST' && c.path.endsWith('/parts'));
  assert.deepEqual(JSON.parse(JSON.stringify(adds[0].body)), { item_id: 'inv3', warehouse: 'tublamu', qty: 6, date: '2026-12-10' });
  assert.deepEqual(JSON.parse(JSON.stringify(adds[1].body)), { item_id: 'inv1', warehouse: 'panwa', qty: 6, date: '2026-12-10' });
  assert.ok(rt.calls.some(c => c.wrote === 'fleet-job-move'));
});

test('a part refused on the new job is reported, the rest still move', async () => {
  const rt = runtime({ failAddFor: 'inv3' });
  const r = await rt.window.flMaintMoveRun('mj_a', 'mj_b');
  assert.equal(r.parts, 1);
  assert.equal(r.failed.length, 1);
  assert.match(r.failed[0], /Ring/);
});
