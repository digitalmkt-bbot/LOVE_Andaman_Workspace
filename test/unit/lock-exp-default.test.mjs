import assert from 'node:assert/strict';
import { test } from 'node:test';
import fs from 'node:fs';
import vm from 'node:vm';

// §lkExp16 (2026-12-28): a new seat lock's release defaults to 16:00 Thai time the day before travel, follows the travel date until
// the user edits it, and is left blank when that moment has already passed.
const src = (n) => fs.readFileSync(`allotment_v2/js/booking/bookingV2${n}.js`, 'utf8');
function world(nowIso) {
  const els = {}; for (const id of ['bkv2-lk-exp', 'bkv2-lk-expt', 'bkv2-lk-expn']) els[id] = { value: '', textContent: '' };
  class D extends Date { static now() { return Date.parse(nowIso); } }
  const ctx = vm.createContext({ Date: D, els, document: { getElementById: (id) => els[id] || null }, bookingV2Render() {}, bookingV2LockSpansDays: () => false,
    SB_SEAT_LOCKS: [{ id: 'L', routeId: 'r1', date: '2027-01-10', holderType: 'office', qty: 3 }] });
  vm.runInContext("let _bkV2LockForm = { scope:'day', date:'', expiry:'2026-01-01', expiryTime:'09:00', releaseDaysBefore:'', releaseTime:'' }, _bkV2LockModalOpen = false, _bkV2LockEditId = null;\n"
    + ['LockExpDefault', 'LockSetField', 'LockFromCalendar', 'OpenLockModal', 'LockEditOpen'].map(src).join('\n'), ctx);
  return { els, run: (c) => vm.runInContext(c, ctx), form: () => vm.runInContext('_bkV2LockForm', ctx) };
}
const NOW = '2026-12-28T04:47:00Z';

test('a new lock opens with 16:00 the day before travel; the bulk rule with 1 day before at 16:00', () => {
  const w = world(NOW);
  w.run("bookingV2LockFromCalendar('r1','2027-01-01')");
  const f = w.form();
  assert.deepEqual([f.expiry, f.expiryTime, f.releaseDaysBefore, f.releaseTime], ['2026-12-31', '16:00', '1', '16:00']);
});

test('it follows the travel date, and stops once the user edits the release', () => {
  const w = world(NOW);
  w.run("bookingV2OpenLockModal()");
  assert.equal(w.form().expiry, '', 'no travel date yet, and nothing left over from the last lock');
  w.run("bookingV2LockSetField('date','2027-03-01')");
  assert.deepEqual([w.form().expiry, w.els['bkv2-lk-exp'].value, w.els['bkv2-lk-expt'].value], ['2027-02-28', '2027-02-28', '16:00']);
  w.run("bookingV2LockSetField('expiryTime','18:30'); bookingV2LockSetField('date','2027-03-05')");
  assert.deepEqual([w.form().expiry, w.form().expiryTime], ['2027-02-28', '18:30']);
});

test('after 16:00 Thai time the day before, the release is left blank with a note', () => {
  let w = world('2026-12-28T08:59:00Z'); w.run("bookingV2LockFromCalendar('r1','2026-12-29')");
  assert.equal(w.form().expiry, '2026-12-28');
  w = world('2026-12-28T09:00:00Z'); w.run("bookingV2LockFromCalendar('r1','2026-12-29')");
  assert.deepEqual([w.form().expiry, w.form().expiryTime], ['', '']);
  assert.match(w.run('bookingV2LockExpNote(_bkV2LockForm)'), /16:00/);
});

test('editing an existing lock keeps its own release, also when its date changes', () => {
  const w = world(NOW);
  w.run("bookingV2LockEditOpen('L'); bookingV2LockSetField('date','2027-01-12')");
  assert.deepEqual([w.form().expiry, w.form().expiryTime], ['', '']);
});
