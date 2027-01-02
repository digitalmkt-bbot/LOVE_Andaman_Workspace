// §stLocNow · the status form opens with the boat's pier on the form's start day
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const src = fs.readFileSync(new URL('../../allotment_v2/js/04-data-core.js', import.meta.url), 'utf8');
const cut = (a, z) => { const i = src.indexOf(a), j = src.indexOf(z, i); assert.ok(i >= 0 && j > i, a); return src.slice(i, j); };
function setup(boat, pierOn){
  const els = {};
  const el = id => els[id] || (els[id] = { value: '', innerHTML: '', textContent: '' });
  const ctx = vm.createContext({ document: { getElementById: el }, TODAY_STR: '2027-01-02', selBoatId: 'b', selSt: '', editingSlId: null,
    getBoat: () => boat, getBoatCurrentPier: (b, ds) => pierOn(ds), getStoredStatus: (b, ds) => b.log.find(e => e.from <= ds && (!e.to || e.to >= ds)),
    openModal(){}, updateStPicker(){} });
  vm.runInContext(cut('const LOCATION_TYPES=', 'function delStatus(') + cut('function bsCellClick(', 'function bsDebugLog('), ctx);
  return { ctx, el, loc: () => [el('fm-st-province').value, el('fm-st-loctype').value, el('fm-st-locdetail').value] };
}
const PANWA = ['Phuket', 'Visit Panwa Pier', ''], TUB = ['Phang Nga', 'Tub Lamu Pier', ''];
const moved = ds => ds < '2027-02-01' ? 'panwa' : 'tublamu';

test('a job-made row with no place opens with the pier of the clicked day', () => {
  const s = setup({ name: 'AR', log: [{ id: 'x', s: 'available', from: '2026-12-21', to: null, loc: null }] }, moved);
  s.ctx.bsCellClick('2027-01-09'); assert.deepEqual(s.loc(), PANWA);
  s.ctx.bsCellClick('2027-02-09'); assert.deepEqual(s.loc(), TUB);
  s.ctx.editStatus('b', 'x'); assert.deepEqual(s.loc(), PANWA);
});
test('add form: today\'s pier, follows the start day until a person changes it', () => {
  const s = setup({ name: 'AR', log: [] }, moved), f = s.el('fm-st-from');
  s.ctx.openAddStatusModal(); assert.deepEqual(s.loc(), PANWA);
  f.value = '2027-02-03'; f.oninput(); assert.deepEqual(s.loc(), TUB);
  s.el('fm-st-loctype').value = 'อู่ซ่อม Phang Nga';
  f.value = '2027-01-05'; f.oninput(); assert.equal(s.loc()[1], 'อู่ซ่อม Phang Nga');
});
test('a stored place is kept; a new row from an old pier uses the day\'s pier', () => {
  const s = setup({ name: 'AR', log: [
    { id: 'shop', s: 'fixing', from: '2027-01-01', to: '2027-01-05', province: 'Phuket', locType: 'อู่ซ่อม Phuket', detail: 'X' },
    { id: 'old', s: 'available', from: '2027-01-06', to: '2027-01-31', province: 'Phang Nga', locType: 'Tub Lamu Pier' }] }, moved);
  s.ctx.bsCellClick('2027-01-03'); assert.deepEqual(s.loc(), ['Phuket', 'อู่ซ่อม Phuket', 'X']);
  assert.equal(s.el('fm-st-from').oninput, null);
  s.ctx.editStatus('b', 'old'); assert.deepEqual(s.loc(), TUB);
  s.ctx.bsCellClick('2027-01-10'); assert.deepEqual(s.loc(), PANWA);
});
test('no guess for a boat in a shop, an unlisted pier, or a row that names a yard', () => {
  for (const p of ['shop', 'rawai', 'krabi']) { const s = setup({ name: 'A', log: [] }, () => p); s.ctx.openAddStatusModal(); assert.deepEqual(s.loc(), ['', '', '']); }
  const s = setup({ name: 'A', log: [{ id: 'y', s: 'fixing', from: '2027-01-01', to: null, loc: 'Thai Marine' }] }, () => 'panwa');
  s.ctx.bsCellClick('2027-01-03'); assert.deepEqual(s.loc(), ['', '', 'Thai Marine']);
});
