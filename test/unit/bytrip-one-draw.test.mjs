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

test('a read that never ends delays the draw by at most ~2.5 s (§boatOneDraw)', async () => {
  const { win, ctx } = page();
  win.reads = 1;
  ctx.bookingV2RedrawForData();
  await wait(2000);
  assert.equal(win.draws, 0, 'still waiting for the other reads');
  await wait(700);
  assert.equal(win.draws, 1, 'drawn by the settle limit');
});

// §boatOneDraw (2026-12-02 trace, one boat pick on By trip): answers trickled in 0.4-4 s apart after the save and drew the page
// 9 times. Two data redraws are now at least 1.5 s apart, so a trickle draws a few times, not once per answer.
test('data redraws are at least ~1.5 s apart', async () => {
  const { win, ctx } = page();
  ctx.bookingV2RedrawForData();
  await wait(80);
  assert.equal(win.draws, 1);
  ctx.bookingV2RedrawForData();
  await wait(300);
  ctx.bookingV2RedrawForData();
  await wait(300);
  assert.equal(win.draws, 1, 'held while the last redraw is recent');
  await wait(1100);
  assert.equal(win.draws, 2, 'the held answers draw once together');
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

// §boatPick1 (2026-12-03, 4 Dec By trip 230 rows): after this window's own boat pick, reads came in waves with short quiet gaps
// (0-1.4 s, to 2.6 s, 3.0-3.8 s) and each gap drew the whole page (3 follow-up draws of ~0.6 s). Within 5 s of an own save the
// follow-up draw waits for 700 ms of quiet: one follow-up draw.
test('after an own save, read waves with short gaps draw once (§boatPick1)', async () => {
  const { win, ctx } = page();
  ctx._bkV2LoadRedraw.ownAt = Date.now();
  win.reads = 2;
  ctx.bookingV2RedrawForData();
  await wait(600); win.reads = 0;            // first wave done
  ctx.bookingV2RedrawForData();
  await wait(400);
  assert.equal(win.draws, 0, 'a 400 ms gap is not quiet enough');
  win.reads = 3;                             // second wave
  await wait(500); win.reads = 0;
  ctx.bookingV2RedrawForData();
  await wait(400);
  assert.equal(win.draws, 0);
  await wait(500);
  assert.equal(win.draws, 1, 'drawn once after 700 ms of quiet');
});

test('another desk\'s save (no own save) still draws at once when nothing is out (§boatPick1)', async () => {
  const { win, ctx } = page();
  ctx._bkV2LoadRedraw.ownAt = 0;
  ctx.bookingV2RedrawForData();
  await wait(80);
  assert.equal(win.draws, 1);
});
