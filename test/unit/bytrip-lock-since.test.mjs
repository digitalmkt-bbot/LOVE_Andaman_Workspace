// §lkSince · By trip: a seat-lock row says the day the lock was made, in Thai time.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const src = fs.readFileSync(new URL('../../allotment_v2/js/booking/bookingV2RenderTab2.js', import.meta.url), 'utf8');
const at = src.indexOf('function bookingV2LockSince(');
const since = l => {
  const r = vm.runInNewContext('(' + src.slice(at, src.indexOf('\n}', at) + 2) + ')', {
    laMonAbbr: () => ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'] })(l);
  return r && { ...r };
};

test('a lock made late in the UTC day is the next day in Thailand', () => {
  assert.deepEqual(since({ createdAt: '2026-12-19T18:30:00.000Z' }), { day: '20 Dec', time: '01:30', full: '20 Dec 2026 01:30' });
});
test('a bare date has no time', () => {
  assert.deepEqual(since({ createdAt: '2026-05-25' }), { day: '25 May', time: '', full: '25 May 2026' });
});
test('no date on the lock: null, the row keeps its old words', () => {
  assert.equal(since({ createdAt: '' }), null);
  assert.equal(since({}), null);
});
