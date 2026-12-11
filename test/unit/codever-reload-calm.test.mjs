// §codeVerCalm (2026-11-30) · a new frontend version shows a banner and never reloads the page by itself; the person reloads
// with "โหลดเลย" when their work is done. Regression: RSVN.Asst (PLA) lost the booking form ~20 times on 2026-11-30, a few
// minutes after each frontend deploy: the old auto-reload retried every 5 s and skipped its busy check in a hidden tab
// (she switched to the voucher e-mail to copy a name).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const SRC = fs.readFileSync(process.env.AUTH_SYNC_SRC || 'allotment_v2/js/01-auth-sync.js', 'utf8');

function el(extra = {}) {
  const base = { style: {}, dataset: {}, children: [], innerHTML: '', textContent: '', className: '',
    classList: { add() {}, remove() {}, toggle() {}, contains: () => false },
    appendChild: (c) => c, insertBefore: (c) => c, removeChild: () => {}, remove() {}, setAttribute() {}, getAttribute: () => null,
    addEventListener() {}, removeEventListener() {}, querySelector: () => null, querySelectorAll: () => [],
    getClientRects: () => [1], getBoundingClientRect: () => ({ top: 0, left: 0, width: 0, height: 0 }), focus() {}, click() {}, ...extra };
  return new Proxy(base, { get: (t, k) => (k in t ? t[k] : typeof k === 'symbol' ? undefined : (t[k] = () => el())) });
}

const STAFF = { id: 14, username: 'RSVN.Asst', name: 'PLA', role: 'staff', can_edit: true, can_edit_any: true,
  edit_areas: ['sales', 'operations'], actions: [], view_perms: ['booking', '*explicit'] };

// Boots the file with a fake clock: timers run only when advance() passes their time.
function boot() {
  let now = 1_000_000_000;
  const timers = []; let seq = 0;
  const addTimer = (fn, ms, every) => { const id = ++seq; timers.push({ id, fn, at: now + (ms || 0), every: every ? (ms || 1) : 0 }); return id; };
  const clearTimer = (id) => { const i = timers.findIndex((t) => t.id === id); if (i >= 0) timers.splice(i, 1); };
  function advance(ms) {
    const end = now + ms;
    for (;;) {
      const due = timers.filter((t) => t.at <= end).sort((a, b) => a.at - b.at)[0];
      if (!due) break;
      now = due.at;
      if (due.every) due.at += due.every; else clearTimer(due.id);
      try { due.fn(); } catch { /* a timer of a module we do not drive */ }
    }
    now = end;
  }
  const FakeDate = class extends Date { constructor(...a) { super(...(a.length ? a : [now])); } static now() { return now; } };

  const listeners = {}; const reloads = []; const banners = []; const cssVars = {}; const observers = []; const mounted = {};
  class Storage {
    constructor() { this._m = new Map(); }
    getItem(k) { return this._m.has(k) ? this._m.get(k) : null; } setItem(k, v) { this._m.set(k, String(v)); } removeItem(k) { this._m.delete(k); }
    key(i) { return [...this._m.keys()][i] ?? null; } get length() { return this._m.size; } clear() { this._m.clear(); }
  }
  const session = new Storage(); session.setItem('la_ops_token', 'tok');
  const scripts = [el({ getAttribute: () => 'js/08-app.js?v=aaaaaaaa' }), el({ getAttribute: () => 'js/01-auth-sync.js?v=11111111' })];
  // the banner is the one element whose button we press: it keeps the button it was built with
  const createElement = () => { const button = el(); const d = el({ querySelector: () => button, button,
    appendChild: (c) => { d.children.push(c); if(c.id === 'la-codever') banners.push(c); return c; } }); return d; };
  const document = {
    readyState: 'interactive', body: el({ appendChild: (c) => { mounted[c.id] = c; if (c.id === 'la-codever') banners.push(c); return c; } }),
    head: el(), documentElement: el({ style: { setProperty: (k, v) => { cssVars[k] = v; } } }), hidden: false, activeElement: null,
    addEventListener: (t, fn) => { (listeners[t] = listeners[t] || []).push(fn); },
    removeEventListener() {}, createElement, createTextNode: () => el(),
    getElementById: (id) => (id === 'la-codever' ? banners[0] || null : mounted[id] || null),
    querySelector: () => null,
    querySelectorAll: (s) => (s === 'script[src]' ? scripts : []),
  };
  // the deployed page now names new script hashes: this tab runs old code
  const NEW_HTML = '<script src="js/08-app.js?v=bbbbbbbb"></script><script src="js/01-auth-sync.js?v=22222222"></script>';
  class XHR {
    open(m, url) { this.url = url; } setRequestHeader() {}
    send() {
      if (this.url.includes('/v1/me')) { this.status = 200; this.responseText = JSON.stringify(STAFF); }
      else if (this.url.includes('allotment_v2.html')) { this.status = 200; this.responseText = NEW_HTML; }
      else { this.status = 404; this.responseText = ''; }
      if (typeof this.onload === 'function') this.onload();
    }
  }
  const location = { hostname: 'localhost', href: 'http://localhost/allotment_v2/allotment_v2.html', search: '', hash: '',
    pathname: '/allotment_v2/allotment_v2.html', reload() { reloads.push('reload'); }, replace(u) { reloads.push('replace ' + u); } };
  const ctx = {
    console: { log() {}, warn() {}, error() {}, info() {} }, Date: FakeDate, Math, JSON, Promise, Object, Array, String, Number, RegExp, Error, Map, Set,
    document, Storage, sessionStorage: session, localStorage: new Storage(), XMLHttpRequest: XHR,
    fetch: () => new Promise(() => {}), atob: (s) => Buffer.from(s, 'base64').toString('binary'),
    setTimeout: (fn, ms) => addTimer(fn, ms, false), clearTimeout: clearTimer, setInterval: (fn, ms) => addTimer(fn, ms, true), clearInterval: clearTimer,
    location, navigator: { userAgent: 'node' }, alert() {}, confirm: () => true, prompt: () => null,
    addEventListener() {}, removeEventListener() {}, matchMedia: () => ({ matches: false, addEventListener() {} }),
    LA_CONFIG: { opsBackend: 'http://api.test' },
    ResizeObserver: class {
      constructor(fn) { this.fn = fn; observers.push(this); }
      observe(target) { this.target = target; }
    },
  };
  ctx.window = ctx; ctx.self = ctx;
  vm.createContext(ctx);
  vm.runInContext(SRC, ctx);
  for (const fn of listeners.DOMContentLoaded || []) fn();
  return { ctx, document, reloads, banners, advance, cssVars, observers };
}

test('a new version shows the banner and never reloads by itself, hidden tab or not, form open or not', () => {
  const t = boot();
  t.ctx._bkV2 = { newBooking: { id: 'draft' }, editingId: null };
  t.advance(61_000);                          // the first check finds the new version
  assert.equal(t.ctx._laStale, true, 'the new version is seen');
  assert.equal(t.banners.length, 1, 'the banner is shown');
  t.document.hidden = true;                   // the person switches to the voucher e-mail
  t.advance(30 * 60_000);
  t.document.hidden = false;
  t.ctx._bkV2.newBooking = null;              // saved / closed, then left idle
  t.advance(3 * 60 * 60_000);
  assert.deepEqual(t.reloads, [], 'no automatic reload, ever');
});

test('"โหลดเลย" reloads at once', () => {
  const t = boot();
  t.advance(61_000);
  t.banners[0].button.onclick();
  assert.equal(t.reloads.length, 1);
});

test('the notice shares the booking toast stack without reserving sidebar space', () => {
  const t = boot();
  t.advance(61_000);
  const banner = t.banners[0];
  assert.ok(t.document.getElementById('la-savetoast-wrap').children.includes(banner));
  assert.match(banner.style.cssText, /position:relative/);
  assert.match(banner.style.cssText, /order:1/);
  assert.doesNotMatch(banner.style.cssText, /position:fixed|translateX/);
  assert.equal(t.cssVars['--la-codever-space'], undefined);
  assert.equal(t.observers.filter((o) => o.target === banner).length, 0);
});
