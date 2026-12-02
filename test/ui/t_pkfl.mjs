// §pkFl · ตั๋วอุทยาน → Ticket Management · กดตัวเลขในแถวยอดจริงของวัน → แผงรายการ booking หน้าตาเดียวกับ By trip date
//
// ที่มา (2026-12-02) · owner ชี้ FOC ตช แล้วขึ้นแค่ชื่อลำ (§pkFocTip) · "อันนี้รายการที่ขึ้น เราอยากเห็น ให้เหมือนในหน้า by trip date"
// กัน
//   1 กด FOC ตช (แถวทั้งหมด) → แผงขึ้น · หัว "FOC ตช · 4 คน" · แถบลำ Artemis 3 / Zeus 1 · แถว t2-row เฉพาะใบที่มี FOC ตช · ป้ายแดงรวมต่อลำ = ตัวเลขของลำ
//      CSS ของตาราง By trip มาด้วยเอง (ไม่ต้องเคยเปิดหน้า By trip) · กดตัวเลขไม่ไปกรองโปรแกรม (onclick แถว)
//   2 กด รวม ตช → ทุกใบที่มีต่างชาติ · ผลรวมป้ายต่อลำ = ตัวเลขของลำ (ไม่มีเคสปัดเศษในข้อมูลนี้)
//   3 กดช่องเดิมซ้ำ = ปิด · Esc = ปิด · กดแถว → bookingV2OpenDetail(id) แล้วแผงปิด
//   5 (§pkFl2) โหมดเซิร์ฟเวอร์: แถวลำของ pkTkData ไม่มี bks · byNat=false (ops/32 convBoat) → ใบจองมาจาก poBoats · ผลเหมือนข้อ 1
//   4 หน้า By trip date ยังวาด <style id="bkv2-t2-style"> เหมือนเดิม (bookingV2Tab2Style) · ไม่มี error
import { open, goView } from './_harness.mjs';
let bad = 0;
const ok = m => console.log('  ✓ ' + m), fail = m => { bad++; console.log('  ✗ ' + m); };
const { page, errors, close } = await open({ width: 1700, height: 1100 });
await page.evaluate(() => { const L = document.getElementById('la-login'); if (L) L.remove(); });   // ไม่มี backend · ปิดหน้าล็อกอินที่บังการคลิก
await page.evaluate(() => {
  const day = bookingV2LocalYMD(new Date()); window.__day = day;
  TRIPS[day] = TRIPS[day] || {};
  [['b2', 'r4'], ['b6', 'r4'], ['b11', 'r5']].forEach(([b, r]) => { TRIPS[day][b] = { route: r }; });
  let i = 0;
  const mk = (boat, r, pax, o = {}) => { const id = 'ZZFL' + (i++);
    SB_BOOKINGS.push({ id, schemaVer: 2, voucherRef: o.vc || ('VC' + (700 + i)), agentId: o.ag || 'a02', leadPax: o.nm || ('Guest ' + i), leadNationality: o.th ? 'TH' : 'RU',
      hotelName: 'Hotel ' + i, status: 'confirmed', bookingDate: day, total: 0, priceBreakdown: { total: 0 }, ops: { boatId: boat },
      trips: [{ routeId: r, date: day, bookingMode: 'seat', pickupTime: '06:40', seatSource: { locked: 0, general: 1 }, ops: { boatId: boat },
        pax: Object.assign({ ad_fr: 0, ad_th: 0, chd_fr: 0, chd_th: 0, inf_fr: 0, inf_th: 0, foc_fr: 0, foc_th: 0 }, pax) }],
      passengers: [], addOns: [], adjustments: [], history: [] }); return id; };
  mk('b2', 'r4', { ad_fr: 6, foc_fr: 2 }, { vc: 'FOC-A2', nm: 'Anna' });
  mk('b2', 'r4', { ad_fr: 4, chd_fr: 1, foc_fr: 1 }, { vc: 'FOC-A1' });
  mk('b2', 'r4', { ad_fr: 3 });
  mk('b2', 'r4', { ad_th: 2, foc_th: 1 }, { th: 1 });
  mk('b6', 'r4', { ad_fr: 5, foc_fr: 1 }, { vc: 'FOC-Z1' });
  mk('b6', 'r4', { ad_fr: 2, chd_fr: 1 });
  mk('b11', 'r5', { ad_fr: 4 });
  window.__open = []; window.bookingV2OpenDetail = id => window.__open.push(id);
});
await goView(page, 'pok-tublamu', 700);
const H = '#pk-host-tublamu';
await page.evaluate(() => { _poDate = window.__day; _poPier = 'tublamu'; _pkSetFamF = 'all'; renderPierPark('tublamu'); });
await page.waitForTimeout(400);
await page.evaluate((H) => [...document.querySelectorAll(H + ' .pk2-fcs .pk2-fc')].find(b => /Ticket Management/.test(b.textContent)).click(), H);
await page.waitForTimeout(400);
const cell = n => H + ' .pk3-mx tr.fm td:nth-child(' + n + ')';   // 1 = ชื่อ · 2..6 ไทย · 7..11 ตช
const pop = () => page.evaluate(() => { const d = document.getElementById('pkfl-pop'); if (!d) return null;
  const bands = [...d.querySelectorAll('tr.pkfl-band')].map(t => ({ bn: t.querySelector('.pkfl-bn').textContent, fig: +t.querySelector('td.pkfl-bc').textContent }));
  const per = []; let cur = null; d.querySelectorAll('tbody tr').forEach(t => { if (t.classList.contains('pkfl-band')) { cur = { s: 0, vc: [] }; per.push(cur); } else if (cur && t.classList.contains('t2-row')) { cur.s += +t.querySelector('.pkfl-hit').textContent; cur.vc.push(t.querySelector('.t2-vch').textContent); } });
  return { h: d.querySelector('.pkfl-h b').textContent, bands, per, rows: d.querySelectorAll('tr.t2-row').length, css: !!document.getElementById('pkfl-t2-style'), bt: !!document.getElementById('bkv2-t2-style'), fam: _pkSetFamF }; });
// 1
await page.click(cell(10)); await page.waitForTimeout(300);
let a = await pop();
if (a && a.h === 'FOC ตช · 4 คน' && a.bands.map(b => b.bn + ':' + b.fig).join() === 'Artemis:3,Zeus:1' && a.per[0].s === 3 && a.per[1].s === 1 && a.per[0].vc.join() === 'FOC-A2,FOC-A1' && a.per[1].vc.join() === 'FOC-Z1' && a.rows === 3 && a.css && !a.bt && a.fam === 'all')
  ok('1 FOC ตช → แผง 4 คน · Artemis 3 (FOC-A2 2, FOC-A1 1) · Zeus 1 · CSS By trip มาเอง · ไม่กรองโปรแกรม'); else fail('1 ' + JSON.stringify(a));
// 2
await page.click(cell(11)); await page.waitForTimeout(300);
a = await pop();
const figs = await page.evaluate(() => pk3Flat().map(x => ({ n: x.B.boat.name, v: (x.B.pax8.ad_fr || 0) + (x.B.pax8.chd_fr || 0) + (x.B.pax8.inf_fr || 0) + (x.B.pax8.foc_fr || 0) })).filter(x => x.v));
if (a && /^รวม ตช · \d+ คน$/.test(a.h) && a.bands.length === figs.length && a.bands.every((b, i) => { const f = figs.find(x => x.n === b.bn); return f && b.fig === f.v && a.per[i].s === f.v; }) && a.rows === 6)
  ok('2 รวม ตช → ' + a.bands.map(b => b.bn + ' ' + b.fig).join(' · ') + ' · 6 ใบ · ผลรวมรายใบ = ตัวเลขลำ'); else fail('2 ' + JSON.stringify({ a, figs }));
// 3
await page.click(cell(11)); await page.waitForTimeout(200);
const closedSame = !(await pop());
await page.click(cell(10)); await page.waitForTimeout(200); await page.keyboard.press('Escape'); await page.waitForTimeout(150);
const closedEsc = !(await pop());
await page.click(cell(10)); await page.waitForTimeout(200);
await page.click('#pkfl-pop tr.t2-row'); await page.waitForTimeout(200);
const opened = await page.evaluate(() => window.__open.slice());
if (closedSame && closedEsc && opened.length === 1 && /^ZZFL/.test(opened[0]) && !(await pop())) ok('3 กดซ้ำ/ Esc ปิด · กดแถว → เปิดใบจอง ' + opened[0] + ' แผงปิด'); else fail('3 ' + JSON.stringify({ closedSame, closedEsc, opened }));
// 5 (§pkFl2) server-shaped boat rows (ops/32 convBoat): no bks, byNat false
await page.evaluate(() => { const L = window.pkTkData; window.pkTkData = function () { const r = L.apply(this, arguments); r.forEach(g => g.boats.forEach(B => { delete B.bks; B.byNat = false; })); return r; }; renderPierPark('tublamu'); });
await page.waitForTimeout(300);
await page.click(cell(10)); await page.waitForTimeout(300);
a = await pop();
if (a && a.h === 'FOC ตช · 4 คน' && a.bands.map(b => b.bn + ':' + b.fig).join() === 'Artemis:3,Zeus:1' && a.per[0].s === 3 && a.per[1].s === 1 && a.rows === 3)
  ok('5 แถวลำแบบเซิร์ฟเวอร์ (ไม่มี bks) → ยังได้ Artemis 3 / Zeus 1 · 3 ใบ'); else fail('5 ' + JSON.stringify(a));
await page.keyboard.press('Escape');
// 4
await page.evaluate(() => { const el = document.querySelector('.nav-item[data-view="booking"]'); nav(el); });
await page.waitForTimeout(600);
await page.evaluate(() => { _bkV2.tab = 'bytrip'; _bkV2.filterDate = window.__day; bookingV2Render(); });
await page.waitForTimeout(900);
const bt = await page.evaluate(() => ({ st: !!document.querySelector('#view-booking style#bkv2-t2-style'), rows: document.querySelectorAll('#view-booking tr.t2-row').length }));
if (bt.st && bt.rows >= 7 && errors.length === 0) ok('4 By trip date ยังวาด style + ' + bt.rows + ' แถว · ไม่มี error'); else fail('4 ' + JSON.stringify({ bt, errors }));
await close();
console.log(bad ? `\n${bad} FAIL` : '\nALL PASS');
process.exit(bad ? 1 : 0);
