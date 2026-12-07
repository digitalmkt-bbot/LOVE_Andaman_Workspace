import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const src = readFileSync('allotment_v2/js/booking/bookingV2RenderTab2.js', 'utf8');
// Exercise the actual grouping/presentation fragments without the large DOM renderer.
const grouping = src.slice(src.indexOf('    grp.forEach(r=>{', src.indexOf('    const zg = {};')),
  src.indexOf('    const zones =', src.indexOf('    const zg = {};')));
const ownRow = src.match(/const _bkOwnRow=r=>\{[^\n]+/)[0];
const allocations = src.slice(src.indexOf('      let alist=[];'), src.indexOf('      /* §splitOwn · แถวมาเองออก'));

function group(rows) {
  const ctx = { grp: rows, zg: {}, date: '2026-12-08', bkOpsRead: b => b.ops || {} };
  vm.createContext(ctx);
  vm.runInContext(grouping, ctx);
  return JSON.parse(JSON.stringify(ctx.zg));
}
function own(row) {
  const ctx = { row };
  vm.createContext(ctx);
  return vm.runInContext(`${ownRow}\n_bkOwnRow(row)`, ctx);
}

test('LOV-4952115: self-arrival with a retained KL pricing zone goes to Own transportation, not waiting for pickup', () => {
  const row = { zone: 'KL', bk: { pickupSelf: true, pickupZone: 'NoTransfer', ops: { vanGroup: 0 } } };
  const before = JSON.stringify(row);
  const waiting = { zone: 'KL', bk: { pickupSelf: false } };
  const groups = group([waiting, row]);
  assert.deepEqual(groups.KL, [waiting]);
  assert.deepEqual(groups.NoTransfer, [row]);
  assert.equal(own(row), true);
  assert.equal(own(waiting), false);
  assert.equal(JSON.stringify(row), before, 'presentation must not rewrite pricing or booking data');
});

test('deliberate return-only groups stay in their existing zone', () => {
  for (const ops of [{ vanGroup: 5 }, { vanSplits: [{ vanGroup: 5 }, { vanGroup: 0 }] }]) {
    const row = { zone: 'KL', bk: { pickupSelf: true, ops } };
    assert.deepEqual(group([row]).KL, [row]);
    assert.equal(own(row), true, 'still no outbound pickup warning');
  }
});

test('ordinary NoTransfer rows and charter grouping retain their existing presentation', () => {
  const row = { zone: 'NoTransfer', bk: {} };
  assert.deepEqual(group([row]).NoTransfer, [row]);
  assert.equal(own(row), true);
  const charter = { charter: true, zone: 'KL', bk: { pickupSelf: true } };
  assert.deepEqual(group([charter]).__CHARTER__, [charter]);
  assert.equal(own(charter), true);
});

test('self-arrival flags every allocation, including van and boat splits, as not awaiting outbound pickup', () => {
  const ctx = { list: [{ bk: { pickupSelf: true } }], _allocsOf: () => [{ g: 0 }, { g: 0 }] };
  vm.createContext(ctx);
  assert.equal(vm.runInContext(`${allocations}\nalist.every(a=>a.own)`, ctx), true);
});
