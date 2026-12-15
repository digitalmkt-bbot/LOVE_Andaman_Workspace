import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const source = readFileSync('allotment_v2/js/booking/bookingV2RenderTab2.js', 'utf8');
const allocationSource = source.slice(source.indexOf('      const _allocsOf=r=>'), source.indexOf('      let alist=[];'));
const ownSource = source.slice(source.indexOf('    const _ownZ ='), source.indexOf('    // When this trip is split'));
const vanCellSource = readFileSync('allotment_v2/js/booking/bookingV2VanCellHTML.js', 'utf8');
const date = '2026-12-17';
const pax = p => Object.fromEntries(['ad', 'chd', 'inf', 'foc'].map(k => [k, +p[k] || 0]));
const sum = p => Object.values(pax(p)).reduce((a, b) => a + b, 0);
const booking = () => ({
  id: 'BK-26124147-OERT', voucherRef: '76740', pickupZone: 'PK',
  ops: {
    boatSplits: [{ boatId: 'b12', ad: 50, chd: 6, inf: 3 }, { boatId: 'b4', ad: 50 }],
    vanSplits: [
      { main: true, opsIdx: 0, ad: 64, chd: 6, inf: 3, pax: 73, vanGroup: 0 },
      { opsIdx: 1, ad: 12, pax: 12, vanGroup: 2, vanId: 'v2', vanReturnId: 'v9' },
      { opsIdx: 2, ad: 12, pax: 12, vanGroup: 0, pickHotel: 'Other hotel', pickZone: 'PK' },
      { opsIdx: 3, ad: 12, pax: 12, vanGroup: 0 },
    ],
  },
});
function runtime(b, { vanMode = true, boatMode = false } = {}) {
  const row = { bk: b, zone: 'PK', pax: { ad: 100, chd: 6, inf: 3 } };
  const ctx = {
    row, date, vanMode, boatMode, grp: [row], zones: ['PK'], console,
    bkOpsRead: bk => bk.ops || {}, bkPaxSum: sum, bkSplitPax: pax,
    _pHead: r => sum(r.pax), _bkOwnRow: () => false, _ovnBackRow: () => false, _btGone: () => false,
    bookingV2SplitIsSelf: s => s.pickZone === 'NoTransfer', _zord: z => z === 'PK' ? 0 : 1,
    bookingV2GetArea: () => null, bookingV2RetInfo: () => ({}), bookingV2TripPrivateVan: () => null,
    vehGet: id => ({ name: id }), vanReturnPool: () => [{ id: 'v9', name: 'Return van' }],
  };
  ctx.window = ctx;
  vm.createContext(ctx);
  vm.runInContext(vanCellSource, ctx);
  return {
    ctx,
    allocations: () => JSON.parse(JSON.stringify(vm.runInContext(`${allocationSource}\n_allocsOf(row)`, ctx))),
    ownMoved: () => JSON.parse(JSON.stringify(vm.runInContext(`${ownSource}\n_ownMoved.map(r=>r.bk.id)`, ctx))),
  };
}

test('voucher 76740: Van mode shows all four saved pickup parts instead of two boat rows, without changing data', () => {
  for (const boatMode of [false, true]) {
    const b = booking(), before = JSON.stringify(b);
    const rows = runtime(b, { boatMode }).allocations();
    assert.deepEqual(rows.map(a => a.head), [73, 12, 12, 12]);
    assert.deepEqual(rows.map(a => a.key), [0, 1, 2, 3].map(i => b.id + '@' + i));
    assert.ok(rows.every(a => !a.bsplit && a.boatId === undefined), 'do not invent a van-part-to-boat assignment');
    assert.deepEqual(rows.map(a => a.g), [0, 2, 0, 0]);
    assert.equal(rows[1].vanId, 'v2');
    assert.equal(rows[2].pick.hotel, 'Other hotel');
    assert.equal(rows.reduce((n, a) => n + a.head, 0), 109);
    assert.equal(JSON.stringify(b), before);
  }
});

test('Boat mode and the normal manifest retain the two boat rows and their exact headcounts', () => {
  for (const boatMode of [false, true]) {
    const b = booking(), rows = runtime(b, { vanMode: false, boatMode }).allocations();
    assert.deepEqual(rows.map(a => [a.key, a.head, a.boatId, a.bsplit]), [
      [b.id + '#0', 59, 'b12', true], [b.id + '#1', 50, 'b4', true],
    ]);
  }
});

test('another saved split displays five pickup parts with the same total, not another hidden part', () => {
  const b = booking();
  Object.assign(b.ops.vanSplits[0], { ad: 52, pax: 61 });
  b.ops.vanSplits.push({ opsIdx: 4, ad: 12, pax: 12, vanGroup: 0 });
  const rows = runtime(b).allocations();
  assert.deepEqual(rows.map(a => a.head), [61, 12, 12, 12, 12]);
  assert.equal(rows[4].key, b.id + '@4');
  assert.equal(rows.reduce((n, a) => n + a.head, 0), 109);
});

test('a boat-split booking with no pickup splits starts as one selectable pickup row in Van mode', () => {
  const b = booking(); delete b.ops.vanSplits;
  const rows = runtime(b).allocations();
  assert.deepEqual(rows.map(a => [a.key, a.head, a.split]), [[b.id, 109, false]]);
  const rt = runtime(b);
  assert.match(rt.ctx.bookingV2VanCellHTML(b, 'PK', date, {}, 'r10', rows[0].key, 0, false, true), /bookingV2VanSplit/);
});

test('pickup rows target their own grouping key and return-van part, not a boat index', () => {
  const b = booking(), rt = runtime(b), rows = rt.allocations();
  const main = rt.ctx.bookingV2VanCellHTML(b, 'PK', date, {}, 'r10', rows[0].key, rows[0].g, true, true);
  const second = rt.ctx.bookingV2VanCellHTML(b, 'PK', date, {}, 'r10', rows[1].key, rows[1].g, true, false);
  assert.match(main, /VanSelToggle\('BK-26124147-OERT@0'/);
  assert.match(main, /bookingV2VanSplit/);
  assert.match(second, /VanSelToggle\('BK-26124147-OERT@1'/);
  assert.match(second, /bookingV2AssignVanReturnSplit\('BK-26124147-OERT',1,/);
  assert.doesNotMatch(second, /bookingV2VanSplit/);
});

test('self-arrival pickup parts can move to Own transportation in Van mode even when the booking also splits boats', () => {
  const b = booking(); b.ops.vanSplits[3].pickZone = 'NoTransfer';
  const before = JSON.stringify(b);
  assert.deepEqual(runtime(b).ownMoved(), [b.id]);
  assert.deepEqual(runtime(b, { boatMode: true }).ownMoved(), [b.id]);
  assert.deepEqual(runtime(b, { vanMode: false }).ownMoved(), []);
  assert.equal(JSON.stringify(b), before);
});

test('bookings without boat splits retain their existing pickup-part rows', () => {
  const b = booking(); delete b.ops.boatSplits;
  const rows = runtime(b).allocations();
  assert.deepEqual(rows.map(a => a.head), [73, 12, 12, 12]);
  assert.deepEqual(runtime(b, { vanMode: false }).allocations(), rows);
});
