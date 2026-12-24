// §b2cSyncMark · By trip: a booking synced from the website carries the Love Andaman mark in the voucher cell, logo only.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const src = fs.readFileSync(new URL('../../allotment_v2/js/booking/bookingV2RenderTab2.js', import.meta.url), 'utf8');
const at = src.lastIndexOf('${', src.indexOf('/* §b2cSyncMark · the mark')) + 2, end = src.indexOf("'</span>':''", at) + "'</span>':''".length;
const mark = bk => vm.runInNewContext(src.slice(at, end), { bk, bookingV2B2CMark: () => '<svg></svg>', laT: s => s });

test('synced from the website: the mark, with no words to be cut off', () => {
  assert.match(mark({ id: 'b2c_LOV-1_1', agentId: 'a_b2c' }), /class="t2-synced"[^>]*><svg><\/svg><\/span>$/);
});
test('keyed by staff, Love Andaman included: no mark', () => {
  assert.equal(mark({ id: 'BK-1', agentId: 'a_b2c' }), '');
  assert.equal(mark({ id: 'BK-2', agentId: 'a14' }), '');
});
