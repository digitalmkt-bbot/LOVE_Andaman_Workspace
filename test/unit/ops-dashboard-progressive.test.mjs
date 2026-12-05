import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const dashboardSource = fs.readFileSync('allotment_v2/js/ops/60-ops-dashboard.js', 'utf8');
const windowSource = fs.readFileSync('allotment_v2/js/ops/91-ops-dash-window.js', 'utf8');
const day = '2026-12-05';
const settle = () => new Promise((resolve) => setImmediate(resolve));
const dash = (extra = {}) => ({ version: 1, summary: {}, routes: [], ...extra });

function runtime() {
  const calls = [], hooks = [], failures = [];
  let redraws = 0;
  const ctx = { Promise, Object, String, Math, Error, Date };
  ctx.window = ctx;
  ctx._dashDate = day;
  ctx._dashBkMode = 'day';
  ctx.renderDash = () => redraws++;
  ctx._dashSeatCalHtml = () => '<div class="dv-cal"><header>Month controls</header><div class="dv-calsc"><div class="dv-calg">LOCAL_ESTIMATE</div></div><div class="dv-calft">LOCAL_FOOTER</div></div>';
  ctx.laOps = {
    enabled: () => true, busy: () => false, activeView: () => 'dashboard', today: () => day,
    onWrite: (fn) => hooks.push(fn),
    fail: (...args) => failures.push(args),
    get(path, query) {
      let resolve, reject;
      const promise = new Promise((yes, no) => { resolve = yes; reject = no; });
      calls.push({ path, query: JSON.parse(JSON.stringify(query)), resolve, reject });
      return promise;
    },
  };
  vm.createContext(ctx);
  vm.runInContext(dashboardSource, ctx);
  vm.runInContext(windowSource, ctx);
  return { ctx, calls, failures, write: () => hooks.forEach((fn) => fn()), redraws: () => redraws };
}

test('the initial day has no chart includes and deduplicates until it resolves', async () => {
  const { ctx, calls } = runtime();
  const api = ctx.laOps.dashboard;
  const first = api.ensure(day, 'day');
  assert.equal(api.ensure(day, 'day'), first);
  assert.deepEqual(calls.map(({ path, query }) => [path, query]), [
    ['/v1/dashboard', { date: day, mode: 'day' }],
  ]);
  calls[0].resolve(dash({ summary: { booked: 123 } }));
  await first;
  assert.equal(api.get(day, 'day').summary.booked, 123);
  assert.equal(api.status(day, 'day'), 'ready');
  assert.equal(calls.length, 1, 'day completion does not preload a year');
});

test('seat calendar loads independently and hides local cells/footer until the server answers', async () => {
  const { ctx, calls } = runtime();
  const pending = ctx._dashSeatCalHtml({}, '');
  assert.match(pending, /Month controls/);
  assert.match(pending, /Loading seat calendar/);
  assert.doesNotMatch(pending, /LOCAL_ESTIMATE|LOCAL_FOOTER/);
  ctx._dashSeatCalHtml({}, '');
  assert.equal(calls.length, 1);
  assert.deepEqual(calls[0].query, { date: '2026-12-01', mode: 'month' });
  calls[0].resolve(dash({ days: [{ date: day, cap: 10, free: 0, booked: 10, state: 'soldout' }] }));
  await settle();
  const ready = ctx._dashSeatCalHtml({}, '');
  assert.doesNotMatch(ready, /Loading seat calendar|LOCAL_ESTIMATE|LOCAL_FOOTER/);
  assert.match(ready, /\/10 free/);
  assert.match(ready, /<b>0<\/b> \/ 10/);
});

test('failed calendar stays local to its widget, has an explicit retry, and does not retry-loop', async () => {
  const { ctx, calls } = runtime();
  ctx._dashSeatCalHtml({}, '');
  calls[0].reject(new Error('unavailable'));
  await settle();
  const failed = ctx._dashSeatCalHtml({}, '');
  assert.match(failed, /Seat calendar could not load/);
  assert.match(failed, /retryCalendar/);
  assert.doesNotMatch(failed, /LOCAL_ESTIMATE|LOCAL_FOOTER/);
  assert.equal(calls.length, 1);
  const retry = ctx.laOps.dashboard.retryCalendar();
  assert.equal(calls.length, 2);
  calls[1].resolve(dash({ days: [] }));
  await retry;
  assert.equal(ctx.laOps.dashboard.status('2026-12-01', 'month'), 'ready');
});

test('programme view does not request an unused calendar', () => {
  const { ctx, calls } = runtime();
  const orig = ctx._dashSeatCalHtml.__orig;
  // The wrapper closes over orig: change its result through a separate runtime.
  assert.ok(orig);
  const c = { window: null, Promise, Object, String, Math, Error };
  c.window = c;
  c.laOps = ctx.laOps;
  c._dashSeatCalHtml = () => '<div>Programme view</div>';
  vm.runInNewContext(dashboardSource, c);
  assert.equal(c._dashSeatCalHtml({}, ''), '<div>Programme view</div>');
  assert.equal(calls.length, 0);
});

test('only the selected rolling chart loads; a pending year does not block the day cache', async () => {
  const { ctx, calls } = runtime();
  const api = ctx.laOps.dashboard;
  const first = api.ensure(day, 'day');
  calls[0].resolve(dash());
  await first;
  assert.equal(ctx.laOpsDashSeries('year', day, day), null);
  assert.equal(api.windowStatus('year', day), 'loading');
  assert.equal(api.status(day, 'day'), 'ready');
  assert.deepEqual(calls[1].query, { date: day, mode: 'year', window: 'rolling' });
  ctx.laOpsDashStats('year', day);
  assert.equal(calls.length, 2, 'bars and stats share the same in-flight request');
  calls[1].resolve({ series: [], series_stats: {}, window: { from: '2026-01-01', to: day } });
  await settle();
  assert.equal(api.windowStatus('year', day), 'ready');
  assert.deepEqual(Array.from(ctx.laOpsDashSeries('year', day, day)), []);
  assert.equal(calls.length, 2, 'neither month nor calendar was prefetched');
});

test('rolling failures can be retried; writes invalidate successful chart answers', async () => {
  const { ctx, calls, write } = runtime();
  ctx._dashBkMode = 'month';
  ctx.laOpsDashSeries('month', day, day);
  calls[0].reject(new Error('unavailable'));
  await settle();
  assert.equal(ctx.laOps.dashboard.windowStatus('month', day), 'failed');
  ctx.laOpsDashSeries('month', day, day);
  assert.equal(calls.length, 1);
  ctx.laOps.dashboard.retryWindow();
  assert.equal(calls.length, 2);
  calls[1].resolve({ series: [{ bucket: day, booked: 7 }], series_stats: { total_pax: 7 }, window: {} });
  await settle();
  assert.equal(ctx.laOpsDashSeries('month', day, day)[0].booked, 7);
  write();
  assert.equal(ctx.laOpsDashSeries('month', day, day)[0].booked, 7, 'last server answer remains while refreshing');
  assert.equal(calls.length, 3);
  calls[2].resolve({ series: [{ bucket: day, booked: 8 }], series_stats: { total_pax: 8 }, window: {} });
  await settle();
  assert.equal(ctx.laOpsDashSeries('month', day, day)[0].booked, 8);
});
