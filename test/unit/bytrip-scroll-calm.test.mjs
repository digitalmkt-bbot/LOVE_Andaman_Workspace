/* §btScrollCalm · a By-trip draw does not cut a scroll under way, and holds the rows on screen */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const read = f => readFileSync(`allotment_v2/js/booking/${f}.js`, 'utf8');
function keep(){
  let now = 1e6; const timers = [], on = {};
  const ctx = vm.createContext({ console, draws: 0, window: { addEventListener(){} }, Date: { now: () => now },
    document: { activeElement: null, addEventListener(n, f){ (on[n] = on[n] || []).push(f); }, getElementById: () => ({}) },
    setTimeout: (f, ms) => { timers.push({ f, at: now + ms }); return timers.length; }, clearTimeout(){},
    bookingV2KeepScroll: f => f(), bookingV2Render(){ ctx.draws++; } });
  vm.runInContext(read('bookingV2RenderKeep'), ctx);
  return { ctx, fire: n => (on[n] || []).forEach(f => f({ key: '' })), pass(ms){ const end = now + ms;
    for(;;){ const i = timers.findIndex(t => t.at <= end); if(i < 0) break; const t = timers.splice(i, 1)[0]; now = Math.max(now, t.at); t.f(); } now = end; } };
}
test('a draw for data waits while the person scrolls, then draws once', () => {
  const p = keep(); p.fire('wheel'); p.ctx.bookingV2RenderKeep(); p.ctx.bookingV2RenderKeep();
  for(let i = 0; i < 50; i++){ p.pass(100); p.fire('wheel'); }      // 5 s of scrolling: longer than the old 3 s limit
  assert.equal(p.ctx.draws, 0);
  p.pass(1000); assert.equal(p.ctx.draws, 1);
});
test('what the person clicked is drawn at once, and so is a draw with no scrolling', () => {
  const p = keep(); p.ctx.bookingV2RenderKeep(); assert.equal(p.ctx.draws, 1);
  p.fire('wheel'); p.fire('click'); p.ctx.bookingV2RenderKeep(); assert.equal(p.ctx.draws, 2);
});

function shift(before, after){
  let rows = [];
  const ctx = vm.createContext({ window: { scrollY: 500, innerHeight: 1000 }, document: { getElementById: () => ({ querySelectorAll: () => rows }) } });
  vm.runInContext(read('bookingV2KeepScroll'), ctx);
  const set = o => { rows = Object.entries(o).map(([id, top]) => ({ getAttribute: () => id, getBoundingClientRect: () => ({ top, height: 30 }) })); };
  set(before); const s = ctx.bookingV2RowsSnap(null); set(after); return ctx.bookingV2RowsShift(s);
}
test('rows added above shift the scroll by their height; one moved row does not take the page with it', () => {
  assert.equal(shift({ a: 100, b: 130, c: 160 }, { n: 90, a: 220, b: 250, c: 280 }), 120);
  assert.equal(shift({ a: 100, b: 130, c: 160, d: 190 }, { b: 100, c: 130, d: 160, a: 900 }), -30);
});
test('another sort keeps the number', () => {
  assert.equal(shift({ a: 100, b: 130, c: 160, d: 200 }, { d: 100, a: 145, c: 700, b: 900 }), 0);
});
