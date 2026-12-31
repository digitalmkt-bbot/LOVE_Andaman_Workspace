// §chGrp · charter boats grouped by owner + the charter calendar (js/21-charter-owner.js, ops/22 saveCharterBoat)
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const SRC = fs.readFileSync('allotment_v2/js/21-charter-owner.js', 'utf8');
const OPS = fs.readFileSync('allotment_v2/js/ops/22-ops-fleet-boats.js', 'utf8');
const plain = (x) => JSON.parse(JSON.stringify(x));
const row = (from, to, note, s = 'available') => ({ id: 'l' + from, from, to, s, note });

function screen({ failOn = null, picked = [], owner = '' } = {}) {
  const calls = [];
  const els = { 'chg-mgr-o': { value: owner }, 'chg-mgr-s': { style: {} }, 'chg-mgr-m': {}, 'chg-owners': {}, 'chg-mgr': {}, 'chg-mgr-l': {} };
  const BOATS = [
    { id: 'a', name: 'LKC66', ownership: 'charter', owner: 'LKC', pier: 'panwa', log: [row('2027-01-01', '2027-01-31')] },
    { id: 'b', name: 'BMP', ownership: 'charter', owner: null, pier: 'tublamu', log: [row('2027-01-02', '2027-01-02'), row('2027-01-06', '2027-01-06', 'ยังไม่จองเจ้าของ'), row('2027-01-07', '2027-01-07', 'ยกเลิกเรือเช่า · อากาศ', 'unavailable')] },
    { id: 'c', name: 'LKC77', ownership: 'charter', owner: ' lkc ', pier: 'panwa', log: [] },
    { id: 'o', name: 'Zeus', ownership: 'own', owner: 'Love Island', pier: 'tublamu', log: [] }
  ];
  const ctx = {
    BOATS, TRIPS: { '2027-01-02': { b: { route: 'r5' } }, '2027-01-03': { b: { route: 'r5' }, o: { route: 'r1' } } }, console, Promise, Date, Object, Array, String, JSON, boatPier: 'all',
    getBoat: (id) => BOATS.find((b) => b.id === id),
    getStoredStatus: (b, ds) => b.log.find((e) => e.from <= ds && (!e.to || e.to >= ds)) || { s: 'unavailable', noCharter: true },
    chCapToday: () => '2026-12-31', chCapE: (s) => String(s), chOwnPending: (e) => /ยังไม่จองเจ้าของ/.test(e.note || ''),
    chCxlIs: (e) => /^ยกเลิกเรือเช่า/.test(e.note || ''), chCxlWhy: (e) => e.note.replace(/^ยกเลิกเรือเช่า · /, ''),
    renderBoats: () => calls.push('render'), flAudMark: () => {},
    document: { getElementById: (id) => els[id] || null, body: { appendChild: () => {} }, querySelectorAll: () => picked.map((id) => ({ getAttribute: () => id })) }
  };
  ctx.window = ctx;
  ctx.laOps = { enabled: () => true, queue: (f) => Promise.resolve().then(f), wrote: (k) => calls.push('wrote ' + k), fail: (t) => calls.push('fail'),
    patch: async (p, body) => { calls.push([p, plain(body)]); if (failOn && p.endsWith('/' + failOn)) throw new Error('no'); return {}; } };
  vm.runInNewContext(SRC, ctx);
  return { ctx, calls, els, BOATS };
}

test('groups by owner ignoring case and spaces, company boats out, unnamed last', () => {
  const { ctx } = screen();
  assert.deepEqual(plain(ctx.chgGroups(ctx.chgAll()).map((g) => [g.key, g.boats.map((b) => b.name)])), [['lkc', ['LKC66', 'LKC77']], ['', ['BMP']]]);
});

test('calendar: rented days, not booked with the owner, cancelled, and a trip with no rental day', () => {
  const D = screen().ctx.chgData('2027-01');
  assert.deepEqual(plain(D.rent['2027-01-02'].map((x) => [x.b.name, x.t && x.t.route, x.no])), [['LKC66', null, false], ['BMP', 'r5', false]]);
  assert.equal(D.rent['2027-01-06'][1].no, true);
  assert.deepEqual(plain(D.cxl['2027-01-07'].map((x) => [x.b.name, x.why])), [['BMP', 'อากาศ']]);
  assert.deepEqual(plain(D.odd['2027-01-03'].map((x) => x.b.name)), ['BMP']);
  assert.deepEqual(plain(D.full.map((x) => x.b.name)), ['LKC66']);
  assert.deepEqual(plain(D.n), { a: { days: 31, no: 0, run: 0 }, b: { days: 2, no: 1, run: 1 } });
});

test('saving a group sends only the owner, uses the known spelling, skips boats already in it', async () => {
  const s = screen({ picked: ['a', 'b'], owner: '  lkc ' });
  await s.ctx.chgMgrSave();
  assert.deepEqual(s.calls.filter(Array.isArray), [['/v1/boats/b', { owner: 'LKC' }]]);
  assert.equal(s.BOATS[1].owner, 'LKC');
  assert.ok(s.calls.includes('wrote boat'));
});

test('a blank name clears the owner; a refused boat stops there and keeps its old owner', async () => {
  const a = screen({ picked: ['a'], owner: '' });
  await a.ctx.chgMgrSave();
  assert.deepEqual(a.calls.filter(Array.isArray), [['/v1/boats/a', { owner: null }]]);
  const b = screen({ picked: ['a', 'b'], owner: 'BMP', failOn: 'b' });
  await b.ctx.chgMgrSave();
  assert.equal(b.BOATS[0].owner, 'BMP'); assert.equal(b.BOATS[1].owner, null);
  assert.ok(b.calls.includes('fail')); assert.match(b.els['chg-mgr-m'].textContent, /1 จาก 2/);
});

test('pier filter: counts boats rented that month per pier, and the calendar keeps only the chosen pier', () => {
  const { ctx } = screen();
  assert.deepEqual(plain(ctx.chgPiers('2027-01')), [['all', 'ทุกท่า', 2], ['tublamu', 'Tub Lamu', 1], ['panwa', 'Visit Panwa', 1]]);
  ctx.boatPier = 'panwa';
  assert.deepEqual(plain(ctx.chgData('2027-01').rent['2027-01-02'].map((x) => x.b.name)), ['LKC66']);
  assert.match(ctx.chgPierBar('2027-01'), /class="on" aria-pressed="true" onclick="setBoatPier\('panwa',null\)"/);
  ctx.laPierScoped = () => true;
  assert.equal(ctx.chgPierBar('2027-01'), '');
});

async function form(editId, owner) {
  const calls = [], vals = { 'ch-name': 'BMP', 'ch-pier': 'tublamu', 'ch-type': 'Speedboat', 'ch-cap': '40', 'ch-from': '2027-01-02', 'ch-to': '2027-01-02', 'ch-note': '' };
  const BOATS = [{ id: 'b', name: 'BMP', ownership: 'charter', log: [] }, { id: 'o', name: 'Zeus', ownership: 'own', owner: 'Love Island', log: [] }];
  const O = { enabled: () => true, today: () => '2026-12-31', onChange: () => {}, wrote: () => {}, fail: (t, e) => calls.push(['fail', String(e)]), queue: (f) => Promise.resolve().then(f), anyway: (f) => f({}),
    get: async () => ({ id: 'b', status_log: [] }), post: async (p, b) => { calls.push([p, plain(b)]); return { id: 'n' }; }, patch: async (p, b) => { calls.push([p, plain(b)]); return {}; } };
  const window = { laOps: O, saveCharterBoat: () => {}, chgFormVal: () => owner, chEngVal: () => 3, _chEditId: editId, _chEditLogId: editId ? 'l1' : '' };
  vm.runInNewContext(OPS, { window, BOATS, getBoat: (id) => BOATS.find((b) => b.id === id), alert: (m) => calls.push(['alert', m]), document: { getElementById: (id) => ({ value: vals[id] || '' }), querySelectorAll: () => [], querySelector: () => null }, console, Number, String, Object, Array, JSON, Date, Promise, encodeURIComponent, parseFloat, parseInt, setTimeout, clearTimeout });
  await window.saveCharterBoat();
  return calls;
}
test('charter form: owner goes with a new boat and an edit; a company boat edit never sends it', async () => {
  assert.equal((await form('', 'BMP')).find((c) => c[0] === '/v1/boats')[1].owner, 'BMP');
  assert.equal((await form('b', '')).find((c) => c[0] === '/v1/boats/b')[1].owner, null);
  const own = (await form('o', '')).find((c) => c[0] === '/v1/boats/o');
  assert.ok(own); assert.equal('owner' in own[1], false);
});
