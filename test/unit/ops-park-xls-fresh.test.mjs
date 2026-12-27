// §pkXlsFresh · a name typed after a ticket set was saved is in that set's Excel without reloading the page.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const read = (f) => fs.readFileSync('allotment_v2/js/ops/' + f, 'utf8');
const DATE = '2026-12-27';
const tick = () => new Promise((r) => setTimeout(r, 0));

function runtime({ confirmAnswer = true } = {}) {
  const srv = { name: '', failReads: false, gate: null };
  const out = { files: [], confirms: [], fails: [], gets: [] };
  let chain = Promise.resolve();
  const queue = (fn) => { const p = chain.then(fn); chain = p.catch(() => {}); return p; };
  const seat = () => ({ booking_id: 'bk1', ph: true, seq: 1, slot: 'ph:adTH:1', full: srv.name, nationality: 'TH', auto: 'adTH', cat: 'adTH', typed: !!srv.name });
  const get = async (p) => {
    out.gets.push(p);
    if (srv.failReads) throw new Error('offline');
    if (p.endsWith('/boats')) return { boats: [] };
    if (p.endsWith('/park-sets')) return { sets: [{ id: 's1', name: 'Zeus 1', boat_id: 'b6', route_id: 'r5', counts: { adTH: 1 }, people: [{ key: 'bk1|ph|adTH|1', booking_id: 'bk1', full: srv.name || null, nationality: 'TH', cat: 'adTH' }] }], pool: [] };
    return { types: [], tickets: [], boats: [{ boat_id: 'b6', boat_name: 'Zeus', route_id: 'r5', route_name: 'Similan', counts: { adTH: 1 }, tot: 1, people: [seat()], orphans: [] }] };
  };
  const w = {
    _poPier: 'tublamu', _poDate: DATE,
    laOps: {
      enabled: () => true, get, queue, queueRead: queue, wrote() {}, fail: (t) => out.fails.push(t),
      call: async (m, p, b) => { if (srv.gate) await srv.gate; if (p.endsWith('/names')) srv.name = b.name || ''; return {}; },
    },
    renderPierPark() {},
  };
  // the page's own writers, reduced to what they read
  w.pkSetXls = (id) => { out.files.push(w.pkSets(DATE).filter((s) => s.id === id)[0].people.map((p) => p.full)); };
  w.pkTkExcel = () => { out.files.push(w.pkTkData(DATE, 'tublamu')[0].boats[0].people.map((p) => p.full)); };
  w.window = w;
  Object.assign(w, { console, setTimeout, clearTimeout, confirm: (m) => { out.confirms.push(m); return confirmAnswer; }, alert() {}, document: { getElementById: () => null, querySelector: () => null } });
  const ctx = vm.createContext(w);
  vm.runInContext(read('32-ops-park.js'), ctx);
  vm.runInContext(read('54-ops-park-sets.js'), ctx);
  return { w, srv, out };
}
async function opened(o) {
  const r = runtime(o);
  await r.w.laOps.park.load(); await r.w.laOps.parkSets.load();
  return r;
}
const type = (w, name) => w.pkNmEdit({ value: name }, DATE, 'bk1', 'adTH', 1);

test('a name typed after the set was saved shows in the set at once', async () => {
  const { w } = await opened();
  assert.equal(w.pkSets(DATE)[0].people[0].full, '');
  await type(w, 'New Name');
  assert.equal(w.pkSets(DATE)[0].people[0].full, 'New Name');
});

test('Excel clicked while the name is still being saved waits for it, on both buttons', async () => {
  for (const btn of ['pkSetXls', 'pkTkExcel']) {
    const { w, srv, out } = await opened();
    let open; srv.gate = new Promise((r) => { open = r; });
    const saving = type(w, 'New Name');
    const file = w[btn]('s1');
    await tick();
    assert.deepEqual(out.files, []);
    open(); await Promise.all([saving, file]);
    assert.deepEqual(out.files, [['New Name']]);
  }
});

test('a name typed on another desk is in the file', async () => {
  const { w, srv, out } = await opened();
  srv.name = 'Typed Elsewhere';
  await w.pkSetXls('s1');
  assert.deepEqual(out.files, [['Typed Elsewhere']]);
});

test('two clicks give one file', async () => {
  const { w, out } = await opened();
  await Promise.all([w.pkSetXls('s1'), w.pkSetXls('s1')]);
  assert.equal(out.files.length, 1);
});

test('when the read fails the person is asked, and "no" writes nothing', async () => {
  for (const yes of [true, false]) {
    const { w, srv, out } = await opened({ confirmAnswer: yes });
    srv.failReads = true;
    await w.pkSetXls('s1');
    assert.equal(out.confirms.length, 1);
    assert.equal(out.files.length, yes ? 1 : 0);
  }
});

test('another day opened while reading: no file of the wrong day', async () => {
  const { w, out } = await opened();
  const p = w.pkSetXls('s1');
  w._poDate = '2026-12-28';
  await p;
  assert.equal(out.files.length, 0);
});
