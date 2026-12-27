// §rcImgW · ใบ Re-confirm · รูป (Copy image / Save PNG) จากโทรศัพท์ต้องเหมือนจากคอม
//
// ที่มา (27 ธ.ค. 2026) · รูป Andaman Sunday 28 Dec ที่ copy จากโทรศัพท์ Special request ขาด คอลัมน์ Payment หาย
// กัน
//   1 คอม 1600 · คอมจอเล็ก 1200 · iPhone ได้รูปกว้างเท่ากัน ไม่มีตารางล้นใบ และจอไม่ค้าง body.shot
//   2 เปิด Driver & phone ก็ไม่ล้น
//   3 บนจอ iPhone ใบ Desktop เห็นครบถึงคอลัมน์ Payment
//   4 iPhone ผืนรูปไม่เกิน 16.7 ล้านพิกเซล · คอม 3 เท่า
//   5 ใบ Mobile ยังกว้าง 390
import { open } from './_harness.mjs';
let bad = 0;
const ok = m => console.log('  ✓ ' + m), fail = m => { bad++; console.log('  ✗ ' + m); };
const { page, close } = await open({ width: 1600, height: 1100 });
const html = await page.evaluate(() => {
  const S = (ro, v, lead, phone, ad, chd, inf, time, hotel, room, zone, plate, addon, special) => ({ routeId: ro, bk: { id: v, voucherRef: v }, D: {
    agentName: 'Andaman Sunday', voucher: v, lead, phone, ad, chd, inf, foc: 0, pax: ad + chd + inf, time, hotel, room, zone, addon, special, alt: [],
    van: plate ? { id: 'v' + plate, plate, name: plate, drv: 'Somchai Jaidee', tel: '081-234-5678' } : null } });
  const [A, B, C] = ROUTES.slice(0, 3).map(r => r.id);
  const L = 'Longtail join', T = 'Thavorn Palm Beach Resort';
  const rows = [
    S(A, 'AS-CST-2026-120126', 'SAMPLE GUEST ONE', '209', 2, 1, 0, '05:45-06:00', 'Crest Resort and Pool Villas', '209', 'Tritrang', '31-8741', '', 'EN · ⚠ No mushroom ×2 · 2pax No mushroom Pickup location: Crest Resort'),
    S(A, 'AS-PMK-2026-120021', 'Sample Gianfranco', '+390000000000', 4, 0, 0, '06:00-06:15', 'Pamookkoo Resort', '', 'Kata', '31-7210', '', 'EN'),
    S(B, 'AS-BYP-2026-120024', 'Sample', '+4900000000000', 2, 0, 0, '05:00 a.m.', 'Beyond Patong', '2301', 'Patong', '', '', 'RU'),
    S(B, 'AS-IDG-2026-120116', 'Sample St Germain, Sample Albassam', '+1 000 000 0000', 2, 0, 0, '05:00 a.m.', 'Hotel Indigo Patong', '228', 'Patong', '30-9348', '', 'EN'),
    S(C, 'AS-LMD-2026-120044', 'Sample Yin Angela', '+85200000000', 4, 0, 0, '07:50 a.m.', 'Le Méridien Phuket Mai Khao', '6405', 'Maikhao', '31-6387', L, 'EN'),
    S(C, 'AS-PMK-2026-120014', 'Sample Aho', '+46 00 000 00 00', 3, 0, 2, '08:20 a.m.', 'Pamookkoo Resort', '3407', 'Kata', '31-6992', L, 'EN · เคสนี้ 2 inf คือเด็กโต เก็บค่าอุทยาน ค่ารถ และค่าอาหาร เพิ่ม 1200 รอโอน'),
    ...Array.from({ length: 9 }, (_, i) => S(C, 'AS-TVP-2026-12009' + i, 'Sample Barsem Guest', '+447000000000', 2, 1, 0, '08:30 a.m.', T, '3121', 'Karon', '31-8158', L, 'Veg×2 · EN · Pickup location: Thavorn Palm lobby')),
  ];
  _rcDate = '2026-12-28';
  const keep = [_rcActiveRows, _rcRowData, _rcAgentKey, _rcPickedOf, window.open];
  let cap = '';
  _rcActiveRows = () => rows; _rcRowData = r => r.D; _rcAgentKey = () => 'k'; _rcPickedOf = () => null;
  window.open = () => ({ document: { open() {}, write(h) { cap += h; }, close() {} } });
  rcSheet('k');
  [_rcActiveRows, _rcRowData, _rcAgentKey, _rcPickedOf, window.open] = keep;
  return cap;
});
const IPHONE = { viewport: { width: 390, height: 844 }, screen: { width: 390, height: 844 }, isMobile: true, hasTouch: true,
  userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1' };
const run = async (opt, drv, mob) => {
  const cx = await page.context().browser().newContext(opt), p = await cx.newPage();
  await p.setContent(html); await p.waitForTimeout(300);
  const r = await p.evaluate(async ([drvOn, m]) => {
    vw(m ? 'm' : 'd'); drv(!!drvOn);
    const over = () => Math.max(...[...document.querySelectorAll('.gt')].map(t => Math.round(t.getBoundingClientRect().right - document.querySelector('#sheet-d .bd').getBoundingClientRect().right + 24)));
    const out = { layout: innerWidth, screenOver: over() };
    window.html2canvas = (e, o) => {
      o.onclone(document); Object.assign(out, { w: e.offsetWidth, h: e.offsetHeight, over: over(), scale: o.scale, ww: o.windowWidth });
      document.body.classList.remove('shot');
      const c = document.createElement('canvas'); c.width = c.height = 1; return Promise.resolve(c);
    };
    const o = shotOpt(cur()); out.stuck = document.body.classList.contains('shot');
    await blob(); return out;
  }, [drv, mob]);
  await cx.close(); return r;
};
const pc = await run({ viewport: { width: 1600, height: 900 } }), nb = await run({ viewport: { width: 1200, height: 800 } }), ip = await run(IPHONE);
const all = [pc, nb, ip];
if (all.every(x => x.w === pc.w && x.w >= 1440 && x.over <= 0 && x.ww > x.w && !x.stuck)) ok(`1 คอม · จอเล็ก · iPhone ถ่ายที่ ${pc.w}px เท่ากัน ตารางไม่ล้น`); else fail('1 ' + JSON.stringify(all));
const d = await run({ viewport: { width: 1600, height: 900 } }, 1), di = await run(IPHONE, 1);
if (d.over <= 0 && di.over <= 0 && d.w === di.w) ok(`2 เปิดคนขับ ${d.w}px ไม่ล้น`); else fail('2 ' + JSON.stringify({ d, di }));
if (ip.screenOver <= 0) ok('3 บนจอ iPhone ใบ Desktop ไม่ขาด'); else fail('3 ' + JSON.stringify(ip));
if (pc.scale === 3 && ip.w * ip.h * ip.scale ** 2 <= 16777216) ok(`4 คอม 3 เท่า · iPhone ${ip.scale.toFixed(2)} เท่า`); else fail('4 ' + JSON.stringify({ pc, ip }));
const m = await run(IPHONE, 0, 1);
if (m.w === 390) ok('5 ใบ Mobile 390px เหมือนเดิม'); else fail('5 ' + JSON.stringify(m));
await close(); console.log(bad ? `\n  ${bad} FAILED` : '\n  all passed'); process.exit(bad ? 1 : 0);
