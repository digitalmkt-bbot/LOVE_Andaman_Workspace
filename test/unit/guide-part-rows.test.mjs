// §gjPart (2026-12-04) · BK-26120364-DH4B: one guest boards at Splash Beach (main part, รถนอก1), the other at Villa Tona
// (alt part, ลุงอ้วน1). The guide job order prints one row per part under its own van, with that part's name and the
// rest of the party in the note. A part with no altWho keeps the booking's names (no guessing who is where).
//   node --test test/unit/guide-part-rows.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const APP = fs.readFileSync('allotment_v2/js/08-app.js', 'utf8');
const fnText = (name) => { const m = new RegExp(`\\nfunction ${name}\\(([\\s\\S]*?)\\n}\\n`).exec(APP); assert.ok(m, name); return `function ${name}(${m[1]}\n}\n`; };
const ctx = { String, Array, Object, Number, Math, JSON, pckVanName: (v) => ({ veh62: 'รถนอก1', veh49: 'ลุงอ้วน1' }[v] || v) };
vm.createContext(ctx);
vm.runInContext(fnText('pckGjPartNames') + fnText('pckGjPartNote') + fnText('pckJobNames'), ctx);

const MAIN = { opsIdx: 0, main: true, pax: 1, foc: 1, vanId: 'veh62' };
const ALT = { opsIdx: 1, fromAlt: true, pax: 1, foc: 1, vanId: 'veh49', pickHotel: 'Villa Tona', altWho: 'YEVHEN FURMANOV' };
const b = { leadPax: 'EVGENIIA MAKUSHKINA', passengers: [{ name: 'YEVHEN FURMANOV' }] };
const O = { vanSplits: [MAIN, ALT] };
const plain = (x) => JSON.parse(JSON.stringify(x));

test('names: the main part drops the guest who boards elsewhere, the alt part shows its own guest', () => {
  const NM = ctx.pckJobNames(b);
  assert.deepEqual(plain(ctx.pckGjPartNames(NM, { b, O, vsp: MAIN, vsN: 2 })), { lead: 'EVGENIIA MAKUSHKINA', ex: [], tot: 1 });
  assert.deepEqual(plain(ctx.pckGjPartNames(NM, { b, O, vsp: ALT, vsN: 2, _pickWho: 'YEVHEN FURMANOV' })), { lead: 'YEVHEN FURMANOV', ex: [], tot: 1 });
});

test('names: an alt part with no name keeps the booking\'s names', () => {
  const NM = ctx.pckJobNames(b);
  const alt = { ...ALT, altWho: '' };
  assert.equal(ctx.pckGjPartNames(NM, { b, O: { vanSplits: [MAIN, alt] }, vsp: alt, vsN: 2 }), NM);
});

test('note: each row says which van the rest of the party is on', () => {
  assert.equal(ctx.pckGjPartNote({ b, O, vsp: MAIN }), 'แยกขึ้นรถ 2 คัน · อีกส่วน ลุงอ้วน1 · YEVHEN FURMANOV');
  assert.equal(ctx.pckGjPartNote({ b, O, vsp: ALT }), 'แยกขึ้นรถ 2 คัน · อีกส่วน รถนอก1 · EVGENIIA MAKUSHKINA');
});
