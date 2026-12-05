import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const auth = fs.readFileSync('allotment_v2/js/01-auth-sync.js', 'utf8');
const allowedSource = auth.slice(auth.indexOf('  function laAllowed(view)'), auth.indexOf('  /* §plMerge'));

function allowed(perms, full = false) {
  const ctx = {
    ME: { perms }, LA_NAV: [{ v: 'dashboard' }, { v: 'booking' }],
    laFullAccess: () => full, laExpandPerms: () => Object.fromEntries(perms.map((p) => [p, true])),
  };
  vm.runInNewContext(allowedSource, ctx);
  return ctx.laAllowed;
}

test('canonical and preview-alias Dashboard use the same existing permission', () => {
  for (const route of ['dashboard', 'dashboard-vue']) {
    assert.equal(allowed(['dashboard'])(route), true);
    assert.equal(allowed(['booking'])(route), false);
    assert.equal(allowed([], true)(route), true);
  }
});

test('router canonicalizes the retired preview hash without changing other views or query params', () => {
  const ctx = {
    location: { hash: '#/dashboard-vue', pathname: '/', search: '' },
    history: { pushState() {}, replaceState() {} },
    document: { querySelector: () => null },
    setTimeout() {}, URLSearchParams, console,
    addEventListener() {},
  };
  ctx.window = ctx;
  vm.runInNewContext(fs.readFileSync('allotment_v2/js/11-router.js', 'utf8'), ctx);
  assert.equal(ctx.laRouter.parse('#/dashboard-vue').view, 'dashboard');
  assert.equal(ctx.laRouter.parse('#/dashboard').view, 'dashboard');
  assert.equal(ctx.laRouter.build(ctx.laRouter.parse('#/dashboard-vue?test=1')), '#/dashboard?test=1');
  assert.equal(ctx.laRouter.parse('#/booking-vue').view, 'booking-vue');
  assert.equal(ctx.laRouter.takeInitial().view, 'dashboard');
});

test('old per-tab preview state restores the canonical Dashboard and checks its permission', () => {
  const start = auth.indexOf('  function _laRestoreView()');
  const end = auth.indexOf('  // SEAMLESS in-place refresh', start);
  const selectors = [], permissions = [];
  let clicked = 0;
  const ctx = {
    sessionStorage: { getItem: () => JSON.stringify({ view: 'dashboard-vue' }) },
    document: { querySelector: (s) => { selectors.push(s); return { style: {}, click: () => clicked++ }; } },
    laAllowed: (v) => { permissions.push(v); return true; },
    setTimeout() {},
    laRouter: { takeInitial: () => null, boot() {} },
  };
  ctx.window = ctx;
  vm.runInNewContext(auth.slice(start, end), ctx);
  ctx._laRestoreView();
  assert.deepEqual(permissions, ['dashboard']);
  assert.ok(selectors.includes('.nav-item[data-view="dashboard"]'));
  assert.equal(clicked, 1);
});
