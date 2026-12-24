// §btoStop · the Transfer / City Tour band on By trip: "+ จุดแวะ" on a row, the same stop form as a boat programme's van group (2026-12-24)
//   1 a row with a van has the button, a row with no van has it greyed out
//   2 the button opens the stop form · a saved stop lists under that van's row only, and the button counts it
//   3 แก้ opens the saved stop · deleting takes the row away · 4 the bookings and stops of one van group are one block in time order
//   5 the time box of a land stop takes digits (930 → 09:30)
import { open } from './_harness.mjs';
let bad = 0;
const check = (c, m, v) => { if (c) console.log('  ✓ ' + m); else { bad++; console.log('  ✗ ' + m + ' ' + JSON.stringify(v)); } };
const { page, errors, close } = await open({ width: 1900, height: 900 });
page.on('dialog', d => d.accept());
await page.evaluate(() => {
  document.getElementById('la-login')?.remove();
  const D = '2026-12-25';
  ROUTES.push({ id: 'rtA', name: 'Private Transfer to Pier', times: ['08:00'], color: '#3B6D11', pier: 'other', kind: 'land' }, { id: 'rtC', name: 'City Tour 8 hrs', times: ['08:00'], color: '#6B46A8', pier: 'other', kind: 'land' });
  SB_VEHICLES.length = 0;
  SB_VEHICLES.push({ id: 'v5', name: 'Love5', capacity: 13, zoneBase: 'KL', color: '#4CAF6A', active: true, dayRoute: { [D]: ['rtA'] } }, { id: 'v8', name: 'Love8', capacity: 13, zoneBase: 'PK', color: '#7FF0E0', active: true, dayRoute: { [D]: ['rtC'] } });
  window.bkOpsRead = b => b.ops;
  const mk = (id, rid, lead, pax, o) => ({ routeId: rid, pax, subtotal: o.total, bk: Object.assign({ id, voucherRef: id.slice(4), leadPax: lead, status: 'confirmed', agentId: '', trips: [{ date: D, routeId: rid, zone: o.pickupZone }], dropoffSame: true }, o) });
  window._rows = [
    mk('b2c_LOV-1000001', 'rtA', 'Sample Guest A', { ad: 8 }, { total: 1898, pickupZone: 'KL', pickupArea: 'Khaolak', hotelName: 'Sample Hotel Khao Lak', notes: 'Van × 1 · Khaolak → Sample Hotel Khao Lak · Khaolak', ops: {} }),
    mk('b2c_LOV-1000002', 'rtC', 'Sample Guest B', { ad: 4, chd: 1 }, { total: 3514, pickupZone: 'PK', pickupArea: 'Karon', hotelName: 'Sample Hotel Karon', notes: 'Van × 1 · Karon → Sample Hotel Karon · Karon\nWat Chalong · Big Buddha · Promthep Cape', ops: { vanId: 'v8', vanGroup: 1, pickupTimeFinal: '11:00' } }),
  ];
  /* the whole-page styles of By trip carry the stop row's look */
  const el = document.querySelector('.nav-item[data-view="booking"]'); nav(el); bookingV2SwitchTab('bytrip');
  window.draw = () => { let h = document.getElementById('bto-host'); if (!h) { h = document.createElement('div'); h.id = 'bto-host'; h.style.cssText = 'position:fixed;inset:0;z-index:60;background:#F2F1EC;padding:24px;overflow:auto'; document.getElementById('view-booking').appendChild(h); }
    h.innerHTML = _btOtherSection(D, window._rows, ['rtA', 'rtC'], null); };
  window.bookingV2RenderKeep = window.draw; draw();
});
await page.waitForTimeout(500);
const st = () => page.evaluate(() => ({ btn: [...document.querySelectorAll('#bto-host .bto-stopadd')].map(b => b.tagName + ':' + b.textContent), order: [...document.querySelectorAll('#bto-host tbody tr')].map(t => t.dataset.al || ('stop:' + t.querySelector('.vswho').textContent)) }));
let s = await st();
check(s.btn[0] === 'SPAN:+ จุดแวะ' && s.btn[1] === 'BUTTON:+ จุดแวะ', '1 greyed without a van, live with one', s);
const shot = n => process.env.SHOT ? page.screenshot({ path: process.env.SHOT + '/' + n + '.png' }) : null;
const add = async (kind, label, place, time) => { await page.evaluate(() => [...document.querySelectorAll('#bto-host button.bto-stopadd')].pop().click());
  await page.evaluate(([k, l, p, t]) => { vsPickKind(k, _vsKindPillEl(k)); const v = (i, x) => { document.getElementById(i).value = x; }; v('vs-label', l); v('vs-place', p); v('vs-time', t); document.getElementById('vs-time').oninput(); document.getElementById('vs-time').onchange(); if (k === 'staff') vsPickLeg('both', _vsLegPillEl('both')); if (k === 'staff') v('vs-note', 'ให้ไกด์นั่งหน้า'); }, [kind, label, place, time]);
  await page.waitForTimeout(350); if (label.startsWith('ไกด์')) await shot('form'); await page.evaluate(() => vsSubmit()); await page.waitForTimeout(150); };
await add('staff', 'ไกด์ ตัวอย่าง', 'ออฟฟิศ ถลาง', '1030');
await add('cargo', 'รับน้ำดื่ม 1 ลัง', 'ร้านค้า ฉลอง', '11:20');
s = await st(); await shot('rows');
check(s.order.join('|') === 'b2c_LOV-1000001|stop:ไกด์ ตัวอย่าง|b2c_LOV-1000002|stop:รับน้ำดื่ม 1 ลัง' && s.btn[1] === 'BUTTON:+ จุดแวะ (2)', '2 stops sit with their job, around its 11:00 pickup, button counts 2', s);
await page.evaluate(() => { const r = window._rows[1]; window._rows.push({ ...r, bk: { ...r.bk, id: 'b2c_LOV-1000003', voucherRef: 'LOV-1000003', ops: { ...r.bk.ops, pickupTimeFinal: '9:15' } } }); draw(); });
s = await st();
check(s.order.slice(1).join('|') === 'b2c_LOV-1000003|stop:ไกด์ ตัวอย่าง|b2c_LOV-1000002|stop:รับน้ำดื่ม 1 ลัง', '4 one group: bookings and stops in time order', s);
await page.evaluate(() => document.querySelector('#bto-host .vsbtn').click());
check(await page.evaluate(() => document.getElementById('vs-label').value === 'ไกด์ ตัวอย่าง' && document.getElementById('vs-place').value === 'ออฟฟิศ ถลาง'), '3a แก้ opens the saved stop', null);
await page.evaluate(() => vsDelGo()); s = await st();
check(s.order.length === 4 && s.btn[1] === 'BUTTON:+ จุดแวะ (1)', '3b deleted', s);
check(await page.evaluate(() => { vsOpen('2026-12-25', 'rtC', {}); const e = document.getElementById('vs-time'); e.value = '930'; e.oninput(); e.onchange(); return e.value; }) === '09:30', '5 930 → 09:30', null);
check(await page.evaluate(() => { const V = window.laOps.vanJobs, seen = []; V.ensureStops = d => seen.push(d); _bkV2.vanAssignMode = false; bookingV2Render(); return seen.length > 0 && seen[0] === bookingV2Tab2ActiveDate(); }), '6 the page reads the day\'s stops outside Van mode (a reload keeps them)', null);
check(!errors.some(e => e.startsWith('pageerror')), 'no page errors', errors);
await close(); process.exit(bad ? 1 : 0);
