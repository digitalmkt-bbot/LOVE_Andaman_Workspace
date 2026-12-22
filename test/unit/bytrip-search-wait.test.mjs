import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

function page(){
  const timers = new Map(); let n = 0;
  const box = () => ({ id: 'bt-q', value: '', selectionStart: 0, selectionEnd: 0, focus(){ doc.activeElement = this; }, setSelectionRange(a, b){ this.selectionStart = a; this.selectionEnd = b; } });
  const doc = { el: null, activeElement: null, addEventListener(){}, getElementById: id => id === 'bt-q' ? doc.el : null };
  doc.el = box(); doc.activeElement = doc.el;
  const ctx = vm.createContext({ document: doc, window: { addEventListener(){} }, Date, console, draws: [], _bkV2T2Q: '', _bkV2: { tab: 'bytrip' },
    setTimeout: (f, ms) => { timers.set(++n, { f, ms }); return n; }, clearTimeout: id => timers.delete(id),
    bookingV2KeepScroll: f => f(),
    bookingV2Render(){ ctx.draws.push(ctx._bkV2T2Q); doc.el = box(); doc.el.value = ctx._bkV2T2Q; doc.activeElement = null; } });
  for (const f of ['bookingV2RenderKeep', 'bookingV2Tab2SetQ']) vm.runInContext(readFileSync(`allotment_v2/js/booking/${f}.js`, 'utf8'), ctx);
  const type = (v, pos = v.length) => { doc.el.value = v; doc.el.setSelectionRange(pos, pos); ctx.bookingV2Tab2SetQ(v, 1); };
  return { ctx, doc, type, timers, run(){ const t = [...timers.values()]; timers.clear(); t.forEach(x => x.f()); } };
}

test('typing draws the page once, after the last letter', () => {
  const p = page(); ['V', 'VC', 'VC1'].forEach(v => p.type(v));
  assert.equal(p.ctx.draws.length, 0); assert.equal(p.timers.size, 1);
  p.run(); assert.deepEqual([...p.ctx.draws], ['VC1']);
});
test('a redraw for data while typing uses the text so far, keeps the cursor, and replaces the waiting draw', () => {
  const p = page(); p.type('Patong', 3); p.ctx.bookingV2RenderKeep();
  assert.deepEqual([...p.ctx.draws], ['Patong']); assert.equal(p.timers.size, 0);
  assert.equal(p.doc.activeElement, p.doc.el); assert.equal(p.doc.el.selectionStart, 3);
});
test('the x button and jumps draw at once; a booking opened meanwhile is not redrawn', () => {
  const p = page(); p.ctx.bookingV2Tab2SetQ('LOV-1'); assert.deepEqual([...p.ctx.draws], ['LOV-1']);
  p.type('LOV-12'); p.ctx._bkV2.detailId = 'b1'; p.run(); assert.equal(p.ctx.draws.length, 1);
});
