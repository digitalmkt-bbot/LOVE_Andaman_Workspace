import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const cell = readFileSync('allotment_v2/js/booking/bookingV2VanCellHTML.js', 'utf8');
const toggle = readFileSync('allotment_v2/js/booking/bookingV2VanSelToggle.js', 'utf8');
const date = '2026-12-09';
function runtime(booking, { separate = false, selfReturn = false, privateVan = false, before = false } = {}) {
  let renders = 0;
  const ctx = {
    SB_BOOKINGS: [booking], _bkV2VanSel: {}, console,
    bookingV2GetArea: id => ({ pier: { zone: 'NoTransfer' }, hotel: { zone: 'KL' } })[id],
    bookingV2RetInfo: () => ({ sep: separate, selfRet: selfReturn }),
    bookingV2TripPrivateVan: () => privateVan ? { zone: 'KL' } : null,
    bkOpsRead: b => b.ops || {},
    bookingV2Tab2ActiveDate: () => date,
    bookingV2EffZone: () => 'KL',
    vehGet: id => ({ name: id }),
    vanReturnPool: () => [{ id: 'V1', name: 'Van 1' }],
    bookingV2NtRetSel: () => separate && !selfReturn ? '<select data-return-only></select>' : '',
    bookingV2RenderKeep: () => { renders++; },
  };
  ctx.window = ctx;
  vm.createContext(ctx);
  // Reconstruct the original gate; the remainder of the rendered cell must be
  // byte-identical for unaffected bookings.
  vm.runInContext(before ? cell.replace('||bookingV2ByTripVanFacts(bk,zone,date,allocKey).noVan', '') : cell, ctx);
  vm.runInContext(toggle, ctx);
  return { ctx, renders: () => renders };
}
const booking = (extra = {}) => ({
  id: 'b2c_LOV-5366427_2', pickupSelf: true, pickupZone: 'NoTransfer',
  pickupAreaId: 'pier', dropoffSame: true, trips: [{ date, routeId: 'r4', zone: 'KL' }], ...extra,
});
const render = (rt, b, zone = 'KL', key = b.id, split = false) =>
  rt.ctx.bookingV2VanCellHTML(b, zone, date, {}, 'r4', key, 0, split, true);

test('LOV-5366427: retained KL price zone cannot expose grouping or split controls for own transport both ways', () => {
  const b = booking(), frozen = JSON.stringify(b), rt = runtime(b);
  assert.match(render(runtime(b, { before: true }), b), /VanSelToggle/);
  const html = render(rt, b);
  assert.match(html, /self-arrive/);
  assert.doesNotMatch(html, /VanSelToggle|VanSplit|<select/);
  assert.equal(rt.ctx.bookingV2ByTripVanFacts(b, 'KL', date).selfReturn, true);
  assert.equal(JSON.stringify(b), frozen);
});

test('a direct or delayed click is guarded, but a stale selection can still be cleared', () => {
  const b = booking(), rt = runtime(b);
  rt.ctx.bookingV2VanSelToggle(b.id);
  assert.equal(rt.ctx._bkV2VanSel[b.id], undefined);
  assert.equal(rt.renders(), 0);
  rt.ctx._bkV2VanSel[b.id] = 1;
  rt.ctx.bookingV2VanSelToggle(b.id);
  assert.equal(rt.ctx._bkV2VanSel[b.id], undefined);
  assert.equal(rt.renders(), 1);
});

test('ordinary pickup, assigned groups, full-rate self-arrival, and private vans keep exactly the same controls', () => {
  const cases = [
    [booking({ pickupSelf: false, pickupZone: 'KL', pickupAreaId: 'hotel' }), {}],
    [booking({ pickupSelf: false, pickupZone: 'KL', pickupAreaId: 'hotel', ops: { vanGroup: 2, vanId: 'V1' } }), {}],
    [booking({ pickupZone: 'KL', pickupAreaId: 'hotel' }), {}],
    [booking({ pickupSelf: false }), { privateVan: true }],
  ];
  for (const [b, options] of cases) {
    assert.equal(render(runtime(b, options), b), render(runtime(b, { ...options, before: true }), b));
  }
});

test('NoTransfer pickup with a separate hotel return retains its return-only selector', () => {
  const b = booking({ dropoffSame: false }), options = { separate: true };
  const html = render(runtime(b, options), b, 'NoTransfer');
  assert.equal(html, render(runtime(b, { ...options, before: true }), b, 'NoTransfer'));
  assert.match(html, /data-return-only/);
});

test('separate self-return disables the retained-price-zone group controls', () => {
  const b = booking({ dropoffSame: false });
  const html = render(runtime(b, { separate: true, selfReturn: true }), b);
  assert.doesNotMatch(html, /VanSelToggle/);
});

test('alternative pickup/drop-off transfer splits keep their controls', () => {
  for (const split of [{ pickZone: 'KL' }, { pickAreaId: 'hotel' }, { dropZone: 'KL' }, { dropHotel: 'Hotel' }]) {
    const b = booking({ ops: { vanSplits: [split] } });
    const rt = runtime(b), key = b.id + '@0';
    assert.match(render(rt, b, 'KL', key, true), /VanSelToggle/);
    rt.ctx.bookingV2VanSelToggle(key);
    assert.equal(rt.ctx._bkV2VanSel[key], 1);
  }
});

test('unmodified NoTransfer controls remain identical', () => {
  const b = booking({ trips: [{ date, routeId: 'r4', zone: 'NoTransfer' }] });
  assert.equal(render(runtime(b), b, 'NoTransfer'), render(runtime(b, { before: true }), b, 'NoTransfer'));
});
