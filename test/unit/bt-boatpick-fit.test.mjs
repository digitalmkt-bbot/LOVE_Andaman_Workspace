// §chBoatOff fit · the charter "take boat off" confirm grows the picker; it must be pushed back inside the window
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const src = fs.readFileSync(new URL('../../allotment_v2/js/booking/bookingV2BoatPicker.js', import.meta.url), 'utf8');
function run(top, height, innerHeight) {
  const panel = { style: { top: top + 'px' }, getBoundingClientRect() { const t = parseFloat(this.style.top); return { top: t, bottom: t + height }; } };
  const ctx = { window: { innerHeight }, document: { getElementById: (id) => (id === 'bkv2-boatpick-panel' ? panel : null) } };
  vm.createContext(ctx); vm.runInContext(src, ctx);
  ctx.bookingV2BoatPickFit();
  return parseFloat(panel.style.top);
}
test('panel overflowing the bottom is moved up so its bottom is inside the window', () => {
  assert.equal(run(330, 270, 500), 500 - 8 - 270);
});
test('panel already inside the window stays where it is', () => {
  assert.equal(run(100, 200, 500), 100);
});
test('panel taller than the window is pinned 8px from the top', () => {
  assert.equal(run(300, 700, 500), 8);
});
