// §tsKeep · a decision button on Travel Summary (e.g. "หักทั้งก้อน") must not blank the whole sheet to
// "Loading Travel Summary…" and throw the person back to the top: the old sheet stays while the day is
// read again, then the new one is drawn at the same scroll position.
//   node --test test/unit/ops-travelsum-keep.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { load, SUMMARY } from './travelsum-harness.mjs';

test('a redraw after a write keeps the sheet on screen and the scroll position', async () => {
  const se = { scrollTop: 0 };
  let html = '';
  const seen = [];
  const host = {
    style: {},
    get innerHTML() { return html; },
    set innerHTML(v) { html = v; seen.push(v); se.scrollTop = 0; },   // a new page body starts at the top, as in the browser
    get firstChild() { return html ? {} : null; },
  };
  const h = load({}, {});
  h.ctx.document = { getElementById: (id) => (id === 'travelsum-host' ? host : null), scrollingElement: se };
  await h.ctx.window.renderTravelSum();
  assert.equal(seen[0], 'loading', 'the first open still shows the spinner');
  se.scrollTop = 1800;
  seen.length = 0;
  h.ctx.laOps.travelView.clear(); h.ctx.laOps.moneyReports.clear();   // what a write does (O.onWrite)
  const p = h.ctx.window.renderTravelSum();
  assert.equal(host.style.opacity, '0.6', 'the old sheet stays, dimmed, while the day is read again');
  await p;
  assert.ok(!seen.includes('loading'), 'never blanked to the spinner');
  assert.equal(se.scrollTop, 1800, 'back at the row the person clicked');
  assert.equal(host.style.opacity, '', 'undimmed after the new sheet is drawn');
});

test('another day still opens on the spinner', async () => {
  const se = { scrollTop: 0 };
  const seen = [];
  let html = '';
  const host = { style: {}, get innerHTML() { return html; }, set innerHTML(v) { html = v; seen.push(v); }, get firstChild() { return html ? {} : null; } };
  const h = load({}, {});
  h.ctx.document = { getElementById: (id) => (id === 'travelsum-host' ? host : null), scrollingElement: se };
  await h.ctx.window.renderTravelSum();
  h.ctx._tsDate = '2026-10-15';
  seen.length = 0;
  h.ctx.window.renderTravelSum().catch(() => {});
  assert.equal(seen[0], 'loading');
});
