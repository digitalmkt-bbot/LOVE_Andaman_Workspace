// §pckHi · Pier Check-in · the searched text is marked on the rows that are left (owner 2026-12-29 "ให้ขึ้นไฮไลต์ด้วยได้ไหม")
//   1 voucher · 2 phone · 3 a guest name folded behind the lead is shown and marked · 4 plate typed without the space
//   5 only searched fields are marked (not pax / time) · 6 ✕ clears the marks · both views
// SHOT=<dir> saves pictures
import { open } from './_harness.mjs';
let bad = 0;
const ok = m => console.log('  ✓ ' + m), fail = m => { bad++; console.log('  ✗ ' + m); };
const { page, errors, close } = await open({ width: 1700, height: 900 });
await page.evaluate(() => {
  document.querySelectorAll('[id^=la-login]').forEach(x => x.remove());
  const D = '2027-02-18', Z = BOATS.find(b => /^Zeus/i.test(b.name)) || BOATS[0], V = { id: 'vh-test', type: 'van', active: true }; const g0 = window.vehGet; window.vehGet = id => id === V.id ? V : g0(id);
  V.name = 'Love8'; V.plate = '30 2316'; V.driver = 'พี่หนุ่ม';
  SB_BOOKINGS.length = 0;
  const mk = (i, vc, name, ph, hotel, more) => SB_BOOKINGS.push({ id: 'BK-H' + i, schemaVer: 2, status: 'confirmed', agentId: SB_AGENTS[i].id, leadPax: name, leadPhone: ph, voucherRef: vc, hotelName: hotel, roomNo: '52' + i, pickupArea: 'Phuket Town',
    bookingDate: '2026-12-12', createdAt: '2026-12-12T10:38:39Z', passengers: (more || []).map(n => ({ name: n })), history: [], total: 0,
    trips: [{ routeId: 'r4', date: D, bookingMode: 'seat', pax: { ad: 2 }, zone: 'PK', pickupTime: '06:00', ops: { boatId: Z.id, vanId: V.id, vanGroup: 1 } }], ops: { boatId: Z.id, vanId: V.id, vanGroup: 1 } });
  mk(1, 'UJN852186', 'Sample Anan', '91-8146097563', 'Merlin Hotel');
  mk(2, 'VC-700100', 'Sample Benja', '081-852-1860', 'Dalbit Heaven', ['Guest Two', 'Guest Three', 'Guest Four', 'Guest Five', 'Guest Zeta']);
  mk(3, 'VC-700200', 'Sample Chai', '089-111-0600', 'Merlin Beach');
  nav(document.querySelector('.nav-item[data-view="piercheckin"]'));
  _pckDate = D; _pckPier = ''; renderPierCheckin();
});
await page.waitForTimeout(500);
const search = async (q, view) => {
  await page.evaluate(v => pckSetView(v), view);
  await page.fill('#pck-q', q); await page.waitForTimeout(1500);   // typing waits 200 ms, then §ckOneDraw may hold the draw
  return page.evaluate(() => { const h = CSS.highlights.get('pck-q'); return { m: h ? [...h].map(r => [r.toString(), (r.startContainer.parentElement.className || '').split(' ')[0]]) : [], live: h ? [...h].every(r => r.startContainer.isConnected) : true, rows: document.querySelectorAll('#piercheckin-host tr.ck-row').length }; });
};
const J = JSON.stringify, shot = async n => { if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT + '/' + n + '.png' }); };
for (const v of ['card', 'sheet']) {
  let a = await search('5218', v); await shot(v + '-voucher');
  if (a.rows === 1 && J(a.m) === J([['5218', 'ck-vch']]) && a.live) ok(v + ' 1 voucher'); else fail(v + ' 1 ' + J(a));
  a = await search('852-18', v);
  if (a.rows === 1 && J(a.m) === J([['852-18', 'ck-tel']])) ok(v + ' 2 phone'); else fail(v + ' 2 ' + J(a));
  a = await search('zeta', v); await shot(v + '-guest');
  if (a.rows === 1 && J(a.m) === J([['Zeta', 'pck-gsub']])) ok(v + ' 3 folded guest shown and marked'); else fail(v + ' 3 ' + J(a));
  a = await search('302316', v); await shot(v + '-plate');
  if (a.rows === 3 && a.m.length >= 1 && a.m.every(x => x[0] === '30 2316')) ok(v + ' 4 plate without the space'); else fail(v + ' 4 ' + J(a));
  a = await search('06', v);
  if (a.m.length && a.m.every(x => x[1] === 'ck-tel')) ok(v + ' 5 time 06:00 not marked'); else fail(v + ' 5 ' + J(a));
  a = await search('merlin', v); await shot(v + '-hotel');
  if (a.rows === 2 && a.m.length === 2) ok(v + ' hotel, two rows'); else fail(v + ' hotel ' + J(a));
  await page.click('.pck-qx'); await page.waitForTimeout(300);
  const c = await page.evaluate(() => CSS.highlights.has('pck-q')); if (!c) ok(v + ' 6 ✕ clears'); else fail(v + ' 6');
}
const e1 = errors.filter(e => !/favicon|fonts\.|cdnjs|net::ERR|Failed to load resource/.test(e));
if (e1.length) fail('errors ' + J(e1.slice(0, 4))); else ok('no page errors');
await close(); process.exit(bad ? 1 : 0);
