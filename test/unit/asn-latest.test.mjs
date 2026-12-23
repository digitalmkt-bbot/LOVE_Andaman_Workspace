// §asnLatest · ตั้งย้ายเรืออีกรอบทั้งที่ใบเก่ายังไม่มีวันกลับ → ตั้งแต่วันเริ่มของใบใหม่ เรืออยู่ท่าใหม่
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const src = fs.readFileSync(new URL('../../allotment_v2/js/04-data-core.js', import.meta.url), 'utf8');
const cut = (from, to) => { const i = src.indexOf(from), j = src.indexOf(to, i); assert.ok(i >= 0 && j > i, from); return src.slice(i, j); };
const load = today => {
  const c = vm.createContext({ TODAY_STR: today, getCurStatus: () => ({ s: 'available', loc: '' }) });
  vm.runInContext(cut('function getBoatCurrentPier(', '// Get the shop/location label') + cut('function asnEndOf(', '// Pier display names'), c);
  return c;
};
const ids = list => Array.from(list, a => a.id);
const first = { id: 'a1', fromPier: 'tublamu', toPier: 'panwa', startDate: '2026-11-09', endDate: '', createdAt: '2026-11-08T17:00:00Z', status: 'active' };
const next = { id: 'a2', fromPier: 'panwa', toPier: 'tublamu', startDate: '2026-12-26', endDate: '', createdAt: '2026-12-23T05:51:14Z', status: 'planned' };

test('ใบที่เริ่มทีหลังชนะ ไม่ว่าลิสต์จะเรียงแบบไหน', () => {
  const c = load('2026-12-23');
  for (const assignments of [[first, next], [next, first]]) {
    const b = { id: 'b8', pier: 'tublamu', assignments };
    assert.deepEqual(['2026-11-08', '2026-11-09', '2026-12-25', '2026-12-26', '2027-03-01'].map(d => c.getBoatCurrentPier(b, d)),
      ['tublamu', 'panwa', 'panwa', 'tublamu', 'tublamu']);
    assert.equal(c.getActiveAssignment(b).id, 'a1');
    assert.deepEqual([ids(c.getPlannedAssignments(b)), ids(c.getPastAssignments(b))], [['a2'], []]);
  }
  const cancelled = { id: 'b8', pier: 'tublamu', assignments: [first, { ...next, status: 'cancelled' }] };
  assert.equal(c.getBoatCurrentPier(cancelled, '2026-12-26'), 'panwa');
});

test('ใบใหม่เริ่มแล้ว ใบเก่าที่ไม่มีวันกลับเป็นใบที่จบแล้ว', () => {
  const c = load('2026-12-26'), b = { id: 'b8', pier: 'tublamu', assignments: [first, next] };
  assert.equal(c.getActiveAssignment(b).id, 'a2');
  assert.deepEqual([ids(c.getPlannedAssignments(b)), ids(c.getPastAssignments(b))], [[], ['a1']]);
});

test('ใบสั้นที่มีวันกลับ คั่นกลางใบยาว · จบแล้วเรือกลับไปท่าของใบยาว', () => {
  const c = load('2026-12-26'), short = { ...next, endDate: '2026-12-28' }, b = { id: 'b8', pier: 'tublamu', assignments: [first, short] };
  assert.deepEqual(['2026-12-28', '2026-12-29'].map(d => c.getBoatCurrentPier(b, d)), ['tublamu', 'panwa']);
  assert.deepEqual([c.getActiveAssignment(b).id, ids(c.getPlannedAssignments(b)), ids(c.getPastAssignments(b))], ['a2', ['a1'], []]);
});

test('เริ่มวันเดียวกัน · ใบที่บันทึกทีหลังชนะ', () => {
  const c = load('2026-12-26'), same = { ...next, startDate: first.startDate };
  for (const assignments of [[first, same], [same, first]]) assert.equal(c.getBoatCurrentPier({ id: 'b8', assignments }, '2026-12-01'), 'tublamu');
});
