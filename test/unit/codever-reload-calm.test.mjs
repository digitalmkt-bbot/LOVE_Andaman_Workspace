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
  const handlers = {};
  const base = { style: { setProperty(k,v) { this[k]=v; } }, dataset: {}, children: [], innerHTML: '', textContent: '', className: '',
    classList: { add() {}, remove() {}, toggle() {}, contains: () => false },
    appendChild: (c) => c, insertBefore: (c) => c, removeChild: () => {}, remove() {}, setAttribute() {}, getAttribute: () => null,
    addEventListener(t,fn) { (handlers[t] ||= []).push(fn); }, removeEventListener() {},
    emit(t,e={}) { for(const fn of handlers[t] || []) fn({target:this, button:0, pointerId:1, preventDefault() {}, ...e}); },
    closest: () => null, querySelector: () => null, querySelectorAll: () => [],
    getClientRects: () => [1], getBoundingClientRect: () => ({ top: 0, left: 0, width: 0, height: 0 }), focus() {}, click() {}, ...extra };
  return new Proxy(base, { get: (t, k) => (k in t ? t[k] : typeof k === 'symbol' ? undefined : (t[k] = () => el())) });
}

const STAFF = { id: 14, username: 'RSVN.Asst', name: 'PLA', role: 'staff', can_edit: true, can_edit_any: true,
  edit_areas: ['sales', 'operations'], actions: [], view_perms: ['booking', '*explicit'] };

// Boots the file with a fake clock: timers run only when advance() passes their time.
function boot(savedDock) {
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
    getBoundingClientRect: () => ({ width:250, height:120,
      left:ctx.innerWidth-250-parseFloat(d.style['--la-notice-right'] || 14),
      top:ctx.innerHeight-120-parseFloat(d.style['--la-notice-bottom'] || 14) }),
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
    innerWidth:1000, innerHeight:800,
    addEventListener() {}, removeEventListener() {}, matchMedia: () => ({ matches: false, addEventListener() {} }),
    LA_CONFIG: { opsBackend: 'http://api.test' },
    ResizeObserver: class {
      constructor(fn) { this.fn = fn; observers.push(this); }
      observe(target) { this.target = target; }
    },
  };
  if(savedDock) ctx.localStorage.setItem('la_codever_dock', JSON.stringify(savedDock));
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

test('drag snaps to either edge, clamps vertically, and remembers the dock', () => {
  const t=boot(); t.advance(61_000);
  const d=t.banners[0], stack=t.document.getElementById('la-savetoast-wrap');
  assert.equal(stack.style['--la-notice-right'], '14px');
  d.emit('pointerdown',{clientX:800,clientY:700});
  d.emit('pointermove',{clientX:-300,clientY:-400});
  d.emit('pointerup');
  assert.equal(stack.getBoundingClientRect().left,14);
  assert.equal(stack.getBoundingClientRect().top,14);
  assert.equal(stack.style.alignItems,'flex-start');
  assert.deepEqual(JSON.parse(t.ctx.localStorage.getItem('la_codever_dock')), {side:'left',y:0});
  assert.deepEqual(t.reloads,[]);
  d.emit('pointerdown',{clientX:20,clientY:20});
  d.emit('pointermove',{clientX:2000,clientY:2000});
  d.emit('pointerup');
  assert.equal(stack.style['--la-notice-right'],'14px');
  assert.equal(stack.style['--la-notice-bottom'],'14px');
  assert.equal(stack.style.alignItems,'flex-end');
});

test('keyboard docking and saved position survive viewport changes and toast resizing', () => {
  const t=boot({side:'left',y:0.5}); t.advance(61_000);
  const d=t.banners[0], stack=t.document.getElementById('la-savetoast-wrap');
  assert.equal(stack.getBoundingClientRect().left,14);
  d.emit('keydown',{key:'Home'});
  assert.equal(stack.getBoundingClientRect().top,14);
  d.emit('keydown',{key:'ArrowRight'});
  assert.equal(stack.style['--la-notice-right'],'14px');
  t.ctx.innerWidth=390; t.ctx.innerHeight=500;
  t.observers.find((o)=>o.target===stack).fn();
  assert.equal(stack.getBoundingClientRect().left,126);
  assert.equal(stack.getBoundingClientRect().top,14);
  d.emit('keydown',{key:'End'});
  assert.equal(stack.style['--la-notice-bottom'],'14px');
});

test('reload button is not a drag handle, and other pointers cannot move the notice', () => {
  const t=boot(); t.advance(61_000);
  const d=t.banners[0], stack=t.document.getElementById('la-savetoast-wrap');
  d.emit('pointerdown',{target:{closest:()=>d.button},clientX:800,clientY:700});
  d.emit('pointermove',{clientX:10,clientY:10});
  d.emit('pointerup');
  assert.equal(stack.style['--la-notice-right'],'14px');
  d.emit('pointerdown',{clientX:800,clientY:700});
  d.emit('pointermove',{pointerId:2,clientX:10,clientY:10});
  d.emit('pointercancel');
  assert.equal(stack.style['--la-notice-right'],'14px');
  d.button.onclick();
  assert.equal(t.reloads.length,1);
});
