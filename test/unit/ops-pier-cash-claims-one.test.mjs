import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

// §pcClmOne: a burst of writes reads a pier's claims once plus one more time, and what stays on the page is the newest answer.
const SRC = fs.readFileSync('allotment_v2/js/ops/54-ops-pier-cash-claims.js', 'utf8');
const flush = async () => { for(let i = 0; i < 5; i++) await new Promise(r => setImmediate(r)); };
function runtime(){
  const gets = [], listeners = [], claims = [], fails = []; let draws = 0, now = 1000;
  const w = { _pcPier: 'tublamu', _pcYM: '2026-12', pcClmArr: () => claims, pcKeepSoon: () => { draws++; }, renderPierCash: () => {},
    laOps: { pierCash: {}, enabled: () => true, activeView: () => 'pop-tublamu', onWrite: f => listeners.push(f), fail: (t, e) => fails.push(e),
      get: path => new Promise((ok, no) => gets.push({ path, ok, no })) } };
  vm.runInContext(SRC, vm.createContext({ window: w, console, encodeURIComponent, Date: { now: () => now } }));
  return { w, gets, claims, fails, draws: () => draws, tick: ms => { now += ms; }, write: n => { for(let i = 0; i < n; i++) listeners.forEach(f => f('remote:booking')); } };
}
const answer = id => ({ claims: [{ id, pier: 'tublamu', date: '2026-12-26', name: id }] });

test('300 changes handed over at once ask for the claims twice, not 300 times', async () => {
  const r = runtime();
  r.write(300);
  assert.equal(r.gets.length, 1);
  r.gets[0].ok(answer('old')); await flush();
  assert.equal(r.gets.length, 2);
  assert.equal(r.claims.length, 0, 'the answer from before the last write is not shown');
  r.gets[1].ok(answer('new')); await flush();
  assert.equal(r.gets.length, 2);
  assert.deepEqual(r.claims.map(c => c.id), ['new']);
  assert.ok(r.draws() > 0);
});
test('a single change still reads once, and a later one reads again', async () => {
  const r = runtime();
  r.write(1); r.gets[0].ok(answer('a')); await flush();
  assert.equal(r.gets.length, 1); assert.deepEqual(r.claims.map(c => c.id), ['a']);
  r.write(1); assert.equal(r.gets.length, 2);
});
test('a failed read lets the waiting one go', async () => {
  const r = runtime();
  r.write(2); r.gets[0].no(new Error('x')); await flush();
  assert.equal(r.gets.length, 2); r.gets[1].ok(answer('b')); await flush();
  assert.deepEqual(r.claims.map(c => c.id), ['b']);
});
test('a read that never answers stops holding the next one after 20 s', async () => {
  const r = runtime();
  r.write(1); r.tick(21000); r.write(1);
  assert.equal(r.gets.length, 2); r.gets[1].ok(answer('c')); await flush();
  assert.deepEqual(r.claims.map(c => c.id), ['c']);
});
