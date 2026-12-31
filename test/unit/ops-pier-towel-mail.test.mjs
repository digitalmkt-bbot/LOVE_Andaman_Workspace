// §towelMail · the towel income e-mail of the pier equipment page: groups, towel names, warnings, reading and copy window.
//   node --test test/unit/ops-pier-towel-mail.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const src = (f) => fs.readFileSync('allotment_v2/js/ops/' + f, 'utf8');
function boot(){
  const ctx = { Object, Array, String, Number, Date, Promise, RegExp, laOps: { enabled: () => true }, poDayCloseBar: () => 'CLOSE' };
  ctx.window = ctx; vm.createContext(ctx);
  vm.runInContext(src('59d-ops-travelsum-mail.js'), ctx); vm.runInContext(src('85-ops-pier-towel-mail.js'), ctx);
  return { M: ctx.laOps.towelMail, ctx };
}
const T = { love: 'ผ้ากลม love', mok: 'มอแกน' };
const row = (bk, who, issued, cut, returned = issued) => ({ booking_id: bk, agent_code: bk ? who : 'พนักงาน', label: bk ? null : who, deduction_a: cut, deduction_b: 0, qty: { issued, returned } });
const boat = (name, split, ...lines) => ({ name, sheet: { split: { issued: split }, lines } });
// the sheets of 17 Dec 2026, Tub Lamu: the owner's own mail said 2 towels 200 and 5 towels 50
const DAY17 = [boat('b10', { love: 3 }, row('x', 'AGT', { towel: 1, fin: 1 }, 100), row('y', 'LA', { towel: 2 }, 0)), boat('b7', { love: 3 }, row('z', 'Pink', { towel: 1 }, 100)),
  boat('b11', { love: 23, mok: 3 }, row(null, 'บล็อคเกอร์', { towel: 15 }, 0), row(null, 'ไกด์', { towel: 5 }, 50))];
const plain = (v) => JSON.parse(JSON.stringify(v));

test('17 Dec 2026 gives the totals of the mail staff wrote by hand', () => {
  const { M } = boot(), S = M.sumUp(DAY17, T);
  assert.deepEqual(plain([S.guest, S.wash, S.total]), [{ qty: 2, amt: 200, kinds: [{ name: 'ผ้ากลม love', qty: 2, amt: 200 }] }, { qty: 5, amt: 50, kinds: [{ name: 'ผ้ากลม love', qty: 5, amt: 50 }] }, 250]);
  const m = M.build({ date: '2026-12-17', pier: 'tublamu', sum: S });
  assert.equal(m.subject, 'รายได้ผ้าเช็ดตัวและรายได้ซักผ้าเช็ดตัว ทับละมุ 17/12/26 รวม 250 บาท');
  assert.match(m.html, /1\. รายได้ผ้าเช็ดตัว<.*2 ผืน.*200.*2\. รายได้ซักผ้าเช็ดตัว<.*5 ผืน.*50.*7 ผืน.*250 บาท/);
  assert.doesNotMatch(m.html, /colspan="2"/, 'three columns');
});
test('a towel kind that is not certain is written without its kind', () => {
  const { M } = boot(), S = M.sumUp([boat('b', { love: 4, mok: 4 }, row('x', 'A', { towel: 2 }, 200))], T);
  assert.equal(S.guest.kinds[0].name, 'ผ้าเช็ดตัว');
});
test('an added row at a guest price is a guest; money kept for other gear stays out and is said; so is gear not returned', () => {
  const { M } = boot(), S = M.sumUp([boat('b', { love: 4 }, row(null, 'walk-in', { towel: 1 }, 100), row('x', 'A', { fin: 1 }, 600), row('y', 'B', { towel: 1, fin: 1 }, 700, { towel: 1, fin: 0 }))], T);
  assert.equal(S.wash.qty, 0); assert.equal(S.guest.qty, 2); assert.equal(S.other, 600); assert.deepEqual(plain(S.lost), ['b · B']);
  const W = M.warnings({ boats: [{ boat_name: 'Zeus', sheet_status: null }, { boat_name: 'Ares', sheet_status: 'draft', deposits: { rows_open: 1 } }] }, S);
  assert.equal(W.length, 5); assert.match(W[0], /Zeus/); assert.match(W[1], /Ares/); assert.match(W[4], /600/);
});
test('no income: said, no table; names are escaped', () => {
  const { M } = boot(), m = M.build({ date: '2026-12-17', pier: 'panwa', sum: M.sumUp([], T) });
  assert.ok(m.empty); assert.match(m.html, /ไม่มีรายได้/); assert.doesNotMatch(m.html, /<table/);
  const x = M.build({ date: '2026-12-17', pier: 'panwa', sum: M.sumUp([boat('b', { a: 1 }, row('x', 'A', { towel: 1 }, 100))], { a: '<i>' }) });
  assert.match(x.html, /&lt;i&gt;/);
});
test('the button stands before the close-day button; not on a day without boats, not in the legacy mode', () => {
  const { ctx } = boot();
  assert.match(ctx.poDayCloseBar([{}], false), /towelMail\.open.*CLOSE$/);
  assert.equal(ctx.poDayCloseBar([], false), 'CLOSE');
  ctx.laOps.enabled = () => false; assert.equal(ctx.poDayCloseBar([{}]), 'CLOSE');
});

// §towelFast: what is asked of the server, and what the window ends with
function reading(held, days, sheets){
  const { M, ctx } = boot(), asked = [], els = {};
  const node = (id) => els[id] || (els[id] = { id, style: {}, innerHTML: '', textContent: '', addEventListener(){}, remove(){} });
  ctx.document = { getElementById: node, createElement: () => ({ addEventListener(){} }), body: { appendChild(){} }, addEventListener(){}, removeEventListener(){} };
  ctx._poDate = '2026-12-17'; ctx._poPier = 'tublamu'; ctx.poItemsAll = () => [{ id: 'love', kind: 'towel', label: 'ผ้ากลม love' }];
  if(held) ctx.laOps.pierDayRead = () => held;
  ctx.laOps.get = async (p) => { asked.push(p.split('2026-12-17')[1]); if(/boats$/.test(p)){ const d = days.shift(); if(!d) throw new Error('down'); return d; } return sheets[p.split('/').pop()]; };
  return { M, asked, els };
}
const dayOf = (...cuts) => ({ boats: cuts.map(([id, cut]) => ({ boat_id: id, boat_name: id, sheet_status: 'committed', deposits: { deducted: cut, rows_open: 0 } })) });
const SHEETS = { b10: DAY17[0].sheet, b7: DAY17[1].sheet };
test('a fresh page read: only the sheets with money are asked', async () => {
  const r = reading({ at: Date.now(), ...dayOf(['b10', 100], ['b7', 0]) }, [], SHEETS); await r.M.open();
  assert.deepEqual(r.asked, ['/sheets/b10']); assert.match(r.els.towelmail.innerHTML, /รวม 100 บาท/);
});
test('an old page read: the mail first, then the day is checked; another desk\'s change is drawn and said', async () => {
  const same = reading({ at: 0, ...dayOf(['b10', 100]) }, [dayOf(['b10', 100])], SHEETS); await same.M.open();
  assert.deepEqual(same.asked, ['/sheets/b10', '/boats']); assert.equal(same.els['towelmail-note'].textContent, '');
  const moved = reading({ at: 0, ...dayOf(['b10', 100]) }, [dayOf(['b10', 100], ['b7', 100])], SHEETS); await moved.M.open();
  assert.match(moved.els.towelmail.innerHTML, /รวม 200 บาท/); assert.match(moved.els['towelmail-note'].textContent, /คัดลอกใหม่/);
  const down = reading({ at: 0, ...dayOf(['b10', 100]) }, [], SHEETS); await down.M.open();
  assert.match(down.els.towelmail.innerHTML, /รวม 100 บาท/); assert.match(down.els['towelmail-note'].textContent, /ไม่สำเร็จ/);
});
test('no page read: the day is asked first, as before', async () => {
  const r = reading(null, [dayOf(['b7', 100])], SHEETS); await r.M.open();
  assert.deepEqual(r.asked, ['/boats', '/sheets/b7']); assert.match(r.els.towelmail.innerHTML, /รวม 100 บาท/);
});
