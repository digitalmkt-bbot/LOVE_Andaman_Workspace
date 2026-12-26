// §chpRoute · Charter Price โหมด "จัดเส้นทางเอง" · js/17c-charter-route.js
//
// กันเจ็ดอย่าง
//   1 น้ำมัน = (ระยะทางรวม + CHR_FIX_KM) × ลิตรต่อกม.ของเรือ × ราคาน้ำมัน แล้วหัก VAT ซื้อ
//   2 ค่าอุทยานนับอุทยานละครั้ง แยกราคาต่างชาติ/ไทย ผู้ใหญ่/เด็ก
//   3 ค่าขึ้นเกาะของจุดแวะ: เปิดแล้วต้นทุนเพิ่มเท่าราคา × คน · ปิดแล้วหาย
//   4 ค่ารถ: Khaolak → Panwa 3,000 ต่อคัน · ท่า Tub Lamu ไม่มีค่าเรือเทียบท่า
//   5 แก้ระยะทางรวมเองได้ และกลับเป็นอัตโนมัติได้
//   6 กลับโหมด "โปรแกรมที่มี" แล้วได้ต้นทุนของแผนเหมือนเดิม · แผนต้นทุนที่บันทึกไว้ไม่ถูกแก้
//   7 ไม่มี error บนหน้า
import { open } from './_harness.mjs';

let bad = 0;
const ok   = m => console.log('  ✓ ' + m);
const fail = m => { bad++; console.log('  ✗ ' + m); };

const { page, errors, close } = await open({ blob: process.env.LAD, width: 1600, height: 1000 });
const R = await page.evaluate(async () => {
  const W = ms => new Promise(z => setTimeout(z, ms));
  const lg = document.getElementById('la-login'); if (lg) lg.remove();
  const rt = ROUTES.filter(r => r.pier === 'panwa')[0];
  const p0 = ctBlankPlan('Route test'); p0.famId = rt.id; p0.cap = 38; p0.fuel = 40;
  ctPlansSave([p0]);
  const before = JSON.stringify(ctPlans()), tplBefore = JSON.stringify(ctTpl());
  nav(document.querySelector('.nav-item[data-view="charterprice"]')); await W(300);
  const out = {};
  _chp.adFR = 10; _chp.chFR = 2; _chp.adTH = 4; _chp.chTH = 1; _chp.touched = true; _chp.vz = 'PK'; chpRender();
  const base = chpCompute().cost;
  document.querySelectorAll('#chr-mode button')[1].click(); await W(30);
  out.modeOn = chrOn() && !!document.getElementById('chr-list') && !document.getElementById('chp-pid');
  ['hongkb', 'ppdon', 'maya'].forEach(chrAdd);
  const boat = BOATS.filter(b => b.name === 'Oceanus')[0];
  let X = chpCompute();
  const cls = chpClasses(X.pl, chpOwn(X.pl)).filter(c => c.boats.some(z => z.id === boat.id))[0];
  _chp.bcls = cls.key; _chp.pick = boat.id; chpRender(); X = chpCompute();
  const row = id => (X.C.rows.filter(r => r.id === id)[0] || { net: 0 }).net, Rv = ctVatR(X.T);
  // 1 · fuel
  const km = chrKm(), lit = Math.round((km + CHR_FIX_KM) * CHR_RATE.oceanus * (1 + CHR_FUEL_SAFE / 100));
  out.fuel = X.boat.id === boat.id && Math.abs(row('fuel') - lit * 40 * (1 - Rv)) < 1 && km > 100 && km < 160;
  // 2 · parks: Than Bok Khorani + Phi Phi, each once
  out.park = Math.abs(row('park') - (10 * 700 + 2 * 350 + 4 * 80 + 1 * 40)) < 0.01;
  // 3 · landing fee
  const c0 = X.cost; chrLf(1, true); chrLfSet(1, 'fr', 30); chrLfSet(1, 'th', 20); X = chpCompute();
  out.landOn = Math.abs((X.cost - c0) - (12 * 30 + 5 * 20)) < 0.01;
  chrLf(1, false); X = chpCompute(); out.landOff = Math.abs(X.cost - c0) < 0.01;
  // 4 · van by pier × zone, no pier fee at Tub Lamu
  out.vanPK = X.van && X.van.rate === 1800; _chp.vz = 'KL'; X = chpCompute(); out.vanKL = X.van && X.van.rate === 3000;
  out.pierPanwa = row('pier') > 0;
  chrPier('tublamu'); chrAdd('sim4'); X = chpCompute();
  out.tublamu = !(X.C.rows.some(r => r.id === 'pier' && r.net > 0)) && X.van.rate === 3000 && chrSt().stops.length === 1;
  // 5 · distance override
  const auto = chrKm(); chrKmSet(200); out.kmSet = chrKm() === 200; chrKmEdit(0); out.kmAuto = chrKm() === auto;
  // overnight-only lines never counted
  out.noOvernight = !X.C.rows.some(r => /ที่พัก|ต้นไทร/.test(r.l) && r.net > 0);
  // 8 · §chrRent · rented boat priced per programme only: rent comes up, owner-paid lines drop, typed rent wins, normal mode untouched
  { const rb = X.boat, keep = ctRentAll(), all = JSON.parse(JSON.stringify(keep)), own0 = rb.ownership;
    all[rb.id] = { on:1, day:{ on:1, amt:0, rt:{ zz1:20000, zz2:26000 }, ex:{ fuel:1, cap:1, crew:1, dep:1 } } };
    const bid0 = _chp.boatId; _chp.boatId = rb.id;
    ctRentAllSave(all); chpRender(); let Y = chpCompute();
    const row = Y.C.rows.find(r => r.id === 'rent');
    out.rentUp = !!row && row.amt === 26000 && !Y.C.rows.some(r => r.id === 'fuel' || r.id === 'cap' || r.id === 'dep') && !!document.getElementById('chr-rent-in');
    chrRentSet(rb.id, 18000); Y = chpCompute(); out.rentTyped = Y.C.rows.find(r => r.id === 'rent').amt === 18000;
    chrRentSet(rb.id, ''); out.rentPlain = ctRentFor(rb.id, '', '') === null && ctRentFor(rb.id, '', 'zz1').perTrip === 20000;
    ctRentAllSave(keep); rb.ownership = own0; _chp.boatId = bid0; chpRender(); }
  // 9 · §chrParkOff · two stops of one park: charged once, second tag says same park, each can be switched off
  { const px0 = [_chp.adFR, _chp.chFR, _chp.adTH, _chp.chTH]; chrPier('panwa'); ['jbond', 'panak'].forEach(chrAdd); _chp.adFR = 10; _chp.chFR = 0; _chp.adTH = 0; _chp.chTH = 0; chpRender();
    const pk = () => { const r = chpCompute().C.rows.find(r => r.id === 'park'); return r ? Math.round(r.amt) : 0; };
    const one = pk(), tags = [...document.querySelectorAll('#chr-list [data-pk]')].map(b => b.className);
    out.parkOnce = one === 3000 && tags.length === 2 && /dup/.test(tags[1]) && !/dup|off/.test(tags[0]);
    document.querySelector('#chr-list [data-pk="0"]').click(); await W(30);
    const stillOne = pk(); document.querySelector('#chr-list [data-pk="1"]').click(); await W(30);
    out.parkOff = stillOne === 3000 && pk() === 0;
    [_chp.adFR, _chp.chFR, _chp.adTH, _chp.chTH] = px0; chrPier('tublamu'); chpRender(); }
  // 6 · back to programmes
  document.querySelectorAll('#chr-mode button')[0].click(); await W(30);
  _chp.vz = 'PK'; chpRender();
  out.back = !chrOn() && !!document.getElementById('chp-pid') && Math.abs(chpCompute().cost - base) < 0.01;
  out.untouched = JSON.stringify(ctPlans()) === before && JSON.stringify(ctTpl()) === tplBefore;
  return out;
});
[['modeOn', 'ปุ่ม จัดเส้นทางเอง เปิดกล่องจุดแวะแทนช่องโปรแกรม'], ['fuel', '1 น้ำมัน = (กม. + ส่วนคงที่) × อัตราของเรือ'], ['park', '2 ค่าอุทยานนับอุทยานละครั้ง 4 ราคา'],
 ['landOn', '3 ค่าขึ้นเกาะเปิดแล้วเพิ่มเท่าราคา × คน'], ['landOff', '3 ค่าขึ้นเกาะปิดแล้วหาย'], ['vanPK', '4 รถ Phuket → Panwa 1,800'], ['vanKL', '4 รถ Khaolak → Panwa 3,000'],
 ['pierPanwa', '4 ท่า Panwa มีค่าเรือเทียบท่า'], ['tublamu', '4 ท่า Tub Lamu ไม่มีค่าเรือเทียบท่า · เปลี่ยนท่าแล้วล้างจุดแวะ'], ['kmSet', '5 แก้ระยะทางรวมเอง'], ['kmAuto', '5 กลับเป็นระยะอัตโนมัติ'],
 ['noOvernight', 'บรรทัดของทริปค้างคืนไม่ถูกคิด'], ['rentUp', '8 เรือเช่าที่มีแต่ราคาตามโปรแกรม: ค่าเช่าขึ้น น้ำมัน กัปตัน ค่าเสื่อม หาย'], ['rentTyped', '8 พิมพ์ค่าเช่าเองได้'], ['rentPlain', '8 โหมดปกติได้ค่าเช่าตัวเดิม'], ['parkOnce', '9 สองจุดในอุทยานเดียวกันคิดครั้งเดียว จุดที่สองขึ้นป้ายอุทยานเดียวกัน'], ['parkOff', '9 กดป้ายปิดค่าอุทยานได้ทีละจุด ปิดครบ = ไม่คิด'], ['back', '6 กลับโหมดโปรแกรมที่มี ได้ต้นทุนเดิม'], ['untouched', '6 แผนและสูตรกลางที่บันทึกไว้ไม่ถูกแก้']]
  .forEach(([k, m]) => R[k] ? ok(m) : fail(m));
const errs = errors.filter(e => !/XLSX|cdnjs|Failed to load resource|ERR_/.test(e));
errs.length ? fail('7 error บนหน้า: ' + errs.join(' | ')) : ok('7 ไม่มี error บนหน้า');
await close();
process.exit(bad ? 1 : 0);
