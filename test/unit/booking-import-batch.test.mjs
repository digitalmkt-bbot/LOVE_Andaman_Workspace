import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import vm from 'node:vm';
import test from 'node:test';

const source = readFileSync(new URL('../../allotment_v2/js/ops/42-ops-booking-import-batch.js', import.meta.url), 'utf8');
function helpers() {
  const context = vm.createContext({ window: {}, crypto: { randomUUID } });
  vm.runInContext(source, context);
  return context.window.laBookingImportBatch;
}
const extraction = () => ({
  voucher_ref: '000123', lead_name: 'Original Name', phone: '+66001234', email: null,
  hotel: 'Source Hotel', room: '004', pickup_text: 'Lobby', notes: 'Meal request', warnings: [],
  passengers: [{ name: 'Original Name', nationality: 'TH', type: 'AD' }, { name: 'Other Person', nationality: null, type: null }],
  trips: [{ route_id: null, date: null, booking_mode: 'seat', pax: { ad_th: 1, chd_fr: 1 } }],
  total: 999, programme_anyway: true,
});
const plain = (value) => JSON.parse(JSON.stringify(value));

test('each extracted booking gets an independent, unselected editable section and stable key', () => {
  const B = helpers(), original = extraction();
  const rows = B.createRows([original, original], null);
  assert.equal(rows.length, 2);
  assert.equal(rows[0].selected, false);
  assert.notEqual(rows[0].key, rows[1].key);
  assert.match(rows[0].key, /^ai_import_[0-9a-f-]+$/);
  assert.equal(rows[0].facts.agent_id, '');
  assert.equal(rows[0].facts.trips[0].service_date, '');
  assert.equal(rows[0].facts.pickup_area_id, '');
  rows[0].facts.trips[0].pax.ad_th = 4;
  assert.equal(rows[1].facts.trips[0].pax.ad_th, 1);
  assert.equal(original.trips[0].pax.ad_th, 1);
});

test('request sends edited facts, confirm intent and stable external ID, never AI prices or bypass flags', () => {
  const B = helpers(), row = B.createRows([extraction()], 'agent')[0];
  row.facts.lead_pax = 'Edited Name';
  row.facts.trips[0].service_date = '2026-12-20';
  row.facts.trips[0].route_id = 'r1';
  row.facts.trips[0].pax.ad_th = '2';
  row.facts.total = 9999;
  row.facts.programme_anyway = true;
  const body = B.payload(row);
  assert.equal(body.external_id, B.payload(row).external_id);
  assert.equal(body.intent, 'confirm');
  assert.equal(body.lead_pax, 'Edited Name');
  assert.equal(body.trips[0].pax.ad_th, 2);
  assert.equal(body.trips[0].route_id, 'r1');
  assert.equal(body.total, undefined);
  assert.equal(body.programme_anyway, undefined);
  assert.equal(body.manual_total, undefined);
  assert.equal(body.pickup_area_id, undefined);
  assert.equal(body.passengers[0].name, 'Other Person', 'unknown types are not silently dropped');
  assert.equal(body.passengers[0].type, undefined);
});

test('invalid typed counts are not rounded or repaired before server validation', () => {
  const B = helpers(), row = B.createRows([extraction()], null)[0];
  row.facts.trips[0].pax.ad_th = '-2';
  row.facts.trips[0].pax.chd_fr = '1.5';
  assert.equal(B.payload(row).trips[0].pax.ad_th, -2);
  assert.equal(B.payload(row).trips[0].pax.chd_fr, 1.5);
});

test('batch editor cannot submit a B2C order without its website-owned pricing', () => {
  const B = helpers(), row = B.createRows([extraction()], 'a_b2c')[0];
  assert.throws(() => B.payload(row), /B2C/);
});

test('opening the full form uses edits without changing original evidence', () => {
  const B = helpers(), original = extraction(), row = B.createRows([original], 'agent')[0];
  row.facts.voucher_ref = '000456'; row.facts.hotel_name = 'Edited Hotel';
  row.facts.trips[0].route_id = 'r2'; row.facts.passengers[0].name = 'Edited Passenger';
  const mapped = B.toExtraction(row);
  assert.equal(mapped.voucher_ref, '000456');
  assert.equal(mapped.hotel, 'Edited Hotel');
  assert.equal(mapped.trips[0].route_id, 'r2');
  assert.equal(mapped.passengers[1].name, 'Edited Passenger');
  assert.deepEqual(plain(mapped.warnings), []);
  assert.equal(original.hotel, 'Source Hotel');
  assert.equal(original.passengers[1].name, 'Other Person');
});
