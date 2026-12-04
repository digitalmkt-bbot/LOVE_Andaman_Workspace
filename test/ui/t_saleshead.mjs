// §salesHead · ส่วนหัว By trip (หน้าคอม) แบบเซลล์ (2026-11-28)
//
// owner: "ต้องออกแบบ อันนี้ใหม่ ในฐานะ sale ต้องโชว์ว่า เซลล์นั้นๆต้องเห็นอะไร" → mockup → "สร้างตาม mockup"
// ไม่ต้องใช้ LAD · เทสยัดใบจองเองในวันนี้ · ครึ่งหนึ่งของ Agent เป็นของเซลล์ s_me
// กันอย่าง
//   1 เซลล์ดูอย่างเดียว: การ์ด Agent ของฉัน แทน Boats running · มีแต่ชื่อ Agent ของตัวเอง · แถว "Agent อื่น" ไม่มีชื่อจริง
//   2 ช่อง ลูกค้าของฉัน / ค้างจ่าย / รออนุมัติ แทน Van / Boat / Re-confirm · ไม่มีปุ่ม Import Excel / New booking / + Lock seats
//   3 Seat Lock ขึ้นเฉพาะล็อกของ Agent ตัวเอง · ชื่อ Agent ของเซลล์อื่นไม่หลุดทั้งหัว
//   4 Programmes มีป้าย "ฉัน N"
//   5 แตะ Agent = ตารางเหลือแต่ของ Agent นั้น · แตะ ลูกค้าของฉัน = ไม่มีแถว Agent อื่น
//   6 แอดมิน / บัญชีที่แก้ operations ได้ ยังเห็นหัวเดิม (Boats running · Van · + Lock seats)
//   7 §salesHead3 · owner "เอาออกดีกว่า ไม่สวย" · "พอกรอง มันควรขึ้นแค่ เอเจ้นนั้นๆ ... อันที่ไม่เลือกไม่ต้องขึ้น"
//     ไม่มีปุ่มสลับบนแถววันที่ · กรองตาม Agent = เหลือแต่ทริปที่มีใบของ Agent นั้น · แถวล็อกของ Agent อื่นไม่ขึ้น · ไม่มีแถว Agent อื่น
//   8 §salesRO · owner "เซลล์ยังกดได้" · ปุ่มในแถว (Extra / add-on / จ่าย / รถ ...) กดไม่ได้ · เปิดใบจอง (bookingV2OpenDetail) ยังได้
//   10 §salesRO2 · owner "Compact layer ต้องกดได้" · ปุ่มมุมมอง Classic / Compact / Layer บนหัวยังกดได้
//   9 §salesRO · หน้าใบจองที่เปิดจาก By trip · Edit / Reschedule / Partial / Cancel กดไม่ได้ · ปุ่ม voucher ยังกดได้
import { open, goView } from './_harness.mjs';
let bad = 0;
const ok = m => console.log('  ✓ ' + m), fail = m => { bad++; console.log('  ✗ ' + m); };

async function setup(sales){
  const s = await open({ width: 1990, height: 1000 });
  s.page.on('dialog', d => d.accept());
  await s.page.evaluate((sales) => {
    const pad = n => String(n).padStart(2, '0'), d = new Date(), day = d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
    const ags = SB_AGENTS.filter(a => a && a.id).slice(0, 6);
    ags.forEach((a, i) => { a.sales = (i % 2 === 0) ? 's_me' : 's_other'; });
    const rts = (ROUTES || []).filter(r => r && r.id).slice(0, 3);
    for(let i = 0; i < 12; i++){
      const a = ags[i % ags.length], r = rts[i % rts.length], ad = 1 + (i * 7) % 4;
      SB_BOOKINGS.push({ id: 'ZZH' + i, schemaVer: 2, voucherRef: 'ZZV' + (100 + i), agentId: a.id, leadPax: 'Zz Lead ' + i, hotelName: 'Zz Hotel ' + i,
        status: i === 2 ? 'pending_approval' : 'confirmed', bookingDate: day, total: i === 4 ? 2400 : 0, priceBreakdown: { total: i === 4 ? 2400 : 0 }, ops: {},
        trips: [{ routeId: r.id, date: day, zone: 'PK', bookingMode: 'seat', pax: { ad_fr: ad, chd_fr: 0, inf_fr: 0, foc: 0 }, pickupTime: '07:30', seatSource: { locked: 0, general: ad }, ops: {} }],
        passengers: [{ name: 'Zz Lead ' + i }], addOns: [], adjustments: [], history: [] });
    }
    bookingV2CreateLock({ routeId: rts[0].id, date: day, holderType: 'agent', holderId: ags[0].id, qty: 5 });
    bookingV2CreateLock({ routeId: rts[1].id, date: day, holderType: 'agent', holderId: ags[1].id, qty: 4 });
    window.LA_ME = Object.assign({}, window.LA_ME || {}, sales ? { salesId: 's_me', role: 'staff' } : { salesId: '', role: 'admin' });
    if(sales){ const o = window.laCanEditArea; window.laCanEditArea = a => a === 'operations' ? false : (o ? o(a) : true); }
    window.__zzMine = ags.filter(a => a.sales === 's_me').map(a => a.name);
    window.__zzOther = ags.filter(a => a.sales === 's_other').map(a => a.name);
    window.__zzMineIds = ags.filter(a => a.sales === 's_me').map(a => a.id);
    window.__zzDay = day;
  }, sales);
  await goView(s.page, 'booking', 800);
  await s.page.evaluate(() => { _bkV2.tab = 'bytrip'; _bkV2.filterDate = window.__zzDay; _bkV2.filterRoute = null; bookingV2Render(); });
  await s.page.waitForTimeout(1200);
  return s;
}
const read = page => page.evaluate(() => {
  const V = document.getElementById('view-booking'), H = V.querySelector('.bt-pkh'), T = s => (V.querySelector(s) || {}).textContent || '';
  return { sag: !!V.querySelector('.bt-notice.bt-sag'), boats: !!V.querySelector('.bt-boat.bt-sboat:not(.bt-sag)'), opNotice: !!V.querySelector('.bt-notice:not(.bt-sag)'), boatsOps: !!V.querySelector('.bt-boat:not(.bt-sboat)'),
    prepShown: [...V.querySelectorAll('.bt-sboat .bt-prep, .bt-sboat .bt-avrow')].some(e => getComputedStyle(e).display !== 'none'),
    agNames: [...V.querySelectorAll('.bt-sagl .t:not(.oth) .nm b')].map(b => b.textContent), oth: T('.bt-sagl .t.oth'),
    tiles: [...V.querySelectorAll('[data-stile]')].map(b => b.dataset.stile), van: /Van/.test(T('.bt-mrow')),
    newBtn: !!V.querySelector('.bkv2-newbtn2'), lockBtn: !!V.querySelector('[data-btlock]'),
    lockRows: [...V.querySelectorAll('.bt-slock .bt-lkr .nm')].map(x => x.textContent), chips: V.querySelectorAll('.bt-smine').length,
    head: H ? H.textContent : '', mine: window.__zzMine, other: window.__zzOther,
    agCells: [...V.querySelectorAll('.t2-wrap td.t2-ag')].map(td => td.textContent.trim()).filter(Boolean) };
});

let { page, errors, close } = await setup(true);
let a = await read(page);
if (a.sag && a.boats && !a.opNotice && !a.prepShown && a.agNames.length === 3 && a.agNames.every(n => a.mine.includes(n)) && /Agent อื่น/.test(a.oth)) ok('1 §salesBoats Boats running (เหลือแต่เรือ) + Agent ของฉัน อยู่ช่อง Notice · ' + a.agNames.join(' / ') + ' · มีแถว Agent อื่น');
else fail('1 ' + JSON.stringify({ sag: a.sag, boats: a.boats, opNotice: a.opNotice, prepShown: a.prepShown, agNames: a.agNames, oth: a.oth }));
if (a.tiles.join() === '__mine,__due,__pend' && !a.van && !a.newBtn && !a.lockBtn) ok('2 ช่อง ลูกค้าของฉัน / ค้างจ่าย / รออนุมัติ · ไม่มีปุ่ม Import / New booking / Lock seats');
else fail('2 ' + JSON.stringify({ tiles: a.tiles, van: a.van, newBtn: a.newBtn, lockBtn: a.lockBtn }));
if (a.lockRows.length === 1 && a.lockRows[0].includes(a.mine[0]) && !a.other.some(n => a.head.includes(n))) ok('3 Seat Lock เฉพาะของตัวเอง · ชื่อ Agent เซลล์อื่นไม่อยู่ในหัว');
else fail('3 ' + JSON.stringify({ lockRows: a.lockRows, leak: a.other.filter(n => a.head.includes(n)) }));
if (a.chips >= 1) ok('4 Programmes มีป้าย ฉัน N (' + a.chips + ')'); else fail('4 no chip');
const pick = await page.evaluate(() => window.__zzMineIds[0]);
await page.evaluate(id => bookingV2SalesSetF(id), pick); await page.waitForTimeout(500);
const f1 = await read(page);
await page.evaluate(() => { bookingV2SalesSetF(''); bookingV2SalesSetF('__mine'); }); await page.waitForTimeout(500);
const f2 = await read(page);
if (f1.agCells.length && f1.agCells.every(t => t.includes(a.mine[0])) && f2.agCells.length && f2.agCells.every(t => !/Agent อื่น/.test(t))) ok('5 แตะ Agent = เหลือ ' + f1.agCells.length + ' แถวของ ' + a.mine[0] + ' · ลูกค้าของฉัน = ' + f2.agCells.length + ' แถว ไม่มี Agent อื่น');
else fail('5 ' + JSON.stringify({ f1: f1.agCells, f2: f2.agCells }));
await page.evaluate(() => bookingV2SalesSetF('', true));
await page.waitForTimeout(400);
const sg = await page.evaluate(async () => {
  const V = () => document.getElementById('view-booking');
  const trips = () => [...V().querySelectorAll('.t2-wrap .t2-trip')].length;
  const lkRows = () => [...V().querySelectorAll('.t2-wrap .lkq')].length;
  const allT = trips(), allLk = lkRows();
  const id = window.__zzMineIds[1];   /* an agent of mine with no seat lock */
  const want = new Set(SB_BOOKINGS.filter(b => b.agentId === id && /^ZZH/.test(b.id)).map(b => b.trips[0].routeId)).size;
  bookingV2SalesSetF(id, true); await new Promise(r => setTimeout(r, 600));
  const r = { seg: !!V().querySelector('.bt-sseg, .bt-sfchip'), allT, allLk, fT: trips(), fLk: lkRows(), want,
    oth: [...V().querySelectorAll('.t2-wrap td.t2-ag')].some(td => /Agent อื่น/.test(td.textContent)) };
  bookingV2SalesSetF('', true); await new Promise(r => setTimeout(r, 500));
  r.backT = trips(); return r;
});
if (!sg.seg && sg.fT === sg.want && sg.fT < sg.allT && sg.allLk > 0 && sg.fLk === 0 && !sg.oth && sg.backT === sg.allT)
  ok('7 ไม่มีปุ่มสลับ · กรอง Agent: ทริป ' + sg.allT + ' → ' + sg.fT + ' · แถวล็อก ' + sg.allLk + ' → 0 · ไม่มี Agent อื่น');
else fail('7 ' + JSON.stringify(sg));
const ro = await page.evaluate(async () => {
  window.__zzOpened = []; const o1 = window.bookingV2ExtraAdd, o2 = window.bookingV2OpenDetail;
  window.bookingV2ExtraAdd = id => { window.__zzOpened.push('extra'); };
  window.bookingV2OpenDetail = id => { window.__zzOpened.push('detail'); };
  const wrap = document.querySelector('#view-booking .t2-wrap');
  const fake = document.createElement('button'); fake.setAttribute('onclick', "event.stopPropagation();bookingV2ExtraAdd('ZZH0')"); fake.textContent = '+';
  const fake2 = document.createElement('div'); fake2.setAttribute('onclick', "bookingV2OpenDetail('ZZH0')"); fake2.textContent = 'open';
  wrap.appendChild(fake); wrap.appendChild(fake2);
  fake.click(); fake2.click();
  const rowBtns = [...wrap.querySelectorAll('[onclick]')].filter(b => /bookingV2(ExtraAdd|UpgradeOpen|Reconfirm\(|ZonePickOpen|BoatSelToggle)|vsOpen|vsEditOpen/.test(b.getAttribute('onclick')));
  let leaked = 0; const before = window.__zzOpened.length;
  window.bookingV2ExtraAdd = o1; window.bookingV2OpenDetail = o2; fake.remove(); fake2.remove();
  return { opened: window.__zzOpened, nRowBtns: rowBtns.length };
});
if (ro.opened.join() === 'detail') ok('8 ปุ่ม Extra ในตารางถูกกันไว้ · เปิดใบจองยังได้ (ปุ่มแก้ไขในแถวที่เจอ ' + ro.nRowBtns + ')');
else fail('8 ' + JSON.stringify(ro));
const vw = await page.evaluate(async () => {
  const b = document.querySelector('#view-booking .btc-tg button[data-v="compact"]'); if (!b) return 'no switch';
  b.click(); await new Promise(r => setTimeout(r, 500));
  const on = (document.querySelector('#view-booking .btc-tg button.on') || {}).textContent;
  const c = document.querySelector('#view-booking .btc-tg button[data-v="classic"]'); if (c) c.click(); await new Promise(r => setTimeout(r, 300));
  return on;
});
if (vw === 'Compact') ok('10 ปุ่มมุมมอง Classic / Compact / Layer กดได้'); else fail('10 ' + vw);
const dt = await page.evaluate(async () => {
  bookingV2OpenDetail('ZZH0'); await new Promise(r => setTimeout(r, 900));
  const hit = []; const o = {}; ['bookingV2EditBooking','bookingV2DetailCancel','bkVcCopy'].forEach(n => { o[n] = window[n]; window[n] = () => hit.push(n); });
  const V = document.getElementById('view-booking');
  ['bookingV2EditBooking','bookingV2DetailCancel','bkVcCopy'].forEach(n => { const b = [...V.querySelectorAll('[onclick]')].find(x => x.getAttribute('onclick').indexOf(n + '(') >= 0); if (b) b.click(); else hit.push('missing:' + n); });
  Object.keys(o).forEach(n => window[n] = o[n]);
  if (typeof bookingV2CloseDetail === 'function') bookingV2CloseDetail();
  return hit;
});
if (dt.join() === 'bkVcCopy') ok('9 หน้าใบจอง: Edit / Cancel กดไม่ได้ · voucher copy ยังได้'); else fail('9 ' + JSON.stringify(dt));
const e1 = errors.filter(e => !/favicon|fonts\.|cdnjs|net::ERR|Failed to load resource/.test(e));
if (e1.length) fail('errors ' + e1.slice(0, 3).join(' | '));
await close();

({ page, errors, close } = await setup(false));
a = await read(page);
if (!a.sag && a.boatsOps && !a.boats && a.van && a.lockBtn && !a.chips && !a.tiles.length) ok('6 แอดมินเห็นหัวเดิม (Boats running · Van · + Lock seats)');
else fail('6 ' + JSON.stringify({ sag: a.sag, boats: a.boats, van: a.van, lockBtn: a.lockBtn, chips: a.chips }));
const ad = await page.evaluate(() => { window.__zzX = 0; const o = window.bookingV2ExtraAdd; window.bookingV2ExtraAdd = () => { window.__zzX++; };
  const w = document.querySelector('#view-booking .t2-wrap'), b = document.createElement('button'); b.setAttribute('onclick', "bookingV2ExtraAdd('ZZH0')"); w.appendChild(b); b.click(); b.remove(); window.bookingV2ExtraAdd = o;
  return { x: window.__zzX, seg: !!document.querySelector('.bt-sseg') }; });
if (ad.x === 1 && !ad.seg) ok('6b แอดมินยังกดปุ่มในแถวได้'); else fail('6b ' + JSON.stringify(ad));
await close();
console.log(bad ? `\n  ${bad} FAILED` : '\n  all passed'); process.exit(bad ? 1 : 0);
