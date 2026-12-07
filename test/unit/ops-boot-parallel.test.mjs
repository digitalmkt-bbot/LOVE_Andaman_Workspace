import assert from 'node:assert/strict';
import { test } from 'node:test';
import fs from 'node:fs';
import vm from 'node:vm';

// §bootParallel (2026-11-29): the boot loads no longer run one after another. Independent loads start with the catalogue;
// deployments wait for the catalogue, seat locks for deployments, meals for the catalogue; the screen opens only when all are in.
const file = fs.readFileSync('allotment_v2/js/ops/90-ops-boot.js', 'utf8');

function boot({ fail = [] } = {}) {
  const log = [], pending = {}, labels = [];
  let hidden = false, toast = null;
  const loader = (name) => () => {
    log.push('start ' + name);
    return new Promise((ok, bad) => { pending[name] = () => { log.push('end ' + name); (fail.includes(name) ? bad(new Error('x')) : ok()); }; });
  };
  const O = {
    enabled: () => true, busy: () => false, state: {}, toast: (t) => { toast = t; },
    catalogue: { load: loader('catalogue') }, staff: { load: loader('staff') }, nationalities: { load: loader('nationalities') },
    cancelCategories: { load: loader('cancel') }, park: { load: loader('park') }, addonTypes: { load: loader('addon') },
    deployments: { load: loader('deployments'), markCharters: () => { log.push('charters'); } },
    locks: { load: loader('locks'), isReady: () => false }, weather: { load: loader('weather') }, meals: { load: loader('meals') },
  };
  const window = { laOps: O, laOpsBootScreen: { show: (s) => labels.push(s), hide: () => { hidden = true; } } };
  // A direct Booking landing keeps the full startup dependency; Dashboard is
  // covered separately by ops-boot-lazy-locks.test.mjs.
  const ctx = vm.createContext({ window, document: { querySelector: () => ({ dataset: { view: 'booking' } }) }, console: { log() {}, error() {} }, Promise, Date,
    requestAnimationFrame: (fn) => fn(), location: {}, setTimeout });
  vm.runInContext(file, ctx);
  const flush = () => new Promise((r) => setImmediate(r));
  return { log, pending, labels, O, flush, isHidden: () => hidden, toast: () => toast };
}

test('§bootParallel: independent loads start together with the catalogue', async () => {
  const b = boot();
  await b.flush();
  const started = b.log.filter((l) => l.startsWith('start')).map((l) => l.slice(6)).sort();
  assert.deepEqual(started, ['addon', 'cancel', 'catalogue', 'nationalities', 'park', 'staff', 'weather']);
});

test('§bootParallel: deployments wait for the catalogue, locks for deployments, meals for the catalogue', async () => {
  const b = boot();
  await b.flush();
  assert.ok(!b.log.includes('start deployments') && !b.log.includes('start meals'));
  b.pending.catalogue(); await b.flush();
  assert.ok(b.log.includes('start deployments') && b.log.includes('start meals'));
  assert.ok(!b.log.includes('start locks'));
  b.pending.deployments(); await b.flush();
  assert.ok(b.log.includes('start locks'));
});

test('§bootParallel: the screen opens only when every load is in, charter cells last', async () => {
  const b = boot();
  await b.flush();
  b.pending.catalogue(); await b.flush();
  b.pending.deployments(); await b.flush();
  b.pending.locks(); b.pending.meals();
  for (const n of ['staff', 'nationalities', 'cancel', 'park', 'addon']) b.pending[n]();
  await b.flush(); await b.flush();
  assert.equal(b.O.state.loaded, undefined, 'weather still out');
  assert.equal(b.isHidden(), false);
  b.pending.weather(); for (let i = 0; i < 5; i++) await b.flush();
  assert.equal(b.O.state.loaded, true);
  assert.equal(b.isHidden(), true);
  assert.equal(b.log.at(-1), 'charters');
  // only the chain names the boot screen
  assert.deepEqual(b.labels, ['Loading catalogue…', 'Loading deployments…', 'Loading seat locks…', 'Loading charter cells…']);
});

test('§bootParallel: a failed load is reported and the rest still opens the screen', async () => {
  const b = boot({ fail: ['weather', 'catalogue'] });
  await b.flush();
  for (const n of ['catalogue', 'staff', 'nationalities', 'cancel', 'park', 'addon', 'weather']) b.pending[n]();
  await b.flush(); await b.flush();
  b.pending.deployments(); b.pending.meals(); await b.flush(); await b.flush();
  b.pending.locks(); for (let i = 0; i < 5; i++) await b.flush();
  assert.equal(b.O.state.loaded, true);
  assert.deepEqual([...b.O.state.failed].sort(), ['catalogue', 'weather closures']);
  assert.ok(b.toast() && /weather closures/.test(b.toast().sub));
});
