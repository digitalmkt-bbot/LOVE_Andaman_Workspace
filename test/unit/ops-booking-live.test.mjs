import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

// §bookingLive (2026-11-29) · the booking screen takes another desk's change by itself, never under an edit.
function fakeEl(tag) {
  const el = {
    tagName: tag, children: [], innerHTML: '', id: '', parentNode: null, clicks: [], txt: { innerHTML: '' },
    appendChild(c) { c.parentNode = el; el.children.push(c); return c; },
    removeChild(c) { el.children.splice(el.children.indexOf(c), 1); c.parentNode = null; return c; },
    querySelector(sel) { return sel === 'button' ? { addEventListener(_n, fn) { el.clicks.push(fn); } } : el.txt; },
    addEventListener() {},
  };
  return el;
}
function boot() {
  const body = fakeEl('body');
  const s = { now: 1000000, timers: [], view: 'booking', busy: false, focused: true, delivered: [], hooks: [], docEv: {}, winEv: {}, queue: [] };
  const document = {
    hidden: false, body, createElement: fakeEl, hasFocus: () => s.focused,
    addEventListener(n, fn) { (s.docEv[n] = s.docEv[n] || []).push(fn); },
    querySelector: (sel) => (sel === '.nav-item.active' ? { dataset: { view: s.view } } : null),
    getElementById: (id) => body.children.find((c) => c.id === id) || null,
  };
  let calls = 0;
  const laOps = {
    enabled: () => true, state: { loaded: true }, busy: () => s.busy, wrote() {},
    changed(c) { s.delivered.push(c.version); },
    refreshHooks: [(info) => s.hooks.push(info)],
    get: async () => (++calls === 1 ? { version: 1, changes: [] } : { version: 0, changes: s.queue.splice(0) }),
  };
  const window = { LA_LEGACY_UNAVAILABLE: true, LA_ME: { username: 'me' }, laOps, addEventListener(n, fn) { (s.winEv[n] = s.winEv[n] || []).push(fn); } };
  class FakeDate extends Date { static now() { return s.now; } }
  const ctx = { window, document, console, Promise, Number, Array, String, Object, JSON, Math, Date: FakeDate,
    setInterval: () => 0, clearTimeout(t) { s.timers = s.timers.filter((x) => x !== t); },
    setTimeout(fn, ms) { const t = { fn, at: s.now + (ms || 0) }; s.timers.push(t); return t; } };
  vm.runInNewContext(fs.readFileSync('allotment_v2/js/ops/70-ops-changes.js', 'utf8'), ctx);
  s.card = () => document.getElementById('la-refresh');
  s.document = document;
  // move the clock, running every timer that falls due (in order)
  s.tick = async (ms) => {
    const end = s.now + ms;
    for (;;) {
      const due = s.timers.filter((t) => t.at <= end).sort((a, b) => a.at - b.at)[0];
      if (!due) break;
      s.timers = s.timers.filter((t) => t !== due); s.now = Math.max(s.now, due.at); due.fn();
      await new Promise((r) => setImmediate(r));
    }
    s.now = end;
  };
  s.send = async (...changes) => { s.queue.push(...changes); await laOps.changes.pull(); await new Promise((r) => setImmediate(r)); };
  s.start = async () => { await laOps.changes.pull(); await new Promise((r) => setImmediate(r)); };
  return s;
}
const bk = (v, by = 'RSVN05') => ({ kind: 'booking', action: 'updated', entity_id: 'lg_BK-' + v, changed_by: by, version: v });

test('another desk\'s change on the booking screen is applied by itself, once, with no card', async () => {
  const s = boot(); await s.start();
  await s.send(bk(2), bk(3));
  assert.deepEqual(s.delivered, [], 'held first');
  assert.equal(s.card(), null, 'no card while nothing is being edited');
  await s.tick(4100);
  assert.deepEqual(s.delivered, [2, 3]);
  assert.equal(s.hooks.length, 1, 'one redraw for the batch');
  assert.equal(s.hooks[0].auto, true);
  assert.equal(s.hooks[0].kinds.booking, 1);
});

test('while an edit is open the card shows and the update waits until it is closed', async () => {
  const s = boot(); await s.start();
  s.busy = true;
  await s.send(bk(2));
  await s.tick(4100);
  assert.deepEqual(s.delivered, []);
  assert.ok(s.card(), 'card shown');
  assert.match(s.card().txt.innerHTML, /จะอัปเดตเอง/);
  await s.tick(20000);
  assert.deepEqual(s.delivered, [], 'still waiting');
  s.busy = false;
  await s.tick(1600);
  assert.deepEqual(s.delivered, [2]);
  assert.equal(s.card(), null, 'card gone after the update');
});

test('a busy run of changes redraws at most once every 10 s; a window behind others every 30 s', async () => {
  const s = boot(); await s.start();
  await s.send(bk(2)); await s.tick(4100);
  assert.equal(s.hooks.length, 1);
  await s.send(bk(3)); await s.tick(4100);
  assert.equal(s.hooks.length, 1, 'inside the 10 s gap');
  await s.send(bk(4)); await s.tick(6000);
  assert.equal(s.hooks.length, 2);
  assert.deepEqual(s.delivered, [2, 3, 4]);
  s.focused = false;
  await s.send(bk(5)); await s.tick(15000);
  assert.equal(s.hooks.length, 2, 'not in front: waits');
  await s.tick(16000);
  assert.equal(s.hooks.length, 3);
});

test('it waits while the mouse is held down, and right after a click or key', async () => {
  const s = boot(); await s.start();
  s.docEv.pointerdown.forEach((f) => f());
  await s.send(bk(2)); await s.tick(8000);
  assert.deepEqual(s.delivered, [], 'mouse held');
  assert.equal(s.card(), null, 'no card for a held mouse');
  s.docEv.pointerup.forEach((f) => f());
  await s.tick(2000);
  assert.deepEqual(s.delivered, [], 'just let go');
  await s.tick(1200);
  assert.deepEqual(s.delivered, [2]);
});

test('my own change plans no update; a hidden tab waits until it is shown; the card click still loads at once', async () => {
  const s = boot(); await s.start();
  await s.send(bk(2, 'me')); await s.tick(60000);
  assert.equal(s.hooks.length, 0);
  s.document.hidden = true;
  s.queue.push(bk(3)); s.document.hidden = false; await s.send(); s.document.hidden = true;
  await s.tick(60000);
  assert.equal(s.hooks.length, 0, 'hidden');
  s.document.hidden = false; s.docEv.visibilitychange.forEach((f) => f());
  await s.tick(400);
  assert.equal(s.hooks.length, 1);
  s.busy = true;
  await s.send(bk(4)); await s.tick(12000);
  assert.ok(s.card());
  s.card().clicks[0]();
  await new Promise((r) => setImmediate(r));
  assert.equal(s.hooks.length, 2);
  assert.equal(s.hooks[1].auto, false);
});
