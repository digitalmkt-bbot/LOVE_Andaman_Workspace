// §btOneDraw (2026-11-28 trace, By trip day change): a day's answers land 0.3-0.6 s apart and each drew the whole table again
// (4-5 freezes of ~0.5 s per click). bookingV2RedrawAfterLoad now also waits, at most 900 ms after the first answer, while other
// reads are still on their way, so answers that land apart still draw once.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const SOURCE = fs.readFileSync('allotment_v2/js/booking/bookingV2RenderKeep.js', 'utf8');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

function page() {
  const listeners = {};
  const document = {
    addEventListener: (ev, fn) => { listeners[ev] = fn; },
    getElementById: (id) => (id === 'bkv2-host' ? {} : null),
  };
  const win = { draws: 0, reads: 0, view: 'booking' };
  win.laOps = { readsOut: () => win.reads, activeView: () => win.view };
  const ctx = { window: win, document, console, Date, setTimeout, clearTimeout };
  ctx.bookingV2Render = () => { win.draws++; };
  ctx.bookingV2KeepScroll = (fn) => fn();
  vm.runInNewContext(SOURCE, ctx);
  return { win, ctx };
}

test('answers landing 300 ms apart while reads are out draw once', async () => {
  const { win, ctx } = page();
  win.reads = 3;
  ctx.bookingV2RedrawForData();            // manifests + van board
  await wait(300); win.reads = 1;
  ctx.bookingV2RedrawForData();            // boat panel, availability
  await wait(200); win.reads = 0;
  ctx.bookingV2RedrawForData();            // amounts
  await wait(200);
  assert.equal(win.draws, 1);
});

test('a read that never ends delays the draw by at most ~900 ms', async () => {
  const { win, ctx } = page();
  win.reads = 1;
  ctx.bookingV2RedrawForData();
  await wait(500);
  assert.equal(win.draws, 0, 'still waiting for the other reads');
  await wait(600);
  assert.equal(win.draws, 1, 'drawn by the settle limit');
});

test('nothing out: drawn at once (about 30 ms); not drawn when another screen is showing', async () => {
  const { win, ctx } = page();
  ctx.bookingV2RedrawForData();
  await wait(80);
  assert.equal(win.draws, 1);
  win.view = 'operation';
  ctx.bookingV2RedrawForData();
  await wait(80);
  assert.equal(win.draws, 1);
});
