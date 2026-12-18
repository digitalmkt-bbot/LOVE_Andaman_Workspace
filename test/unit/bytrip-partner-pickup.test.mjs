import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const src = readFileSync('allotment_v2/js/booking/bookingV2RenderTab2.js', 'utf8');
const lookup = readFileSync('allotment_v2/js/08-app.js', 'utf8').match(/function tcxPtOf\([^]*?\n}/)[0];
const helper = src.match(/const _partnerPickup = r => \{[^]*?\n  };/)[0];
const card = src.slice(src.indexOf('const vagg={}'), src.indexOf('const vanBtns=', src.indexOf('const vagg={}')));
const header = src.slice(src.indexOf('const _unassignedHdr='), src.indexOf('// Boat Assign · per-boat cluster'));
const date = '2026-12-19';

function render(van, ev = `ranong|${date}`, status = 'resolved') {
  const bk = { id: 'b', weatherResolve: { outcome: 'partner', status }, ops: { vanSplits: [{ pax: 4 }] } };
  const grp = [
    { routeId: 'ranong', bk, zone: 'RN', pax: { ad: 4 } },
    { routeId: 'ranong', bk: {}, zone: 'NT', pax: { ad: 13 } },
  ];
  return vm.runInNewContext(`${lookup}\n${helper}\n${card}\n${header}
    ({ badges: extra.join(''), warning: _unassignedHdr() })`, {
    date, grp, tcxPtAll: () => ({ b: { ev, van } }), P: (p,k) => p[k] || 0,
    alist: [{ r: grp[0], head: 4 }], COLN: 1, vanMode: true, laT: s => s,
  });
}

test('partner pickup clears both van warnings and keeps self-arrivals separate', () => {
  const { badges, warning } = render('partner');
  assert.match(badges, /Partner pickup 4 pax/);
  assert.match(badges, /self-arrive 13 pax/);
  assert.doesNotMatch(badges, /ยังไม่จัดรถ/);
  assert.equal(warning, '');
});

test('our van, another trip, and an undone handoff still need pickup', () => {
  for (const result of [render('ours'), render('partner', `other|${date}`),
    render('partner', 'ranong|2026-12-20'), render('partner', undefined, 'pending')]) {
    assert.match(result.badges, /ยังไม่จัดรถ 4 pax/);
    assert.match(result.warning, /1 booking · 4 pax/);
  }
});
