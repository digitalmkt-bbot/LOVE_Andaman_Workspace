// §doneAt · By trip: the Rescheduled away / Cancelled rows say when it was done, in Thai time.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const src = fs.readFileSync(new URL('../../allotment_v2/js/booking/bookingV2RenderTab2.js', import.meta.url), 'utf8');
const fn = n => { const at = src.indexOf('function ' + n + '('); return src.slice(at, src.indexOf('\n}', at) + 2); };
const ctx = (list = []) => {
  const c = vm.createContext({ cxwList: () => list, laTp: (s, v) => s.replace('{0}', v),
    laMonAbbr: () => ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'] });
  vm.runInContext(['bookingV2LockSince','bookingV2MovedAt','bookingV2CxlAt','bookingV2DoneAtHtml'].map(fn).join('\n'), c);
  return c;
};
const plain = x => JSON.parse(JSON.stringify(x));

test('a move shows the entry for this from/to pair, not the newest one', () => {
  const bk = { reschedules: [
    { fromDate: '2026-12-27', toDate: '2026-12-28', at: '2026-12-24T12:44:36Z', by: 'RSVN05' },
    { fromDate: '2026-12-28', toDate: '2026-12-30', at: '2026-12-25T01:00:00Z', by: 'RSVN01' }] };
  assert.deepEqual(plain(ctx().bookingV2MovedAt(bk, '2026-12-27', '2026-12-28')), { at: '2026-12-24T12:44:36Z', by: 'RSVN05' });
  assert.equal(ctx().bookingV2MovedAt(bk, '2026-12-20', '2026-12-21'), null);
});
test('a staff cancellation uses its own time, Thai time on screen', () => {
  const c = ctx(), x = c.bookingV2CxlAt({ id: 'a', status: 'cancelled', cancellation: { at: '2026-12-24T18:30:00Z', by: '<R>' } });
  const html = c.bookingV2DoneAtHtml(x);
  assert.match(html, /25 Dec 01:30</);
  assert.match(html, /&lt;R&gt;/);
});
test('a B2C cancellation without a record takes the time from the server list', () => {
  const c = ctx([{ id: 'b2c_L_1', opsId: 'lg_1', cancelledAt: '2026-12-03T07:29:38Z', cxwB2C: true }]);
  assert.deepEqual(plain(c.bookingV2CxlAt({ id: 'b2c_L_1', status: 'cancelled' })), { at: '2026-12-03T07:29:38Z', by: 'B2C' });
});
test('a trip cancellation uses the follow-up result time; unknown time shows nothing', () => {
  const c = ctx();
  assert.equal(c.bookingV2CxlAt({ id: 'w', status: 'cancelled_weather', weatherResolve: { resolvedAt: '2026-12-22T11:08:32Z' } }).at, '2026-12-22T11:08:32Z');
  assert.equal(c.bookingV2DoneAtHtml(c.bookingV2CxlAt({ id: 'x', status: 'cancelled' })), '');
});
