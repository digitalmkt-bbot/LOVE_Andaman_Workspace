// §pjImgW · ใบงานเรือ · รูป (Copy Image / PNG) กว้างตามจำนวนเรือ ไม่ใช่ตามหน้าต่าง
//
// ที่มา (2026-12-26) · รูป Tub Lamu 10 ลำ ชื่อเรือขาดกลางคำ CHARTER เหลือ "HARTE" แถบเหลืองของ NOTE เหลื่อมตัวหนังสือ
// กัน
//   1 หน้าต่างคอม 1220 กับจอโทรศัพท์ 390 ถ่ายที่ความกว้างเดียวกัน = data-imgw · ถ่ายเสร็จคืนขนาดบนจอ
//   2 ตอนถ่าย ชื่อเรือไม่มีคำไหนกว้างเกินช่อง
//   3 .usb หลายบรรทัดแยกเป็นป้ายละบรรทัด ตัวหนังสือครบ
//   4 iPhone ผืนรูปไม่เกิน 16.7 ล้านพิกเซล · เครื่องอื่น 3 เท่า
import { open } from './_harness.mjs';
let bad = 0;
const ok = m => console.log('  ✓ ' + m), fail = m => { bad++; console.log('  ✗ ' + m); };
const { page, close } = await open({ blob: process.env.LAD, width: 1600, height: 1100 });
await page.waitForTimeout(900);
const html = await page.evaluate(() => {
  const mine = BOATS.filter(x => x.pier === 'tublamu'), rts = ROUTES.filter(r => r.pier === 'tublamu');
  const D = '2026-09-16'; TRIPS[D] = {};
  mine.slice(0, 10).forEach((b, i) => { TRIPS[D][b.id] = { route: (rts[i % rts.length] || ROUTES[0]).id, type: 'normal', booked: 0 }; });
  _poDate = D; _poPier = 'tublamu'; _pjF = 'all';
  let cap = ''; const real = window.open;
  window.open = () => ({ focus() {}, document: { open() {}, write(h) { cap += h; }, close() {} } });
  pjPrint(); window.open = real; return cap.replace(/<link[^>]+fonts[^>]*>/g, '');
});
const run = async (width, userAgent) => {
  const cx = await page.context().browser().newContext({ viewport: { width, height: 800 }, userAgent });
  const p = await cx.newPage(); await p.setContent(html); await p.waitForTimeout(400);
  const r = await p.evaluate(async () => {
    const el = document.getElementById('sheet'), before = el.offsetWidth; let seen;
    window.html2canvas = (e, o) => {
      seen = { w: e.offsetWidth, h: e.offsetHeight, scale: o.scale, ww: o.windowWidth,
        cut: [...e.querySelectorAll('.bh .bn')].filter(x => { const R = document.createRange(); R.selectNodeContents(x); return !/\s/.test(x.textContent.trim()) && new Set([...R.getClientRects()].map(q => Math.round(q.top))).size > 1; }).length };
      const u = document.createElement('div'); u.style.width = '110px'; u.innerHTML = '<span class="usb">รับลูกค้าจากกมลา07.00 น.</span>'; document.body.appendChild(u);
      o.onclone(document); const s = [...u.querySelectorAll('.usb span')]; seen.lines = s.length; seen.text = s.map(x => x.textContent).join('').replace(/\s/g, ''); u.remove();
      return Promise.resolve({ toBlob: null, toDataURL: () => 'data:image/png;base64,' });
    };
    HTMLAnchorElement.prototype.click = function () {};
    shot(); await new Promise(z => setTimeout(z, 300));
    return { ...seen, img: +el.dataset.imgw, before, after: el.offsetWidth };
  });
  await cx.close(); return r;
};
const [a, b] = await Promise.all([run(1220), run(390, 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1')]);
if (a.w === a.img && b.w === a.w && a.ww > a.w && b.ww > b.w && a.after === a.before && b.after === b.before) ok(`1 คอมและโทรศัพท์ถ่ายที่ ${a.w}px · คืนขนาดบนจอ`); else fail('1 ' + JSON.stringify({ a, b }));
if (!a.cut && !b.cut) ok('2 ชื่อเรือไม่ขาดกลางคำ'); else fail('2 ' + a.cut + '/' + b.cut);
if (a.lines > 1 && a.text === 'รับลูกค้าจากกมลา07.00น.') ok(`3 แถบเหลืองแยก ${a.lines} บรรทัด ตัวหนังสือครบ`); else fail('3 ' + a.lines + ' ' + a.text);
if (a.scale === 3 && b.w * b.h * b.scale ** 2 <= 16777216) ok(`4 คอม 3 เท่า · iPhone ${b.scale.toFixed(2)} เท่า`); else fail('4 ' + a.scale + '/' + b.scale);
await close(); console.log(bad ? `\n  ${bad} FAILED` : '\n  all passed'); process.exit(bad ? 1 : 0);
