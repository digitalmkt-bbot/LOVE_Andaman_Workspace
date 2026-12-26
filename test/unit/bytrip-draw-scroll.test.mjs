/* §btDrawScroll · the wheel turned while a By-trip draw runs is not thrown away */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

function page(pinned){
  let now = 1000, wheel = null; const frames = [];
  const mk = (sh, ch) => ({ scrollTop: 0, scrollLeft: 0, scrollHeight: sh, clientHeight: ch, isConnected: true, parentElement: null, className: '' });
  const P = { now: () => now, wrap: null, side: mk(3000, 500) };
  const host = { querySelector: s => s === '.t2-wrap' ? P.wrap : null, querySelectorAll: () => [], contains: e => { for(; e; e = e.parentElement) if(e === P.wrap) return true; return false; } };
  const newTable = top => { P.wrap = mk(pinned ? 9000 : 400, 400); P.wrap.scrollTop = top; P.row = mk(30, 30); P.row.parentElement = P.wrap; };
  const win = { scrollY: 0, scrollX: 0, innerHeight: 800, scrollTo(x, y){ win.scrollY = y; } };
  const ctx = vm.createContext({ window: win, performance: { now: () => now }, Date: { now: () => now }, Map,
    requestAnimationFrame: f => { frames.push(f); }, getComputedStyle: () => ({ overflowY: 'auto' }),
    document: { body: {}, documentElement: {}, getElementById: id => id === 'bkv2-host' ? host : null, querySelector: () => null,
      addEventListener(n, f){ if(n === 'wheel') wheel = f; } } });
  vm.runInContext(readFileSync('allotment_v2/js/booking/bookingV2KeepScroll.js', 'utf8'), ctx);
  Object.assign(P, { ctx, win, newTable, pass(ms){ now += ms; }, frame(){ now += 16; frames.splice(0).forEach(f => f()); },
    wheel(dy, at, target, o){ wheel(Object.assign({ timeStamp: at === undefined ? now : at, deltaY: dy, deltaMode: 0, target: target || P.row }, o)); },
    draw(ms){ const top = P.wrap.scrollTop; ctx.bookingV2KeepScroll(() => { now += ms; newTable(0); }); return top; } });
  newTable(600); return P;
}
test('a wheel turn made while the table was being drawn is added to the new table', () => {
  const p = page(true); const t0 = p.now(); p.draw(700);
  assert.equal(p.wrap.scrollTop, 600);
  p.wheel(11, t0 + 120); p.wheel(589, t0 + 500);          // handed over after the draw, with the time they were made
  assert.equal(p.wrap.scrollTop, 1200);
});
test('a turn that goes on after the draw keeps moving the table; the browser taking over ends it', () => {
  const p = page(true); const t0 = p.now(); p.draw(700); p.wheel(100, t0 + 600); p.frame(); p.frame();
  p.pass(20); p.wheel(25); p.frame(); assert.equal(p.wrap.scrollTop, 700); p.frame(); assert.equal(p.wrap.scrollTop, 725);
  p.pass(20); p.wheel(25); p.wrap.scrollTop += 25; p.frame(); p.frame(); assert.equal(p.wrap.scrollTop, 750);   // the browser moved it: not added twice
  p.pass(20); p.wheel(25); p.frame(); p.frame(); assert.equal(p.wrap.scrollTop, 750);
});
test('a new turn after a pause is left to the browser', () => {
  const p = page(true); const t0 = p.now(); p.draw(700); p.wheel(100, t0 + 600); p.frame(); p.frame();
  p.pass(900); p.wheel(25); p.frame(); p.frame(); assert.equal(p.wrap.scrollTop, 700);
});
test('the menu beside the page, a list that takes the wheel itself, and a draw with no wheel are untouched', () => {
  const p = page(true); const t0 = p.now(); p.draw(700);
  p.wheel(300, t0 + 300, p.side); assert.equal(p.side.scrollTop, 0); assert.equal(p.wrap.scrollTop, 600);
  p.frame(); p.frame(); p.pass(20); p.wheel(40, undefined, undefined, { defaultPrevented: true }); p.frame(); p.frame();
  assert.equal(p.wrap.scrollTop, 600);
});
test('whole-page scroll: added only when the page did not move by itself', () => {
  let p = page(false); p.win.scrollY = 500; let t0 = p.now(); p.draw(700); p.wheel(600, t0 + 300);
  assert.equal(p.win.scrollY, 500); p.frame(); p.frame(); assert.equal(p.win.scrollY, 1100);
  p = page(false); p.win.scrollY = 500; t0 = p.now(); p.draw(700); p.wheel(600, t0 + 300); p.win.scrollY = 1100;   // a turn begun before the draw still moves the page
  p.frame(); p.frame(); assert.equal(p.win.scrollY, 1100);
});
