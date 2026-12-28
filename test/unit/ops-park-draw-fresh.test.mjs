// §pkDrawFresh · a person of a booking keyed after the page was opened is drawn: the page reads the day again, so the set saves.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const read = (f) => fs.readFileSync('allotment_v2/js/ops/' + f, 'utf8');
const DATE = '2026-12-29';

function runtime() {
  const srv = { kids: ['a', 'b', 'c', 'd'], drawn: null, dayReads: 0, gate: null };
  const out = { alerts: [], saved: [], redraws: 0 };
  const seat = (b) => ({ booking_id: b, ph: false, seq: null, slot: '1', full: 'Child ' + b, nationality: 'RU', auto: 'chFR', cat: 'chFR', typed: true });
  const w = {
    _poPier: 'tublamu', _poDate: DATE, _pkSetD: null, _pk3Args: ['old'],
    laOps: {
      enabled: () => true, queue: (fn) => Promise.resolve().then(fn), wrote() {}, fail() {},
      get: async (p) => {
        if (p.endsWith('/boats')) return { boats: [] };
        if (p.endsWith('/park-sets')) return { sets: [], pool: [] };
        srv.dayReads++;
        const boats = [{ boat_id: 'b7', boat_name: 'Verona', route_id: 'r5', route_name: 'Similan', counts: { chFR: srv.kids.length }, tot: srv.kids.length, people: srv.kids.map(seat), orphans: [] }];
        if (srv.gate) await srv.gate;
        return { types: [], tickets: [], boats };
      },
      post: async (p, b) => {
        if (p.endsWith('/draw')) return { picks: (srv.drawn || srv.kids).slice(0, b.counts.chFR).map((k) => k + '|ix|1') };
        out.saved.push(b); return { id: 's1' };
      },
      patch: async (p, b) => { out.saved.push(b); return { id: 's1' }; },
    },
    renderPierPark() { out.redraws++; }, poGuard: () => true, alert: (m) => out.alerts.push(m),
    pkTkCat: () => ({ code: 'EUMJVBAU' }), pkLotCur: () => 1, pkSetDraft: () => w._pkSetD,
    pk3Flat: () => w.pkTkData(DATE, 'tublamu').flatMap((g) => g.boats.map((B) => ({ g, B }))),
    pkSetPool: (flat) => {
      const P = {}; flat.forEach((x) => x.B.people.forEach((p) => { P[p.bkId + '|ix|' + p.ix] = { p, x }; }));
      return { x: flat[0], P };
    },
  };
  w.window = w;
  Object.assign(w, { console, setTimeout, clearTimeout, document: { getElementById: () => null, querySelector: () => null } });
  const ctx = vm.createContext(w);
  vm.runInContext(read('32-ops-park.js'), ctx);
  vm.runInContext(read('54-ops-park-sets.js'), ctx);
  return { w, srv, out };
}
async function opened() {
  const r = runtime();
  await r.w.laOps.park.load();
  r.w._pkSetD = { id: null, bid: 'b7', name: '', cnt: {}, picks: [], skip: {}, fresh: {} };
  r.srv.dayReads = 0; r.out.redraws = 0;
  return r;
}

test('a child of a booking keyed after the page was opened is counted, and the set saves', async () => {
  const { w, srv, out } = await opened();
  srv.kids.push('new');
  await w.pkSetCnt('chFR', 5);
  assert.equal(srv.dayReads, 1);
  assert.equal(out.redraws, 1);                       // the count box's own redraw, none from the read in between
  assert.equal(w._pk3Args[0][0].B.people.length, 5);  // the names list painted alone has the new child too
  await w.pkSetSave();
  assert.deepEqual(out.alerts, []);
  assert.equal(out.saved[0].picks.length, 5);
});

test('everyone drawn is on the page: the day is not read again', async () => {
  const { w, srv, out } = await opened();
  await w.pkSetCnt('chFR', 4); await w.pkSetSave();
  assert.equal(srv.dayReads, 0);
  assert.equal(out.saved.length, 1);
});

test('a set already holding someone the page does not know: Save reads the day, two clicks save once', async () => {
  const { w, srv, out } = await opened();
  srv.kids.push('new');
  Object.assign(w._pkSetD, { id: 's1', cnt: { chFR: 1 }, picks: ['new|ix|1'] });
  await Promise.all([w.pkSetSave(), w.pkSetSave()]);
  assert.deepEqual(out.alerts, []);
  assert.equal(out.saved.length, 1);
});

test('someone really gone from the bookings still stops the save', async () => {
  const { w, out } = await opened();
  Object.assign(w._pkSetD, { id: 's1', cnt: { chFR: 1 }, picks: ['cancelled|ix|1'] });
  await w.pkSetSave();
  assert.match(out.alerts[0], /need 1, have 0/);
  assert.equal(out.saved.length, 0);
});

test('really too few people: the alert stays', async () => {
  const { w, out } = await opened();
  await w.pkSetCnt('chFR', 5); await w.pkSetSave();
  assert.match(out.alerts[0], /need 5, have 4/);
});

test('a count typed while the day is read wins', async () => {
  const { w, srv } = await opened();
  srv.kids.push('new');
  let go; srv.gate = new Promise((r) => { go = r; });
  const first = w.pkSetCnt('chFR', 5);
  await new Promise((r) => setTimeout(r, 0));
  const second = w.pkSetCnt('chFR', 2);
  go(); await Promise.all([first, second]);
  assert.equal(w._pkSetD.picks.length, 2);
});
