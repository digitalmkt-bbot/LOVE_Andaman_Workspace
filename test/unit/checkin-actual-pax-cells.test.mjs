import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source = fs.readFileSync('allotment_v2/js/08-app.js', 'utf8');
function functionSource(name) {
  const start = source.indexOf('function ' + name + '(');
  assert.ok(start >= 0, name + ' exists');
  const end = source.indexOf('\n}', start);
  assert.ok(end > start, name + ' has a closing brace');
  return source.slice(start, end + 2);
}
const ctx = vm.createContext({});
vm.runInContext(functionSource('ckActualPaxCells'), ctx);
const cells = (pb, actual, remaining) => ctx.ckActualPaxCells(pb, actual, remaining);

test('single-category split shows the saved count, not its allocated five', () => {
  const html = cells({ ad: 5 }, 4);
  assert.match(html, /<b class="ck-mono">4<\/b>/);
  assert.match(html, /line-through">5<\/div>/);
  assert.equal((html.match(/<td /g) || []).length, 4);
  assert.doesNotMatch(html, /colspan/);
});

test('zero is a saved count, not a fallback to the booking', () => {
  assert.match(cells({ ad: 5 }, 0), /<b class="ck-mono">0<\/b>/);
});

test('a row without a saved count keeps the existing expected/event display', () => {
  assert.equal(cells({ ad: 5 }, null), null);
  assert.equal(cells({ ad: 5 }, undefined), null);
});

test('mixed categories never guess which category a head-count edit removed', () => {
  const html = cells({ ad: 4, chd: 1 }, 4);
  assert.match(html, /colspan="4"/);
  assert.match(html, /<b class="ck-mono">4<\/b>/);
  assert.match(html, /ไม่ระบุประเภท/);
});

test('unchanged mixed rows retain their category columns', () => {
  const html = cells({ ad: 4, chd: 1 }, 5);
  assert.doesNotMatch(html, /colspan/);
  assert.equal((html.match(/<td /g) || []).length, 4);
});

test('typed no-show counts keep their known adult/child breakdown', () => {
  const html = cells({ ad: 4, chd: 2 }, 5, { ad: 4, chd: 1 });
  assert.doesNotMatch(html, /colspan/);
  assert.match(html, /line-through">2<\/div>/);
});

test('a stale event breakdown cannot override the saved count after +/- or undo', () => {
  const html = cells({ ad: 4, chd: 2 }, 4, { ad: 4, chd: 1 });
  assert.match(html, /colspan="4"/);
  assert.match(html, /<b class="ck-mono">4<\/b>/);
});

test('both van and pier renderers use the saved row count', () => {
  for (const name of ['ckRowHtml', 'pckRowHtml']) {
    assert.match(functionSource(name), /ckActualPaxCells\(pb,ck\.actualPax,remaining\)/);
  }
});
