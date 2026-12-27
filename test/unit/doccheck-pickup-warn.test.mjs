// §dcPick (2026-12-27), 08-app.js · Document Check warns when the pickup time printed on the voucher is far from the booking's.
//   node --test test/unit/doccheck-pickup-warn.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const APP = fs.readFileSync('allotment_v2/js/08-app.js', 'utf8');
const from = APP.indexOf('const DOC_PICK_GAP_MIN'), to = APP.indexOf('function _docIsB2B(b){');
assert.ok(from > 0 && to > from);
const ctx = {};
vm.createContext(ctx);
vm.runInContext(APP.slice(from, to), ctx);

const VOUCHER = 'Booked: 26/12/2026, 11:10:04\nTRAVEL DATE PICKUP COUNTER\n28 Dec 2026 05:00 Hotel pickup Beyond Patong\nPICKUP TIME\n\n05:00\n\nPICKUP NOTE\n\npick up time : 05.00-05.10\n';
const bk = (text, pickupTime, over) => ({ status: 'confirmed', trips: [{ date: '2026-12-28', pickupTime }], ops: {}, docCheck: { pre: { text } }, ...over });
const warn = (...a) => { const w = ctx._docPickWarn(bk(...a)); return w && { doc: w.doc, sys: w.sys, gap: w.gap }; };

test('§dcPick: voucher 05:00-05:10 on a 07:30-07:45 programme warns; moved to 05:00-05:10 it stops', () => {
  assert.deepEqual(warn(VOUCHER, '07:30-07:45'), { doc: '05:00-05:10', sys: '07:30-07:45', gap: 140 });
  assert.equal(ctx._docPickWarn(bk(VOUCHER, '07:30-07:45')).gapTxt, '2 ชม. 20 นาที');
  assert.equal(warn(VOUCHER, '05:00-05:10'), null);
});

test('§dcPick: a small difference between areas does not warn, 30 minutes does', () => {
  assert.equal(warn('PICKUP TIME\n05:10', '05:00-05:10'), null);
  assert.equal(warn('PICKUP TIME\n05:00', '05:29'), null);
  assert.equal(warn('PICKUP TIME\n05:00', '05:30').gap, 30);
});

test('§dcPick: only times written with "pick up" count', () => {
  assert.equal(warn('Booked: 26/12/2026, 11:10:04\nCreation date 15-JUN-26 16:39\nTimetable 08:00', '05:00-05:10'), null);
  assert.equal(warn('Pick Up from Khaolak Phang-Nga Area\nReference number GYG1\nDate December 28, 2026 8:00 AM', '05:00'), null);
  assert.equal(warn('Pickup time/ place: 07:00 Kalima Resort', '08:10-08:20').doc, '07:00');
});

test('§dcPick: AM / PM and dotted times', () => {
  assert.equal(warn('DEPARTURE DATE PICK-UP TIME\n27 December 2026 7.30 - 7.45 AM', '07:30-07:45'), null);
  assert.equal(warn('Pick up time 1.30 pm', '08:30 a.m.').doc, '13:30');
});

test('§dcPick: the final pickup time wins; self-arrive, pier, cancelled and unread documents never warn', () => {
  assert.equal(warn(VOUCHER, '07:30-07:45', { ops: { pickupTimeFinal: '05:10 a.m.' } }), null);
  assert.equal(warn(VOUCHER, '07:30-07:45', { pickupSelf: true }), null);
  assert.equal(warn(VOUCHER, 'Before 08:30 at pier'), null);
  assert.equal(warn(VOUCHER, '07:30', { status: 'cancelled' }), null);
  assert.equal(warn(VOUCHER, ''), null);
  assert.equal(ctx._docPickWarn(bk('', '07:30')), null);
  assert.equal(ctx._docPickWarn({ status: 'confirmed', trips: [] }), null);
});

test('§dcPick: a two-day booking matches either day', () => {
  const b = bk(VOUCHER, '07:30-07:45'); b.trips.push({ date: '2026-12-29', pickupTime: '05:00-05:10' });
  assert.equal(ctx._docPickWarn(b), null);
});
