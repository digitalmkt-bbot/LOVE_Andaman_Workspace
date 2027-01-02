import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const deck = readFileSync('allotment_v2/js/ops/68d-ops-fleet-dash-deck.js', 'utf8');
const day = (date, rows) => ({ date, boats: rows.map(([boat_id, pax_booked, fuel_litres = null]) => ({ boat_id, pax_booked, fuel_litres })) });

function draw({ log, shown = '2027-01-02', today = '2027-01-02' }) {
  const body = { innerHTML: '', querySelector: () => null }, asked = [];
  const els = { 'fl-dash-date': { value: shown }, 'fl-dash-body': body, 'view-fl-dashboard': { classList: { contains: () => true } } };
  const getBoat = (id) => ({ id, name: id, cap: { b1: 64, b2: 65 }[id] });
  const window = {
    drDeck: { css: () => '' }, addEventListener() {}, flRenderDashboard() {}, getBoat,
    laOps: { enabled: () => true, today: () => today, get: () => new Promise(() => {}) },
    laOpsFleetViews: { read(path, params) {
      asked.push({ path, ...params });
      if (path === '/v1/fleet/dashboard') return { pending_work: { clear: [{ boat_id: 'b1', pier: 'tublamu' }, { boat_id: 'b2', pier: 'tublamu' }] } };
      if (path === '/v1/fleet/availability') return { days: ['b1', 'b2'].map((boat_id) => ({ boat_id, status: 'available', pier: 'tublamu' })) };
      if (path === '/v1/fleet/reports/fuel') return { boats: [{ boat_id: 'b1', pax: 71, load_pct: 111 }] };
      if (path === '/v1/fleet/daily-log') return log;
      return null;
    } },
  };
  vm.runInNewContext(deck, { window, getBoat, document: { getElementById: (id) => els[id] }, localStorage: { getItem: () => null, setItem() {} }, setTimeout() {}, clearTimeout() {} });
  window.flRenderDashboard();
  return { html: body.innerHTML, ask: asked.find((a) => a.path === '/v1/fleet/daily-log') };
}

test('§bmTrips: a trip counts on the day it runs, before any fuel is typed', () => {
  const { html, ask } = draw({ log: { days: [day('2027-01-01', [['b1', 71, 700], ['b2', 0]]), day('2027-01-02', [['b1', 68], ['b2', 67]])] } });
  assert.deepEqual([ask.from, ask.to], ['2027-01-01', '2027-01-02']);
  assert.match(html, /title="b1"><b>139<\/b>.*?<em>109%<\/em>/);
  assert.match(html, /title="b2"><b>67<\/b>.*?<em>103%<\/em>/);
  assert.match(html, /206 pax/);
  assert.doesNotMatch(html, /no trips/);
});

test('§bmTrips: until the log is read (or if it fails) the fuel report\'s figures stay', () => {
  const { html } = draw({ log: null });
  assert.match(html, /title="b1"><b>71<\/b>.*?<em>111%<\/em>/);
});

test('§bmTrips: a past month is read whole, a coming month is not read', () => {
  assert.equal(draw({ log: { days: [] }, shown: '2026-11-10' }).ask.to, '2026-11-30');
  assert.equal(draw({ log: { days: [] }, shown: '2027-02-10' }).ask, undefined);
});
