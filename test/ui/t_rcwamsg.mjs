// §rcWaMsg · หน้า Re-confirm · ปุ่ม "ข้อความ WA" เฉพาะใบ GetYourGuide → ร่าง · คัดลอก · เปิดแชท · ส่งแล้ว
import { open, goView } from './_harness.mjs';
let bad = 0; const is = (n, v, x) => { console.log((v ? '  ✓ ' : '  ✗ ') + n + (v ? '' : ' ' + JSON.stringify(x))); if (!v) bad++; };
const { page, errors, close } = await open({ width: 1600, height: 950 });
await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
await page.evaluate(() => {
  document.getElementById('la-login')?.remove();
  const D = '2027-01-01', R = ROUTES.find(r => r.pier === 'tublamu') || ROUTES[0];
  SB_AGENTS.push({ id: 'zz_gyg', code: 'GETYOURG', name: 'Get Your Guide', market: 'ota', payType: 'invoice', color: '#56ff82' }, { id: 'zz_trip', code: 'TRIPCOM', name: 'Trip.com', market: 'ota', payType: 'invoice', color: '#e8c547' }, { id: 'zz_kl', code: 'ZZK', name: 'Other OTA', market: 'ota', payType: 'invoice', color: '#ff9955' });
  const mk = (id, ag, v, lead, tel, hotel, room, fin, st, x) => ({ id, schemaVer: 2, code: id, voucherRef: v, agentId: ag, status: 'confirmed', leadPax: lead, leadPhone: tel, hotelName: hotel, roomNumber: room, pickupArea: 'Patong', pickupZone: 'PK', bookingType: 'normal', dropoffSame: true, createdBy: 'RSVN',
    trips: [{ routeId: R.id, date: D, zone: 'PK', pax: { ad_fr: 2, chd_fr: 1 }, pickupTime: '06:00-06:15' }], ops: { pickupTimeFinal: fin, reconfirm: st ? { status: st } : null }, ...x });
  SB_BOOKINGS.push(mk('T1', 'zz_gyg', 'GYGTEST00001', 'Anna Sample', '+390000000000', 'Sample Beach Resort', '', '06:10 a.m.', ''),
    mk('T2', 'zz_gyg', 'GYGTEST00002', 'Paul Example', '0810000000', 'Example Hotel Patong', '1204', '', 'wa', { cashOnTour: { amount: 400, currency: 'THB' } }),
    mk('T3', 'zz_gyg', 'GYGTEST00003', 'Marie Exemple', '+330000000000', 'Test Bay Hotel', '', '06:15 a.m.', 'done'),
    mk('T4', 'zz_kl', 'OTH-1', 'Other Guest', '+440000000000', 'Hotel', '', '06:00', ''),
    mk('T5', 'zz_kl', 'OTH-2', 'Thai Guest', '0810000000', 'Hotel', '', '06:00', ''),
    mk('T6', 'zz_trip', '1000000000000001', 'SAMPLE/OLGA', '7-9000000000', 'Sample Hotel', '', '', 'wa'),
    mk('T7', 'zz_trip', '1000000000000002', 'EXAMPLE/KENJI', '81-8000000000', 'Example Resort', '', '', ''));
  _rcDate = D; window.__D = D;
});
await goView(page, 'reconfirm', 500);
await page.evaluate(() => { _rcDate = window.__D; _rcView = 'agent'; renderReconfirm(); if (typeof rcSetView === 'function') rcSetView('agent'); });
const btns = () => page.evaluate(() => [...document.querySelectorAll('.rc-wab')].map(b => b.dataset.b).sort());
is('1 ปุ่มขึ้น GYG · Trip.com · เบอร์ต่างประเทศ ไม่ขึ้นเบอร์ไทย', JSON.stringify(await btns()) === '["T1","T2","T3","T4","T6","T7"]', await btns());
if (process.env.OUT) { await page.evaluate(() => { const b = document.querySelector('.rc-wab[data-b=T1]'); if (!b.offsetParent) [...document.querySelectorAll('#reconfirm-host .rc-list *')].find(e => /Get Your Guide/.test(e.textContent) && e.onclick)?.click(); }); await page.waitForTimeout(200); await page.screenshot({ path: process.env.OUT + '/1-page.png' }); }
await page.evaluate(() => { window.open = u => { window.__u = u; }; window.rcSetStatus = (...a) => { window.__s = a; }; document.querySelector('.rc-wab[data-b=T1]').click(); });
const txt = await page.inputValue('#rc-wa-txt');
is('2 ข้อความใช้เวลารับจริง', /Anna Sample.*GYGTEST00001/.test(txt) && /06:10 a\.m\./.test(txt) && !/06:00/.test(txt), txt);
if (process.env.OUT) await page.screenshot({ path: process.env.OUT + '/2-popup.png' });
await page.click('#rc-wa-pop [data-a=copy]'); await page.waitForTimeout(150);
is('3 คัดลอกได้ครบ', (await page.evaluate(() => navigator.clipboard.readText())).replace(/\r/g, '') === txt);
await page.fill('#rc-wa-txt', 'Edited & ok?'); await page.click('#rc-wa-pop [data-a=chat]');
is('4 เปิดแชทด้วยข้อความที่แก้แล้ว', await page.evaluate(() => window.__u) === 'https://wa.me/390000000000?text=Edited%20%26%20ok%3F');
is('5 ยังไม่ตั้งสถานะเอง', await page.evaluate(() => !window.__s));
await page.click('#rc-wa-pop [data-a=sent]');
is('6 ส่งแล้ว = สถานะ wa', await page.evaluate(() => JSON.stringify(window.__s) === '["T1","wa"]' && !document.getElementById('rc-wa-pop')));
await page.evaluate(() => document.querySelector('.rc-wab[data-b=T2]').click());
const p2 = await page.evaluate(() => ({ t: document.getElementById('rc-wa-pop').innerText, chat: !!document.querySelector('#rc-wa-pop [data-a=chat]'), sent: !!document.querySelector('#rc-wa-pop [data-a=sent]'), m: document.getElementById('rc-wa-txt').value }));
is('7 เตือนเบอร์/เวลา/COT · ไม่มีปุ่มแชท · ไม่ทับสถานะเดิม', /รหัสประเทศ/.test(p2.t) && /เวลารับจริง/.test(p2.t) && /Cash on tour/.test(p2.t) && !p2.chat && !p2.sent && !/THB|cash/i.test(p2.m) && /06:00-06:15/.test(p2.m), p2);
if (process.env.OUT) await page.screenshot({ path: process.env.OUT + '/3-warn.png' });
await page.evaluate(() => { rcWaClose(); document.querySelector('.rc-wab[data-b=T7]').click(); });
await page.click('#rc-wa-pop [data-a=chat]'); const u7 = await page.evaluate(() => window.__u);
is('7b Trip.com เปิดแชทถูกเบอร์ ชื่อเรียงถูก', u7.startsWith('https://wa.me/818000000000?text=Hello%20Kenji%20Example'), u7);
if (process.env.OUT) { await page.evaluate(() => { rcWaClose(); [...document.querySelectorAll('#reconfirm-host .rc-list *')].filter(e => e.onclick && /Trip\.com/.test(e.textContent)).pop()?.click(); }); await page.waitForTimeout(200); await page.screenshot({ path: process.env.OUT + '/4-trip.png' });
  await page.evaluate(() => document.querySelector('.rc-wab[data-b=T7]').click()); await page.screenshot({ path: process.env.OUT + '/5-trip-msg.png' }); }
await page.locator('#rc-wa-txt').focus(); await page.keyboard.press('Escape'); is('8 Esc ปิด', await page.evaluate(() => !document.getElementById('rc-wa-pop')));
await page.evaluate(() => rcSetView('trip')); is('9 มุมมอง By trip มีปุ่ม', (await btns()).length === 6, await btns());
is('10 ไม่มี error', !errors.filter(e => e.startsWith('pageerror')).length, errors);
await close(); process.exit(bad ? 1 : 0);
