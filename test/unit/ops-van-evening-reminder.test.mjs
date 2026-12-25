import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const SOURCE = fs.readFileSync('allotment_v2/js/ops/48c-ops-van-evening-reminder.js', 'utf8');
const van = (name, partner) => ({ name, ownership: partner ? 'partner' : 'own', partner_name: partner || null });
const DAY = () => ({
  jobs: [
    { van_id: 'v1', route_id: 'r1', van: van('VAN1', 'GM'), sent: null },
    { van_id: 'v2', route_id: 'r1', van: van('VAN2', 'GM'), sent: { at: '2026-12-25T12:00:00Z' } },
    { van_id: 'v3', route_id: 'r1', group_number: 1, van: van('Love1'), sent: null },
    { van_id: 'v3', route_id: 'r1', group_number: 2, van: van('Love1'), sent: null },
    { van_id: 'v4', route_id: 'r1', group_number: 3, round: { no: 1, of: 2 }, van: van('Love2'), sent: { at: 'x' } },
    { van_id: 'v4', route_id: 'r1', group_number: 4, round: { no: 2, of: 2 }, van: van('Love2'), sent: null },
    { van_id: 'v9', route_id: 'rRN', van: van('RN1', 'Ranong team'), sent: null },
  ],
  unassigned: { pax: 14, by_route: [{ route_id: 'r1', pax: 9 }, { route_id: 'rRN', pax: 5 }] },
});

/* a page at a Bangkok time ('HH:MM' on 25 Dec 2026), with just enough DOM for the popup */
function page(at, { day = DAY(), user = { username: 'TRANSFER01' }, edit = true, store = {} } = {}) {
  const s = { now: Date.parse(`2026-12-25T${at}:00+07:00`), day, reads: [], fail: false, tick: null, onChange: null, store, ids: {} };
  class FakeDate extends Date { constructor(...a) { super(...(a.length ? a : [s.now])); } static now() { return s.now; } }
  const el = () => ({ style: {}, on: {}, innerHTML: '', setAttribute() {}, addEventListener(k, f) { this.on[k] = f; }, focus() {}, scrollTop: 0,
    querySelector: () => el(), remove() { delete s.ids[this.id]; } });
  const add = (x) => { s.ids[x.id] = x; };
  const ctx = {
    console: { warn() {} }, Date: FakeDate, Promise, Object, Array, String, Math, setInterval: (f) => { s.tick = f; },
    localStorage: { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = v; } },
    document: { hidden: false, addEventListener() {}, createElement: el, getElementById: (id) => s.ids[id] || null, querySelector: () => null, body: { appendChild: add }, head: { appendChild: add } },
    LA_ME: user, laCanEditArea: () => edit, laFleetRouteOk: (r) => r !== 'rRN', laFleetJobOk: (r) => r !== 'rRN',
    getRoute: (id) => ({ id, name: 'Programme ' + id, color: '#123456' }),
    laOps: { enabled: () => true, get: (p, q) => { s.reads.push(q.date); return s.fail ? Promise.reject(new Error('down')) : Promise.resolve(s.day); }, onChange: (f) => { s.onChange = f; }, touches: () => true, VAN_DAY_KINDS: {} },
  };
  ctx.window = ctx;
  vm.runInNewContext(SOURCE, ctx);
  s.at = async (t) => { s.now = Date.parse(`2026-12-25T${t}+07:00`); s.tick(); await new Promise((r) => setImmediate(r)); };
  s.html = () => (s.ids['vev-ov'] || {}).innerHTML || '';
  s.press = (attrs) => s.ids['vev-ov'].on.click({ target: { closest: () => ({ getAttribute: (k) => attrs[k] ?? null }) } });
  return s;
}

test('silent (and no read) before 20:58 and from 22:00', async () => {
  const p = page('20:57');
  await p.at('20:57:50'); assert.equal(p.html(), ''); assert.deepEqual(p.reads, []);
  await p.at('22:00:00'); assert.equal(p.html(), ''); assert.deepEqual(p.reads, []);
});

test('20:58 asks about tomorrow, with the Van Jobs page\'s own counts for one fleet side', async () => {
  const p = page('20:58');
  await p.at('20:58:05');
  assert.deepEqual(p.reads, ['2026-12-26']);
  assert.match(p.html(), /ยังไม่จัดรถ<b>9 คน/, 'Ranong\'s 5 are left out');
  assert.match(p.html(), /ยังไม่ส่งใบงาน<b>3 ใบ/, 'VAN1, Love1 (two groups, one sheet) and round 2 of Love2');
  assert.match(p.html(), />GM 1</); assert.match(p.html(), />รถบริษัท 2</);
  assert.match(p.html(), /1 ชม\. 2 นาที/); assert.match(p.html(), /26 Dec/);
});

test('รับทราบ quiets one round, also after a refresh; the next round asks again', async () => {
  const p = page('20:58');
  await p.at('20:58:05'); p.press({ 'data-ok': '1' });
  assert.equal(p.html(), '');
  await p.at('21:27:50'); assert.equal(p.html(), ''); assert.equal(p.reads.length, 1, 'no reads while acknowledged');
  const again = page('21:10', { store: p.store });
  await again.at('21:10:00'); assert.equal(again.html(), '');
  await p.at('21:28:01'); assert.match(p.html(), />32 นาที</); assert.match(p.html(), /#D9730D/);
  p.press({ 'data-ok': '1' });
  await p.at('21:50:01'); assert.match(p.html(), />10 นาที</); assert.match(p.html(), /#D92D20/);
  await p.at('22:00:01'); assert.equal(p.html(), '', 'closes at 22:00');
});

test('a page opened at 21:10 shows the 20:58 round', async () => {
  const p = page('21:10'); await p.at('21:10:00'); assert.match(p.html(), />50 นาที</);
});

test('nothing left: no popup, and an open one closes once the work is done', async () => {
  const done = { jobs: [{ van_id: 'v', route_id: 'r1', van: van('A'), sent: { at: 'x' } }], unassigned: { by_route: [] } };
  const p = page('20:58', { day: done }); await p.at('20:58:05'); assert.equal(p.html(), '');
  const q = page('20:58'); await q.at('20:58:05'); assert.notEqual(q.html(), '');
  q.day = done; q.onChange({}); await q.at('20:58:15'); assert.equal(q.html(), '');
});

test('who: not an agent portal login, not a login without operations rights', async () => {
  for (const o of [{ user: { username: 'a', portalOnly: true } }, { edit: false }, { user: null }]) {
    const p = page('20:58', o); await p.at('20:58:05'); assert.equal(p.html(), ''); assert.deepEqual(p.reads, []);
  }
});

test('waits for today\'s popup, and a failed read is tried again', async () => {
  const p = page('20:58'); p.ids['tdun-ov'] = { style: {} };
  await p.at('20:58:05'); assert.equal(p.html(), '');
  delete p.ids['tdun-ov']; await p.at('20:58:15'); assert.notEqual(p.html(), '');
  const q = page('20:58'); q.fail = true;
  await q.at('20:58:00'); await q.at('20:58:10'); assert.equal(q.reads.length, 1);
  q.fail = false; await q.at('20:58:20'); assert.notEqual(q.html(), '');
});

test('↻ a ticked sheet the server says must be sent again: named with what changed, once per sheet, and enough on its own to ask', async () => {
  const at = '2026-12-25T12:00:00Z', re = (...t) => ({ at, resend: t.map((text) => ({ code: 'pax', text })) });
  const p = page('20:58', { day: { unassigned: { by_route: [] }, jobs: [
    { van_id: 'v5', route_id: 'r1', van: van('VAN5', 'GM'), sent: re('เพิ่มลูกค้า 2 คน', 'เวลารับ <05:40>') },
    { van_id: 'v6', route_id: 'r1', van: van('V6'), sent: { at, resend: null } },
    { van_id: 'v7', route_id: 'rRN', van: van('RN7', 'R'), sent: re('x') },
  ] } });
  await p.at('20:58:05');
  assert.match(p.html(), /↻ 1</); assert.match(p.html(), /VAN5/); assert.match(p.html(), /เพิ่มลูกค้า 2 คน · เวลารับ &lt;05:40&gt;/);
  assert.doesNotMatch(p.html(), /V6|RN7|ยังไม่ส่งใบงาน|ไปจัดรถ/); assert.match(p.html(), /ไปใบงานรถ/);
  p.day = { unassigned: { by_route: [] }, jobs: [{ van_id: 'v5', route_id: 'r1', van: van('VAN5', 'GM'), sent: { at, resend: null } }] };
  p.onChange({}); await p.at('20:58:15'); assert.equal(p.html(), '', 'sent again: closes');
});
