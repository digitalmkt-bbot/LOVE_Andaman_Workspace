// §vjCxlClr (2026-12-09) · "ล้างออก" on a row of Van Jobs' grey box "ยกเลิกแล้ว แต่ยังค้างบนเรือ/กลุ่ม"
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const DAY_ACTIONS = fs.readFileSync('allotment_v2/js/ops/36-ops-day-actions.js', 'utf8');
const LIST = fs.readFileSync('allotment_v2/js/ops/77-ops-van-job-list.js', 'utf8');
const D = '2026-12-10';
const tick = async () => { for (let i = 0; i < 10; i++) await new Promise((r) => setTimeout(r, 0)); };

function load(reply) {
  const calls = [];
  const asked = [];
  const window = {};
  const O = {
    enabled: () => true,
    call: (method, path, body) => { calls.push([method, path, body]); return reply(); },
    queue: (fn) => Promise.resolve().then(fn),
    fail: (title, e) => calls.push(['fail', title, e && e.message]),
    wrote: (k) => calls.push(['wrote', k]),
    vanJobs: { loadJobs: (d) => { calls.push(['loadJobs', d]); return Promise.resolve({}); } },
  };
  window.laOps = O;
  const ctx = {
    window, console, Number, String, Object, Array, JSON, Date, Promise, encodeURIComponent, parseInt, Math, setTimeout,
    document: { getElementById: () => null },
    confirm: (m) => { asked.push(m); return true; },
    alert: (m) => calls.push(['alert', m]),
  };
  window.renderVanJobs = () => calls.push(['render']);
  vm.runInNewContext(DAY_ACTIONS, ctx);
  return { ctx, window, calls, asked };
}

test('the row button clears that trip on the server, then reads the Van Jobs day again', async () => {
  const h = load(() => Promise.resolve({ trip: {}, warnings: [] }));
  assert.equal(typeof h.window.ckCxlArrClear, 'function');
  await h.window.ckCxlArrClear('trip_9', 'bk_9', D, '2931159');
  await tick();
  assert.deepEqual(h.calls.filter((c) => c[0] === 'POST'), [['POST', '/operations/trip-ops/trip_9/clear-arrangement', undefined]]);
  assert.ok(h.calls.some((c) => c[0] === 'wrote' && c[1] === 'trip-ops'));
  assert.ok(h.calls.some((c) => c[0] === 'loadJobs' && c[1] === D), 'the day is read again so the row leaves the box');
  // the dialog says the boat, the van group and the check-ins go
  assert.match(h.asked[0], /2931159/);
  assert.match(h.asked[0], /เรือ \(ออกจากเรือที่จัดไว้\)/);
  assert.match(h.asked[0], /กลุ่มรถ/);
  assert.match(h.asked[0], /เช็คอินรถ \+ เช็คอินหน้าท่า/);
  assert.doesNotMatch(h.asked[0], /ไม่ถูกแตะ\n.*เรือ|เรือ เวลารับสุดท้าย และเช็คอินไม่ถูกแตะ/);
});

test('cancelled at the confirm: nothing is sent', async () => {
  const h = load(() => Promise.resolve({}));
  h.ctx.confirm = () => false;
  await h.window.ckCxlArrClear('trip_9', 'bk_9', D, 'X');
  await tick();
  assert.equal(h.calls.length, 0);
});

test('409 nothing_to_clear shows the server\'s words and reads the day again', async () => {
  const h = load(() => Promise.reject(Object.assign(new Error('x'), { status: 409, code: 'nothing_to_clear', message: 'No van or boat arrangement is left' })));
  await h.window.ckCxlArrClear('trip_9', 'bk_9', D, 'X');
  await tick();
  assert.deepEqual(h.calls.find((c) => c[0] === 'alert'), ['alert', 'No van or boat arrangement is left']);
  assert.ok(h.calls.some((c) => c[0] === 'loadJobs'));
  assert.ok(!h.calls.some((c) => c[0] === 'fail'));
});

test('the grey box rows carry the server trip_id (the button needs it)', () => {
  const ctx = { console, Object, Array, String, Number, JSON, Math };
  ctx.window = ctx;
  const day = { jobs: [], unassigned: {}, return_unarranged: [], self_arrive: [], struck: 0,
    cancelled_arranged: { bookings: 1, pax: 2, by_route: [], list: [{ booking_id: 'b1', trip_id: 't1', voucher: '2931159', route_id: 'r1', pax: 2, agent: 'SAYAMA', hotel: 'Le Meridien', boat_id: 'bt' }] } };
  ctx.laOps = { enabled: () => true, vanJobs: { dayRead: () => day, jobKey: () => null } };
  vm.runInNewContext(LIST, ctx);
  const out = ctx.opsVanJobsList(D);
  assert.deepEqual([out.cxlArr.list[0].trip, out.cxlArr.list[0].vc], ['t1', '2931159']);
});
