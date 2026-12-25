// §inkRgb · boat colours set by staff arrive as "rgb(r,g,b)" (_boatColorFromHex) · the ink must be picked from them the same way as from a hex colour
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const read = p => fs.readFileSync(new URL('../../allotment_v2/js/' + p, import.meta.url), 'utf8');
const core = read('04-data-core.js');
const fn = name => { const at = core.indexOf('function ' + name + '('); assert.ok(at >= 0, name); return core.slice(at, core.indexOf('\n}', at) + 2); };
const line = name => core.split('\n').find(l => l.startsWith('function ' + name + '('));
const ctx = vm.createContext({});
vm.runInContext([fn('_calLum'), line('_calRatio'), read('booking/bookingV2ContrastInk.js')].join('\n'), ctx);
const ink = ctx.bookingV2ContrastInk;

test('dark boat colours given as rgb() get white letters', () => {
  assert.equal(ink('rgb(28,28,28)'), '#fff');
  assert.equal(ink('rgb(168,32,140)'), '#fff');
});

test('rgb() and hex of one colour give the same ink', () => {
  for (const [hex, rgb] of [['#1c1c1c', 'rgb(28,28,28)'], ['#F6D5EC', 'rgb(246, 213, 236)'], ['#4a86d8', 'rgba(74, 134, 216, 1)'], ['#ffeb3b', 'rgb(255 235 59)']])
    assert.equal(ink(rgb), ink(hex), hex);
});

test('no colour stays white', () => { assert.equal(ink(''), '#fff'); assert.equal(ink(null), '#fff'); });
