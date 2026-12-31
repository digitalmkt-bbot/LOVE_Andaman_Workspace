// §rcWaMsg · ข้อความ WhatsApp ของลูกค้า GetYourGuide ต้องมาจากข้อมูลของใบนั้น ไม่มีลิงก์ ไม่พูดเรื่องเงิน จบด้วยคำถาม
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const src = readFileSync('allotment_v2/js/08-app.js', 'utf8');
const cut = src.slice(src.indexOf('function rcIsGyg('), src.indexOf('function rcWaClose('));
const c = vm.createContext({}); vm.runInContext(cut, c);
const D = { lead: 'Anna Sample', voucher: 'GYGTEST00001', prog: 'Early Similan Islands (05.30)', ad: 2, chd: 1, inf: 0, foc: 0, hotel: 'Sample Resort', room: '', zone: 'Patong', drop: '', alt: [], cot: 'THB 400 · Cash on tour', van: { self: false } };
const X = { date: '2027-01-01', time: '07.20 a.m.', pier: 'Tub Lamu' };

test('only GetYourGuide bookings', () => {
  assert.equal(c.rcIsGyg({ voucherRef: 'GYGTEST00001' }, null), true);
  assert.equal(c.rcIsGyg({ voucherRef: 'X1' }, { name: 'Get Your Guide', code: 'GETYOURG' }), true);
  assert.equal(c.rcIsGyg({ voucherRef: 'X1' }, { name: 'Klook', code: 'KLOOK' }), false);
  assert.equal(c.rcIsGyg({ voucherRef: '' }, null), false);
});
test('the message carries this booking, no link, no money, ends with a question to answer', () => {
  const t = c.rcWaText(D, X);
  for (const s of ['Hello Anna Sample', 'GYGTEST00001', 'Trip: Early Similan Islands\n', 'Friday', '1 January 2027', '2 adults, 1 child', 'Pickup time: 07:20 a.m.', 'Sample Resort, Patong']) assert.ok(t.includes(s), s + '\n' + t);
  assert.doesNotMatch(t, /https?:|www\.|THB|cash|undefined|null|—/i);
  assert.match(t, /room number, so our driver can find you\.$/);
});
test('room known, hotel missing and self-arrive each ask the right thing', () => {
  assert.match(c.rcWaText({ ...D, room: '12' }, X), /room 12\n\n.*confirm that the hotel and room number are correct\?$/);
  const no = c.rcWaText({ ...D, hotel: '' }, X); assert.match(no, /hotel name and room number/); assert.ok(!no.includes('Pickup place'));
  const self = c.rcWaText({ ...D, van: { self: true } }, { ...X, time: '—' });
  assert.ok(self.includes('Meeting point: Tub Lamu Pier\n')); assert.ok(!self.includes('Pickup')); assert.match(self, /by yourself/);
});
test('second pickup and drop-off are listed', () => {
  const t = c.rcWaText({ ...D, drop: 'Airport', alt: [{ n: 1, place: 'Other Hotel', tm: '07.40' }] }, X);
  assert.ok(t.includes('Second pickup: 1 guest at Other Hotel, 07:40') && t.includes('Drop-off: Airport'));
});
test('chat number needs a country code', () => {
  assert.equal(c._rcWaNum('+39 000 000 0000'), '390000000000');
  assert.equal(c._rcWaNum('(+82) 01000000000'), '821000000000');
  assert.equal(c._rcWaNum('0049 1510000000'), '491510000000');
  assert.equal(c._rcWaNum('0810000000'), ''); assert.equal(c._rcWaNum(''), '');
});
