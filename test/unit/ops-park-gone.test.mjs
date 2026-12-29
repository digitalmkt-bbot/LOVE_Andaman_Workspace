// §pkGone · the "missing" label of a park ticket set says which ticket types are missing.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const src = fs.readFileSync('allotment_v2/js/08-app.js', 'utf8');
const a = src.indexOf('var PK_GONE_LB=');
const w = vm.createContext({ poE: (x) => String(x == null ? '' : x).replace(/</g, '&lt;') });
vm.runInContext(src.slice(a, src.indexOf('function pk3Side(', a)), w);
const TY = [{ k: 'adTH' }, { k: 'chTH' }, { k: 'adFR' }, { k: 'old', s: 'สูงอายุ' }];

test('counts per type, in ticket order', () => {
  assert.equal(w.pkGoneTxt([{ cat: 'adFR' }, { cat: 'adTH' }, { cat: 'adFR' }], TY), 'ผญท 1 · ผญตช 2');
});
test('a custom type uses its own short name; an unknown one is still counted', () => {
  assert.equal(w.pkGoneTxt([{ cat: 'old' }, {}], TY), 'สูงอายุ 1 · ไม่ทราบประเภท 1');
});
test('names are escaped', () => {
  assert.equal(w.pkGoneNames([{ full: '<b' }, {}]), '&lt;b, ยังไม่มีรายชื่อ');
});
