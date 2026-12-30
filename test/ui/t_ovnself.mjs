// §ovnBackTxt · overnight guests: Pier Check-in and the guide sheet say "กลับเอง" or the day they come back, never a blank (pier, 2026-12-30)
// SHOT=<dir> saves pictures
import { open } from './_harness.mjs';
let bad = 0;
const ok = m => console.log('  ✓ ' + m), fail = m => { bad++; console.log('  ✗ ' + m); };
const { page, errors, close } = await open({ width: 1700, height: 900 });
await page.evaluate(() => {
  document.querySelectorAll('[id^=la-login]').forEach(x => x.remove());
  const D = '2026-12-30', Z = BOATS.find(b => /^Hermetis/i.test(b.name)) || BOATS[0], V = { id: 'vh-test', type: 'van', active: true, name: 'Love2', plate: '31-6665', driver: 'เต้' };
  const g0 = window.vehGet; window.vehGet = id => id === V.id ? V : g0(id);
  SB_BOOKINGS.length = 0;
  const mk = (i, vc, name, hotel, area, ovn, back) => SB_BOOKINGS.push({ id: 'BK-O' + i, schemaVer: 2, status: 'confirmed', agentId: SB_AGENTS[i].id, leadPax: name, leadPhone: '081-000-000' + i, voucherRef: vc, hotelName: hotel, pickupArea: area,
    bookingDate: '2026-12-12', createdAt: '2026-12-12T10:38:39Z', passengers: [], history: [], total: 0, guides: { english: true },
    trips: [{ routeId: 'r10', date: D, bookingMode: 'seat', pax: { ad: 2 }, zone: 'PK', pickupTime: '07:45-08:00', ovn: ovn || null, ovnReturnDate: back || '', ops: { boatId: Z.id, vanId: V.id, vanGroup: 6 } }], ops: { boatId: Z.id, vanId: V.id, vanGroup: 6 } });
  mk(1, 'SAMPLE-1001', 'Sample Self', 'Hotel One Old Town', 'Phuket Town', 'self');
  mk(2, 'SAMPLE-1002', 'Sample Return', 'Hotel Two Karon', 'Karon', 'return', '2027-01-02');
  mk(3, 'SAMPLE-1003', 'Sample Daytrip', 'Hotel Three Kata', 'Kata');
  nav(document.querySelector('.nav-item[data-view="piercheckin"]'));
  _pckDate = D; _pckPier = ''; renderPierCheckin();
});
await page.waitForTimeout(600);
for (const v of ['card', 'sheet']) {
  await page.evaluate(x => pckSetView(x), v); await page.waitForTimeout(500);
  const a = await page.evaluate(() => [...document.querySelectorAll('#piercheckin-host .pck-drop')].map(x => [x.textContent.trim(), x.className, x.title]));
  if (a.length === 2 && a.some(x => x[0] === '🌙 ค้างเกาะ · กลับเอง' && / own/.test(x[1]) && /กลับเอง/.test(x[2])) && a.some(x => x[0] === '🌙 ค้างเกาะ · กลับ 2 ม.ค.' && !/ own/.test(x[1]))) ok(v + ' says how each one comes back'); else fail(v + ' ' + JSON.stringify(a));
  if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT + '/' + v + '.png' });
}
const html = await page.evaluate(() => { let h = ''; const o = window.open; window.open = () => ({ document: { open(){}, write(x){ h += x; }, close(){} }, focus(){}, print(){}, addEventListener(){} }); try { pckGuideJobOrder((BOATS.find(b => /^Hermetis/i.test(b.name)) || BOATS[0]).id); } finally { window.open = o; } return h || [...document.querySelectorAll('iframe')].map(f => f.srcdoc || '').join(''); });
const lines = [...html.matchAll(/<span class="drp[^>]*>([^<]*)</g)].map(m => m[1]);
if (lines.includes('🌙 ค้างเกาะ · กลับเอง') && lines.includes('🌙 ค้างเกาะ · กลับ 2 ม.ค.')) ok('guide sheet the same'); else fail('guide ' + html.length + JSON.stringify(lines));
if (process.env.SHOT && html) (await import('node:fs')).writeFileSync(process.env.SHOT + '/guide.html', html);
const e1 = errors.filter(e => !/favicon|fonts\.|cdnjs|net::ERR|Failed to load resource/.test(e));
if (e1.length) fail('errors ' + JSON.stringify(e1.slice(0, 4))); else ok('no page errors');
await close(); process.exit(bad ? 1 : 0);
