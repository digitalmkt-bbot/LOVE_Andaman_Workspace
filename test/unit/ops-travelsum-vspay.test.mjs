// §vsPay · a "+ จุดแวะ" stop's charge shows in Travel Summary section 03 and the pier's share is counted, as legacy.
//   node --test test/unit/ops-travelsum-vspay.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { load, DATE, SUMMARY, section, handed } from './travelsum-harness.mjs';

const stop = (id, pay, extra = {}) => ({ k: DATE + '::r_pw::' + id, routeId: 'r_pw', amt: pay.amt, who: pay.who, method: pay.method, got: !!pay.got,
  s: { label: 'Stop ' + id, kind: 'staff', pax: 1, place: 'Patong', vanId: 'v1', pay: { amt: pay.amt, who: pay.who, method: pay.method, got: !!pay.got, gotBy: pay.got ? 'pier1' : '' } }, ...extra });
const PAYS = [
  stop('a', { amt: 300, who: 'pier', method: 'cash', got: true }),
  stop('b', { amt: 200, who: 'pier', method: 'transfer', got: true }),
  stop('c', { amt: 150, who: 'pier', method: 'cash', got: false }),
  stop('d', { amt: 500, who: 'driver', method: 'cash', got: false }),
];
const flush = () => new Promise((r) => setTimeout(r, 0));

function boot(summary) {
  let loaded = 0;
  const h = load({ tsStopPays: (d) => (d === DATE ? PAYS : []) }, summary ? { summary } : {});
  h.ctx.laOps.activeView = () => 'travelsum';
  h.ctx.laOps.vans = { loadDay: () => Promise.resolve() };
  h.ctx.laOps.vanJobs = { loadStops: (d) => { loaded++; return Promise.resolve({ stops: [] }); } };
  return { h, loads: () => loaded };
}

test('the stop table appears once the day\'s stops are read, with the collect buttons', async () => {
  const { h, loads } = boot();
  await h.ctx.window.renderTravelSum();
  assert.doesNotMatch(h.host.innerHTML, /data-ts-vspay/, 'nothing is drawn before the stops are read');
  await flush(); await flush();
  assert.equal(loads(), 1);
  const s03 = section(h.host.innerHTML, '03');
  assert.match(s03, /เงินจากจุดแวะ/);
  assert.equal((s03.match(/data-ops-ts-stop=/g) || []).length, 4);
  assert.match(s03, /tsStopGot\('2026-10-14::r_pw::c',true\)/);
  assert.match(s03, /คนขับ\/โอน ฿500 ไม่นับในลิ้นชัก/);
});

test('the pier\'s collected charges add to cash / transfer, an uncollected one to ค้าง; a driver\'s is not counted', async () => {
  const { h } = boot();
  await h.ctx.window.renderTravelSum(); await flush(); await flush();
  const M = handed(h.host.innerHTML, 'M');
  const base = SUMMARY.money;
  assert.equal(M.cash, base.cash + 300);
  assert.equal(M.tf, base.transfer + 200);
  assert.equal(M.tin, base.cash + 300 + base.transfer + 200 + base.card);
  assert.equal(M.due, base.due + 150);
});

test('if the server already counts stop charges, they are not added twice', async () => {
  const { h } = boot({ ...SUMMARY, money: { ...SUMMARY.money, stop_charges: 650 } });
  await h.ctx.window.renderTravelSum(); await flush(); await flush();
  const M = handed(h.host.innerHTML, 'M');
  assert.equal(M.cash, SUMMARY.money.cash);
  assert.equal(M.due, SUMMARY.money.due);
  assert.match(h.host.innerHTML, /data-ts-vspay/);
});
