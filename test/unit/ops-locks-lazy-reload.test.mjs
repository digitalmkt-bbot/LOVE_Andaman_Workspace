import assert from 'node:assert/strict';
import { test } from 'node:test';
import fs from 'node:fs';
import vm from 'node:vm';

// §locksLazy (2026-11-29): another desk's change that is not a lock write re-reads the seat locks (6.9 MB on production) at most
// once every LAZY_MS in a window, not 400 ms after every change. ops/30-ops-locks.js.
const src = (f) => fs.readFileSync(f, 'utf8').split('\r\n').join('\n');
const between = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i + a.length); assert.ok(i >= 0 && j > i, `${a} .. ${b}`); return s.slice(i, j); };
const file = src('allotment_v2/js/ops/30-ops-locks.js');
const block = between(file, '  var soon = null;', '  /* ── helpers for a write');

function world(view = 'piercheckin') {
  let now = 1_000_000, seq = 0;
  const timers = new Map(), reads = [], listeners = {}, hooks = { change: null, write: null };
  const doc = { hidden: false, addEventListener: (n, fn) => { listeners[n] = fn; } };
  const ctx = vm.createContext({
    Date: { now: () => now }, Math: { floor: Math.floor, random: () => 0.5 }, document: doc, console,
    setTimeout: (fn, ms) => { const id = ++seq; timers.set(id, { fn, at: now + (ms || 0) }); return id; },
    clearTimeout: (id) => { timers.delete(id); },
    ready: true, reload: (quiet) => { reads.push(now); ctx.lastLoadAt = now; ctx.soon = null; }, render: () => {},
    window: { LA_ME: { username: 'me' } },
    O: { enabled: () => true, activeView: () => view, onWrite: (fn) => { hooks.write = fn; }, onChange: (fn) => { hooks.change = fn; }, refreshHooks: [] },
  });
  vm.runInContext('var lastLoadAt = 0;\n' + block, ctx);
  const advance = (ms) => {
    const end = now + ms;
    for (;;) {
      const due = [...timers.entries()].filter(([, t]) => t.at <= end).sort((a, b) => a[1].at - b[1].at)[0];
      if (!due) break;
      timers.delete(due[0]); now = due[1].at; due[1].fn();
    }
    now = end;
  };
  const change = (kind, by = 'other') => hooks.change({ kind, changed_by: by, entity_id: 'x' });
  return { ctx, reads, advance, change, hooks, listeners, doc, setView: (v) => { view = v; }, start: 1_000_000 };
}

test('many booking changes from other desks read the locks once per 30 s, not once per change', () => {
  const w = world();
  for (let i = 0; i < 60; i++) { w.change('booking'); w.advance(1000); }
  assert.equal(w.reads.length, 2, 'one read at once (nothing read before), one about 30 s later');
  assert.equal(w.reads[0] - w.start, 400);
  assert.ok(w.reads[1] - w.reads[0] >= 30000, 'the next read waits the full window');
  assert.ok(w.reads[1] - w.reads[0] <= 30000 + 5000 + 1000, 'and no longer than the window plus its spread');
});

test('a lock write from another desk reads at once; my own change reads nothing', () => {
  const w = world();
  w.change('booking'); w.advance(500);
  assert.equal(w.reads.length, 1);
  w.change('seat_lock'); w.advance(500);
  assert.equal(w.reads.length, 2, 'a lock write does not wait for the window');
  w.change('booking', 'me'); w.change('van_job'); w.advance(60000);
  assert.equal(w.reads.length, 2, 'my own change and a kind that moves no lock number ask for nothing');
});

test('this tab\'s own booking save still reads at once and drops the waiting read', () => {
  const w = world();
  w.change('booking'); w.advance(500);
  w.change('booking'); w.advance(1000);
  w.hooks.write('booking'); w.advance(500);
  assert.equal(w.reads.length, 2);
  w.advance(60000);
  assert.equal(w.reads.length, 2, 'the waiting read was dropped, nothing reads twice');
});

test('a hidden window waits until it is shown; opening the booking screen reads what waits', () => {
  const w = world();
  w.change('booking'); w.advance(500);
  w.doc.hidden = true;
  w.change('booking'); w.advance(120000);
  assert.equal(w.reads.length, 1, 'hidden: no read');
  w.doc.hidden = false; w.listeners.visibilitychange(); w.advance(1000);
  assert.equal(w.reads.length, 2, 'shown again: reads (the window had passed)');
  w.change('booking'); w.advance(1000);
  assert.equal(w.reads.length, 2, 'inside the window: waits');
  w.listeners.click({ target: { closest: (sel) => (sel.includes('data-view="booking"') ? {} : null) } }); w.advance(500);
  assert.equal(w.reads.length, 3, 'the booking screen opens on fresh locks');
  w.advance(60000);
  assert.equal(w.reads.length, 3);
});

test('the booking screen still holds another desk\'s change for its "โหลดเลย" click', () => {
  const w = world('booking');
  w.change('booking'); w.change('seat_lock'); w.advance(60000);
  assert.equal(w.reads.length, 0);
});
