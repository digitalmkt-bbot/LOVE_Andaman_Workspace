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

test('first agent and hotel suggestions prefill editable facts without selecting a booking for creation', () => {
  const B = helpers(), original = extraction();
  original.agent_suggestions = [{ id:'a1', name:'First Agent' }, { id:'a2', name:'Second Agent' }];
  original.hotel_suggestions = [{ id:'h1', name:'First Hotel' }, { id:'h2', name:'Second Hotel' }];
  const row = B.createRows([original], null)[0];
  assert.equal(row.facts.agent_id, 'a1');
  assert.equal(row.facts.hotel_name, 'First Hotel');
  assert.equal(row.selected, false);
  assert.equal(B.createRows([original], 'chosen-agent')[0].facts.agent_id, 'chosen-agent');
  assert.equal(B.payload(row).hotel_name, 'First Hotel');
  assert.equal(B.toExtraction(row).hotel, 'First Hotel');
  assert.equal(original.hotel, 'Source Hotel');

  const host = { closest:() => null, innerHTML:'' };
  B.render(host, [row], {});
  assert.match(host.innerHTML, /data-suggest="agent" data-suggestion="0" data-suggestion-value="a1" aria-pressed="true" class="is-selected"/);
  assert.match(host.innerHTML, /data-suggest="hotel" data-suggestion="0" data-suggestion-value="First Hotel" aria-pressed="true" class="is-selected"/);
  assert.match(host.innerHTML, /data-suggest="hotel" data-suggestion="1" data-suggestion-value="Second Hotel" aria-pressed="false"/);

  const card = { dataset:{ batchRow:'0' } };
  const button = {
    dataset:{ suggest:'hotel', suggestion:'1' },
    hasAttribute:name => name === 'data-suggest',
    closest:() => card,
  };
  host.onclick({ target:{ closest:() => button } });
  assert.equal(row.facts.hotel_name, 'Second Hotel');
  assert.match(host.innerHTML, /data-suggestion-value="Second Hotel" aria-pressed="true" class="is-selected"/);
  assert.match(host.innerHTML, /data-suggestion-value="First Hotel" aria-pressed="false"/);

  row.facts.hotel_name = 'Custom Hotel';
  B.render(host, [row], {});
  assert.equal(row.facts.hotel_name, 'Custom Hotel', 'refresh never reapplies the default');
  assert.doesNotMatch(host.innerHTML, /data-suggest="hotel"[^>]*class="is-selected"/);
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

test('source travel date suggestion prefills each trip and carries into the full form and save payload', () => {
  const B = helpers(), original = extraction();
  Object.assign(original.trips[0], { date_text:'12/11/26', date_uncertain:true, date_suggestion:'2026-11-12' });
  original.trips.push({ ...original.trips[0], date_suggestion:null, date_text:null });
  const row = B.createRows([original], 'agent')[0];
  assert.equal(row.selected, false, 'prefilling never confirms or creates a booking');
  assert.equal(row.facts.trips[0].service_date, '2026-11-12');
  assert.equal(row.facts.trips[1].service_date, '', 'no fallback to today or another trip');
  assert.equal(B.toExtraction(row).trips[0].date, '2026-11-12');
  assert.equal(B.payload(row).trips[0].service_date, '2026-11-12');
  row.facts.trips[0].service_date = '2026-12-11';
  assert.equal(B.toExtraction(row).trips[0].date, '2026-12-11');
  assert.equal(B.payload(row).trips[0].service_date, '2026-12-11');
  assert.equal(original.trips[0].date, null);
  assert.equal(original.trips[0].date_text, '12/11/26');
  assert.equal(original.trips[0].date_uncertain, true);
});

test('a confirmed travel date takes priority over a review suggestion', () => {
  const B = helpers(), original = extraction();
  Object.assign(original.trips[0], { date:'2026-12-11', date_suggestion:'2026-11-12' });
  assert.equal(B.createRows([original], null)[0].facts.trips[0].service_date, '2026-12-11');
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

test('voucher 0177 carries reviewed money, luggage and per-trip pickup through save and full-form mapping', () => {
  const B = helpers(), original = extraction();
  Object.assign(original, {
    voucher_ref:'0177',
    cash_on_tour:{amount:200,currency:'THB',reason:'Luggage',source_text:'จ่าย 200 ฿'},
    luggage:{large:1,small:1,backpacks:2,source_text:'1 large, 1 small, 2 backpacks'},
    special_request:'CHECKOUT', boat_restriction:'CAT 1 LOVE',
    agent_suggestions:[{id:'suggested-agent',name:'Agent'}],
  });
  Object.assign(original.trips[0], {pickup_time:'07:00',pickup_time_end:'07:10',
    route_suggestions:[{id:'r4',name:'Similan Islands by Catamaran'}]});
  const row = B.createRows([original], null)[0];
  assert.equal(row.facts.agent_id, 'suggested-agent', 'first agent suggestion prefills the editable choice');
  assert.equal(row.facts.trips[0].route_id, '', 'suggested route is not an assignment');
  assert.equal(row.facts.cash_on_tour_confirmed, false);
  assert.throws(() => B.payload(row), /ยืนยันยอด Cash on tour/);
  row.facts.cash_on_tour_confirmed = true;
  assert.throws(() => B.payload(row), /วิธีจัดการเงิน/);
  row.facts.cash_on_tour_handling = 'separate';
  row.facts.cash_on_tour_amount = '250.50';
  row.facts.large_luggage = '2';
  row.facts.trips[0].pickup_time = '07:05';
  const body = B.payload(row), mapped = B.toExtraction(row);
  assert.equal(body.cash_on_tour_amount, 250.5);
  assert.equal(body.cash_on_tour_currency, 'THB');
  assert.equal(body.cash_on_tour_handling, 'separate');
  assert.equal(body.cash_on_tour_note, 'Luggage');
  assert.equal(body.large_luggage, 2);
  assert.equal(body.trips[0].pickup_time, '07:05');
  assert.equal(body.trips[0].pickup_time_end, '07:10');
  assert.match(body.notes, /small: 1, backpacks: 2/);
  assert.match(body.notes, /CHECKOUT/);
  assert.match(body.notes, /Boat restriction.*CAT 1 LOVE/);
  assert.equal(mapped.cash_on_tour.amount, body.cash_on_tour_amount);
  assert.equal(mapped.luggage.large, body.large_luggage);
  assert.equal(mapped.notes, body.notes);
  assert.equal(mapped.trips[0].pickup_time, '07:05');
  assert.equal(body.payment_status, undefined);
  assert.equal(body.payment_state, undefined);
  assert.equal(body.trips[0].boat_id, undefined, 'restriction text never assigns a boat');
  assert.equal(original.cash_on_tour.amount, 200);
  assert.equal(original.trips[0].pickup_time, '07:00');
});

test('invalid or uncertain import facts never become zero through coercion', () => {
  const B = helpers(), row = B.createRows([extraction()], null)[0];
  for (const value of ['-1','1.5','NaN']) {
    row.facts.small_luggage = value;
    assert.throws(() => B.payload(row), /จำนวนกระเป๋า/);
  }
  row.facts.small_luggage = '';
  for (const value of ['NaN','-1']) {
    row.facts.cash_on_tour_amount = value;
    assert.throws(() => B.payload(row), /ตรวจสอบยอด Cash on tour/);
  }
});
