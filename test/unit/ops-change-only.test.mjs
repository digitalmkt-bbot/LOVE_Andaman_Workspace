import assert from 'node:assert/strict';
import { test } from 'node:test';
import { runtime } from './fe-harness.mjs';

// §changeOnly (2026-12-26), allotment_v2/js/ops/00-ops-core.js · a booking change that is a re-confirm alone
// (change row `only: 'reconfirm'`) goes only to the listeners that show re-confirmation; everything else as before.
function rt() {
  const r = runtime({ handlers: {} });
  const seen = { all: [], rc: [], allC: [], rcC: [] };
  r.O.onWrite((k) => seen.all.push(k));
  r.O.onWrite((k) => seen.rc.push(k), { reconfirm: 1 });
  r.O.onChange((c) => seen.allC.push(c.entity_id));
  r.O.onChange((c) => seen.rcC.push(c.entity_id), { reconfirm: 1 });
  return { ...r, seen };
}
const row = (over) => ({ version: 5, kind: 'booking', entity_id: 'BK-1', action: 'updated', changed_by: 'other', only: 'reconfirm', ...over });

test('§changeOnly: a re-confirm alone from another desk reaches only the listeners that show it', () => {
  const r = rt();
  r.O.wrote('remote:booking', r.O.onlyOf(row()));
  r.O.changed(row());
  assert.deepEqual(r.seen, { all: [], rc: ['remote:booking'], allC: [], rcC: ['BK-1'] });
});

test('§changeOnly: 100 re-confirms wake a plain list listener 0 times (100 before)', () => {
  const r = rt();
  for (let i = 0; i < 100; i++) { const c = row({ entity_id: 'BK-' + i, version: 10 + i }); r.O.wrote('remote:booking', r.O.onlyOf(c)); r.O.changed(c); }
  assert.equal(r.seen.all.length, 0);
  assert.equal(r.seen.allC.length, 0);
  assert.equal(r.seen.rc.length, 100);
  assert.equal(r.seen.rcC.length, 100);
});

test('§changeOnly: any other change goes to everyone, as before', () => {
  const rows = [
    row({ only: null }), row({ only: undefined }), row({ only: 'something-new' }), row({ only: 1 }),
    row({ action: 'created' }), row({ action: 'deleted' }), row({ kind: 'van_group' }),
  ];
  for (const c of rows) {
    const r = rt();
    assert.equal(r.O.onlyOf(c), '', JSON.stringify(c));
    r.O.wrote('remote:' + c.kind, r.O.onlyOf(c));
    r.O.changed(c);
    assert.deepEqual(r.seen, { all: ['remote:' + c.kind], rc: ['remote:' + c.kind], allC: ['BK-1'], rcC: ['BK-1'] }, JSON.stringify(c));
  }
});

test('§changeOnly: a write of this window itself always goes to everyone, whatever word is passed', () => {
  const r = rt();
  r.O.wrote('booking', 'reconfirm');
  r.O.wrote('reconfirm');
  r.O.wrote('remote:booking', 'not-a-part');
  assert.deepEqual(r.seen.all, ['booking', 'reconfirm', 'remote:booking']);
  assert.deepEqual(r.seen.rc, ['booking', 'reconfirm', 'remote:booking']);
});

test('§changeOnly: a listener that throws does not stop the others', () => {
  const r = runtime({ handlers: {} });
  let got = 0;
  r.O.onWrite(() => { throw new Error('x'); }, { reconfirm: 1 });
  r.O.onWrite(() => { got++; }, { reconfirm: 1 });
  r.O.wrote('remote:booking', 'reconfirm');
  assert.equal(got, 1);
});

test('§changeOnly: a document check alone reaches what shows the document check, not what shows only the re-confirm', () => {
  const r = runtime({ handlers: {} });
  const seen = [];
  r.O.onWrite(() => seen.push('list'));
  r.O.onWrite(() => seen.push('rc'), { reconfirm: 1 });
  r.O.onWrite(() => seen.push('doc'), { doc_check: 1 });
  r.O.onWrite(() => seen.push('both'), { reconfirm: 1, doc_check: 1 });
  const c = row({ only: 'doc_check' });
  assert.equal(r.O.onlyOf(c), 'doc_check');
  r.O.wrote('remote:booking', r.O.onlyOf(c));
  assert.deepEqual(seen, ['doc', 'both']);
});
