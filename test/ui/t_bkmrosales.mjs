// §bkMroSales · By trip บนมือถือ แบบ Sales (2026-11-28)
//
// owner: "ขอ Idea By trip date ที่ขึ้นในหน้าของ โทรศัพท์ · sales อยากเห็นว่าวันนี้มี ลค ใครส่งบ้าง เป็น Agent อะไร กี่คน"
//        → "น่าจะต้องเห็นทั้งหมด แต่ชื่อ Agent จะขึ้นเฉพาะของ Sales" · "ไม่เห็นปุ่ม ตม" · "เห็นสถานะค้างจ่าย" · "ทำเลย"
//        → "ดีเทลทุกอย่างเห็นเหมือนกัน แค่ไม่เห็นชื่อ Agent ของ Sale ท่านอื่น"
//
// ไม่ต้องใช้ LAD · เทสยัดใบจองเองในวันนี้ (12 ใบ · 6 เอเจนต์ · ครึ่งหนึ่งเป็นของเซลล์ s_me)
// กันหกอย่าง
//   1 บัญชีผูกเซลล์ + ดูอย่างเดียว + จอแคบ = ช่องที่ 3 เป็น Agent · มีการ์ด Agents · Boats running แบบเหลือแต่เรือ (§salesBoats)
//   2 ทุกใบมีชื่อลูกค้า voucher ค้างจ่าย · ของตัวเองมีป้ายสีชื่อ Agent · ของเซลล์อื่นป้ายเป็น "Agent อื่น" ชื่อ Agent จริงไม่หลุด
//   3 แตะ Agent ในการ์ด Agents = กรองเหลือใบของ Agent นั้น · "Agent ของฉัน" = เหลือแต่ของตัวเอง
//   4 เรียงตาม Agent = การ์ดหัวเป็นชื่อ Agent · "Agent อื่น" อยู่ท้ายสุด
//   5 แผ่นรายละเอียดของเซลล์อื่นมีรายชื่อ + ชำระเงิน แต่เอเจนต์ = "Agent อื่น" · ไม่มีห้อง
//   6 บัญชีดูอย่างเดียวที่ไม่ผูกเซลล์ ยังเหมือนเดิม (ช่องที่ 3 = ลำ · ไม่มีการ์ด Agents)
//   7 §bkMroBrand · แถบ LOVE ANDAMAN ไม่ลอยค้าง: ไม่มีแถบ fixed · ชื่อแบรนด์อยู่บนสุดของ .main แล้วเลื่อนหายไปพร้อมเนื้อหา
//   (owner มือถือจริง: "แถบ Love andaman บนสุด จะลอย และบัง")
import { open, goView } from './_harness.mjs';
let bad = 0;
const ok = m => console.log('  ✓ ' + m), fail = m => { bad++; console.log('  ✗ ' + m); };

async function setup(sales){
  const s = await open({ width: 390, height: 844 });
  s.page.on('dialog', d => d.accept());
  await s.page.evaluate((sales) => {
    const pad = n => String(n).padStart(2, '0'), d = new Date(), day = d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
    const ags = SB_AGENTS.filter(a => a && a.id).slice(0, 6);
    ags.forEach((a, i) => { a.sales = (i % 2 === 0) ? 's_me' : 's_other'; });
    const rts = (ROUTES || []).filter(r => r && r.id).slice(0, 3);
    for(let i = 0; i < 12; i++){
      const a = ags[i % ags.length], r = rts[i % rts.length], ad = 1 + (i * 7) % 4;
      SB_BOOKINGS.push({ id: 'ZZS' + i, schemaVer: 2, voucherRef: 'ZZV' + (100 + i), agentId: a.id, leadPax: 'Zz Lead ' + i, leadNationality: 'CN', hotelName: 'Zz Hotel ' + i,
        roomNumber: '1' + i, status: 'confirmed', bookingDate: day, total: 2400, priceBreakdown: { total: 2400 }, ops: {},
        trips: [{ routeId: r.id, date: day, zone: 'PK', bookingMode: 'seat', pax: { ad_fr: ad, chd_fr: 0, inf_fr: 0, foc: 0, ad: ad }, pickupTime: '07:30', seatSource: { locked: 0, general: ad }, ops: {} }],
        passengers: [{ name: 'Zz Lead ' + i, nationality: 'CN' }], addOns: [], adjustments: [], history: [] });
    }
    window.__bkMroForce = true;
    window.LA_ME = Object.assign({}, window.LA_ME || {}, sales ? { salesId: 's_me', role: 'staff' } : { salesId: '', role: 'staff' });
    window.__zzMine = ags.filter(a => a.sales === 's_me').map(a => a.name);
    window.__zzDay = day;
  }, sales);
  await goView(s.page, 'booking', 800);
  await s.page.evaluate(() => { _bkV2.tab = 'bytrip'; _bkV2.filterDate = window.__zzDay; _bkV2.filterRoute = null; bookingV2Render(); });
  await s.page.waitForTimeout(1500);
  return s;
}
const read = page => page.evaluate(() => {
  const L = document.querySelector('.bk-mro-l');
  const cards = L ? [...L.querySelectorAll('.bk-mro-c')].map(c => ({ nm: (c.getAttribute('aria-label') || '').split(' · ').pop(), ag: ((c.querySelector('.ag') || {}).textContent || '') + ' ' + ((c.querySelector('.vc') || {}).textContent || ''), ms: c.classList.contains('ms'), due: c.classList.contains('due'), agb: !!c.querySelector('.agb') })) : [];
  return { tile3: (document.querySelectorAll('.bk-mro-tiles span')[2] || {}).textContent, agCard: !!document.querySelector('.bk-mro-ag'), boats: !!document.querySelector('.bk-mro-bc'), sb: !!document.querySelector('.bk-mro-bc.sb'), pp: !!document.querySelector('.bk-mro-bc.sb .pp:not([style*=none])') && [...document.querySelectorAll('.bk-mro-bc.sb .pp')].some(e => getComputedStyle(e).display !== 'none'),
    agRows: [...document.querySelectorAll('.bk-mro-ag .bk-mro-pr')].map(b => b.getAttribute('data-ag')), cards, txt: L ? L.textContent : '', groups: [...document.querySelectorAll('.bk-mro-rt.agv .bk-mro-rh .n')].map(x => x.textContent), mine: window.__zzMine };
});

let { page, errors, close } = await setup(true);
let a = await read(page);
if (a.tile3 === 'Agent' && a.agCard && a.boats && a.sb && !a.pp && a.agRows.length >= 2) ok('1 ช่องที่ 3 = Agent · มีการ์ด Agents ' + a.agRows.length + ' แถว · ไม่มี Boats running');
else fail('1 ' + JSON.stringify({ tile3: a.tile3, agCard: a.agCard, boats: a.boats, agRows: a.agRows }));
const mineCards = a.cards.filter(c => !c.ms), otherCards = a.cards.filter(c => c.ms);
const others = await page.evaluate(() => SB_AGENTS.filter(x => x.sales === 's_other').map(x => x.name));
const leak = otherCards.some(c => others.some(n => (c.nm + c.ag).includes(n)));
if (mineCards.length === 6 && otherCards.length === 6 && a.cards.every(c => /^Zz Lead/.test(c.nm) && /ZZV/.test(c.ag) && c.due && c.agb) && mineCards.every(c => a.mine.some(n => c.ag.includes(n))) && otherCards.every(c => /^Agent อื่น/.test(c.ag)) && !leak)
  ok('2 ทุกใบมีชื่อลูกค้า + voucher + ค้างจ่าย · ของตัวเอง 6 ใบมีชื่อ Agent · ของเซลล์อื่น 6 ใบเป็น "Agent อื่น" ไม่หลุดชื่อจริง');
else fail('2 ' + JSON.stringify(a.cards));
const pick = a.agRows.find(x => x !== '__o');
await page.evaluate(id => bkMroSalesAg(id), pick); await page.waitForTimeout(400);
let f = await read(page);
await page.evaluate(() => { bkMroSalesAg(''); bkMroSalesMine(true); }); await page.waitForTimeout(400);
let m = await read(page);
if (f.cards.length === 2 && f.cards.every(c => !c.ms) && m.cards.length === 6 && m.cards.every(c => !c.ms)) ok('3 แตะ Agent = เหลือ 2 ใบของ Agent นั้น · Agent ของฉัน = 6 ใบของตัวเอง');
else fail('3 ' + JSON.stringify({ f: f.cards.length, m: m.cards.length }));
await page.evaluate(() => { bkMroSalesMine(false); bkMroSalesBy('agent'); }); await page.waitForTimeout(400);
let g = await read(page);
if (g.groups.length === 4 && g.groups[3] === 'Agent อื่น' && g.groups.slice(0, 3).every(n => a.mine.includes(n))) ok('4 เรียงตาม Agent · ' + g.groups.join(' / '));
else fail('4 ' + JSON.stringify(g.groups));
await page.evaluate(() => bkMroSalesBy('trip')); await page.waitForTimeout(300);
const sh = await page.evaluate(() => {
  const o = document.querySelector('.bk-mro-l .bk-mro-c.ms'); o.click(); const t1 = document.getElementById('bk-mro-sh').innerText; bkMroClose();
  const mi = document.querySelector('.bk-mro-l .bk-mro-c:not(.ms)'); mi.click(); const t2 = document.getElementById('bk-mro-sh').innerText; bkMroClose();
  return { t1, t2 };
});
const othN = await page.evaluate(() => SB_AGENTS.filter(x => x.sales === 's_other').map(x => x.name));
if (/Zz Lead/.test(sh.t1) && /รายชื่อ/.test(sh.t1) && /ค้างจ่าย/.test(sh.t1) && /Agent อื่น/.test(sh.t1) && !othN.some(n => sh.t1.includes(n)) && /ชำระเงิน/.test(sh.t2) && /รายชื่อ/.test(sh.t2) && /รถรับ/.test(sh.t1) && /ห้อง/.test(sh.t1 + sh.t2)) ok('5 แผ่นของเซลล์อื่นเห็นรายละเอียดครบ (ห้อง · รถรับ) แต่เอเจนต์ = Agent อื่น · ของตัวเองมีชื่อ Agent');   /* §bkMroLine · owner 2026-11-28 "ดีเทลทุกอย่างเห็นเหมือนกัน แค่ไม่เห็นชื่อ Agent ของ Sale ท่านอื่น" + 2026-12-04 "รายละเอียดขึ้นให้ครบ รวมรถรับด้วย" */
else fail('5 ' + JSON.stringify(sh));
const e1 = errors.filter(e => !/favicon|fonts\.|cdnjs|net::ERR|Failed to load resource/.test(e));
if (e1.length) fail('errors ' + e1.slice(0, 3).join(' | '));
await close();

({ page, errors, close } = await setup(false));
a = await read(page);
if (a.tile3 === 'ลำ' && !a.agCard && a.boats && !a.sb && a.cards.length === 12 && a.cards.every(c => !c.ms && !c.agb)) ok('6 ดูอย่างเดียวไม่ผูกเซลล์ เหมือนเดิม (ลำ · Boats running · ไม่มีการ์ด Agents · ไม่มีชื่อ Agent)');
else fail('6 ' + JSON.stringify({ tile3: a.tile3, agCard: a.agCard, boats: a.boats, n: a.cards.length }));
await close();
({ page, errors, close } = await setup(true));
const br = await page.evaluate(async () => {
  const m = document.querySelector('.main'), fx = getComputedStyle(document.body, '::before'), mb = getComputedStyle(m, '::before');
  const top0 = m.scrollTop; m.scrollTop = 600; await new Promise(r => setTimeout(r, 120));
  const date = document.querySelector('#view-booking .bk-mro-date, #view-booking .bk-mro-top') || null;
  return { fixedShown: fx.display !== 'none' && fx.content !== 'none' && fx.position === 'fixed', inMain: mb.content, scrolled: m.scrollTop > top0 };
});
if (!br.fixedShown && /LOVE ANDAMAN/.test(br.inMain) && br.scrolled) ok('7 แถบ LOVE ANDAMAN ไม่ลอยค้าง · อยู่บนสุดของหน้าแล้วเลื่อนไปกับเนื้อหา');
else fail('7 ' + JSON.stringify(br));
if (process.env.ZZSHOT) {   /* ภาพไว้ดูเอง · ไม่ใช่ส่วนของการตรวจ */
  await page.evaluate(() => { document.querySelectorAll('body > *').forEach(e => { const z = +getComputedStyle(e).zIndex || 0; if (z > 9000 && /เข้าสู่ระบบ/.test(e.textContent || '')) e.remove(); }); document.querySelector('.main').scrollTop = 0; });
  await page.screenshot({ path: process.env.ZZSHOT + '.top.png' });
  await page.evaluate(() => { document.querySelector('.main').scrollTop = 500; });
  await page.screenshot({ path: process.env.ZZSHOT });
}
await close();
console.log(bad ? `\n  ${bad} FAILED` : '\n  all passed'); process.exit(bad ? 1 : 0);
