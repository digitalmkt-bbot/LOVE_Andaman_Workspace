import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const source = readFileSync(new URL('../../allotment_v2/js/ops/93-ops-w6c-boats.js', import.meta.url), 'utf8');

function setup() {
  let day = null, enabled = true, loaded;
  const nodes = [];
  const context = {
    setTimeout, clearTimeout,
    document: { getElementById: () => ({ querySelectorAll: () => nodes }) },
    baAssignedPax: () => 44,
    baAssignedBookings: () => ({ count: 5, pax: 44 }),
    laOpsByTripFor: () => day,
    laOpsByTripOnLoad: fn => { loaded = fn; },
    laOps: {
      enabled: () => enabled,
      onWrite() {},
      boatOperation: {
        day: () => ({ assigned: [{ boat_id: 'bmp', booked: { pax: 44, bookings: 5 } }] }),
        ensure() {}
      }
    }
  };
  context.window = context;
  vm.runInNewContext(source, context);
  return {
    context, nodes,
    answer: value => { day = value; },
    disable: () => { enabled = false; },
    loaded: date => loaded(date)
  };
}

test('popover uses server net pax, not the gross assignment load', () => {
  const s = setup();
  s.answer({ routes: [{ boats: [{ boat_id: 'bmp', pax: 42 }] }] });
  assert.equal(s.context.laOpsBoatDisplayPax('2026-12-08', 'bmp'), 42);
  assert.equal(s.context.baAssignedPax('2026-12-08', 'bmp'), 44);
  assert.equal(s.context.baAssignedBookings('2026-12-08', 'bmp').pax, 44);
});

test('sums server boat parts across routes without counting other boats', () => {
  const s = setup();
  s.answer({ routes: [
    { boats: [{ boat_id: 'bmp', pax: 30 }, { boat_id: 'verona', pax: 32 }] },
    { boats: [{ boat_id: 'bmp', pax: 12 }] }
  ] });
  assert.equal(s.context.laOpsBoatDisplayPax('2026-12-08', 'bmp'), 42);
  assert.equal(s.context.laOpsBoatDisplayPax('2026-12-08', 'empty'), 0);
});

test('waits for net data instead of flashing the incorrect gross count', () => {
  const s = setup();
  assert.equal(s.context.laOpsBoatDisplayPax('2026-12-08', 'bmp'), null);
  s.answer({ routes: [{}] });
  assert.equal(s.context.laOpsBoatDisplayPax('2026-12-08', 'bmp'), null);
});

test('updates only the open popover date in place when the server responds', () => {
  const s = setup();
  function node(date) {
    return {
      textContent: '…',
      getAttribute: key => key === 'data-bop-load-date' ? date : 'bmp'
    };
  }
  s.nodes.push(node('2026-12-08'), node('2026-12-09'));
  s.answer({ routes: [{ boats: [{ boat_id: 'bmp', pax: 42 }] }] });
  s.loaded('2026-12-08');
  assert.equal(s.nodes[0].textContent, '42');
  assert.equal(s.nodes[1].textContent, '…');
});

test('legacy mode keeps its original load', () => {
  const s = setup();
  s.disable();
  assert.equal(s.context.laOpsBoatDisplayPax('2026-12-08', 'bmp'), 44);
});
