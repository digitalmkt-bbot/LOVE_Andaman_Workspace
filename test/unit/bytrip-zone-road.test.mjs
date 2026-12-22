import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const ctx = vm.createContext({ SB_PICKUP_AREAS: [{ id: 'pk-kata', name: 'Kata' }, { id: 'pk-town', name: 'Phuket Town' }] });
// the shared hotel key as the page loads it: stop words from 08-app.js, and a later file wins a name clash
vm.runInContext(readFileSync('allotment_v2/js/08-app.js', 'utf8').match(/^(?:var|let|const) _HOTEL_STOP\s*=[\s\S]*?;/m)[0], ctx);
for (const f of ['bookingV2AreaRank', 'bookingV2HotelKey']) vm.runInContext(readFileSync(`allotment_v2/js/booking/${f}.js`, 'utf8'), ctx);
const row = (id, area, time = '06:00-06:15', hotel = 'H', name = '') => ({ bk: { id, pickupAreaId: area, pickupArea: name, hotelName: hotel }, time });
const order = (pier, rows) => rows.sort(ctx.bookingV2AreaCmpFor(rows, pier, r => r.time)).map(r => r.bk.id);

test('to Tub Lamu: farthest first, leaving the island northward', () => {
  assert.deepEqual(order('tublamu', [row('layan', 'pk-layan'), row('patong', 'pk-patong'), row('kata', 'pk-kata'), row('town', 'pk-town'), row('kamala', 'pk-kamala'), row('karon', 'pk-karon')]),
    ['town', 'kata', 'karon', 'patong', 'kamala', 'layan']);
});
test('to Panwa: north first, town and Panwa last', () => {
  assert.deepEqual(order('panwa', [row('town', 'pk-town'), row('kata', 'pk-kata'), row('patong', 'pk-patong'), row('maikhao', 'pk-maikhao'), row('panwa', 'pk-panwa')]),
    ['maikhao', 'patong', 'kata', 'town', 'panwa']);
});
test('one area: hotels by first pickup; equal rows keep their order', () => {
  assert.deepEqual(order('tublamu', [row('c', 'pk-kata', '06:15-06:30', 'C'), row('b', 'pk-kata', undefined, 'B'), row('a2', 'pk-kata', undefined, 'A'), row('a1', 'pk-kata', undefined, 'A')]),
    ['a2', 'a1', 'b', 'c']);
});
test('area known by name only is placed; unlinked text, then no area, go last', () => {
  assert.deepEqual(order('tublamu', [row('none', ''), row('text', '', undefined, 'H', 'Somewhere'), row('new', 'pk-newplace'), row('kata', '', undefined, 'H', 'kata')]),
    ['kata', 'new', 'text', 'none']);
});
test('one hotel stays together across pickup times and spellings', () => {
  assert.deepEqual(order('tublamu', [row('k1', 'pk-patong', '06:00', 'The Kee Resort & Spa Patong', 'Patong'), row('d1', 'pk-patong', '06:00', 'Dalbit Heaven', 'Patong'),
    row('k2', 'pk-patong', '06:30', 'KEE Resort and Spa', 'Patong'), row('d2', 'pk-patong', '06:15', 'dalbit  heaven hotel', 'Patong'), row('z', 'pk-patong', '06:10', 'Zenith', 'Patong')]),
    ['d1', 'd2', 'k2', 'k1', 'z']);
});
test('different hotels are not merged; a name made only of common words still counts', () => {
  const key = h => ctx.bookingV2AreaHotelKey({ hotelName: h, pickupArea: 'Patong' });
  assert.notEqual(key('Patong Beach Hotel'), key('Patong Bay Resort'));
  assert.notEqual(key('The Villa'), '');
});
