// 01-auth-sync.js boot for a staff login, as the deployed page runs it: every script deferred (tools/build-assets.mjs),
// so <body> exists and readyState is 'interactive' while the file runs, and DOMContentLoaded comes after.
// Regression (parity/tasks/roles.mjs, 2026-10-24): onReady() ran laApplyPerms() at once, LA_AREAS was still undefined,
// the file threw for every non-admin and laAllowed / laCanEditArea / laCanAct / laLimited were never defined.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const SRC = fs.readFileSync('allotment_v2/js/01-auth-sync.js', 'utf8');

// An element that takes any call: the badge/toast/sidebar code builds and styles nodes we do not inspect.
function el(extra = {}) {
  const base = { style: {}, dataset: {}, children: [], innerHTML: '', textContent: '', className: '',
    classList: { add() {}, remove() {}, toggle() {}, contains: () => false },
    appendChild: (c) => c, insertBefore: (c) => c, removeChild: () => {}, remove() {}, setAttribute() {}, getAttribute: () => null,
    addEventListener() {}, removeEventListener() {}, querySelector: () => null, querySelectorAll: () => [],
    getClientRects: () => [1], getBoundingClientRect: () => ({ top: 0, left: 0, width: 0, height: 0 }), focus() {}, click() {}, ...extra };
  return new Proxy(base, { get: (t, k) => (k in t ? t[k] : typeof k === 'symbol' ? undefined : (t[k] = () => el())) });
}

function boot(me, opts = {}) {
  const dcl = [], alerts = [], navCalls = [];
  const navItems = ['calendar', 'agents', 'booking', 'accounting'].map(v => el({ dataset: { view: v } }));
  // the file patches Storage.prototype (localStorage write guard), so the stores are real Storage instances
  class Storage {
    constructor() { this._m = new Map(); }
    getItem(k) { return this._m.has(k) ? this._m.get(k) : null; } setItem(k, v) { this._m.set(k, String(v)); } removeItem(k) { this._m.delete(k); }
    key(i) { return [...this._m.keys()][i] ?? null; } get length() { return this._m.size; } clear() { this._m.clear(); }
  }
  const store = () => new Storage();
  const session = store(); session.setItem('la_ops_token', opts.token || 'tok');
  const document = {
    readyState: 'interactive', body: el(), head: el(), documentElement: el(),
    addEventListener: (t, fn) => { if (t === 'DOMContentLoaded') dcl.push(fn); },
    removeEventListener() {}, createElement: () => el(), createTextNode: () => el(), getElementById: () => null,
    querySelector: () => null,
    querySelectorAll: s => (s === '.nav-item[data-view]' ? navItems : []),
  };
  class XHR {
    open(m, url) { this.url = url; } setRequestHeader() {} send() {
      if (this.url.includes('/v1/me')) { this.status = 200; this.responseText = JSON.stringify(me); } else { this.status = 404; this.responseText = ''; }
    }
  }
  const ctx = {
    console: { log() {}, warn() {}, error() {}, info() {} }, Date, Math, JSON, Promise, Object, Array, String, Number, RegExp, Error, Map, Set,
    document, Storage, sessionStorage: session, localStorage: store(), XMLHttpRequest: XHR,
    fetch: opts.fetch || (() => new Promise(() => {})), atob: s => Buffer.from(s, 'base64').toString('binary'), setTimeout: () => 0, clearTimeout() {}, setInterval: () => 0, clearInterval() {},
    location: { hostname: 'localhost', href: 'http://localhost/allotment_v2/allotment_v2.html', search: '', hash: '', pathname: '/allotment_v2/allotment_v2.html', reload() {} },
    navigator: { userAgent: 'node' }, alert: m => alerts.push(String(m)), confirm: () => true, prompt: () => null,
    addEventListener() {}, removeEventListener() {}, matchMedia: () => ({ matches: false, addEventListener() {} }),
    LA_CONFIG: { opsBackend: 'http://api.test' },
  };
  ctx.window = ctx; ctx.self = ctx;
  vm.createContext(ctx);
  vm.runInContext(SRC, ctx);                    // the file itself must not throw
  // 04-data-core.js defines nav() later, still before DOMContentLoaded
  ctx.nav = el2 => { navCalls.push(el2.dataset.view); };
  for (const fn of dcl) fn();
  return { ctx, alerts, navCalls, navItems, session };
}

const STAFF = { id: 7, username: 'zzsales', name: 'Sales', role: 'staff', can_edit: true, can_edit_any: true,
  edit_areas: ['sales'], actions: [], view_perms: ['calendar', 'agents', '*explicit'] };

test('a staff login boots with the permission gates defined, deferred as deployed', () => {
  const { ctx } = boot(STAFF);
  for (const n of ['laAllowed', 'laCanEdit', 'laCanEditArea', 'laCanAct', 'laPermViewList', 'laLimited']) assert.equal(typeof ctx[n], 'function', n);
  assert.equal(ctx.laAllowed('agents'), true);
  assert.equal(ctx.laAllowed('booking'), false);
  assert.equal(ctx.laCanEditArea('sales'), true);
  assert.equal(ctx.laCanEditArea('operations'), false);
  assert.equal(ctx.laCanAct('act-capunlock'), false);
});

test('a staff login sees only its menus, and nav() refuses the others', () => {
  const { ctx, alerts, navCalls, navItems } = boot(STAFF);
  const shown = navItems.filter(i => i.style.display !== 'none').map(i => i.dataset.view);
  assert.deepEqual(shown, ['calendar', 'agents']);
  ctx.nav(navItems.find(i => i.dataset.view === 'booking'));
  assert.equal(alerts.length, 1, 'refused with the no-rights alert');
  ctx.nav(navItems.find(i => i.dataset.view === 'agents'));
  assert.deepEqual(navCalls, ['agents']);
});

test('an admin keeps every menu', () => {
  const { ctx, navItems } = boot({ ...STAFF, role: 'admin', view_perms: null, edit_areas: null });
  assert.equal(ctx.laAllowed('booking'), true);
  assert.deepEqual(navItems.filter(i => i.style.display === 'none').map(i => i.dataset.view), []);
});

// §salesBkView (2026-11-28) · owner approved: the Sales preset also gives the Booking page, view only,
// so a sales login reaches the phone By trip view (§bkMroSales) without being able to edit operations.
test('the Sales preset adds the Booking page as view only', () => {
  const { ctx } = boot({ ...STAFF, role: 'admin', view_perms: null, edit_areas: null });
  const P = ctx.laPresetPerms('Sales');
  assert.ok(P.perms.includes('booking'), 'booking page in the Sales preset');
  assert.ok(P.perms.includes('agents') && P.perms.includes('calendar'), 'sales and overview menus kept');
  assert.equal(P.perms.filter(v => v === 'booking').length, 1);
  assert.deepEqual([...P.edit], ['sales'], 'operations is not editable');
  assert.ok(!ctx.laPresetPerms('Operations').perms.includes('agents'), 'other presets unchanged');
  const s = boot({ ...STAFF, edit_areas: [...P.edit], view_perms: [...P.perms, '*explicit'] }).ctx;
  assert.equal(s.laAllowed('booking'), true);
  assert.equal(s.laCanEditArea('operations'), false);
  assert.equal(s.laCanEditArea('sales'), true);
});

// §permLeak (2026-11-28) · owner chose the screen-side fixes from the permission audit.
test('presets no longer give the Executive Board; ALL still does', () => {
  const { ctx } = boot({ ...STAFF, role: 'admin', view_perms: null, edit_areas: null });
  for (const n of ['Sales', 'Operations', 'Accounting']) {
    const P = ctx.laPresetPerms(n);
    assert.ok(!P.perms.includes('execboard'), n + ' has no execboard');
    assert.ok(P.perms.includes('dashboard') && P.perms.includes('calendar'), n + ' keeps the other overview menus');
  }
  assert.ok(ctx.laPresetPerms('ALL').perms.includes('execboard'));
});

test('an unsealed list gets only what it holds: no back-filled pages', () => {
  const s = boot({ ...STAFF, view_perms: ['travelsum', 'piercheckin', 'dailypfm', 'rate-types'] }).ctx;
  for (const v of ['travelsum', 'piercheckin', 'dailypfm', 'rate-types']) assert.equal(s.laAllowed(v), true, v);
  for (const v of ['prpo', 'dailyreport', 'po-panwa', 'pop-ranong', 'pos-tublamu', 'contract-tmpl']) assert.equal(s.laAllowed(v), false, v);
  // an old group key still opens every menu of its group, and nothing outside it
  const g = boot({ ...STAFF, view_perms: ['operations'] }).ctx;
  assert.equal(g.laAllowed('travelsum'), true);
  assert.equal(g.laAllowed('po-panwa'), false);
  assert.equal(g.laAllowed('prpo'), false);
});

test("a sealed list holding 'accounting' means the Accounting page only, not the whole area", () => {
  const s = boot({ ...STAFF, view_perms: ['accounting', 'dailypfm', 'commissions', '*explicit'] }).ctx;
  for (const v of ['accounting', 'dailypfm', 'commissions']) assert.equal(s.laAllowed(v), true, v);
  for (const v of ['costing', 'trippl', 'vanbill', 'prpo']) assert.equal(s.laAllowed(v), false, v);
  assert.deepEqual([...s.laPermViewList(['accounting', 'dailypfm', '*explicit'])], ['accounting', 'dailypfm']);
  // unsealed (old data): the group key still opens the whole area
  const g = boot({ ...STAFF, view_perms: ['accounting'] }).ctx;
  assert.equal(g.laAllowed('prpo'), true);
});

test('a page left open re-asks /v1/me and is exposed for a manual recheck', () => {
  const { ctx } = boot(STAFF);
  assert.equal(typeof ctx.laPermRecheck, 'function');
});

// §bkPayLim (2026-11-28) · a limit the admin ticks per login: no payment details from the Booking page's pay chip.
test('lim-bkpay hides the Booking payment details only for the login that holds it', () => {
  const on = boot({ ...STAFF, view_perms: ['booking', 'lim-bkpay', '*explicit'] }).ctx;
  assert.equal(on.laAllowed('booking'), true, 'the Booking page itself stays');
  assert.equal(on.laLimited('lim-bkpay'), true);
  const off = boot({ ...STAFF, view_perms: ['booking', '*explicit'] }).ctx;
  assert.equal(off.laLimited('lim-bkpay'), false, 'nobody loses it until an admin ticks it');
  const adm = boot({ ...STAFF, role: 'admin', view_perms: ['lim-bkpay'] }).ctx;
  assert.equal(adm.laLimited('lim-bkpay'), false, 'an admin always sees it');
});

// §tokenRenew (2026-11-29): a login lasted a fixed 12 h from the login, so a person at work was sent to the login screen
// (owner: logged in 00:08, out at 12:08). A tab in use now swaps its token for a fresh one once it is 30+ minutes old.
const jwt = (expInMs) => 'h.' + Buffer.from(JSON.stringify({ sub: '7', exp: Math.floor((Date.now() + expInMs) / 1000) })).toString('base64url') + '.s';
const H = 60 * 60 * 1000;
function renewBoot(token, answer) {
  const calls = [];
  const fetch = (url, o) => { calls.push({ url, method: o && o.method, auth: o && o.headers && o.headers.Authorization });
    return Promise.resolve({ status: answer.status, json: () => Promise.resolve(answer.body) }); };
  return { ...boot(STAFF, { token, fetch }), calls };
}
const settle = () => new Promise(r => setImmediate(r));

test('a token an hour old is renewed while the tab is in use, and the new one is kept (§tokenRenew)', async () => {
  const old = jwt(11 * H);
  const { ctx, session, calls } = renewBoot(old, { status: 200, body: { access_token: 'fresh-token' } });
  ctx.laTokenRenewCheck(); await settle(); await settle();
  assert.deepEqual(calls.map(c => [c.url, c.method, c.auth]), [['http://api.test/v1/token/renew', 'POST', 'Bearer ' + old]]);
  assert.equal(session.getItem('la_ops_token'), 'fresh-token');
});

test('a token just issued is not renewed yet (§tokenRenew)', async () => {
  const { ctx, session, calls } = renewBoot(jwt(12 * H - 60000), { status: 200, body: { access_token: 'fresh-token' } });
  ctx.laTokenRenewCheck(); await settle();
  assert.equal(calls.length, 0);
  assert.notEqual(session.getItem('la_ops_token'), 'fresh-token');
});

test('a backend without the renew endpoint (404) is asked once, then left alone (§tokenRenew)', async () => {
  const old = jwt(11 * H);
  const { ctx, session, calls } = renewBoot(old, { status: 404, body: null });
  ctx.laTokenRenewCheck(); await settle(); await settle();
  ctx.laTokenRenewCheck(); await settle();
  assert.equal(calls.length, 1);
  assert.equal(session.getItem('la_ops_token'), old);
});
