// §apprGo · after Approve on the Pending approval tab: "Go to <travel date>" / "Stay here" on the notice (2026-12-23)
//   1 Go → By trip, that date, the booking's row on screen even when another pier was filtered
//   2 Stay here, and doing nothing → still on the Pending approval tab
//   3 two travel dates → two Go buttons · 4 Reject → no Go button
//   5 the server refuses (the booking waits again) → the bar leaves
//   6 approved from another page → Booking page opens on that date · 7 a transfer booking → Transfer / City Tour page
import { open, goView } from './_harness.mjs';
let bad = 0;
const ok = m => console.log('  ✓ ' + m), fail = m => { bad++; console.log('  ✗ ' + m); };
const { page, errors, close } = await open({ width: 1640, height: 1000 });
page.setDefaultTimeout(5000);
page.on('dialog', d => d.accept());
await goView(page, 'booking', 900);
const P = await page.evaluate(() => {
  const ymd = n => { const d = new Date(); d.setDate(d.getDate() + n); return bookingV2LocalYMD(d); };
  const lg = document.getElementById('la-login'); if (lg) lg.remove();   // no backend here: the login sheet would cover the buttons
  window.laCanAct = () => true; try { window.laOps.bookings.ensurePending = () => null; } catch (e) {}
  const sea = ROUTES.find(r => !laIsLandRoute(r.id) && r.pier === 'panwa');
  let land = ROUTES.find(r => laIsLandRoute(r.id));
  if (!land) { land = { id: 'zz_land', name: 'Airport transfer', kind: 'land', pier: (typeof LAND_PIER !== 'undefined' ? LAND_PIER : 'land') }; ROUTES.push(land); }
  const mk = (id, days, rid, lead) => ({ id, schemaVer: 2, status: 'pending_foc', leadPax: lead, agentId: SB_AGENTS[0].id, voucherRef: '', hotelName: 'Patong', total: 0, history: [], ops: {}, adjustments: [], addOns: [], paymentState: 'none', focReason: 'Inspection', bookingDate: ymd(0),
    trips: days.map(n => ({ routeId: rid, date: ymd(n), zone: 'PK', bookingMode: 'seat', pax: { foc_fr: 2 }, seatSource: { locked: 0, general: 2 }, ops: {} })),
    focApproval: { status: 'pending', count: 2, reason: 'Inspection', requestedBy: 'RSVN01', requestedAt: new Date().toISOString() } });
  SB_BOOKINGS.push(mk('BK-GO1', [3], sea.id, 'Sample Go'), mk('BK-GO2', [4], sea.id, 'Sample Stay'), mk('BK-GO3', [5, 7], sea.id, 'Sample Two Days'),
    mk('BK-GO4', [6], sea.id, 'Sample Reject'), mk('BK-GO5', [6], sea.id, 'Sample Refused'), mk('BK-GO6', [8], sea.id, 'Sample Elsewhere'), mk('BK-GO7', [9], land.id, 'Sample Transfer'));
  return { d3: ymd(3), d7: ymd(7), d8: ymd(8), d9: ymd(9) };
});
const tab = async () => { await goView(page, 'booking', 300); await page.evaluate(() => { _bkV2.detailId = null; _bkV2.newBooking = null; _bkV2.apType = 'all'; bookingV2SwitchTab('approvals'); }); await page.waitForTimeout(300); };
const act = async (id, k = 'approve') => { await page.evaluate(([i, k]) => bookingV2ApprAsk(i, k), [id, k]); await page.click('#apk-go'); await page.waitForTimeout(200); };
const btns = () => page.evaluate(() => [...document.querySelectorAll('#apt button')].map(b => b.textContent));
const at = id => page.evaluate(id => { const tr = document.querySelector('tr.t2-row[data-al="' + id + '"]') || document.querySelector('tr.t2-row[data-al^="' + id + '#"]'), r = tr && tr.getBoundingClientRect();
  return { tab: _bkV2.tab, date: _bkV2.filterDate, city: _bkV2CityTourOnly, view: document.getElementById('view-booking').classList.contains('active'), seen: !!r && r.top >= 0 && r.bottom <= innerHeight, flash: !!tr && tr.classList.contains('t2-goflash'), bar: !!document.getElementById('apt') }; }, id);
const shot = n => process.env.SHOT ? page.screenshot({ path: process.env.SHOT + '/' + n + '.png' }) : null;
const check = (c, m, v) => c ? ok(m) : fail(m + ' ' + JSON.stringify(v));

await page.evaluate(() => { _bkV2T2Pier = 'tublamu'; });
await tab(); await act('BK-GO1'); await shot('1-bar');
let B = await btns(), W = await at('BK-GO1');
check(B.length === 2 && /^Go to /.test(B[0]) && B[1] === 'Stay here' && W.tab === 'approvals', '1a notice has Go + Stay, page has not moved', [B, W]);
await page.click('#apt button.g'); await page.waitForTimeout(1500); W = await at('BK-GO1'); await shot('2-landed');
check(W.tab === 'bytrip' && W.date === P.d3 && W.seen && W.flash && !W.bar, '1b Go · that date, row on screen and flashed', W);

await tab(); await act('BK-GO2'); await page.click('#apt [data-stay]'); W = await at('BK-GO2');
check(W.tab === 'approvals' && !W.bar, '2a Stay here · same tab, notice gone', W);
await act('BK-GO3'); B = await btns(); await shot('3-two-days');
check(B.length === 3, '3a two travel dates · two Go buttons', B);
await page.mouse.move(5, 5); await page.waitForTimeout(11500); W = await at('BK-GO3');
check(W.tab === 'approvals' && !W.bar, '2b nothing pressed · notice leaves, same tab', W);
await page.evaluate(() => bookingV2ApprToast({ ok: true, title: 'x', code: 'x', goId: 'BK-GO3' })); await page.click('#apt button.g >> nth=1'); await page.waitForTimeout(1500); W = await at('BK-GO3');
check(W.date === P.d7 && W.seen, '3b second button · second date', W);

await tab(); await act('BK-GO4', 'reject'); B = await btns(); W = await at('BK-GO4');
check(W.bar && !B.length, '4 Reject · notice without Go', [B, W]);
await act('BK-GO5'); await page.evaluate(() => { SB_BOOKINGS.find(b => b.id === 'BK-GO5').status = 'pending_foc'; }); await page.waitForTimeout(500); W = await at('BK-GO5');
check(!W.bar, '5 refused by the server · notice leaves', W);

await goView(page, 'agents', 500); await act('BK-GO6'); await page.click('#apt button.g'); await page.waitForTimeout(1800); W = await at('BK-GO6');
check(W.view && W.tab === 'bytrip' && W.date === P.d8 && W.seen, '6 from another page · Booking opens on that date', W);
await tab(); await act('BK-GO7'); await page.click('#apt button.g'); await page.waitForTimeout(1800); W = await at('BK-GO7');
check(W.city === true && W.date === P.d9 && W.seen, '7 transfer booking · Transfer / City Tour page', W);
if (errors.filter(e => /pageerror/.test(e)).length) fail('errors ' + JSON.stringify(errors));
await close(); console.log(bad ? bad + ' failed' : 'all ok'); process.exit(bad ? 1 : 0);
