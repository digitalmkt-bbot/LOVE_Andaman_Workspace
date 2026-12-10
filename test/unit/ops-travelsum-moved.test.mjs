// B34 · Travel Summary moved-out bookings (legacy §tsStrand / tsMvRows) from the server's moved_rows:
// History stays in section 02, in the pier/route/VAT scope, but never enters the manifest.
//   node --test test/unit/ops-travelsum-moved.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { load, SUMMARY, DATE, handed, section } from './travelsum-harness.mjs';

const moved = [
  { booking_id: 'm1', code: 'BK-M1', voucher_ref: 'CTP589783', agent_id: 'agV', lead_pax: 'Abigail Baldwin', lead_phone: '44-77', route_id: 'r_tl',
    pax: { ad_fr: 4, chd_fr: 2 }, pax_total: 6, to_date: '2026-10-17', reason: null, at: '2026-10-11T14:06:00Z', by: 'RSVN01' },
  { booking_id: 'm2', code: 'BK-M2', voucher_ref: null, agent_id: 'agN', lead_pax: 'YU JaeSeop', lead_phone: null, route_id: 'r_pw',
    pax: { ad_fr: 2 }, pax_total: 2, to_date: '2026-11-15', reason: 'เลื่อนวันเดินทาง', at: '2026-10-11T13:33:00Z', by: 'RSVN01' },
];
const AGENTS = { agV: { id: 'agV', name: 'KLOOK', vatMode: 'exclude' }, agN: { id: 'agN', name: 'Pink Dugong', vatMode: 'none' }, ag1: { id: 'ag1', name: 'Acme', vatMode: 'none' } };
const extra = {
  sbGetAgent: (id) => AGENTS[id] || null,
  ckDayShortTh: (d) => ({ '2026-10-17': '17 ต.ค.', '2026-11-15': '15 พ.ย.' })[d] || d,
  ckShortDay: (iso) => ({ '2026-10-11T14:06:00Z': '11 ต.ค. 21:06', '2026-10-11T13:33:00Z': '11 ต.ค. 20:33' })[iso] || '',
};
const run = async (state = {}) => { const h = load({ ...extra, ...state }, { summary: { ...SUMMARY, moved_trips: 2, moved_rows: moved } }); await h.ctx.window.renderTravelSum(); return h; };
const movedRows02 = (html) => section(html, '02').split('data-ops-ts-moved="').slice(1).map((x) => x.split('</tr>')[0]);

test('section 02 lists each moved-out booking in legacy\'s layout', async () => {
  const { host } = await run();
  const s02 = section(host.innerHTML, '02');
  assert.match(s02, /เลื่อนวันไปแล้ว 2</);
  assert.doesNotMatch(s02, /data-ops-ts-needs="moved"/, 'the list is served now: no placeholder');
  const rows = movedRows02(host.innerHTML);
  assert.equal(rows.length, 2);
  const m1 = rows.find((r) => r.startsWith('m1'));
  assert.match(m1, /<span class="ts-vch">CTP589783<\/span>/);
  assert.match(m1, /Abigail Baldwin/);
  assert.match(m1, /&#10007; เลื่อนวัน 6/);
  assert.match(m1, /เลื่อนไป 17 ต\.ค\. · 11 ต\.ค\. 21:06 · RSVN01<div class="ts-tel">Route r_tl<\/div>/);
  assert.match(m1, /ยอดเงินไปอยู่กับวันใหม่แล้ว/);
  assert.match(m1, /ts-chip p">เลื่อนวันแล้ว/);
  assert.match(rows.find((r) => r.startsWith('m2')), /<span class="ts-vch">—<\/span>/, 'no voucher: a dash, as legacy');
});

test('moved rows follow the pier and the VAT selection', async () => {
  let h = await run({ _tsPier: 'panwa' });
  assert.deepEqual(movedRows02(h.host.innerHTML).map((r) => r.split('"')[0]), ['m2']);
  assert.match(section(h.host.innerHTML, '02'), /เลื่อนวันไปแล้ว 1</);
  h = await run({ _tsVatF: 'vat' });
  assert.deepEqual(movedRows02(h.host.innerHTML).map((r) => r.split('"')[0]), ['m1']);
});

test('the manifest excludes moved history while keeping current rows and totals', async () => {
  const { host } = await run();
  const s04 = section(host.innerHTML, '04');
  assert.doesNotMatch(s04, /data-ops-ts-man="m[12]"|ts-mvrow|เลื่อนวันไปแล้ว|อัปเกรดไปแล้ว/);
  for (const id of ['b1', 'b2', 'b3', 'b4']) assert.match(s04, new RegExp('data-ops-ts-man="' + id + '"'));
  assert.match(s04, /ยกเลิกทั้งใบ 1 ใบ/, 'existing cancellation reporting is unchanged');
  assert.match(s04, /รวมทั้งวัน · 3 ใบ/, 'the day total counts the three live bookings only');
  const H = handed(host.innerHTML, 'H');
  assert.equal(H.nBk, 3); assert.equal(H.booked, 6);
});

test('an upgraded booking appears once on its current route, never on its old route', async () => {
  const up = { ...moved[0], booking_id: 'b3', voucher_ref: 'V-b3', route_id: 'r_pw', kind: 'upgrade', to_date: DATE, to_route_id: 'r_tl' };
  for (const state of [{}, { _tsRoute: 'r_pw' }, { _tsRoute: 'r_tl' }, { _tsOnlyIssue: true }]) {
    const h = load({ ...extra, ...state }, { summary: { ...SUMMARY, moved_trips: 1, moved_rows: [up] } });
    await h.ctx.window.renderTravelSum();
    const s04 = section(h.host.innerHTML, '04');
    const expected = state._tsRoute === 'r_pw' || state._tsOnlyIssue ? 0 : 1;
    assert.equal((s04.match(/data-ops-ts-man="b3"/g) || []).length, expected);
    assert.doesNotMatch(s04, /ts-mvrow|อัปเกรดไปแล้ว|ยอดเงินไปอยู่กับเส้นทางใหม่แล้ว/);
    // §tsUpHide · an upgrade is not listed as a row on its old route's section 02 (the new route's Manifest shows it); only the count stays
    assert.doesNotMatch(section(h.host.innerHTML, '02'), /data-ops-ts-moved="b3"/);
    if (state._tsRoute === 'r_pw') assert.match(section(h.host.innerHTML, '02'), /อัปเกรดไปแล้ว 1</, 'the count stays on the old route');
  }
});

test('"ล้างออกจากใบนี้" on a moved row drops its moved-away row on the server (legacy ckStrandClear → ckStrandMvDrop), then reads the sheet again', async () => {
  const h = await run();
  const m1 = movedRows02(h.host.innerHTML).find((r) => r.startsWith('m1'));
  assert.match(m1, /<button class="ts-db del" onclick="tsMvClear\('m1','2026-10-14'\)"[^>]*>ล้างออกจากใบนี้<\/button>/);
  const sent = [];
  let dropped = null;
  h.ctx.confirm = () => true;
  h.ctx.ckStrandMvDrop = (key) => { dropped = key; };
  h.ctx.laOps.call = (method, path) => { sent.push([method, path]); return Promise.resolve({ dropped: 1 }); };
  const wrote = []; h.ctx.laOps.wrote = (k) => wrote.push(k);
  await h.ctx.tsMvClear('m1', '2026-10-14');
  for (let i = 0; i < 10; i++) await new Promise((r) => setTimeout(r, 0));
  assert.deepEqual(sent, [['DELETE', '/operations/van-strands/m1/2026-10-14']]);
  assert.equal(dropped, 'm1|2026-10-14', 'the van sheets\' cache drops it too');
  assert.deepEqual(wrote, ['van-strands'], 'a write: every cached read (the sheet too) is read again');
  h.ctx.confirm = () => false;
  await h.ctx.tsMvClear('m2', '2026-10-14');
  assert.equal(sent.length, 1, 'cancelled at the confirm: nothing sent');
});

test('the moved row prints the server\'s why_text when it has one', async () => {
  const h = load(extra, { summary: { ...SUMMARY, moved_trips: 1, moved_rows: [{ ...moved[0], why_text: 'เลื่อนไป 17 ต.ค. · 11 ต.ค. 21:06 · RSVN01 · เคยเช็คอินแล้ว' }] } });
  await h.ctx.window.renderTravelSum();
  assert.match(movedRows02(h.host.innerHTML)[0], /RSVN01 · เคยเช็คอินแล้ว/);
  assert.match(section(h.host.innerHTML, '04'), /<th class="r">Total<br><span class="ts-thsub">จำนวน &times; Net<\/span><\/th>/, 'the Total column names its bracket line, as legacy');
});

// §strandUpgrade (2026-12-07, EXA-32528) · a route upgrade on the same day is not a date move
test('a route upgrade reads "อัปเกรดไป <route>", not เลื่อนวัน, and is not counted in เลื่อนวันไปแล้ว', async () => {
  const up = { booking_id: 'u1', code: 'BK-U1', voucher_ref: 'EXA-32528', agent_id: 'agV', lead_pax: 'Amanda', lead_phone: null, route_id: 'r_pw',
    pax: { ad: 2 }, pax_total: 2, to_date: '2026-10-11', reason: null, at: '2026-10-11T14:06:00Z', by: null, why_text: 'อัปเกรดเส้นทาง · x', kind: 'upgrade', to_route_id: 'r_tl' };
  const h = load({ ...extra }, { summary: { ...SUMMARY, moved_trips: 3, moved_rows: [...moved, up] } });
  await h.ctx.window.renderTravelSum();
  const s02 = section(h.host.innerHTML, '02');
  assert.match(s02, /เลื่อนวันไปแล้ว 2</);
  assert.match(s02, /อัปเกรดไปแล้ว 1</);
  // §tsUpHide (2026-12-10) · the upgrade is only counted; its row is not drawn (the new route's Manifest shows "⤴ Upgrade จาก …")
  const rows = movedRows02(h.host.innerHTML);
  assert.equal(rows.length, 2, 'the two date moves stay listed');
  assert.equal(rows.find((x) => x.startsWith('u1')), undefined);
  assert.doesNotMatch(s02, /ยอดเงินไปอยู่กับเส้นทางใหม่แล้ว/);
});
