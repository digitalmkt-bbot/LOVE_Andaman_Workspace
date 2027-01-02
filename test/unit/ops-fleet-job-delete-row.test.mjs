import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const SOURCE = fs.readFileSync('allotment_v2/js/ops/24-ops-fleet-jobs.js', 'utf8');

/* §jobDelRow · deleting a job: the boat is read again (the server ended the status row the job wrote) before the screens redraw */
function runtime({ failDel } = {}){
  const calls = [], FL_MAINT = [{ id: 'mj_x', no: 'MJ-312', boatId: 'b13', status: 'inprogress' }, { id: 'mj_y', no: 'MJ-341', boatId: 'b13', status: 'inprogress' }];
  const window = { FL_MAINT };
  window.laOps = {
    enabled: () => true, today: () => '2027-01-02', get: async (path) => path === '/v1/fleet/jobs' ? { jobs: [{ id: 'mj_x', no: 'MJ-312', boat_id: 'b13', status: 'inprogress' }, { id: 'mj_y', no: 'MJ-341', boat_id: 'b13', status: 'inprogress' }] } : {}, post: async () => ({}), patch: async () => ({}),
    del: async (path) => { calls.push('DELETE ' + path); if(failDel) throw new Error('closed'); },
    queue: fn => Promise.resolve().then(fn), fail: () => calls.push('fail'), wrote: k => calls.push('wrote ' + k), onChange: () => {},
    fleetBoats: { refetchBoat: async (id) => { calls.push('boat ' + id); } }
  };
  window.flDeleteMaint = () => 'legacy';
  vm.runInNewContext(SOURCE, { window, document: { getElementById: () => null, querySelectorAll: () => [] }, console, Number, String, Object, Array, JSON, Date, Promise, encodeURIComponent, parseInt, setTimeout, confirm: () => true, FL_INCIDENTS: [], FL_MAINT });
  return { window, calls, FL_MAINT };
}

test('deleting a job reads its boat again, then announces the write', async () => {
  const rt = runtime();
  await rt.window.flDeleteMaint('mj_x');
  assert.deepEqual(rt.calls, ['DELETE /v1/fleet/jobs/mj_x', 'boat b13', 'wrote fleet-job-delete']);
  assert.deepEqual(rt.FL_MAINT.map(j => j.no), ['MJ-341']);
});

test('a refused delete changes nothing on the screen', async () => {
  const rt = runtime({ failDel: true });
  await rt.window.flDeleteMaint('mj_x');
  assert.deepEqual(rt.calls, ['DELETE /v1/fleet/jobs/mj_x', 'fail']);
  assert.equal(rt.FL_MAINT.length, 2);
});
