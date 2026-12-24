// §btPickGo · By trip: the programme or trip pressed is the one shown; an earlier pick or a search that hits nothing does not hide it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const read = f => fs.readFileSync(new URL('../../allotment_v2/js/booking/' + f, import.meta.url), 'utf8');
const FAM = { sim1: 'similan', sim2: 'similan', ws1: 'whaleshark' };
const page = ({ fam = '', route = null, q = '', hits = [] } = {}) => {
  const ctx = vm.createContext({
    _bkV2: { filterRoute: route }, _bkV2T2Family: fam, _bkV2T2Q: q, empty: false, draws: 0,
    bookingV2RouteFamily: rid => ({ id: FAM[rid] }),
    document: { querySelector: () => (ctx.empty ? {} : null) },
    bookingV2RenderKeep: () => {
      ctx.draws++;
      ctx.empty = !Object.keys(FAM).some(r => (!ctx._bkV2T2Family || FAM[r] === ctx._bkV2T2Family)
        && (!ctx._bkV2.filterRoute || r === ctx._bkV2.filterRoute) && (!ctx._bkV2T2Q || hits.includes(r)));
    },
  });
  vm.runInContext(read('bookingV2Tab2SetRoute.js') + read('bookingV2Tab2SetFamily.js'), ctx);
  return ctx;
};
const at = c => [c._bkV2T2Family, c._bkV2.filterRoute, c._bkV2T2Q, c.empty];

test('a trip of another programme releases the earlier programme', () => {
  const c = page({ fam: 'similan' });
  c.bookingV2Tab2SetRoute('ws1');
  assert.deepEqual(at(c), ['', 'ws1', '', false]);
});
test('a trip of the picked programme keeps it, and pressing it again goes back to the programme', () => {
  const c = page({ fam: 'similan' });
  c.bookingV2Tab2SetRoute('sim2');
  assert.deepEqual(at(c), ['similan', 'sim2', '', false]);
  c.bookingV2Tab2SetRoute('');
  assert.deepEqual(at(c), ['similan', null, '', false]);
});
test('search text is dropped only when it hits nothing in the pick', () => {
  const miss = page({ q: 'patong', hits: ['sim1'] });
  miss.bookingV2Tab2SetRoute('ws1');
  assert.deepEqual(at(miss), ['', 'ws1', '', false]);
  const missFam = page({ q: 'patong', hits: ['sim1'] });
  missFam.bookingV2Tab2SetFamily('whaleshark');
  assert.deepEqual(at(missFam), ['whaleshark', null, '', false]);
  const hit = page({ q: 'patong', hits: ['ws1'] });
  hit.bookingV2Tab2SetRoute('ws1');
  assert.deepEqual(at(hit), ['', 'ws1', 'patong', false]);
  assert.equal(hit.draws, 1);
});
test('the programme heading goes to the whole programme while one of its trips is picked', () => {
  assert.ok(read('bookingV2RenderTab2.js').includes("bookingV2Tab2SetFamily('${on&&!routeF?'':a.fam.id}')"));
});
