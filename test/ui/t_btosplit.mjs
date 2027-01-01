// §btoSplit · the Transfer / City Tour band on By trip: one web transfer split over several vans (2027-01-01, a 20 pax "Van × 2" order)
//   1 "แยกรถ" on a row, standing out when the web booked two vans · none on a one-person booking
//   2 the button opens the split dialog · applied = one row per van, each with its own heads, the price once, both red until a van is picked
//   3 each row's van box writes its own part · the other row stays · one pickup time for the booking · 4 รวมคืน = one row again
import { open } from './_harness.mjs';
let bad = 0;
const check = (c, m, v) => { if (c) console.log('  ✓ ' + m); else { bad++; console.log('  ✗ ' + m + ' ' + JSON.stringify(v)); } };
const { page, errors, close } = await open({ width: 1900, height: 620 });
page.on('dialog', d => d.accept());
await page.evaluate(() => {
  document.getElementById('la-login')?.remove();
  const D = '2027-01-02';
  ROUTES.push({ id: 'rtO', name: 'Other transfer', times: ['08:00'], color: '#6B46A8', pier: 'other', kind: 'land' });
  SB_VEHICLES.length = 0;
  ['Love6', 'Love9'].forEach((n, i) => SB_VEHICLES.push({ id: 'v' + (i + 1), name: n, capacity: 13, zoneBase: 'PK', color: ['#4CAF6A', '#E08A3C'][i], active: true, dayRoute: { [D]: ['rtO'] } }));
  const mk = (id, lead, ad, total, notes) => ({ id, voucherRef: id.slice(4), leadPax: lead, status: 'confirmed', agentId: '', pickupZone: 'PK', pickupArea: 'Patong', hotelName: 'Sample Hotel Patong', dropoffSame: false, dropoffHotelName: 'Sample Pier Chalong', notes, trips: [{ date: D, routeId: 'rtO', zone: 'PK', pax: { ad } }], ops: {}, total });
  SB_BOOKINGS.length = 0;
  SB_BOOKINGS.push(mk('b2c_LOV-1000001', 'Sample Guest A', 20, 4518, 'Van × 2 · Sample Hotel Patong → Sample Pier Chalong'), mk('b2c_LOV-1000002', 'Sample Guest B', 1, 1898, 'Van × 1 · Sample Hotel Patong → Sample Pier Chalong'));
  const el = document.querySelector('.nav-item[data-view="booking"]'); nav(el); bookingV2SwitchTab('bytrip');
  window.draw = () => { let h = document.getElementById('bto-host'); if (!h) { h = document.createElement('div'); h.id = 'bto-host'; h.style.cssText = 'position:fixed;inset:0;z-index:60;background:#F2F1EC;padding:24px;overflow:auto'; document.getElementById('view-booking').appendChild(h); }
    h.innerHTML = _btOtherSection(D, SB_BOOKINGS.map(b => ({ routeId: 'rtO', pax: b.trips[0].pax, subtotal: b.total, bk: b })), ['rtO'], null); };
  window.bookingV2RenderKeep = window.draw;
  /* the server write is covered by test/unit/ops-vans.test.mjs · here the part is set as the server's answer would */
  window.bookingV2AssignVan = (id, van, d, part) => { const o = bkOpsFor(SB_BOOKINGS.find(b => b.id === id), d); Object.assign(o.vanSplits ? o.vanSplits[+part || 0] : o, { vanId: van, vanGroup: (+part || 0) + 1 }); window.draw(); };
  draw();
});
await page.waitForTimeout(400);
const st = () => page.evaluate(() => [...document.querySelectorAll('#bto-host tbody tr')].map(t => ({ id: t.dataset.al, part: t.querySelector('.bto-part')?.textContent || '', ad: t.cells[3].textContent, red: t.classList.contains('t2-unassigned'), van: t.querySelector('.bto-vancell select')?.value, time: t.querySelector('.bto-tin')?.value ?? null, tot: t.cells[13].textContent, btn: [...t.querySelectorAll('.bto-split,.bto-merge')].map(b => b.textContent + (b.classList.contains('hot') ? '!' : '')).join() })));
const shot = n => process.env.SHOT ? page.screenshot({ path: process.env.SHOT + '/' + n + '.png' }) : null;
let s = await st(); await shot('1-button');
check(s.length === 2 && s[0].btn === 'แยกรถ!' && s[1].btn === '', '1 แยกรถ stands out on Van × 2, none for one person', s);
await page.click('#bto-host .bto-split');
await page.locator('#bk-split-modal input').first().fill('10'); await shot('2-dialog');
await page.evaluate(() => bookingV2SplitApply()); s = await st();
check(s.length === 3 && s[0].ad === '10' && s[1].ad === '10' && s[0].part === 'คันที่ 1/2' && s[1].part === 'คันที่ 2/2' && s[0].red && s[1].red && /4,518/.test(s[0].tot) && !s[1].tot, '2a one row per van, price once, both red', s);
check(s[0].btn === 'แยกเพิ่ม,รวมคืน' && s[1].btn === '', '2b the first row splits more or merges', s);
await page.evaluate(() => { const p = document.querySelectorAll('#bto-host tbody tr')[1].querySelector('.bto-vancell select'); p.value = 'v2'; p.onchange(); }); s = await st();
check(s[0].van === '' && s[0].red && s[1].van === 'v2' && !s[1].red, '3a the second row takes its own van', s);
await page.evaluate(() => { const p = document.querySelector('#bto-host .bto-vancell select'); p.value = 'v1'; p.onchange(); window.bookingV2VanGroupSetTime = (...a) => (window._tm = a, { id: 'g' }); return bookingV2BtoSetTime('b2c_LOV-1000001', '09:30', '2027-01-02', 'rtO'); });
await page.waitForTimeout(50); s = await st(); await shot('3-two-vans');
check(s[0].van === 'v1' && s[1].van === 'v2' && s[0].time === '09:30' && s[1].time === '09:30', '3b two vans, one pickup time', s);
await page.evaluate(() => [...document.querySelectorAll('#bto-host .bto-retadd')].filter(b => /ขากลับ/.test(b.textContent))[1].click());
check(await page.evaluate(() => [...document.querySelectorAll('#bto-host tbody tr')].map(t => t.querySelectorAll('.bto-vancell select').length).join()) === '1,2,1', '3c + ขากลับ opens on that van only', null);
await page.evaluate(() => { const p = document.querySelectorAll('#bto-host tbody tr')[1].querySelectorAll('.bto-vancell select')[1]; p.value = 'v1'; p.onchange(); });
check(await page.evaluate(() => { const x = bkOpsRead(SB_BOOKINGS[0], '2027-01-02').vanSplits; return !x[0].vanReturnId && x[1].vanReturnId === 'v1'; }), '3d the return van goes to that part', null);
await page.click('#bto-host .bto-merge'); s = await st();
check(s.length === 2 && s[0].ad === '20' && !s[0].part, '4 รวมคืน = one row', s);
check(!errors.some(e => e.startsWith('pageerror')), 'no page errors', errors);
await close(); process.exit(bad ? 1 : 0);
